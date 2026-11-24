/**
 * 漫画作业登记表（轻量，自带，不动现有队列）
 *
 * 为什么不用 lib/queue.ts：
 *   现有队列管的是「服务独占 GPU + 作业排队」，为文生图/建模/念稿/角色构建服务。
 *   漫画是「一部漫画 = N 格顺序出图」，粒度不同，硬塞进去要改 types/runners/create-job/store。
 *   而且漫画作业不需要跨重启持久化：图的进度本来就落在 panels/ 里（已出的格会跳过），
 *   作业记录丢了顶多是界面看不到进度条，重跑不会重复烧 GPU。
 *
 * 所以这里只做三件事：
 *   1. 一份进程内登记表（挂在 globalThis，dev 热重载/多 worker 不会丢）
 *   2. 一个 detach 出去的 async 循环，把进度写进登记表
 *   3. 取消（AbortController）+ 过期回收
 *
 * 前端用 /api/comic/jobs/<id>/stream 轮询这份登记表，拿到逐格进度。
 */

/*
 * 直接指向具体模块，不要 `from "./"`：
 * 目录导入在打包器里能过，但裸 node（测试、CLI 里 `node --test`/`node x.ts`）
 * 会直接抛 ERR_UNSUPPORTED_DIR_IMPORT，连一个纯 HTTP 路由的测试都跑不起来。
 */
import { runComic } from "./runner.ts";
import type { PanelProgress } from "./types.ts";
import { cancelOwnedPrompts, ownedPrompts, observeComfy, ComfyExecutionUnknown, type OwnedPrompt } from "../comfy-cancellation.ts";
import { withGpuLease } from "../services.ts";

export type ComicJobAction = "generate" | "compose" | "contact" | "validate" | "drift";

export type ComicJobStatus = "running" | "succeeded" | "failed" | "cancelling" | "unknown" | "cancelled";

export interface ComicJobEvent {
  at: string;
  phase: PanelProgress["phase"] | "log";
  panelId?: string;
  index?: number;
  total?: number;
  message?: string;
  seconds?: number;
  error?: string;
}

export interface ComicJob {
  id: string;
  /** 用于界面显示的标签：组的话是「项目 / 组名」 */
  project: string;
  /** 实际操作的 spec 路径（基准或某一组） */
  specPath: string;
  action: ComicJobAction;
  /** 只跑这几格；空表示全部 */
  only: string[];
  force: boolean;
  /** 生成时给各格换新随机种子并落盘 */
  reshuffleSeed: boolean;
  /** 出图后自检：纯色背景超阈值重跑 */
  flatRetry?: boolean;
  /** 自检重出的总上限（定时任务用，防拖长） */
  genMaxRetry?: number;
  /** 出图后自检：发色漂移离群重跑 */
  driftRetry?: boolean;
  status: ComicJobStatus;
  prompts?: OwnedPrompt[];
  createdAt: string;
  updatedAt: string;
  finishedAt?: string;
  error?: string;
  /** 逐格事件，按发生顺序累积 */
  events: ComicJobEvent[];
  progress: { done: number; total: number };
  result?: unknown;
}

interface Registry {
  jobs: Map<string, ComicJob>;
  controllers: Map<string, AbortController>;
}

const MAX_EVENTS = 400;
const KEEP_FINISHED_MS = 30 * 60 * 1000;
/** 同时只允许一个漫画作业占 GPU —— 与工作站「一次一个占 GPU 的作业」一致 */
const ONE_AT_A_TIME = true;

function registry(): Registry {
  const g = globalThis as unknown as { __comicJobs?: Registry };
  if (!g.__comicJobs) {
    g.__comicJobs = { jobs: new Map(), controllers: new Map() };
  }
  return g.__comicJobs;
}

function nowIso() {
  return new Date().toISOString();
}

function touch(job: ComicJob, event: ComicJobEvent) {
  job.events.push(event);
  if (job.events.length > MAX_EVENTS) job.events.splice(0, job.events.length - MAX_EVENTS);
  job.updatedAt = event.at;
}

/** 清掉放了很久的已结束作业，免得登记表无限长。 */
function sweep() {
  const reg = registry();
  const cutoff = Date.now() - KEEP_FINISHED_MS;
  for (const [id, job] of reg.jobs) {
    if (["running", "cancelling", "unknown"].includes(job.status)) continue;
    const ended = job.finishedAt ? Date.parse(job.finishedAt) : Date.parse(job.createdAt);
    if (Number.isFinite(ended) && ended < cutoff) {
      reg.jobs.delete(id);
      reg.controllers.delete(id);
    }
  }
}

