import { createLogger } from '../log.ts';
import { planNextDueIso } from './clock.ts';
import { runScheduleCleanup } from './cleanup.ts';
import { runLoraPullOnce } from './runner-lora.ts';
import { runComicResearchOnce } from './runner-research.ts';
import { runHotComicOnce } from './runner-hot-comic.ts';
import { runCharacterLibPlan } from './runner-character.ts';
import { isHotPipelineBusy } from './hot-pipeline.ts';
import { runHotVideoOnce } from './runner-hot-video.ts';
import { runScheduledOnce } from './runner.ts';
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
  type HotComicPlan,
  type HotVideoPlan,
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
      refreshPlanNextDue();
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
    refreshPlanNextDue();
    const recent = listRuns(planId, 1);
    const last = recent[0];
    return { ok: last?.ok ?? true, reason: last?.error, skipped: false };
  }
  if (isComicResearchPlan(plan)) {
    await runComicResearchPlan(plan);
    refreshPlanNextDue();
    const recent = listRuns(planId, 1);
    const last = recent[0];
    return { ok: last?.ok ?? true, reason: last?.error, skipped: false };
  }
  if (isHotComicPlan(plan)) {
    await runHotComicPlan(plan);
    refreshPlanNextDue();
    const recent = listRuns(planId, 1);
    const last = recent[0];
    return {
      ok: last?.ok ?? true,
      reason: last?.error,
      skipped: last?.summary?.skipped === 'comic-busy' || last?.summary?.skipped === 'pipeline-busy',
    };
  }
  if (isHotVideoPlan(plan)) {
    await runHotVideoPlan(plan);
    refreshPlanNextDue();
    const recent = listRuns(planId, 1);
    const last = recent[0];
    return {
      ok: last?.ok ?? true,
      reason: last?.error,
      skipped: last?.summary?.skipped === 'comic-busy' || last?.summary?.skipped === 'pipeline-busy',
    };
  }
  return { ok: false, reason: '未知计划类型' };
}

/** 把所有 enabled 计划的 nextDueAt 写回 plans.json，重启后可恢复。 */
export function refreshPlanNextDue(): void {
  const plans = loadPlans();
  let changed = false;
  const next = plans.map((plan) => {
    if (!plan.enabled) return plan;
    const nextDueAt = planNextDueIso(plan);
    if (nextDueAt !== plan.nextDueAt) {
      changed = true;
      return { ...plan, nextDueAt };
    }
    return plan;
  });
  if (changed) savePlans(next);
}

async function runImagePlan(plan: ImageSchedulePlan): Promise<void> {
  if (running.has(plan.id)) return;
  running.add(plan.id);
  const startedAt = new Date();
  try {
    log.info(`到点执行生图（plan=${plan.id} due=${plan.nextDueAt}）`);
    const result = await runScheduledOnce({ plan });
    const finishedAt = new Date();
    if (result.skipped && result.reason?.includes('队列忙')) return;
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
  } finally {
    running.delete(plan.id);
  }
}

async function runHotComicPlan(plan: HotComicPlan): Promise<void> {
  if (running.has(plan.id)) return;
  if (isHotPipelineBusy() && !running.has(plan.id)) return;
  running.add(plan.id);
  const startedAt = new Date();
  try {
    log.info(`到点执行热点出漫画（plan=${plan.id} due=${plan.nextDueAt}）`);
    const result = await runHotComicOnce(plan);
    const finishedAt = new Date();
    appendRun({
      planId: plan.id,
      kind: 'hot-comic',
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
    if (fresh && isHotComicPlan(fresh)) {
      updatePlan(plan.id, {
        lastRunAt: ranAt.toISOString(),
        nextDueAt: planNextDueIso({ ...fresh, lastRunAt: ranAt.toISOString() }, ranAt),
      });
    }
  }
}

async function runHotVideoPlan(plan: HotVideoPlan): Promise<void> {
  if (running.has(plan.id)) return;
  if (isHotPipelineBusy() && !running.has(plan.id)) return;
  running.add(plan.id);
  const startedAt = new Date();
  try {
    log.info(`到点执行热点有声成片（plan=${plan.id} due=${plan.nextDueAt}）`);
    const result = await runHotVideoOnce(plan);
    const finishedAt = new Date();
    appendRun({
      planId: plan.id,
      kind: 'hot-video',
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
    if (fresh && isHotVideoPlan(fresh)) {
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
  });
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

    const tasks = duePlans().map(async (plan) => {
      if (isImagePlan(plan)) await runImagePlan(plan);
      else if (isLoraPullPlan(plan)) await runLoraPullPlan(plan);
      else if (isComicResearchPlan(plan)) await runComicResearchPlan(plan);
      else if (isHotComicPlan(plan)) await runHotComicPlan(plan);
      else if (isHotVideoPlan(plan)) await runHotVideoPlan(plan);
      else if (isCharacterLibPlan(plan)) await runCharacterLibScheduled(plan);
    });
    if (tasks.length) await Promise.all(tasks);

    refreshPlanNextDue();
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
  refreshPlanNextDue();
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