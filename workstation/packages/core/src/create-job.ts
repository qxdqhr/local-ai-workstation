import fs from "fs";
import path from "path";
import {
  loadAnimateConfig,
  type AnimateConfig,
  normalizeAnimateConfig,
  normalizeAudioConfig,
  normalizeInterpConfig,
  normalizeSubtitleConfig,
  type AnimateAudioConfig,
  type AnimateEase,
  type AnimateMotion,
  type AnimatePanelOverride,
  type AnimateSubtitleConfig,
} from "./comic/animate.ts";
import type { AnimateInterpConfig } from "./comic/animate-interp.ts";
import { normalizeBgm, type BgmConfig } from "./comic/bgm.ts";
import { panelFile } from "./comic/paths.ts";
import { loadSpec } from "./comic/spec.ts";
import { resolveView } from "./comic/views.ts";
import { boot } from "./queue.ts";
import { jobWorkDir } from "./paths.ts";
import { newJobId, writeJob } from "./store.ts";
import type { Job, Lang } from "./types.ts";
import { assertCharacterName, ensureCharacterDir, voiceDir } from "./voices.ts";

function clean(text: string) {
  return text.replace(/\0/g, "").trim();
}

export async function createJob(request: Request): Promise<Job> {
  const type = request.headers.get("content-type") ?? "";
  const job = type.includes("multipart/form-data")
    ? await createFromForm(await request.formData())
    : createFromJson((await request.json()) as Record<string, unknown>);
  // 校验失败不能 boot：setInterval 会挂住冒烟进程，也会捞起已经排队的作业。
  boot();
  return job;
}

function createFromJson(body: Record<string, unknown>): Job {
  const kind = String(body.type ?? "");
  if (kind === "image") return createImage(body);
  if (kind === "tts") return createTts(body);
  if (kind === "model") return createModelFromPath(body);
  if (kind === "animate") return createAnimate(body);
  if (kind === "character") {
    const listed = Array.isArray(body.sources) ? body.sources : Array.isArray(body.paths) ? body.paths : [];
    return createCharacter(body, listed.map((item) => String(item)));
  }
  throw new Error("未知作业类型");
}

export function startAnimateJob(body: Record<string, unknown>): Job {
  const job = createAnimate(body);
  boot();
  return job;
}

