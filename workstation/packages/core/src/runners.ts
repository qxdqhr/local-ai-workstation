import { resolveModel } from './comic/models.ts';
import { listLoras } from './comic/loras.ts';
import type { LoraSpec } from './comic/types.ts';
import { spawnSync } from "child_process";
import fs from "fs";
import { createHash } from "node:crypto";
import path from "path";
import { muxAnimateAudio, preparePanelAudios } from "./comic/animate-audio.ts";
import { DEFAULT_INTERP, interpVideo, type AnimateInterpConfig } from "./comic/animate-interp.ts";
import { DEFAULT_BGM, mixBgm, normalizeBgm, type BgmConfig } from "./comic/bgm.ts";
import type {
  AnimateAudioConfig,
  AnimateEase,
  AnimateMotion,
  AnimatePanelOverride,
  AnimateSubtitleConfig,
} from "./comic/animate.ts";
import {
  DEFAULT_ANIMATE,
  DEFAULT_AUDIO,
  DEFAULT_SUBTITLE,
  normalizeAudioConfig,
  normalizeEase,
  normalizeInterpConfig,
  normalizeMotion,
  normalizeSubtitleConfig,
  saveAnimateConfig,
} from "./comic/animate.ts";
import { burnAnimateSubtitles, extractFrame } from "./comic/animate-subtitle.ts";
import { absoluteSubtitleCues } from "./comic/animate-audio.ts";
import { finishAnimateVideo, normalizeAnimateFinish, type AnimateFinishConfig } from "./schedule/hot-compose.ts";
import { panelFile, pythonCandidates } from "./comic/paths.ts";
import { comfyDownload, comfyPrompt, comfyUploadImage, comfyWait, collectOutputs, modelPrompt } from "./comfy.ts";
import { apiGraph, type GraphOptions } from "./comic/comfy.ts";
import { loadPromptLib, loadSpec } from "./comic/spec.ts";
import { jobWorkDir, localAiRoot, PATHS } from "./paths.ts";
import { Cancelled, runLogged } from "./proc.ts";
import { childEnvFor, ensureExclusive, ensureService, ffmpegExe } from "./services.ts";
import { writeImageOutputMetadata } from "./image-metadata.ts";
import { appendLog, updateJob } from "./store.ts";
import type { Job, Lang, SliceManifest } from "./types.ts";
import { readBuild, voiceDir } from "./voices.ts";

const MOTION_SCRIPT = () => path.join(localAiRoot(), "tools", "comic-motion", "make_motion.py");
const MOTION_MODEL = () => path.join(localAiRoot(), "models", "comic-motion", "dav2-small");

let motionPythonCache: string | null = null;

/** 运镜需要 torch + transformers + Pillow；优先配置的 ComfyUI Python。 */
function resolveMotionPython(): string {
  if (motionPythonCache) return motionPythonCache;
  const tried: string[] = [];
  const candidates = [PATHS.comfyPython, ...pythonCandidates()].filter(Boolean);
  for (const exe of candidates) {
    if (exe.includes(":") && !fs.existsSync(exe)) continue;
    tried.push(exe);
    const probe = spawnSync(exe, ["-c", "import torch, transformers, PIL, numpy"], {
      encoding: "utf8",
      timeout: 60_000,
      windowsHide: true,
    });
    if (probe.status === 0) {
      motionPythonCache = exe;
      return exe;
    }
  }
  throw new Error(`找不到带 torch/transformers 的 Python。试过：${tried.join(", ")}`);
}

function motionEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  const ffmpegDir = path.dirname(ffmpegExe());
  const pathKey = process.platform === "win32" ? "Path" : "PATH";
  env[pathKey] = [ffmpegDir, env[pathKey] ?? env.PATH ?? ""].filter(Boolean).join(path.delimiter);
  env.FFMPEG_PATH = ffmpegExe();
  env.COMIC_MOTION_MODEL = MOTION_MODEL();
  env.PYTHONUTF8 = "1";
  env.PYTHONUNBUFFERED = "1";
  return env;
}

function panelParams(
  id: string,
  defaults: {
    seconds: number;
    strength: number;
    zoom: number;
    motion: AnimateMotion;
    ease: AnimateEase;
    dof: number;
    handheld: number;
  },
  overrides: Record<string, AnimatePanelOverride>,
) {
  const over = overrides[id] ?? {};
  return {
    seconds: Number.isFinite(Number(over.seconds)) ? Number(over.seconds) : defaults.seconds,
    strength: Number.isFinite(Number(over.strength)) ? Number(over.strength) : defaults.strength,
    zoom: Number.isFinite(Number(over.zoom)) ? Number(over.zoom) : defaults.zoom,
    motion: over.motion ? normalizeMotion(over.motion) : defaults.motion,
    ease: over.ease ? normalizeEase(over.ease) : defaults.ease,
    dof: Number.isFinite(Number(over.dof))
      ? Math.max(0, Math.min(1, Number(over.dof)))
      : defaults.dof,
    handheld: Number.isFinite(Number(over.handheld))
      ? Math.max(0, Math.min(1, Number(over.handheld)))
      : defaults.handheld,
  };
}

