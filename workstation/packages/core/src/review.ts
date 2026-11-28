import fs from "fs";
import path from "path";
import { PATHS, jobDir } from "./paths.ts";
import { readJob, updateJob } from "./store.ts";
import type { SliceClip, SliceManifest } from "./types.ts";
import { voiceDir } from "./voices.ts";

export interface ReviewBody {
  keep: string[];
  restore: string[];
  ref: string | null;
}

function safeName(name: string) {
  if (!name || name !== path.basename(name) || name.includes("..")) throw new Error("非法片段名");
  return name;
}

function copyClip(batchDir: string, bucket: "passed" | "rejected_pitch", name: string, destDir: string) {
  const src = path.join(batchDir, "slices", bucket, safeName(name));
  if (!fs.existsSync(src)) throw new Error(`找不到片段 ${name}`);
  let destName = name;
  if (fs.existsSync(path.join(destDir, destName))) {
    destName = `${path.basename(batchDir)}_${name}`;
  }
  fs.copyFileSync(src, path.join(destDir, destName));
  return { src, dest: path.join(destDir, destName) };
}

function pickAuto(files: string[]) {
  const ranked = files
    .map((file) => ({ file, size: fs.statSync(file).size }))
    .sort((a, b) => b.size - a.size);
  return ranked.length > 5 ? ranked[5].file : null;
}

export async function continueCharacter(id: string, body: ReviewBody) {
  const job = readJob(id);
  if (!job || job.type !== "character") throw new Error("不是角色构建作业");
  if (job.status !== "awaiting_review") throw new Error("当前不在试听步骤");
  const manifest = job.output?.manifest as SliceManifest | undefined;
  if (!manifest) throw new Error("没有切片清单");
  const character = String(job.input.character);
  const batchDir = String(job.input.batchDir);
  const trainRaw = path.join(voiceDir(character), "train_raw");
  fs.mkdirSync(trainRaw, { recursive: true });

  const passed = new Map(manifest.passed.map((clip) => [clip.name, clip]));
  const rejected = new Map(manifest.rejectedPitch.map((clip) => [clip.name, clip]));
  const selected: { clip: SliceClip; bucket: "passed" | "rejected_pitch" }[] = [];
  for (const name of body.keep ?? []) {
    const clip = passed.get(safeName(name));
    if (!clip) throw new Error(`主列表没有 ${name}`);
    selected.push({ clip, bucket: "passed" });
  }
  for (const name of body.restore ?? []) {
    const clip = rejected.get(safeName(name));
    if (!clip) throw new Error(`音高不符列表没有 ${name}`);
    selected.push({ clip, bucket: "rejected_pitch" });
  }

  const copied: string[] = [];
  for (const item of selected) {
    copied.push(copyClip(batchDir, item.bucket, item.clip.name, trainRaw).dest);
  }

  const refPath = path.join(voiceDir(character), "ref.wav");
  const hadRef = fs.existsSync(refPath) && fs.statSync(refPath).size > 0;
  if (body.ref) {
    const match = selected.find((item) => item.clip.name === body.ref);
    if (!match) throw new Error("参考音必须是这次留下的片段");
    const src = path.join(batchDir, "slices", match.bucket, safeName(body.ref));
    fs.copyFileSync(src, refPath);
  } else if (!hadRef) {
    const auto = pickAuto(copied);
    if (!auto) throw new Error("留下的新片段少于 6 条，请指定一条参考音");
    fs.copyFileSync(auto, refPath);
  }

  const existingWavs = fs.readdirSync(trainRaw).filter((name) => name.toLowerCase().endsWith(".wav"));
  if (!existingWavs.length) throw new Error("没有可训练的干声");

  const seconds =
    (manifest.existingSec || 0) +
    selected.reduce((sum, item) => sum + item.clip.seconds, 0);
  await updateJob(id, (current) => ({
    ...current,
    status: "queued",
    phase: "train",
    waitReason: undefined,
    output: {
      ...(current.output ?? {}),
      added: selected.map((item) => item.clip.name),
      trainSeconds: seconds,
      short: seconds < 300,
    },
  }));
  return { seconds, short: seconds < 300, count: existingWavs.length };
}

export function mediaFile(jobId: string, kind: string, name: string) {
  const job = readJob(jobId);
  if (!job) throw new Error("作业不存在");
  const safe = safeName(name);
  if (kind === "output") {
    const candidates = [path.join(jobDir(job), "output", safe)];
    const stored = typeof job.output?.dir === "string" ? job.output.dir : "";
    if (stored) candidates.push(path.join(stored, safe));
    const hit = candidates.find((file) => fs.existsSync(file));
    return hit ?? candidates[0];
  }
  if (kind === "passed" || kind === "rejected_pitch") {
    return path.join(String(job.input.batchDir), "slices", kind, safe);
  }
  throw new Error("未知文件类型");
}
