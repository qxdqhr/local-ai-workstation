import fs from "fs";
import path from "path";
import { comfyDownload, comfyPrompt, comfyUploadImage, comfyWait, collectOutputs, imagePrompt, modelPrompt } from "./comfy";
import { jobWorkDir, LOCAL_AI_ROOT, PATHS } from "./paths";
import { Cancelled, runLogged } from "./proc";
import { childEnvFor, ensureExclusive, ensureService, ffmpegExe } from "./services";
import { appendLog, updateJob } from "./store";
import type { Job, Lang, SliceManifest } from "./types";
import { readBuild, voiceDir } from "./voices";

function num(value: unknown, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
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
  appendLog(job.id, `文生图 seed=${seed} ${width}x${height}`);
  const promptId = await comfyPrompt(
    imagePrompt({
      positive: String(job.input.positive ?? ""),
      negative: String(job.input.negative ?? ""),
      seed,
      width,
      height,
    }),
    signal,
  );
  const outputs = await comfyWait(promptId, signal);
  const files = collectOutputs(outputs);
  if (!files.length) throw new Error("ComfyUI 没有返回图片");
  const saved: string[] = [];
  const dir = path.join(jobWorkDir(job.id), "output");
  for (const [index, file] of files.entries()) {
    const ext = path.extname(file.filename) || ".png";
    const name = `image-${index}${ext}`;
    await comfyDownload(file, path.join(dir, name));
    saved.push(name);
  }
  await updateJob(job.id, (current) => ({
    ...current,
    status: "succeeded",
    output: { files: saved, seed, width, height },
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
  await comfyDownload(picked, dest);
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
      LOCAL_AI_ROOT,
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
      LOCAL_AI_ROOT,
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