function num(value: unknown, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/** 稳定短哈希，给每格固定的手持种子（同 id 可复现）。 */
function hashCode(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (Math.imul(31, h) + text.charCodeAt(i)) | 0;
  return h;
}

function randomSeed() {
  return Math.floor(Math.random() * 2 ** 32);
}

async function throwIfAborted(signal: AbortSignal) {
  if (signal.aborted) throw new Cancelled();
}

export async function runImage(job: Job, signal: AbortSignal) {
  await ensureService("comfyui");
  await throwIfAborted(signal);
  const seed = job.input.seed == null || job.input.seed === "" ? randomSeed() : num(job.input.seed, randomSeed());
  const width = num(job.input.width, 896);
  const height = num(job.input.height, 1152);

  /*
   * 单次生成现在走和漫画同一条 apiGraph()。
   *
   * 早先这里是写死的 imagePrompt()：底模、采样、LoRA 全部硬编码，
   * 于是「单次生成」与「漫画分镜」出图手感不一样，也没法带参考图。
   * 统一之后，两种模式（t2i / img2img / inpaint / edit）在两条流程里是同一份图。
   *
   * 兼容点：不传 mode 时仍是 t2i，且采样参数取自词库当前底模 ——
   * 与旧的硬编码值（30 步 / cfg 5 / er_sde / simple / 896×1152）一致。
   */
  const mode = String(job.input.mode ?? "t2i") as GraphOptions["mode"];
  const denoise = job.input.denoise == null || job.input.denoise === "" ? undefined : num(job.input.denoise, 0.55);

  const lib = loadPromptLib();
  if(job.input.modelVersion){const m=resolveModel({model:{version:String(job.input.modelVersion)}});lib.model=m;lib.sampling={...lib.sampling,...m.sampling};}
  lib.canvas = { ...lib.canvas, width, height };

  const loras=(job.input.loras as LoraSpec[]|undefined)?.filter(l=>l.enabled!==false);
  const catalog=listLoras();for(const l of loras??[]){const a=catalog.find(a=>a.name===l.name);if(!a?.present||lib.model.version&&!a.compatibleWith(lib.model.version))throw Error('LoRA 缺失或与底模不兼容：'+l.name)}
  const graphOpts: GraphOptions = { mode, denoise, loras, outputPrefix: 'workstation/single/image' };
  const reference = String(job.input.reference ?? "").trim();
  const mask = String(job.input.mask ?? "").trim();

  if (mode === "img2img" || mode === "inpaint" || mode === "edit") {
    if (!reference) throw new Error(`${mode} 需要参考图，但这个作业没有 reference`);
    if (!fs.existsSync(reference)) throw new Error(`找不到参考图：${reference}`);
    graphOpts.inputImage = await comfyUploadImage(reference, signal);
  }
  if (mode === "inpaint") {
    if (!mask) throw new Error("inpaint 需要遮罩图，但这个作业没有 mask");
    if (!fs.existsSync(mask)) throw new Error(`找不到遮罩图：${mask}`);
    graphOpts.maskImage = await comfyUploadImage(mask, signal);
  }

  appendLog(job.id, `${mode} seed=${seed} ${width}x${height}${denoise != null ? ` denoise=${denoise}` : ""}`);
  const promptId = await comfyPrompt(
    apiGraph(
      lib,
      [String(job.input.positive ?? ""),...(loras??[]).map(l=>l.trigger).filter(Boolean)].join(", "),
      String(job.input.negative ?? ""),
      seed,
      graphOpts,
    ),
    signal,
  );
  const outputs = await comfyWait(promptId, signal);
  const files = collectOutputs(outputs);
  if (!files.length) throw new Error("ComfyUI 没有返回图片");
  const saved: string[] = [];
  const comfyImages: { rel: string; sha256: string }[] = [];
  const dir = path.join(jobWorkDir(job.id), "output");
  for (const [index, file] of files.entries()) {
    const ext = path.extname(file.filename) || ".png";
    const name = `image-${index}${ext}`;
    const imagePath = path.join(dir, name);
    await comfyDownload(file, imagePath, signal);
    if ((file.type ?? 'output') === 'output') {
      comfyImages.push({ rel: path.posix.join(file.subfolder ?? '', file.filename),
        sha256: createHash('sha256').update(fs.readFileSync(imagePath)).digest('hex') });
    }
    writeImageOutputMetadata({
      job,
      imagePath,
      fileName: name,
      seed,
      width,
      height,
      mode: String(mode),
      denoise,
      modelVersion: lib.model.version ?? String(job.input.modelVersion ?? ""),
      sampling: lib.sampling,
      onError: (msg) => appendLog(job.id, `元数据：${msg}`),
    });
    saved.push(name);
  }
  await updateJob(job.id, (current) => ({
    ...current,
    status: "succeeded",
    output: { files: saved, seed, width, height, comfyImages },
  }));
}

export async function runModel(job: Job, signal: AbortSignal) {
  await ensureService("comfyui");
  await throwIfAborted(signal);
  const source = String(job.input.imagePath ?? "");
  if (!fs.existsSync(source)) throw new Error("找不到输入图片");
  const seed = job.input.seed == null || job.input.seed === "" ? randomSeed() : num(job.input.seed, randomSeed());
  const faces = num(job.input.faces, 16000);
  appendLog(job.id, `建模 seed=${seed} faces=${faces}`);
  const uploaded = await comfyUploadImage(source, signal);
  const promptId = await comfyPrompt(modelPrompt({ imageName: uploaded, seed, faces }), signal);
  const outputs = await comfyWait(promptId, signal);
  const files = collectOutputs(outputs).filter((file) => file.filename.toLowerCase().endsWith(".glb"));
  const picked = files[0] ?? collectOutputs(outputs)[0];
  if (!picked) throw new Error("ComfyUI 没有返回 GLB");
  const dest = path.join(jobWorkDir(job.id), "output", "model.glb");
  await comfyDownload(picked, dest, signal);
  if (!fs.existsSync(dest)) throw new Error("GLB 下载失败");
  await updateJob(job.id, (current) => ({
    ...current,
    status: "succeeded",
    output: { files: ["model.glb"], seed, faces },
  }));
}

export async function runTts(job: Job, signal: AbortSignal) {
  const character = String(job.input.character ?? "");
  const lang = (job.input.lang === "JA" ? "JA" : "ZH") as Lang;
  const text = String(job.input.text ?? "").trim();
  const ref = path.join(voiceDir(character), "ref.wav");
  if (!text) throw new Error("文稿是空的");
  if (!fs.existsSync(ref)) throw new Error(`找不到参考音 ${ref}`);
  await ensureService("indextts-worker", { lang });
  await throwIfAborted(signal);
  const outDir = path.join(jobWorkDir(job.id), "output");
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, "speech.wav");
  appendLog(job.id, `念稿 ${character} ${lang}`);
  const res = await fetch("http://127.0.0.1:7861/speak", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ref, text, out, lang }),
    signal,
  });
  const body = await res.text();
  appendLog(job.id, body);
  if (!res.ok) throw new Error(body || "IndexTTS 合成失败");
  if (!fs.existsSync(out)) throw new Error("没有生成 wav");
  await updateJob(job.id, (current) => ({
    ...current,
    status: "succeeded",
    output: { files: ["speech.wav"], character, lang },
  }));
}

