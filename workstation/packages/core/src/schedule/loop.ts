import { runningJob as runningComicJob } from '../comic/jobs.ts';
import { currentGpuLease } from '../services.ts';
import { createLogger } from '../log.ts';
import { isWithinWindow, nextReservedTimes, planNextDueIso } from './clock.ts';
import { runScheduleCleanup } from './cleanup.ts';
import { runLoraPullOnce } from './runner-lora.ts';
import { runComicResearchOnce } from './runner-research.ts';
import { runCharacterLibPlan } from './runner-character.ts';
import { isHotPipelineBusy } from './hot-pipeline.ts';
import { runHotProductionOnce } from './runner-hot-video.ts';
import { queueBusy, runScheduledOnce } from './runner.ts';
import { appendRun, listRuns } from './runs.ts';
import { loadPlans, savePlans, updatePlan } from './store.ts';
import {
  isCharacterLibPlan,
  isComicResearchPlan,
  isHotComicPlan,
  isHotVideoPlan,
  isImagePlan,
  isLoraPullPlan,
  type CharacterLibPlan,
  type ComicResearchPlan,
  type HotProductionPlan,
  type ImageSchedulePlan,
  type LoraPullSchedulePlan,
} from './types.ts';

const log = createLogger('schedule');
const TICK_MS = 30_000;

let timer: NodeJS.Timeout | null = null;
let ticking = false;
let lastCleanupDay = '';
let disposed = false;
const running = new Set<string>();

export function isSchedulePlanRunning(planId: string): boolean {
  return running.has(planId);
}

export interface SchedulePlanRunNowResult {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  jobId?: string;
  jobIds?: string[];
}

/** 手动立即跑（忽略生图活跃窗口；生图仍遵守队列忙跳过）。 */
export async function runSchedulePlanNow(planId: string): Promise<SchedulePlanRunNowResult> {
  const plan = loadPlans().find((row) => row.id === planId);
  if (!plan) throw new Error(`计划不存在：${planId}`);
  if (running.has(planId)) {
    return { ok: false, skipped: true, reason: '计划正在运行中' };
  }
  if (isImagePlan(plan)) {
    running.add(planId);
    const startedAt = new Date();
    try {
      const result = await runScheduledOnce({ plan, ignoreWindow: true });
      const finishedAt = new Date();
      if (!(result.skipped && result.reason?.includes('队列忙'))) {
        appendRun({
          planId: plan.id,
          kind: 'image',
          startedAt: startedAt.toISOString(),
          finishedAt: finishedAt.toISOString(),
          ok: result.ok,
          summary: {
            jobId: result.jobId,
            jobIds: result.jobIds,
            skipped: result.skipped ?? false,
            manual: true,
          },
          error: result.ok ? undefined : result.reason,
        });
      }
      return {
        ok: result.ok,
        skipped: result.skipped,
        reason: result.reason,
        jobId: result.jobId,
        jobIds: result.jobIds,
      };
    } finally {
      running.delete(planId);
    }
  }
  if (isLoraPullPlan(plan)) {
    await runLoraPullPlan(plan);
    const recent = listRuns(planId, 1);
    const last = recent[0];
    return { ok: last?.ok ?? true, reason: last?.error, skipped: false };
  }
  if (isComicResearchPlan(plan)) {
    await runComicResearchPlan(plan);
    const recent = listRuns(planId, 1);
    const last = recent[0];
    return { ok: last?.ok ?? true, reason: last?.error, skipped: false };
  }
  if (isHotComicPlan(plan) || isHotVideoPlan(plan)) {
    const completed = await runHotProductionProfile(plan, true);
    if (!completed) return { ok: false, skipped: true, reason: '热点制作或 GPU 正忙' };
    const last = listRuns(planId, 1)[0];
    return { ok: last?.ok ?? true, reason: last?.error, skipped: false };
  }
  return { ok: false, reason: '未知计划类型' };
}

