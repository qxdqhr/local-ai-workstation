/**
 * 云端生成的任务表与 HTTP 处理。
 *
 * 任务只在内存里存活：DSH 重启就丢，这是刻意的 ——
 * 真正的产物已经落盘到 `work/cloud/<id>/`，状态丢了重跑即可。
 */

import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { cloudHealth, downloadFile, pollPrompt, submitPrompt, uploadImage } from "./client.ts";
import { buildWanGraph } from "./wan.ts";
import { ffmpegPath } from "../env.ts";
import { localAiRoot } from "../paths.ts";

export interface CloudJob {
  id: string;
  status: "running" | "succeeded" | "failed";
  phase: string;
  message: string;
  error?: string;
  videoPath?: string;
  posterPath?: string;
  createdAt: number;
  remoteUrl: string;
}

export interface WanRequest {
  url: string;
  imageBase64: string;
  filename?: string;
  positive: string;
  negative?: string;
  width?: number;
  height?: number;
  length?: number;
  steps?: number;
  cfg?: number;
  shift?: number;
  seed?: number;
  fps?: number;
}

const jobs = new Map<string, CloudJob>();

function jobDir(id: string, root: string) {
  return path.join(root, "work", "cloud", id);
}

export function getJob(id: string): CloudJob | undefined {
  return jobs.get(id);
}

export function listJobs(): CloudJob[] {
  return [...jobs.values()].sort((a, b) => b.createdAt - a.createdAt).slice(0, 20);
}

function asset(root: string, id: string, file: string) {
  return path.join(jobDir(id, root), file);
}

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(ffmpegPath(localAiRoot()), args, { windowsHide: true }, (error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

const DEFAULT_NEGATIVE =
  "blurry, low quality, distorted face, deformed hands, extra fingers, warped limbs, flicker, jitter, oversaturated, watermark, text, sudden camera cuts, morphing, melting features";

export function startJob(request: WanRequest, root: string): CloudJob {
  const id = `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const job: CloudJob = {
    id,
    status: "running",
    phase: "准备",
    message: "上传首帧…",
    createdAt: Date.now(),
    remoteUrl: request.url,
  };
  jobs.set(id, job);
  fs.mkdirSync(jobDir(id, root), { recursive: true });
  void runJob(job, request, root);
  return job;
}

async function runJob(job: CloudJob, request: WanRequest, root: string): Promise<void> {
  const dir = jobDir(job.id, root);
  try {
    const health = await cloudHealth(request.url);
    if (!health.ok) throw new Error(`连不上远端 ComfyUI：${health.detail}`);

    const bytes = Buffer.from(request.imageBase64.replace(/^data:[^;]+;base64,/, ""), "base64");
    if (!bytes.length) throw new Error("首帧图片是空的");
    const name = request.filename?.replace(/[^\w.-]/g, "_") || `cloud_${job.id}.png`;
    fs.writeFileSync(path.join(dir, name), bytes);

    job.phase = "上传首帧";
    const remoteImage = await uploadImage(request.url, bytes, name);

    job.phase = "提交工作流";
    job.message = "远端排队中…";
    const graph = buildWanGraph({
      positive: request.positive,
      negative: request.negative?.trim() || DEFAULT_NEGATIVE,
      imageName: remoteImage,
      width: request.width ?? 832,
      height: request.height ?? 480,
      length: request.length ?? 33,
      steps: request.steps ?? 4,
      cfg: request.cfg ?? 1,
      shift: request.shift ?? 5,
      seed: request.seed,
      fps: request.fps ?? 16,
    });
    const promptId = await submitPrompt(request.url, graph);

    job.phase = "远端生成";
    const started = Date.now();
    let outputs: Awaited<ReturnType<typeof pollPrompt>>["outputs"];
    for (;;) {
      await new Promise((resolve) => setTimeout(resolve, 4000));
      const progress = await pollPrompt(request.url, promptId);
      job.message = progress.status === "failed"
        ? progress.error ?? "生成失败"
        : `远端运行中（队列 ${progress.queued ?? 0}，运行 ${progress.running ?? 0}），已等 ${Math.round((Date.now() - started) / 1000)}s`;
      if (progress.status === "failed") throw new Error(progress.error ?? "远端生成失败");
      if (progress.status === "succeeded") {
        outputs = progress.outputs;
        break;
      }
      if (Date.now() - started > 30 * 60 * 1000) throw new Error("等太久（30 分钟），放弃");
    }
    if (!outputs?.length) throw new Error("远端没有返回视频文件");

    job.phase = "下载产物";
    const raw = await downloadFile(request.url, outputs[0]);
    const ext = path.extname(outputs[0].filename) || ".webp";
    const rawPath = asset(root, job.id, `raw${ext}`);
    fs.writeFileSync(rawPath, raw);

    job.phase = "转码";
    const mp4 = asset(root, job.id, "clip.mp4");
    await runFfmpeg(["-y", "-i", rawPath, "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-an", mp4]);
    const poster = asset(root, job.id, "poster.jpg");
    await runFfmpeg(["-y", "-i", mp4, "-frames:v", "1", poster]).catch(() => undefined);

    job.videoPath = mp4;
    if (fs.existsSync(poster)) job.posterPath = poster;
    job.status = "succeeded";
    job.phase = "完成";
    job.message = "生成完成";
  } catch (error) {
    job.status = "failed";
    job.phase = "失败";
    job.error = error instanceof Error ? error.message : String(error);
    job.message = job.error;
  }
}