export async function runCharacterPrepare(job: Job, signal: AbortSignal) {
  await ensureExclusive();
  await throwIfAborted(signal);
  const character = String(job.input.character);
  const batchDir = String(job.input.batchDir);
  const sources = job.input.sources as string[];
  const rawDir = path.join(batchDir, "raw");
  const vocalDir = path.join(batchDir, "vocals");
  const insDir = path.join(batchDir, "instrumental");
  for (const dir of [rawDir, vocalDir, insDir, path.join(batchDir, "slices", "passed"), path.join(batchDir, "slices", "rejected_pitch")]) {
    fs.mkdirSync(dir, { recursive: true });
  }

  appendLog(job.id, `抽音轨 ${sources.length} 个文件`);
  for (const [index, source] of sources.entries()) {
    await throwIfAborted(signal);
    const base = `${String(index + 1).padStart(2, "0")}_${path.parse(source).name}.wav`;
    const dest = path.join(rawDir, base);
    await runLogged(
      job.id,
      ffmpegExe(),
      ["-y", "-i", source, "-vn", "-ac", "1", "-ar", "44100", dest],
      { env: childEnvFor("uvr") },
      signal,
    );
  }

  const model = String(job.input.uvr ?? "HP5_only_main_vocal");
  appendLog(job.id, `UVR ${model}`);
  await runLogged(
    job.id,
    PATHS.gptsovitsPython,
    [
      path.join(PATHS.pythonDir, "uvr_separate.py"),
      "--input-dir",
      rawDir,
      "--vocal-dir",
      vocalDir,
      "--ins-dir",
      insDir,
      "--model",
      model,
      "--root",
      localAiRoot(),
    ],
    { cwd: path.join(PATHS.gptsovits, "tools", "uvr5"), env: childEnvFor("uvr") },
    signal,
  );

  const manifestPath = path.join(batchDir, "manifest.json");
  const build = readBuild(character);
  const f0Lo = job.input.f0Lo == null || job.input.f0Lo === "" ? "" : String(job.input.f0Lo);
  const f0Hi = job.input.f0Hi == null || job.input.f0Hi === "" ? "" : String(job.input.f0Hi);
  appendLog(job.id, `切片 f0=${f0Lo || "不过滤"}-${f0Hi || "不过滤"}`);
  await runLogged(
    job.id,
    PATHS.rvcPython,
    [
      path.join(PATHS.pythonDir, "slice_vocals.py"),
      "--vocal-dir",
      vocalDir,
      "--out-dir",
      path.join(batchDir, "slices"),
      "--manifest",
      manifestPath,
      "--train-raw",
      path.join(voiceDir(character), "train_raw"),
      "--f0-lo",
      f0Lo,
      "--f0-hi",
      f0Hi,
      "--prefix",
      character,
    ],
    { cwd: PATHS.rvc, env: childEnvFor("rvc") },
    signal,
  );

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as SliceManifest;
  appendLog(
    job.id,
    `切片完成 通过 ${manifest.passed.length}，音高不符 ${manifest.rejectedPitch.length}，已有干声 ${manifest.existingSec.toFixed(1)} 秒`,
  );
  void build;
  await updateJob(job.id, (current) => ({
    ...current,
    status: "awaiting_review",
    phase: "review",
    output: { manifest },
  }));
}