function createAnimate(body: Record<string, unknown>): Job {
  const project = String(body.project ?? "").trim();
  if (!project) throw new Error("需要 project");
  const run = body.run == null || body.run === "" ? null : String(body.run);
  const view = resolveView(project, run);
  const stored = loadAnimateConfig(project, run);
  const audioPatch: Partial<AnimateAudioConfig> = { ...stored.audio };
  if (typeof body.audio === "string") audioPatch.mode = body.audio as AnimateAudioConfig["mode"];
  else if (body.audio && typeof body.audio === "object") Object.assign(audioPatch, body.audio);
  if (body.gap !== undefined) audioPatch.gapSeconds = Number(body.gap);
  if (body.gapSeconds !== undefined) audioPatch.gapSeconds = Number(body.gapSeconds);
  if (body.overflow !== undefined) audioPatch.overflow = body.overflow as AnimateAudioConfig["overflow"];
  if (body.audioOverflow !== undefined) audioPatch.overflow = body.audioOverflow as AnimateAudioConfig["overflow"];

  const subtitlePatch: Partial<AnimateSubtitleConfig> = { ...stored.subtitle };
  if (typeof body.subtitle === "string") subtitlePatch.mode = body.subtitle as AnimateSubtitleConfig["mode"];
  else if (body.subtitle && typeof body.subtitle === "object") Object.assign(subtitlePatch, body.subtitle);
  if (body.showSpeaker !== undefined) subtitlePatch.showSpeaker = Boolean(body.showSpeaker);

  const interpPatch: Partial<AnimateInterpConfig> = { ...stored.interp };
  if (typeof body.interp === "string") interpPatch.mode = body.interp as AnimateInterpConfig["mode"];
  else if (body.interp && typeof body.interp === "object") Object.assign(interpPatch, body.interp);
  if (body.interpFps !== undefined) interpPatch.fps = Number(body.interpFps);

  const bgmPatch: Partial<BgmConfig> = { ...stored.bgm };
  if (typeof body.bgm === "string") bgmPatch.mode = body.bgm === "none" ? "none" : "file";
  else if (body.bgm && typeof body.bgm === "object") Object.assign(bgmPatch, body.bgm);
  if (body.bgmFile !== undefined) bgmPatch.file = String(body.bgmFile);
  if (body.bgmVolume !== undefined) bgmPatch.volume = Number(body.bgmVolume);

  const merged = normalizeAnimateConfig({
    ...stored,
    seconds: Number(body.seconds ?? stored.seconds),
    fps: Number(body.fps ?? stored.fps),
    strength: Number(body.strength ?? stored.strength),
    zoom: Number(body.zoom ?? stored.zoom),
    transition: Number(body.transition ?? stored.transition),
    motion: (body.motion !== undefined ? body.motion : stored.motion) as AnimateMotion,
    ease: (body.ease !== undefined ? body.ease : stored.ease) as AnimateEase,
    dof: Number(body.dof ?? stored.dof),
    handheld: Number(body.handheld ?? stored.handheld),
    audio: normalizeAudioConfig(audioPatch),
    subtitle: normalizeSubtitleConfig(subtitlePatch),
    interp: normalizeInterpConfig(interpPatch),
    bgm: normalizeBgm(bgmPatch),
    finish: (body.finish ?? stored.finish) as AnimateConfig["finish"],
  });

  const { spec } = loadSpec(view.specPath);
  const allIds = spec.panels.map((panel) => panel.id);
  const requested = Array.isArray(body.panels)
    ? body.panels.map((item) => String(item).trim()).filter(Boolean)
    : [];
  const pageOrder = [...spec.pages].sort((a, b) => a.page - b.page).flatMap(page => page.panels);
  const order = [...new Set([...pageOrder, ...allIds])];
  const selected = requested.length ? new Set(requested) : new Set(allIds);
  for (const id of selected) if (!allIds.includes(id)) throw new Error(`未知分格 ${id}`);
  const panelIds = order.filter(id => selected.has(id));
  if (!panelIds.length) throw new Error("这部漫画没有分格");
  for (const id of panelIds) {
    const file = panelFile(view.specPath, id);
    if (!fs.existsSync(file)) throw new Error(`找不到分格图 ${id}.png`);
  }

  const overrides: Record<string, AnimatePanelOverride> = { ...stored.panels };
  if (body.panelOverrides && typeof body.panelOverrides === "object" && !Array.isArray(body.panelOverrides)) {
    for (const [id, raw] of Object.entries(body.panelOverrides as Record<string, AnimatePanelOverride>)) {
      if (!raw || typeof raw !== "object") continue;
      overrides[id] = { ...(overrides[id] ?? {}), ...raw };
    }
  }

  const job = base("animate", `动画 ${view.label}`, {
    project: view.project,
    run: view.run,
    specPath: view.specPath,
    projectDir: view.dir,
    panels: panelIds,
    seconds: merged.seconds,
    fps: merged.fps,
    strength: merged.strength,
    zoom: merged.zoom,
    transition: merged.transition,
    motion: merged.motion,
    ease: merged.ease,
    dof: merged.dof,
    handheld: merged.handheld,
    panelOverrides: overrides,
    // 表情差分：格 id → 替代图（P3）
    ...(body.imageOverrides && typeof body.imageOverrides === "object" ? { imageOverrides: body.imageOverrides } : {}),
    // 换页翻页：哪些格是新一页的第一格 + 翻页时长
    ...(Array.isArray(body.pageStarts) ? { pageStarts: body.pageStarts.map(Boolean) } : {}),
    // 页模式（2026-11-22）：视频按整页播，而不是一页拆成两个镜头
    ...(body.pageMode !== undefined ? { pageMode: Boolean(body.pageMode) } : {}),
    /*
     * 演出层（2026-11-23）：UI 与一键热点流程共用一套 staging。
     * 传了 staging 就由 core 统一算镜头表 / 表情差分 / 页起始，UI 只要给开关。
     */
    ...(body.staging && typeof body.staging === "object" ? { staging: body.staging } : {}),
    ...(body.flipSeconds !== undefined ? { flipSeconds: Number(body.flipSeconds) } : {}),
    audio: merged.audio,
    subtitle: merged.subtitle,
    interp: merged.interp,
    bgm: merged.bgm,
    finish: merged.finish,
    // 可选画布：{ width, height, band }（热点有声片用它把字幕放到白带里）
    canvas: body.canvas === null ? undefined : (body.canvas && typeof body.canvas === "object" ? body.canvas : stored.canvas),
  });
  writeJob(job);
  return job;
}

