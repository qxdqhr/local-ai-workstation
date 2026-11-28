import { listLoras } from '../comic/loras.ts';
import { currentDefaultModelVersion } from '../comic/models.ts';
import { pickRandomLoras } from '../comic/random-lora-pick.ts';
import { enqueueImageJob } from '../create-job.ts';
import { pickRandomPrompts } from '../prompts/random-pick.ts';
import { PromptStore } from '../prompts/store.ts';
import { isBlockedPrompt, readJobPromptLists } from '../prompts/job-prompt-lists.ts';
import { boot } from '../queue.ts';
import { listJobs } from '../store.ts';
import { serviceViews, startService, syncServices } from '../services.ts';
import { isWithinWindow, planNextDueIso } from './clock.ts';
import { loadPlan, savePlan } from './store.ts';
import type { ImageSchedulePlan } from './types.ts';

const LOG = '[workstation schedule]';

export interface ScheduleRunResult {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  jobId?: string;
  jobIds?: string[];
}

function mergeTriggers(positive: string, triggers: string[]): string {
  let out = positive || '';
  for (const raw of triggers) {
    const token = String(raw).trim();
    if (!token) continue;
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!new RegExp(`(?:^|[\\s,])${escaped}(?:$|[\\s,])`, 'i').test(out)) {
      out = out ? `${out}, ${token}` : token;
    }
  }
  return out;
}

export function queueBusy(): boolean {
  return listJobs().some((job) => job.status === 'running' || job.status === 'queued');
}

export function listScheduledJobs(limit = 10) {
  return listJobs().filter((job) => job.input?.scheduled === true).slice(0, limit);
}

async function ensureComfyUI(): Promise<void> {
  await syncServices();
  const views = await serviceViews();
  const row = views.find((s) => s.id === 'comfyui');
  if (row?.listening) return;
  try {
    await startService('comfyui');
  } catch (error) {
    console.warn(LOG, 'ComfyUI 拉起失败', error instanceof Error ? error.message : String(error));
  }
}

function resolveModelVersion(plan: ImageSchedulePlan): string {
  const configured = plan.image.modelVersion?.trim();
  if (configured) return configured;
  return currentDefaultModelVersion();
}

function buildJobBody(plan: ImageSchedulePlan) {
  const library = new PromptStore().read().library;
  const blocked = readJobPromptLists().blocked;
  for (let attempt = 0; attempt < 32; attempt++) {
    const body = drawJobBody(plan, library);
    if (!isBlockedPrompt(body, blocked)) return body;
  }
  throw new Error('已重抽 32 次，未找到黑名单之外的提示词组合');
}

function drawJobBody(plan: ImageSchedulePlan, library: ReturnType<PromptStore['read']>['library']) {
  const modelVersion = resolveModelVersion(plan);
  const promptRes = pickRandomPrompts(library, {});
  if (promptRes.empty || !promptRes.positive.trim()) throw new Error('随机提示词池为空');
  const loraRes = pickRandomLoras(listLoras(), { count: plan.loraCount, modelVersion });
  if (loraRes.empty || !loraRes.loras.length) throw new Error('随机 LoRA 池为空');
  const positive = mergeTriggers(promptRes.positive, loraRes.triggers);
  const loras = loraRes.loras.map((l) => ({
    name: l.name,
    strength_model: l.strength_model,
    strength_clip: l.strength_clip,
    trigger: l.trigger || '',
    enabled: true,
  }));
  return {
    type: 'image',
    modelVersion,
    positive,
    negative: plan.image.negative ?? '',
    loras,
    seed: '',
    width: plan.image.width,
    height: plan.image.height,
    scheduled: true,
    randomPromptSources: promptRes.picks,
    randomLoraSources: loraRes.loras.map((l) => ({
      name: l.name,
      kind: l.kind,
      strength_model: l.strength_model,
      strength_clip: l.strength_clip,
      strengthSource: l.strengthSource,
    })),
  };
}

function touchSuccess(plan: ImageSchedulePlan, jobId: string, ranAt: Date): ImageSchedulePlan {
  const next: ImageSchedulePlan = {
    ...plan,
    lastRunAt: ranAt.toISOString(),
    lastJobId: jobId,
    nextDueAt: planNextDueIso({ ...plan, lastRunAt: ranAt.toISOString(), lastJobId: jobId }, ranAt),
  };
  savePlan(next);
  return next;
}

export async function runScheduledOnce(options: { ignoreWindow?: boolean; plan?: ImageSchedulePlan } = {}): Promise<ScheduleRunResult> {
  const plan = options.plan ?? loadPlan();
  if (!options.ignoreWindow && !isWithinWindow(new Date(), plan.windowStart, plan.windowEnd)) {
    return { ok: false, skipped: true, reason: '当前不在活跃窗口内' };
  }
  if (queueBusy()) {
    console.log(LOG, '跳过：队列忙');
    return { ok: false, skipped: true, reason: '队列忙：已有进行中或排队中的作业' };
  }
  try {
    await ensureComfyUI();
    const body = buildJobBody(plan);
    const job = enqueueImageJob(body);
    boot();
    touchSuccess(plan, job.id, new Date());
    console.log(LOG, `已插入定时作业 ${job.id}`);
    return { ok: true, jobId: job.id };
  } catch (error) {
    console.error(LOG, error instanceof Error ? error.message : String(error));
    return { ok: false, reason: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * 「立即跑」：一次提交 count 个随机作业。
 *
 * 和自动定时的区别说明白：自动那次仍然是一次一个，并且队列忙就跳过；
 * 手动这里是用户明确要求排队，所以**不看队列忙**（否则第一个入队后
 * 后面全被「队列忙」挡掉，数量永远只能是 1）。
 * 每个作业各自独立抽角色/场景/作品与 LoRA，不是同一组复制 N 份。
 */
export async function runScheduledBatch(options: {
  count?: number;
  ignoreWindow?: boolean;
  plan?: ImageSchedulePlan;
} = {}): Promise<ScheduleRunResult> {
  const plan = options.plan ?? loadPlan();
  if (!options.ignoreWindow && !isWithinWindow(new Date(), plan.windowStart, plan.windowEnd)) {
    return { ok: false, skipped: true, reason: '当前不在活跃窗口内', jobIds: [] };
  }
  const requested = Math.round(Number(options.count));
  const count = Math.max(1, Math.min(12, Number.isFinite(requested) ? requested : 1));
  await ensureComfyUI();
  const jobIds: string[] = [];
  let failure = '';
  for (let index = 0; index < count; index += 1) {
    try {
      const job = enqueueImageJob(buildJobBody(plan));
      jobIds.push(job.id);
    } catch (error) {
      failure = error instanceof Error ? error.message : String(error);
      console.error(LOG, `第 ${index + 1}/${count} 个没提交成功：${failure}`);
      break;
    }
  }
  if (!jobIds.length) return { ok: false, reason: failure || '没有提交成功', jobIds: [] };
  touchSuccess(plan, jobIds[jobIds.length - 1], new Date());
  console.log(LOG, `立即提交 ${jobIds.length} 个定时作业`);
  return { ok: true, jobId: jobIds[jobIds.length - 1], jobIds, ...(failure ? { reason: failure } : {}) };
}