export async function runAnimate(job: Job, signal: AbortSignal) {
  await throwIfAborted(signal);
  const specPath = String(job.input.specPath ?? "");
  const projectDir = String(job.input.projectDir ?? path.dirname(specPath));
  const project = String(job.input.project ?? path.basename(projectDir));
  const panelIds = Array.isArray(job.input.panels) ? job.input.panels.map(String) : [];
  if (!specPath || !panelIds.length) throw new Error("动画作业缺少分格");

  const seconds = num(job.input.seconds, 2.6);
  const fps = Math.max(1, Math.round(num(job.input.fps, 24)));
  const strength = num(job.input.strength, 30);
  const zoom = num(job.input.zoom, 1.055);
  const baseTransition = Math.max(0, num(job.input.transition, 0.5));
  const motion = normalizeMotion(job.input.motion ?? DEFAULT_ANIMATE.motion);
  const ease = normalizeEase(job.input.ease ?? DEFAULT_ANIMATE.ease);
  const dof = Math.max(0, Math.min(1, num(job.input.dof, DEFAULT_ANIMATE.dof)));
  const handheld = Math.max(0, Math.min(1, num(job.input.handheld, DEFAULT_ANIMATE.handheld)));
  const manualOverrides =
    job.input.panelOverrides && typeof job.input.panelOverrides === "object"
      ? (job.input.panelOverrides as Record<string, AnimatePanelOverride>)
      : {};
  /*
   * 演出设置（2026-11-23）：UI 与一键热点流程共用同一套 staging。
   * 手填的逐格参数优先；没开 staging 时行为和以前一模一样。
   */
  let overrides = manualOverrides;
  let transition = baseTransition;
  let stagedImageOverrides: Record<string, string> = {};
  let stagedPageStarts: boolean[] = [];
  let stagedFlipSeconds = 0;
  let stagedPageMode = false;
  if (job.input.staging && typeof job.input.staging === "object") {
    const { resolveStaging, mergeStaging } = await import("./comic/staging.ts");
    const staging = job.input.staging as {
      director?: boolean;
      expressions?: boolean;
      pageMode?: boolean;
      flipSeconds?: number;
    };
    const resolved = await resolveStaging({
      project,
      specPath,
      panelIds,
      director: staging.director,
      expressions: staging.expressions,
      pageMode: staging.pageMode,
      flipSeconds: staging.flipSeconds,
    });
    overrides = mergeStaging(resolved, manualOverrides);
    // 导演给了页内转场就以它为准（用户手填的 transition 只在没开 staging 时生效）
    transition = resolved.transition >= 0 ? resolved.transition : baseTransition;
    stagedImageOverrides = resolved.imageOverrides;
    stagedPageStarts = resolved.pageStarts;
    stagedFlipSeconds = resolved.flipSeconds;
    stagedPageMode = resolved.pageMode;
    for (const note of resolved.notes) appendLog(job.id, `[staging] ${note}`);
  }
  /*
   * 表情差分（2026-11-22 P3）：某格可以用另一张图（同 seed 出的表情变体）来拍。
   * 存在性在下面逐个校验，缺图就退回原图，不让整片失败。
   */
  /*
   * 换页翻页（2026-11-22）：pageStarts[i] 表示第 i 格是新一页的第一格。
   * 这一格的开头用「上一页滑出、本页滑入」做翻页；页内其余格硬切（concat 的 transition=0）。
   * 翻页时长直接算进这一格自己的 seconds，所以字幕/配音时间轴不变，不用改任何时间计算。
   */
  const pageStartsRaw = Array.isArray(job.input.pageStarts)
    ? job.input.pageStarts.map(Boolean)
    : stagedPageStarts;
  const flipSeconds = Math.max(0, num(job.input.flipSeconds, stagedFlipSeconds || 0));
  const imageOverrides =
    job.input.imageOverrides && typeof job.input.imageOverrides === "object"
      ? (job.input.imageOverrides as Record<string, string>)
      : stagedImageOverrides;
  const pageMode = typeof job.input.pageMode === "boolean" ? job.input.pageMode : stagedPageMode;
  const { spec: pageSpec } = loadSpec(specPath);
  const selectedIds = new Set(panelIds);
  const pageGroups = pageMode ? [...pageSpec.pages].sort((a, b) => a.page - b.page)
    .filter(page => page.panels.some(id => selectedIds.has(id)))
    .map(page => {
      const filename = `page_${String(page.page).padStart(2, "0")}.png`;
      const image = ["pages_video", "pages"].map(dir => path.join(path.dirname(specPath), dir, filename))
        .find(file => fs.existsSync(file));
      return { ...page, image };
    }) : [];
  const groupedIds = pageGroups.flatMap(page => page.panels);
  const canPlayPages = pageGroups.length > 0 && pageGroups.every(page => page.image)
    && groupedIds.length === panelIds.length && groupedIds.every((id, index) => id === panelIds[index]);
  if (canPlayPages) transition = 0;
  else if (pageMode) appendLog(job.id, "所选分格未组成完整的已拼漫画页，按分格播放");
  const audioCfg: AnimateAudioConfig = normalizeAudioConfig(
    (job.input.audio as AnimateAudioConfig | undefined) ?? DEFAULT_AUDIO,
  );
  const finish = normalizeAnimateFinish(job.input.finish as AnimateFinishConfig | undefined);
  const introOffset = finish?.intro?.enabled ? finish.intro.seconds : 0;
  const subtitleCfg: AnimateSubtitleConfig = normalizeSubtitleConfig(
    (job.input.subtitle as AnimateSubtitleConfig | undefined) ?? DEFAULT_SUBTITLE,
  );
  // 可选画布：{ width, height, band } —— 图铺满上部区域，底部留白给字幕
  const canvasInput = (job.input.canvas ?? null) as { width?: unknown; height?: unknown; band?: unknown } | null;
  const canvasW = Math.round(num(canvasInput?.width, 0));
  const canvasH = Math.round(num(canvasInput?.height, 0));
  const canvasBand = Math.round(num(canvasInput?.band, 0));

  const script = MOTION_SCRIPT();
  const modelDir = MOTION_MODEL();
  if (!fs.existsSync(script)) throw new Error(`找不到运镜脚本 ${script}`);
  if (!fs.existsSync(path.join(modelDir, "model.safetensors"))) {
    throw new Error(`找不到深度模型 ${modelDir}`);
  }

  const python = resolveMotionPython();
  const outDir = path.join(jobWorkDir(job.id, projectDir), "output");
  const clipsDir = path.join(outDir, "clips");
  const audioDir = path.join(outDir, "audio");
  const subDir = path.join(outDir, "subs");
  fs.mkdirSync(clipsDir, { recursive: true });

  appendLog(
    job.id,
    `有声动画 ${panelIds.length} 格 · ${fps}fps · 转场 ${transition}s · 运镜 ${motion}/${ease} · dof ${dof} · 抖 ${handheld} · 声音 ${audioCfg.mode}/${audioCfg.overflow} · 字幕 ${subtitleCfg.mode}`,
  );
  const clipFiles: string[] = [];
  const clipSeconds: number[] = [];

  for (const [index, id] of panelIds.entries()) {
    await throwIfAborted(signal);
    const altImage = imageOverrides[id];
    const source = altImage && fs.existsSync(altImage) ? altImage : panelFile(specPath, id);
    if (!fs.existsSync(source)) throw new Error(`找不到分格图 ${id}.png`);
    const params = panelParams(id, { seconds, strength, zoom, motion, ease, dof, handheld }, overrides);
    // 换页翻页：这一格是新一页的第一格 → 开头多出 flipSeconds 的滑页动画
    const needsFlip = flipSeconds > 0 && index > 0 && pageStartsRaw[index] === true;
    const flipFrom = needsFlip ? (imageOverrides[panelIds[index - 1]] ?? panelFile(specPath, panelIds[index - 1])) : null;
    const thisSeconds = params.seconds + (needsFlip ? flipSeconds : 0);
    const clipName = `${id}.mp4`;
    const clipPath = path.join(clipsDir, clipName);
    appendLog(
      job.id,
      `第 ${index + 1}/${panelIds.length} 格 ${id}（${thisSeconds}s${needsFlip ? ' 含翻页' : ''} · ${params.motion}/${params.ease} · strength=${params.strength}）`,
    );
    await runLogged(
      job.id,
      python,
      [
        script,
        source,
        clipPath,
        "--seconds",
        String(thisSeconds),
        "--fps",
        String(fps),
        "--strength",
        String(params.strength),
        "--zoom",
        String(params.zoom),
        "--motion",
        params.motion,
        "--ease",
        params.ease,
        "--dof",
        String(params.dof),
        "--handheld",
        String(params.handheld),
        "--seed",
        String(Math.abs(hashCode(id)) % 1_000_000),
        "--model-dir",
        modelDir,
        // 画布（2026-11-19）：给了就按「图在上、底部留白字幕带」输出，
        // 字幕随后烧进那条白带，不再压在人脸上。
        ...(canvasW && canvasH ? ["--canvas", `${canvasW}x${canvasH}`, "--band", String(canvasBand)] : []),
        ...(flipFrom ? ["--flip-from", flipFrom, "--flip-seconds", String(flipSeconds)] : []),
      ],
      { cwd: path.dirname(script), env: motionEnv() },
      signal,
    );
    if (!fs.existsSync(clipPath)) throw new Error(`${id} 没有生成片段`);
    clipFiles.push(clipPath);
    clipSeconds.push(thisSeconds);
  }

  await throwIfAborted(signal);
  appendLog(job.id, `准备音轨（${audioCfg.mode}）`);
  const prepared = await preparePanelAudios({
    project,
    run: typeof job.input.run === "string" ? job.input.run : null,
    panelIds,
    videoSeconds: clipSeconds,
    videoClips: clipFiles,
    audio: audioCfg,
    workDir: audioDir,
    log: (msg) => appendLog(job.id, msg),
  });

  await throwIfAborted(signal);
  const silentName = audioCfg.mode === "none" ? "animate.mp4" : "animate.silent.mp4";
  const silentPath = path.join(outDir, silentName);

  /*
   * 页模式（2026-11-22，用户要求）：视频按「页」播，而不是把一页的上/下半当成两个镜头。
   * 做法：每页用 pages/page_XX.png 生成一个片段（时长 = 该页各格时长之和），
   * 页界翻页、页内镜头在整页上推拉；音轨与字幕仍用逐格的时间轴 ——
   * 因为页 = 连续几格，总时间轴完全一致，字幕绝对时间不用改。
   */
  let videoClips = prepared.videos;
  let videoDurations = prepared.durations;
  if (canPlayPages) {
    try {
      const secondsOf = new Map(panelIds.map((id, index) => [id, prepared.durations[index] ?? seconds]));
      const groups = pageGroups.map(page => ({
        page: page.page,
        image: page.image!,
        seconds: page.panels.reduce((sum, id) => sum + (secondsOf.get(id) ?? 0), 0),
      }));
      if (groups.length >= 1) {
        const pageDir = path.join(clipsDir, "pages");
        fs.mkdirSync(pageDir, { recursive: true });
        const pageClips: string[] = [];
        const pageDurs: number[] = [];
        for (const [index, group] of groups.entries()) {
          const clipPath = path.join(pageDir, `page_${String(group.page).padStart(2, "0")}.mp4`);
          const prev = index > 0 ? groups[index - 1].image : null;
          appendLog(job.id, `页模式 第${group.page}页 ${group.seconds}s${prev ? "（翻页）" : ""}`);
          await runLogged(
            job.id,
            python,
            [
              script,
              group.image,
              clipPath,
              "--seconds",
              String(group.seconds),
              "--fps",
              String(fps),
              "--strength",
              "22",
              "--zoom",
              "1.05",
              "--motion",
              "push",
              "--ease",
              "smooth",
              "--dof",
              "0.25",
              "--handheld",
              "0.05",
              "--seed",
              String(Math.abs(hashCode(`page-${group.page}`)) % 1_000_000),
              "--model-dir",
              modelDir,
              ...(canvasW && canvasH ? ["--canvas", `${canvasW}x${canvasH}`, "--band", String(canvasBand)] : []),
              ...(prev && flipSeconds > 0 ? ["--flip-from", prev, "--flip-seconds", String(flipSeconds)] : []),
            ],
            { cwd: path.dirname(script), env: motionEnv() },
            signal,
          );
          if (!fs.existsSync(clipPath)) throw new Error(`第${group.page}页没有生成片段`);
          pageClips.push(clipPath);
          pageDurs.push(group.seconds);
        }
        videoClips = pageClips;
        videoDurations = pageDurs;
        appendLog(job.id, `页模式：${pageClips.length} 页替代 ${prepared.videos.length} 格画面`);
      } else {
        appendLog(job.id, "WARN: 页图不全，退回按格播放");
      }
    } catch (pageErr) {
      await throwIfAborted(signal);
      appendLog(job.id, `WARN: 页模式失败，退回按格播放：${pageErr instanceof Error ? pageErr.message : String(pageErr)}`);
    }
  }

  appendLog(job.id, `拼接画面 ${videoClips.length} 段`);
  await concatClips(job.id, videoClips, videoDurations, transition, silentPath, signal);

  const muxedPath = path.join(outDir, subtitleCfg.mode === "dub" ? "animate.nosub.mp4" : "animate.mp4");
  if (audioCfg.mode === "none") {
    if (silentPath !== muxedPath) fs.copyFileSync(silentPath, muxedPath);
  } else {
    appendLog(job.id, "合入 AAC 音轨");
    await muxAnimateAudio({
      silentVideo: silentPath,
      plans: prepared.plans,
      transition,
      outPath: muxedPath,
      workDir: audioDir,
    });
  }

  await throwIfAborted(signal);
  const bookName = "animate.mp4";
  const bookPath = path.join(outDir, bookName);
  let subtitleMeta: { burned: number; skipped: number; cues: { start: number; end: number; text: string }[] } = {
    burned: 0,
    skipped: 0,
    cues: [],
  };
  // 无论烧不烧，都把「绝对时间轴的字幕条」落盘：
  // 外面拿它做「下方白底条」这类再排版，不必猜时间。
  try {
    const cues = absoluteSubtitleCues(prepared.plans, prepared.durations, transition);
    fs.mkdirSync(subDir, { recursive: true });
    fs.writeFileSync(
      path.join(subDir, "cues.json"),
      JSON.stringify(
        cues.map((cue) => ({
          start: Number((cue.absStart + introOffset).toFixed(3)),
          end: Number((cue.absEnd + introOffset).toFixed(3)),
          speaker: cue.speakerName ?? "",
          zh: cue.zh ?? "",
          text: cue.text ?? "",
        })),
        null,
        1,
      ),
      "utf-8",
    );
    appendLog(job.id, `字幕时间轴已存（${cues.length} 条）`);
  } catch (err) {
    appendLog(job.id, `字幕时间轴没写成：${err instanceof Error ? err.message : err}`);
  }

  if (subtitleCfg.mode === "dub") {
    appendLog(job.id, "烧录字幕（有声漫画同款排版）");
    const result = await burnAnimateSubtitles({
      projectSpecPath: specPath,
      videoPath: muxedPath,
      outPath: bookPath,
      plans: prepared.plans,
      durations: prepared.durations,
      transition,
      subtitle: subtitleCfg,
      workDir: subDir,
      log: (msg) => appendLog(job.id, msg),
    });
    subtitleMeta = {
      burned: result.burned.length,
      skipped: result.skipped,
      cues: result.burned.map((c) => ({ start: c.absStart + introOffset, end: c.absEnd + introOffset, text: c.text })),
    };
    // 验收抽帧：取两条有字幕的中点
    const framesDir = path.join(outDir, "frames");
    fs.mkdirSync(framesDir, { recursive: true });
    const picks = result.burned.slice(0, 2);
    for (const [i, cue] of picks.entries()) {
      const at = (cue.absStart + cue.absEnd) / 2;
      const dest = path.join(framesDir, `sub_${i + 1}.png`);
      try {
        await extractFrame(bookPath, at, dest);
        appendLog(job.id, `抽帧 ${path.basename(dest)} @ ${at.toFixed(2)}s`);
      } catch (err) {
        appendLog(job.id, `抽帧失败：${err instanceof Error ? err.message : err}`);
      }
    }
  } else if (muxedPath !== bookPath) {
    fs.copyFileSync(muxedPath, bookPath);
  }

  const interpCfg: AnimateInterpConfig = normalizeInterpConfig(
    (job.input.interp as AnimateInterpConfig | undefined) ?? DEFAULT_INTERP,
  );
  let interpMeta: { mode: string; fps: number; applied: boolean } = {
    mode: interpCfg.mode,
    fps: interpCfg.fps,
    applied: false,
  };
  if (interpCfg.mode !== "none") {
    await throwIfAborted(signal);
    appendLog(job.id, `补帧：${interpCfg.mode} → ${interpCfg.fps}fps（这一步最慢，别急）`);
    const interpPath = path.join(outDir, "animate.interp.mp4");
    const res = await interpVideo(bookPath, interpPath, interpCfg.mode, interpCfg.fps, (msg) => appendLog(job.id, msg));
    if (res.ok && fs.existsSync(interpPath)) {
      fs.copyFileSync(interpPath, bookPath);
      interpMeta = { ...interpMeta, applied: true };
      appendLog(job.id, `补帧完成：${interpCfg.fps}fps`);
    } else {
      appendLog(job.id, "补帧没成，先用未补帧的版本");
    }
  }

  const projectOut = path.join(projectDir, "animate");

  let totalSec =
    prepared.durations.reduce((a, b) => a + b, 0) - Math.max(0, prepared.videos.length - 1) * transition;

  const bgmCfg: BgmConfig = normalizeBgm((job.input.bgm as BgmConfig | undefined) ?? DEFAULT_BGM);
  let bgmMeta: { mode: string; file: string; applied: boolean; volume: number } = {
    mode: bgmCfg.mode,
    file: bgmCfg.file,
    applied: false,
    volume: bgmCfg.volume,
  };
  if (bgmCfg.mode === "file") {
    await throwIfAborted(signal);
    const bgmPath = path.join(outDir, "animate.bgm.mp4");
    const res = await mixBgm({
      video: bookPath,
      out: bgmPath,
      config: bgmCfg,
      durationSeconds: totalSec,
      workDir: path.join(outDir, "bgm"),
      projectDir,
      log: (msg) => appendLog(job.id, msg),
    });
    if (res.applied && fs.existsSync(bgmPath)) {
      fs.copyFileSync(bgmPath, bookPath);
      bgmMeta = { ...bgmMeta, applied: true };
    }
  }

  if (finish && (finish.intro?.enabled || finish.outro?.enabled || finish.words?.on || finish.sfx)) {
    await throwIfAborted(signal);
    const finalPath = path.join(outDir, "animate.finished.mp4");
    const byId = new Map(pageSpec.panels.map(panel => [panel.id, panel.scene ?? ""]));
    const firstPanels = new Set(pageSpec.pages.map(page => page.panels.find(id => selectedIds.has(id))));
    totalSec += await finishAnimateVideo({
      mainVideo: bookPath,
      outVideo: finalPath,
      workDir: path.join(outDir, "finish"),
      title: pageSpec.title || project,
      config: finish,
      durations: prepared.durations,
      scenes: panelIds.map(id => byId.get(id) ?? ""),
      pageStarts: panelIds.map(id => firstPanels.has(id)),
      transition,
      log: message => appendLog(job.id, message),
    });
    await throwIfAborted(signal);
    fs.copyFileSync(finalPath, bookPath);
  }

  fs.mkdirSync(projectOut, { recursive: true });
  fs.copyFileSync(bookPath, path.join(projectOut, bookName));

  const runId = job.input.run == null || job.input.run === "" ? null : String(job.input.run);
  try {
    saveAnimateConfig(project, {
      seconds,
      fps,
      strength,
      zoom,
      transition,
      motion,
      ease,
      dof,
      handheld,
      audio: audioCfg,
      subtitle: subtitleCfg,
      interp: interpCfg,
      bgm: bgmCfg,
      ...(canvasW && canvasH ? { canvas: { width: canvasW, height: canvasH, band: canvasBand } } : {}),
    }, runId);
    appendLog(job.id, "动画参数已写入 animate.json");
  } catch (err) {
    appendLog(job.id, `动画参数落盘失败：${err instanceof Error ? err.message : err}`);
  }

  const frameFiles = fs.existsSync(path.join(outDir, "frames"))
    ? fs
        .readdirSync(path.join(outDir, "frames"))
        .filter((name) => name.endsWith(".png"))
        .map((name) => `frames/${name}`)
    : [];
  const files = [bookName, ...panelIds.map((id) => `clips/${id}.mp4`), ...frameFiles];
  await updateJob(job.id, (current) => ({
    ...current,
    status: "succeeded",
    output: {
      files,
      dir: outDir,
      projectDir: projectOut,
      panels: panelIds,
      seconds: totalSec,
      fps,
      transition,
      motion,
      ease,
      dof,
      handheld,
      audio: {
        mode: audioCfg.mode,
        overflow: audioCfg.overflow,
        gapSeconds: audioCfg.gapSeconds,
        panels: prepared.plans.map((plan) => ({
          id: plan.panelId,
          speechSeconds: plan.speechSeconds,
          videoSeconds: plan.videoSeconds,
          hasSpeech: plan.hasSpeech,
          trimmed: plan.trimmed,
          extended: plan.extended,
          sped: plan.sped,
          notes: plan.notes,
        })),
      },
      subtitle: {
        mode: subtitleCfg.mode,
        showSpeaker: subtitleCfg.showSpeaker,
        ...subtitleMeta,
      },
      interp: interpMeta,
      bgm: bgmMeta,
    },
  }));
}