function createModelFromPath(body: Record<string, unknown>): Job {
  const image = String(body.image ?? body.imagePath ?? "");
  if (!image || !path.isAbsolute(image) || !fs.existsSync(image) || !fs.statSync(image).isFile()) {
    throw new Error("找不到图片");
  }
  const faces = Number(body.faces ?? 16000);
  if (!Number.isFinite(faces) || faces < 500 || faces > 20000) throw new Error("面数需在 500 到 20000 之间");
  const id = newJobId();
  const inputDir = path.join(jobWorkDir(id), "input");
  fs.mkdirSync(inputDir, { recursive: true });
  const name = path.basename(image).replace(/[\\/:*?"<>|]/g, "_") || "input.png";
  const dest = path.join(inputDir, name);
  fs.copyFileSync(image, dest);
  const job = base(
    "model",
    "建模",
    {
      imagePath: dest,
      seed: body.seed == null ? "" : String(body.seed),
      faces,
    },
    id,
  );
  writeJob(job);
  return job;
}

async function createFromForm(form: FormData) {
  const kind = String(form.get("type") ?? "");
  if (kind === "model") return createModel(form);
  if (kind === "image") return createImageForm(form);
  if (kind === "character") {
    const files = form.getAll("files").filter((item): item is File => item instanceof File && item.size > 0);
    const saved: string[] = [];
    const id = newJobId();
    const inputDir = path.join(jobWorkDir(id), "input");
    fs.mkdirSync(inputDir, { recursive: true });
    for (const file of files) {
      const name = path.basename(file.name).replace(/[\\/:*?"<>|]/g, "_");
      const dest = path.join(inputDir, name);
      fs.writeFileSync(dest, Buffer.from(await file.arrayBuffer()));
      saved.push(dest);
    }
    const paths = String(form.get("paths") ?? "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    return createCharacter(
      {
        character: form.get("character"),
        uvr: form.get("uvr"),
        f0Lo: form.get("f0Lo"),
        f0Hi: form.get("f0Hi"),
      },
      [...saved, ...paths],
      id,
    );
  }
  throw new Error("未知上传作业");
}

const IMAGE_MODES = new Set(["t2i", "img2img", "inpaint", "edit"]);

/** 生成方式与参考图/遮罩的统一校验：两条流程（单次生成、漫画分镜）共用同一套规则。 */
function readImageMode(body: Record<string, unknown>, label = "") {
  const raw = String(body.mode ?? "t2i").trim() || "t2i";
  if (!IMAGE_MODES.has(raw)) throw new Error(`不认识的生成方式「${raw}」，可选：t2i / img2img / inpaint / edit`);
  const mode = raw as "t2i" | "img2img" | "inpaint" | "edit";
  const denoise =
    body.denoise == null || body.denoise === "" ? undefined : Math.min(1, Math.max(0, Number(body.denoise)));
  const reference = String(body.reference ?? "").trim();
  const mask = String(body.mask ?? "").trim();
  if (mode !== "t2i" && !reference) throw new Error(`${label}${mode} 需要参考图，但没有给 reference`);
  if (mode === "inpaint" && !mask) throw new Error(`${label}inpaint 需要遮罩图，但没有给 mask`);
  return { mode, denoise, reference, mask };
}

function readRandomLoraSources(body: Record<string, unknown>) {
  const raw = body.randomLoraSources;
  if (!Array.isArray(raw)) return undefined;
  const out: { name: string; kind: string; strength_model: number; strength_clip: number; strengthSource?: 'policy' | 'hint' }[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const row = item as Record<string, unknown>;
    if (typeof row.name !== 'string' || !row.name) continue;
    if (typeof row.kind !== 'string' || !row.kind) continue;
    if (!Number.isFinite(row.strength_model) || !Number.isFinite(row.strength_clip)) continue;
    const strengthSource = row.strengthSource === 'policy' || row.strengthSource === 'hint' ? row.strengthSource : undefined;
    out.push({
      name: row.name,
      kind: row.kind,
      strength_model: Number(row.strength_model),
      strength_clip: Number(row.strength_clip),
      ...(strengthSource ? { strengthSource } : {}),
    });
  }
  return out.length ? out : undefined;
}

function readRandomPromptSources(body: Record<string, unknown>) {
  const raw = body.randomPromptSources;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const out: Record<string, { id: string; revision: number; name: string }> = {};
  for (const key of ["character", "plot", "work"] as const) {
    const item = (raw as Record<string, unknown>)[key];
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const row = item as Record<string, unknown>;
    if (typeof row.id !== "string" || !row.id) continue;
    if (!Number.isInteger(row.revision) || Number(row.revision) < 1) continue;
    if (typeof row.name !== "string") continue;
    out[key] = { id: row.id, revision: Number(row.revision), name: row.name };
  }
  return Object.keys(out).length ? out : undefined;
}

function createImage(body: Record<string, unknown>, id?: string) {
  const positive = clean(String(body.positive ?? ""));
  if (!positive) throw new Error("请填写正向提示词");
  const width = Number(body.width ?? 896);
  const height = Number(body.height ?? 1152);
  if (width < 256 || width > 2048 || height < 256 || height > 2048) throw new Error("宽高需在 256 到 2048 之间");
  const gen = readImageMode(body);
  const randomPromptSources = readRandomPromptSources(body);
  const randomLoraSources = readRandomLoraSources(body);
  const job = base(
    "image",
    positive.slice(0, 32) || "文生图",
    {
      modelVersion: String(body.modelVersion ?? ""),
      loras: readJobLoras(body.loras),
      positive,
      negative: clean(String(body.negative ?? "")),
      seed: body.seed === "" || body.seed == null ? "" : Number(body.seed),
      width,
      height,
      mode: gen.mode,
      denoise: gen.denoise,
      reference: gen.reference,
      mask: gen.mask,
      ...(randomPromptSources ? { randomPromptSources } : {}),
      ...(randomLoraSources ? { randomLoraSources } : {}),
      ...(body.scheduled === true ? { scheduled: true } : {}),
    },
    id,
  );
  writeJob(job);
  return job;
}

/** 写入文生图作业记录，不启动队列调度器（供测试与纯落盘场景）。 */
export function createImageJob(body: Record<string, unknown>): Job {
  return createImage(body);
}

/** 程序内提交文生图作业（定时模块等），与 HTTP POST /jobs 字段一致。 */
export function enqueueImageJob(body: Record<string, unknown>): Job {
  const job = createImageJob(body);
  boot();
  return job;
}

/**
 * 单次生成的带图上传版：参考图与遮罩以文件形式进来，落盘到作业的 input/。
 *
 * 为什么不走 JSON：参考图在本机任意路径，前端拿不到路径也读不到字节，
 * 只能 multipart 上传。落盘之后 runner 再按路径把它送进 ComfyUI 的 input/。
 */
async function createImageForm(form: FormData) {
  const id = newJobId();
  const inputDir = path.join(jobWorkDir(id), "input");
  fs.mkdirSync(inputDir, { recursive: true });
  const save = async (field: string, fallback: string) => {
    const file = form.get(field);
    if (!(file instanceof File) || file.size <= 0) return "";
    const name = path.basename(file.name).replace(/[\\/:*?"<>|]/g, "_") || fallback;
    const dest = path.join(inputDir, `${field}-${name}`);
    fs.writeFileSync(dest, Buffer.from(await file.arrayBuffer()));
    return dest;
  };
  const reference = await save("reference", "reference.png");
  const mask = await save("mask", "mask.png");
  const rawSources = form.get("randomPromptSources");
  let randomPromptSources: unknown;
  if (typeof rawSources === "string" && rawSources.trim()) {
    try {
      randomPromptSources = JSON.parse(rawSources);
    } catch {
      randomPromptSources = undefined;
    }
  }
  const rawLoraSources = form.get("randomLoraSources");
  let randomLoraSources: unknown;
  if (typeof rawLoraSources === "string" && rawLoraSources.trim()) {
    try {
      randomLoraSources = JSON.parse(rawLoraSources);
    } catch {
      randomLoraSources = undefined;
    }
  }
  return createImage(
    {
      modelVersion: form.get("modelVersion"),
      loras: JSON.parse(String(form.get("loras") ?? "[]")),
      positive: form.get("positive"),
      negative: form.get("negative"),
      seed: form.get("seed"),
      width: form.get("width"),
      height: form.get("height"),
      mode: form.get("mode"),
      denoise: form.get("denoise"),
      reference,
      mask,
      ...(randomPromptSources ? { randomPromptSources } : {}),
      ...(randomLoraSources ? { randomLoraSources } : {}),
    },
    id,
  );
}

async function createModel(form: FormData) {
  const file = form.get("image");
  if (!(file instanceof File) || file.size <= 0) throw new Error("请上传图片");
  const id = newJobId();
  const inputDir = path.join(jobWorkDir(id), "input");
  fs.mkdirSync(inputDir, { recursive: true });
  const name = path.basename(file.name).replace(/[\\/:*?"<>|]/g, "_") || "input.png";
  const dest = path.join(inputDir, name);
  fs.writeFileSync(dest, Buffer.from(await file.arrayBuffer()));
  const faces = Number(form.get("faces") ?? 16000);
  if (faces < 500 || faces > 20000) throw new Error("面数需在 500 到 20000 之间");
  const job = base(
    "model",
    "建模",
    {
      imagePath: dest,
      seed: String(form.get("seed") ?? ""),
      faces,
    },
    id,
  );
  writeJob(job);
  return job;
}

function createTts(body: Record<string, unknown>) {
  const character = String(body.character ?? "");
  assertCharacterName(character);
  const text = clean(String(body.text ?? ""));
  if (!text) throw new Error("请填写文稿");
  const ref = path.join(voiceDir(character), "ref.wav");
  if (!fs.existsSync(ref)) throw new Error("这个角色还没有 ref.wav");
  const lang: Lang = body.lang === "JA" ? "JA" : "ZH";
  const job = base("tts", `念稿 ${character}`, { character, text, lang });
  writeJob(job);
  return job;
}

function createCharacter(body: Record<string, unknown>, sources: string[], presetId?: string) {
  const character = String(body.character ?? "").trim();
  assertCharacterName(character);
  const existing = sources.filter((item) => {
    if (!fs.existsSync(item) || !fs.statSync(item).isFile()) throw new Error(`找不到文件: ${item}`);
    return true;
  });
  if (!existing.length) throw new Error("请提供至少一段视频或音频");
  const uvr = body.uvr === "HP2_all_vocals" ? "HP2_all_vocals" : "HP5_only_main_vocal";
  const f0Lo = body.f0Lo === "" || body.f0Lo == null ? null : Number(body.f0Lo);
  const f0Hi = body.f0Hi === "" || body.f0Hi == null ? null : Number(body.f0Hi);
  if ((f0Lo == null) !== (f0Hi == null) || (f0Lo != null && !Number.isFinite(f0Lo)) || (f0Hi != null && !Number.isFinite(f0Hi))) {
    throw new Error("音高上下限需要同时填写，或同时留空");
  }
  const id = presetId ?? newJobId();
  const batchDir = path.join(voiceDir(character), "_work", id);
  ensureCharacterDir(character, { f0Lo, f0Hi, lang: "ZH" });
  fs.mkdirSync(batchDir, { recursive: true });
  const job = base("character", `构建 ${character}`, { character, uvr, f0Lo, f0Hi, batchDir, sources: existing }, id);
  job.phase = "prepare";
  writeJob(job);
  return job;
}

function base(type: Job["type"], title: string, input: Record<string, unknown>, id = newJobId()): Job {
  // 带工程的作业把中间产物放进项目里（projects/comic/<项目>/jobs/<id>），
  // 其它作业落在 projects/simple/jobs 下（work 目录已废弃）。
  const rawProjectDir = input.projectDir;
  const projectDir = typeof rawProjectDir === "string" && rawProjectDir.trim() ? rawProjectDir : null;
  fs.mkdirSync(jobWorkDir(id, projectDir), { recursive: true });
  const now = new Date().toISOString();
  return { id, type, title, status: "queued", createdAt: now, updatedAt: now, input };
}

function readJobLoras(value: unknown) {
 if(value===undefined)return undefined;
 if(!Array.isArray(value)||value.length>32)throw Error('LoRA 参数无效');
 return value.map(l=>{if(!l||typeof l.name!=='string'||!l.name||!Number.isFinite(l.strength_model)||!Number.isFinite(l.strength_clip)||Math.abs(l.strength_model)>4||Math.abs(l.strength_clip)>4)throw Error('LoRA 参数无效');return {name:l.name,strength_model:l.strength_model,strength_clip:l.strength_clip,enabled:l.enabled!==false,trigger:typeof l.trigger==='string'?l.trigger:''}});
}