/** 把所有 enabled 计划的 nextDueAt 写回 plans.json，重启后可恢复。 */
export function refreshPlanNextDue(preserveOverdue = false, completedId?: string, completedDueAt?: string): void {
  const plans = loadPlans();
  const now = new Date();
  const reservations = nextReservedTimes(plans, now);
  const followingDue = completedId && completedDueAt
    ? nextReservedTimes(plans, new Date(Math.max(now.getTime(), Date.parse(completedDueAt)) + 1)).get(completedId)
    : undefined;
  let changed = false;
  const next = plans.map((plan) => {
    if (!plan.enabled) return plan;
    if (preserveOverdue && plan.id !== completedId && plan.nextDueAt && Date.parse(plan.nextDueAt) <= now.getTime()) return plan;
    const nextDueAt = plan.id === completedId ? followingDue ?? reservations.get(plan.id) : reservations.get(plan.id);
    if (nextDueAt !== plan.nextDueAt) {
      changed = true;
      return { ...plan, nextDueAt };
    }
    return plan;
  });
  if (changed) savePlans(next);
}

async function runImagePlan(plan: ImageSchedulePlan): Promise<boolean> {
  if (running.has(plan.id)) return false;
  running.add(plan.id);
  const startedAt = new Date();
  try {
    log.info(`到点执行生图（plan=${plan.id} due=${plan.nextDueAt}）`);
    const result = await runScheduledOnce({ plan });
    const finishedAt = new Date();
    if (result.skipped) return false;
    appendRun({
      planId: plan.id,
      kind: 'image',
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      ok: result.ok,
      summary: {
        jobId: result.jobId,
        jobIds: result.jobIds,
        skipped: result.skipped ?? false,
      },
      error: result.ok ? undefined : result.reason,
    });
    return true;
  } finally {
    running.delete(plan.id);
  }
}

function shouldDefer(result: { ok: boolean; summary?: { skipped?: string }; error?: string }): boolean {
  return !result.ok && (result.summary?.skipped === 'comic-busy' || result.summary?.skipped === 'pipeline-busy'
    || /^GPU 正由 /.test(result.error ?? ''));
}

async function runHotProductionProfile(plan: HotProductionPlan, deferOnBusy = false): Promise<boolean> {
  if (running.has(plan.id) || isHotPipelineBusy() || queueBusy() || runningComicJob() || currentGpuLease()) return false;
  running.add(plan.id);
  const startedAt = new Date();
  let deferred = false;
  try {
    log.info(`到点执行热点制作（plan=${plan.id} due=${plan.nextDueAt}）`);
    const result = await runHotProductionOnce(plan);
    deferred = deferOnBusy && shouldDefer(result);
    if (deferred) return false;
    const finishedAt = new Date();
    appendRun({
      planId: plan.id,
      kind: plan.kind,
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      ok: result.ok,
      summary: { ...result.summary, logFile: result.logFile },
      error: result.error,
    });
    return true;
  } finally {
    running.delete(plan.id);
    const fresh = loadPlans().find((row) => row.id === plan.id);
    const ranAt = new Date();
    if (!deferred && fresh && fresh.kind === plan.kind) {
      updatePlan(plan.id, {
        lastRunAt: ranAt.toISOString(),
        nextDueAt: planNextDueIso({ ...fresh, lastRunAt: ranAt.toISOString() }, ranAt),
      });
    }
  }
}

async function runCharacterLibScheduled(plan: CharacterLibPlan): Promise<void> {
  if (running.has(plan.id)) return;
  running.add(plan.id);
  const startedAt = new Date().toISOString();
  log.info(`到点刷新角色库（plan=${plan.id}）`);
  try {
    const result = await runCharacterLibPlan(new Date());
    if (!result.ok) log.info(`角色库刷新失败 plan=${plan.id} ${result.error ?? ''}`);
    else log.info(`角色库刷新完成 plan=${plan.id}`, result.summary);
    appendRun({
      planId: plan.id,
      kind: 'character-lib',
      startedAt,
      finishedAt: new Date().toISOString(),
      ok: result.ok,
      summary: { ...result.summary, logFile: result.logFile },
      error: result.error,
    });
  } finally {
    running.delete(plan.id);
    const fresh = loadPlans().find((row) => row.id === plan.id);
    const ranAt = new Date();
    if (fresh && isCharacterLibPlan(fresh)) {
      updatePlan(plan.id, {
        lastRunAt: ranAt.toISOString(),
        nextDueAt: planNextDueIso({ ...fresh, lastRunAt: ranAt.toISOString() }, ranAt),
      });
    }
  }
}

