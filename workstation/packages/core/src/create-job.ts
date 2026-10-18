import fs from "fs";
import path from "path";
import { boot } from "./queue";
import { jobWorkDir } from "./paths";
import { newJobId, writeJob } from "./store";
import type { Job, Lang } from "./types";
import { assertCharacterName, ensureCharacterDir, voiceDir } from "./voices";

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
  if (kind === "character") {
    const listed = Array.isArray(body.sources) ? body.sources : Array.isArray(body.paths) ? body.paths : [];
    return createCharacter(body, listed.map((item) => String(item)));
  }
  throw new Error("未知作业类型");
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

function createImage(body: Record<string, unknown>) {
  const positive = clean(String(body.positive ?? ""));
  if (!positive) throw new Error("请填写正向提示词");
  const width = Number(body.width ?? 896);
  const height = Number(body.height ?? 1152);
  if (width < 256 || width > 2048 || height < 256 || height > 2048) throw new Error("宽高需在 256 到 2048 之间");
  const job = base("image", positive.slice(0, 32) || "文生图", {
    positive,
    negative: clean(String(body.negative ?? "")),
    seed: body.seed === "" || body.seed == null ? "" : Number(body.seed),
    width,
    height,
  });
  writeJob(job);
  return job;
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
  fs.mkdirSync(jobWorkDir(id), { recursive: true });
  const now = new Date().toISOString();
  return { id, type, title, status: "queued", createdAt: now, updatedAt: now, input };
}