async function concatClips(
  jobId: string,
  clips: string[],
  durations: number[],
  transition: number,
  outPath: string,
  signal: AbortSignal,
) {
  if (clips.length === 1) {
    fs.copyFileSync(clips[0], outPath);
    return;
  }

  if (transition <= 0) {
    const listFile = `${outPath}.concat.txt`;
    const lines = clips.map((file) => `file '${file.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`);
    fs.writeFileSync(listFile, `${lines.join("\n")}\n`, "utf8");
    await runLogged(
      jobId,
      ffmpegExe(),
      ["-y", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", outPath],
      { env: motionEnv() },
      signal,
    );
    return;
  }

  // 每段时长必须大于转场，否则 xfade offset 非法
  for (const [i, dur] of durations.entries()) {
    if (dur <= transition) {
      throw new Error(`第 ${i + 1} 格时长 ${dur}s 必须大于转场 ${transition}s`);
    }
  }

  const inputs = clips.flatMap((file) => ["-i", file]);
  const filters: string[] = [];
  let lastLabel = "0";
  let timeline = durations[0];
  for (let i = 1; i < clips.length; i++) {
    const offset = timeline - transition;
    const outLabel = i === clips.length - 1 ? "v" : `a${i}`;
    const left = i === 1 ? "[0]" : `[${lastLabel}]`;
    filters.push(`${left}[${i}]xfade=transition=fade:duration=${transition}:offset=${offset}[${outLabel}]`);
    lastLabel = outLabel;
    timeline = timeline + durations[i] - transition;
  }

  await runLogged(
    jobId,
    ffmpegExe(),
    [
      "-y",
      ...inputs,
      "-filter_complex",
      filters.join(";"),
      "-map",
      "[v]",
      "-c:v",
      "libx264",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      outPath,
    ],
    { env: motionEnv() },
    signal,
  );
}

export async function runCharacterTrain(job: Job, signal: AbortSignal) {
  await ensureExclusive();
  await throwIfAborted(signal);
  const character = String(job.input.character);
  const dataset = path.join(voiceDir(character), "train_raw");
  appendLog(job.id, `开始训练 ${character}`);
  await runLogged(
    job.id,
    "powershell.exe",
    [
      "-NoProfile",
      "-ExecutionPolicy",
      "Bypass",
      "-File",
      path.join(PATHS.pythonDir, "train_character.ps1"),
      "-Name",
      character,
      "-Dataset",
      dataset,
      "-LocalRoot",
      localAiRoot(),
    ],
    { cwd: PATHS.rvc, env: childEnvFor("rvc") },
    signal,
  );
  const weight = path.join(PATHS.rvcWeights, `${character}.pth`);
  const index = path.join(PATHS.rvcIndexes, `${character}.index`);
  if (!fs.existsSync(weight)) throw new Error("训练结束但没有找到 pth");
  await updateJob(job.id, (current) => ({
    ...current,
    status: "succeeded",
    phase: "train",
    output: {
      ...(current.output ?? {}),
      weight,
      index: fs.existsSync(index) ? index : null,
    },
  }));
}
