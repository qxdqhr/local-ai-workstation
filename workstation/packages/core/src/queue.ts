import { continueCharacter } from "./review";
import { runAnimate, runCharacterPrepare, runCharacterTrain, runImage, runModel, runTts } from "./runners";
import { ensureCharacterDefaults } from "./voices";
import { releaseIdle, gpuBlocker } from "./services";
import { Cancelled } from "./proc";
import { appendLog, listJobs, readJob, updateJob } from "./store";
import type { Job } from "./types";

const controllers = new Map<string, AbortController>();
let timer: NodeJS.Timeout | null = null;
let ticking = false;
let activeId: string | null = null;

function reportError(error: unknown) {
  console.error('[workstation scheduler]', error);
}

function requestTick() {
  void tick().catch(reportError);
}

function bootState() {
  const g = globalThis as { __wsBooted?: boolean };
  return g;
}

/** 上次进程死掉时还在跑的作业，标成失败。不启动队列。 */
export function recoverInterruptedJobs() {
  for (const job of listJobs()) {
    if (job.status !== "running") continue;
    appendLog(job.id, "工作站进程重启，作业已中断");
    void updateJob(job.id, (current) => ({
      ...current,
      status: "failed",
      error: "工作站进程重启，作业已中断",
    })).catch(reportError);
  }
}

export function boot() {
  const state = bootState();
  if (state.__wsBooted) return;
  state.__wsBooted = true;
  ensureCharacterDefaults();
  recoverInterruptedJobs();
  timer = setInterval(() => {
    requestTick();
  }, 1500);
  requestTick();
}

async function tick() {
  if (ticking || activeId) return;
  ticking = true;
  try {
    if (activeId || listJobs().some((job) => job.status === "running")) return;
    const next = listJobs()
      .filter((job) => job.status === "queued")
      .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1))[0];
    if (!next) {
      await releaseIdle();
      return;
    }
    activeId = next.id;
    void startJob(next).catch(reportError);
  } finally {
    ticking = false;
  }
}

async function startJob(job: Job) {
  const controller = new AbortController();
  controllers.set(job.id, controller);
  try {
    const blocker = await gpuBlocker(needOf(job));
    if (blocker) {
      await updateJob(job.id, (current) => ({
        ...current,
        status: "queued",
        waitReason: blocker,
      }));
      return;
    }
    await updateJob(job.id, (current) => ({
      ...current,
      status: "running",
      waitReason: undefined,
      error: undefined,
    }));
    if (job.type === "image") await runImage(job, controller.signal);
    else if (job.type === "model") await runModel(job, controller.signal);
    else if (job.type === "tts") await runTts(job, controller.signal);
    else if (job.type === "animate") await runAnimate(job, controller.signal);
    else if (job.phase === "train") await runCharacterTrain(job, controller.signal);
    else await runCharacterPrepare(job, controller.signal);
  } catch (err) {
    const cancelled = err instanceof Cancelled || controller.signal.aborted;
    const message = err instanceof Error ? err.message : String(err);
    appendLog(job.id, cancelled ? "已取消" : message);
    await updateJob(job.id, (current) => ({
      ...current,
      status: cancelled ? "cancelled" : "failed",
      error: cancelled ? undefined : message,
    }));
  } finally {
    controllers.delete(job.id);
    activeId = null;
    // Blocked jobs retry on the interval, rather than spinning a microtask loop.
    if (readJob(job.id)?.status !== "queued") requestTick();
  }
}

function needOf(job: Job): Parameters<typeof gpuBlocker>[0] {
  if (job.type === "image" || job.type === "model") return "comfyui";
  if (job.type === "tts") return "indextts-worker";
  // animate / character：纯子进程，不占 ComfyUI
  return "subprocess";
}

export async function cancelJob(id: string) {
  boot();
  const job = readJob(id);
  if (!job) throw new Error("作业不存在");
  if (job.status === "queued" || job.status === "awaiting_review") {
    await updateJob(id, (current) => ({ ...current, status: "cancelled", waitReason: undefined }));
    return;
  }
  if (job.status !== "running") throw new Error("这个作业不能取消");
  controllers.get(id)?.abort();
}

export function queueReady() {
  boot();
}

export { continueCharacter };
