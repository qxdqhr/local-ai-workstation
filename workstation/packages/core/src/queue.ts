import { continueCharacter } from "./review.ts";
import { runAnimate, runCharacterPrepare, runCharacterTrain, runImage, runModel, runTts } from "./runners.ts";
import { ensureCharacterDefaults } from "./voices.ts";
import { releaseIdle, gpuBlocker, stopOwnedAll, withGpuLease, GpuLeaseBusyError } from "./services.ts";
import { Cancelled } from "./proc.ts";
import { ComfyExecutionUnknown, observeComfy, ownedPrompts } from "./comfy-cancellation.ts";
import { appendLog, listJobs, readJob, updateJob } from "./store.ts";
import type { Job } from "./types.ts";

const controllers = new Map<string, AbortController>();
let timer: NodeJS.Timeout | null = null;
let ticking = false;
let activeId: string | null = null;
let disposed = false;
let disposal: Promise<void> | null = null;
const inFlight = new Set<Promise<void>>();

function reportError(error: unknown) {
  console.error('[workstation scheduler]', error);
}

function requestTick() {
  if (!disposed) track(tick());
}

function track(promise: Promise<void>) {
  const handled = promise.catch(reportError).finally(() => inFlight.delete(handled));
  inFlight.add(handled);
}

/** Terminal for this scheduler instance. Drain tasks before releasing their services. */
export function dispose(): Promise<void> {
  if (disposal) return disposal;
  disposed = true;
  if (timer) clearInterval(timer);
  timer = null;
  for (const controller of controllers.values()) controller.abort();
  disposal = (async () => {
    await Promise.all([...inFlight]);
    await stopOwnedAll();
    bootState().__wsBooted = false;
  })();
  return disposal;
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
    track(updateJob(job.id, (current) => ({
      ...current,
      status: "failed",
      error: "工作站进程重启，作业已中断",
    })).then(() => undefined));
  }
}

export function boot() {
  if (disposed) return;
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
  if (disposed || ticking || activeId) return;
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
    track(startJob(next));
  } finally {
    ticking = false;
  }
}

async function startJob(job: Job) {
  const controller = new AbortController();
  controllers.set(job.id, controller);
  try {
    await withGpuLease({ owner: 'queue', task: job.id, phase: job.phase ?? job.type }, async () => {
      const blocker = await gpuBlocker(needOf(job));
      if (controller.signal.aborted) throw new Cancelled();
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
      if (controller.signal.aborted) throw new Cancelled();
      await observeComfy(controller.signal, async () => {
      if (job.type === "image") await runImage(job, controller.signal);
      else if (job.type === "model") await runModel(job, controller.signal);
      else if (job.type === "tts") await runTts(job, controller.signal);
      else if (job.type === "animate") await runAnimate(job, controller.signal);
      else if (job.phase === "train") await runCharacterTrain(job, controller.signal);
      else await runCharacterPrepare(job, controller.signal);
      });
    });
  } catch (err) {
    const unknown = err instanceof ComfyExecutionUnknown;
    const cancelled = !unknown && (err instanceof Cancelled || controller.signal.aborted);
    const message = err instanceof Error ? err.message : String(err);
    if (!cancelled && err instanceof GpuLeaseBusyError) {
      await updateJob(job.id, current => ({ ...current, status: 'queued', waitReason: message }));
      return;
    }
    appendLog(job.id, cancelled ? "已取消" : message);
    await updateJob(job.id, (current) => ({
      ...current,
      status: unknown ? "unknown" : cancelled ? "cancelled" : "failed",
      input: { ...current.input, comfyPrompts: ownedPrompts(controller.signal) },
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
  await updateJob(id, current => current.status === 'running' ? { ...current, status: 'cancelling' } : current);
}

export function queueReady() {
  boot();
}

export { continueCharacter };