export function listJobs(): ComicJob[] {
  sweep();
  return [...registry().jobs.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getJob(id: string): ComicJob | null {
  sweep();
  return registry().jobs.get(id) ?? null;
}

export function runningJob(): ComicJob | null {
  return listJobs().find((job) => ["running", "cancelling", "unknown"].includes(job.status)) ?? null;
}

export function cancelJob(id: string): boolean {
  const reg = registry();
  const job = reg.jobs.get(id);
  if (!job || job.status !== "running") return false;
  reg.controllers.get(id)?.abort();
  job.status = "cancelling";
  touch(job, { at: nowIso(), phase: "log", message: "已请求取消" });
  return true;
}

function newId(): string {
  return `c${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export interface StartJobInput {
  project: string;
  specPath: string;
  action: ComicJobAction;
  only?: string[];
  force?: boolean;
  /** 给参跑的每一格换新随机种子并落盘（见 runner.ts 的说明） */
  reshuffleSeed?: boolean;
  /** 出图后自检：纯色背景超阈值就换种子重跑（与 CLI --flat-retry 同一实现） */
  flatRetry?: boolean;
  /** 自检重出的总上限（定时任务用，防拖长） */
  genMaxRetry?: number;
  /** 出图后自检：发色漂移离群的格换种子重跑（与 CLI --drift-retry 同一实现） */
  driftRetry?: boolean;
  /** 词库已加载好就传进来，省一次读盘 */
  lib?: unknown;
}

export interface StartJobResult {
  ok: true;
  job: ComicJob;
}

export class BusyError extends Error {}

/**
 * 起一个漫画作业。**立刻返回**，循环在后台跑；进度靠 getJob 轮询。
 *
 * 注意：这里故意不 await。Next.js 的 Route Handler 返回后，
 * 已 detach 的 promise 继续在 Node 进程里跑，所以关掉页面不会中断出图；
 * 想中断要显式调 cancelJob。
 */
export function startJob(input: StartJobInput): StartJobResult {
  const reg = registry();
  if (ONE_AT_A_TIME) {
    const busy = runningJob();
    if (busy) {
      throw new BusyError(`已有漫画作业在跑（${busy.action} · ${busy.project}）。等它结束或先取消。`);
    }
  }

  const job: ComicJob = {
    id: newId(),
    project: input.project,
    specPath: input.specPath,
    action: input.action,
    flatRetry: Boolean(input.flatRetry),
    driftRetry: Boolean(input.driftRetry),
    ...(input.genMaxRetry != null ? { genMaxRetry: Math.max(0, Math.round(Number(input.genMaxRetry))) } : {}),
    only: input.only ?? [],
    force: Boolean(input.force),
    reshuffleSeed: Boolean(input.reshuffleSeed),
    status: "running",
    createdAt: nowIso(),
    updatedAt: nowIso(),
    events: [],
    progress: { done: 0, total: 0 },
  };
  reg.jobs.set(job.id, job);
  const controller = new AbortController();
  reg.controllers.set(job.id, controller);

  void runDetached(job, controller.signal).catch(() => undefined);
  return { ok: true, job };
}

async function runDetached(job: ComicJob, signal: AbortSignal): Promise<void> {
  const reg = registry();
  try {
    if (job.action === "generate") {
      /*
       * 注意：动态 import 必须放在 withGpuLease 的**回调里**。
       * 放在外面会让租约晚一步拿到 —— 取消请求会在租约还没建立时就到达，
       * 「取消期间租约保留到 runner 结束」这条不变量就破了（gpu-lease 测试盯着这）
       */
      const result = await withGpuLease({ owner: 'comic', task: job.id, phase: 'generate' }, () => observeComfy(signal, async () => {
        const { runGenWithChecks } = await import("./gen-pipeline.ts");
        return runGenWithChecks({
          specPath: job.specPath,
          only: job.only.length ? job.only : undefined,
          force: job.force,
          reshuffleSeed: job.reshuffleSeed,
          flatRetry: job.flatRetry,
          driftRetry: job.driftRetry,
          maxRetryPanels: job.genMaxRetry,
          signal,
          log: (line) => touch(job, { at: nowIso(), phase: "log", message: line }),
          onProgress: (event) => {
            job.prompts = ownedPrompts(signal);
            job.progress = { done: event.index, total: event.total };
            touch(job, {
              at: nowIso(),
              phase: event.phase,
              panelId: event.panelId,
              index: event.index,
              total: event.total,
              message: event.message,
              seconds: event.seconds,
              error: event.error,
            });
          },
        });
      }));
      const run = result.result;
      job.result = {
        generated: run.generated,
        failed: run.failed,
        seconds: run.seconds,
        // 失败的格单独列出来，界面要能一眼看到哪几格没出成
        failedPanels: run.results.filter((r) => r.error).map((r) => ({ panel: r.panel, error: r.error })),
        ...(result.flat ? { flat: result.flat } : {}),
        ...(result.driftCheck ? { drift: result.driftCheck } : {}),
      };
      job.status = run.failed ? "failed" : "succeeded";
      if (run.failed) job.error = `${run.failed} 格生成失败`;
    } else {
      // 其余三个动作都是纯 CPU、秒级，用同一套动态 import 避免顶层耦合
      const { composePages, contactSheet } = await import("./");
      if (job.action === "compose") {
        const result = composePages({ project: job.specPath });
        for (const line of result.lines) touch(job, { at: nowIso(), phase: "log", message: line });
        job.result = { pages: result.pages.length, lines: result.lines };
        job.status = "succeeded";
      } else if (job.action === "contact") {
        const result = contactSheet({ project: job.specPath });
        for (const line of result.lines) touch(job, { at: nowIso(), phase: "log", message: line });
        job.result = { file: result.file };
        job.status = "succeeded";
      } else {
        // validate / drift 不进这里（它们是同步接口），保底按 validate 处理
        job.result = {};
        job.status = "succeeded";
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (err instanceof ComfyExecutionUnknown) {
      job.status = "unknown";
      job.error = message;
    } else if (signal.aborted || /已取消/.test(message)) {
      job.status = "cancelling";
      touch(job, { at: nowIso(), phase: "log", message: "正在确认远端任务停止" });
    } else {
      job.status = "failed";
      job.error = message;
      touch(job, { at: nowIso(), phase: "log", message: `失败: ${message}` });
    }
  } finally {
    job.prompts = ownedPrompts(signal);
    if (signal.aborted && job.status !== "unknown") {
      job.status = "cancelling";
      try {
        await cancelOwnedPrompts(signal);
        job.status = "cancelled";
      } catch (error) {
        job.status = "unknown";
        job.error = error instanceof Error ? error.message : String(error);
      }
    }
    if (job.status !== "unknown") job.finishedAt = nowIso();
    job.updatedAt = nowIso();
    reg.controllers.delete(job.id);
  }
}