async function runComicResearchPlan(plan: ComicResearchPlan): Promise<void> {
  if (running.has(plan.id)) return;
  running.add(plan.id);
  const startedAt = new Date();
  try {
    log.info(`到点执行素材搜集（plan=${plan.id} due=${plan.nextDueAt}）`);
    const result = await runComicResearchOnce(plan);
    const finishedAt = new Date();
    appendRun({
      planId: plan.id,
      kind: 'comic-research',
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      ok: result.ok,
      summary: { ...result.summary, logFile: result.logFile },
      error: result.error,
    });
  } finally {
    running.delete(plan.id);
    const fresh = loadPlans().find((row) => row.id === plan.id);
    const ranAt = new Date();
    if (fresh && isComicResearchPlan(fresh)) {
      updatePlan(plan.id, {
        lastRunAt: ranAt.toISOString(),
        nextDueAt: planNextDueIso({ ...fresh, lastRunAt: ranAt.toISOString() }, ranAt),
      });
    }
  }
}

async function runLoraPullPlan(plan: LoraPullSchedulePlan): Promise<void> {
  if (running.has(plan.id)) return;
  running.add(plan.id);
  const startedAt = new Date();
  try {
    log.info(`到点执行拉取模型（plan=${plan.id} due=${plan.nextDueAt}）`);
    const result = await runLoraPullOnce(plan);
    const finishedAt = new Date();
    appendRun({
      planId: plan.id,
      kind: 'lora-pull',
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      ok: result.ok,
      summary: { ...result.summary, logFile: result.logFile },
      error: result.error,
    });
  } finally {
    running.delete(plan.id);
    const fresh = loadPlans().find((row) => row.id === plan.id);
    const ranAt = new Date();
    if (fresh && isLoraPullPlan(fresh)) {
      updatePlan(plan.id, {
        lastRunAt: ranAt.toISOString(),
        nextDueAt: planNextDueIso({ ...fresh, lastRunAt: ranAt.toISOString() }, ranAt),
      });
    }
  }
}

function duePlans(now = Date.now()) {
  return loadPlans().filter((plan) => {
    if (!plan.enabled || !plan.nextDueAt) return false;
    const due = Date.parse(plan.nextDueAt);
    return Number.isFinite(due) && due <= now;
  }).sort((a, b) => Date.parse(a.nextDueAt!) - Date.parse(b.nextDueAt!));
}

async function tick(): Promise<void> {
  if (disposed || ticking) return;
  ticking = true;
  try {
    const plans = loadPlans();
    const imagePlan = plans.find(isImagePlan);
    const today = new Date().toISOString().slice(0, 10);
    if (imagePlan && lastCleanupDay !== today) {
      lastCleanupDay = today;
      const removed = runScheduleCleanup(imagePlan);
      if (removed) log.info(`清理 ${removed} 条过期定时作业记录`);
    }

    for (const plan of duePlans()) {
      if (disposed || running.size || queueBusy() || runningComicJob()
        || isHotPipelineBusy() || currentGpuLease()) break;
      const start = plan.windowStart ?? imagePlan?.windowStart;
      const end = plan.windowEnd ?? imagePlan?.windowEnd;
      if (start && end && !isWithinWindow(new Date(), start, end)) continue;
      let completed = true;
      if (isImagePlan(plan)) completed = await runImagePlan(plan);
      else if (isLoraPullPlan(plan)) await runLoraPullPlan(plan);
      else if (isComicResearchPlan(plan)) await runComicResearchPlan(plan);
      else if (isHotComicPlan(plan) || isHotVideoPlan(plan)) completed = await runHotProductionProfile(plan, true);
      else if (isCharacterLibPlan(plan)) await runCharacterLibScheduled(plan);
      if (!completed) break;
      refreshPlanNextDue(true, plan.id, plan.nextDueAt);
    }
  } finally {
    ticking = false;
  }
}

/**
 * 独立 30 秒 tick，与 queue.boot() 的 1.5 秒作业调度分离，避免两层计时器争用。
 * startupReconcile 调用一次；只负责「到点插 queued 作业 / 拉取模型」与每日清理。
 */
export function bootSchedule(): void {
  if (disposed || timer) return;
  // 每个启用计划保留一次离线期间错过的执行。
  refreshPlanNextDue(true);
  timer = setInterval(() => {
    void tick().catch((error) => log.error('tick 失败', { error: String(error) }));
  }, TICK_MS);
  void tick().catch((error) => log.error('tick 失败', { error: String(error) }));
}

export function disposeSchedule(): void {
  disposed = true;
  if (timer) clearInterval(timer);
  timer = null;
}
