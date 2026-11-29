import { randomUUID } from 'node:crypto';
import { dailySchedule, nextReservedTimes, planNextDueIso, reservedMinutes } from './clock.ts';
import { isSchedulePlanRunning, refreshPlanNextDue, runSchedulePlanNow } from './loop.ts';
import { listScheduledJobs } from './runner.ts';
import { listRuns } from './runs.ts';
import { getPlan, loadPlans, normalizeHotTopic, savePlans, updatePlan } from './store.ts';
import {
  DEFAULT_IMAGE_PLAN,
  isCharacterLibPlan,
  isComicResearchPlan,
  isHotComicPlan,
  isHotVideoPlan,
  isImagePlan,
  isLoraPullPlan,
  type ComicResearchPlan,
  type HotComicPlan,
  type HotVideoPlan,
  type ImageSchedulePlan,
  type LoraPullSchedulePlan,
  type SchedulePlan,
} from './types.ts';
import { validatePlanPatch } from './validate.ts';

function enrichPlans(plans: SchedulePlan[]): SchedulePlan[] {
  const reservations = nextReservedTimes(plans);
  return plans.map(plan => ({
    ...plan,
    nextDueAt: plan.enabled ? plan.nextDueAt ?? reservations.get(plan.id) : undefined,
  }));
}

function mergeImagePlan(current: ImageSchedulePlan, body: Record<string, unknown>): ImageSchedulePlan {
  const next = structuredClone(current);
  if (typeof body.enabled === 'boolean') next.enabled = body.enabled;
  if (body.intervalMinutes != null) next.intervalMinutes = Number(body.intervalMinutes);
  if (typeof body.windowStart === 'string') next.windowStart = body.windowStart;
  if (typeof body.windowEnd === 'string') next.windowEnd = body.windowEnd;
  if (body.loraCount === 2 || body.loraCount === 3) next.loraCount = body.loraCount;
  if (body.runCount != null) next.runCount = Number(body.runCount);
  if (body.image && typeof body.image === 'object' && !Array.isArray(body.image)) {
    const image = body.image as Record<string, unknown>;
    if (image.width != null) next.image.width = Number(image.width);
    if (image.height != null) next.image.height = Number(image.height);
    if (typeof image.modelVersion === 'string') next.image.modelVersion = image.modelVersion;
    if (typeof image.negative === 'string') next.image.negative = image.negative;
  }
  if (body.retention && typeof body.retention === 'object' && !Array.isArray(body.retention)) {
    const retention = body.retention as Record<string, unknown>;
    if (retention.days != null) next.retention.days = Number(retention.days);
    if (typeof retention.deleteImages === 'boolean') next.retention.deleteImages = retention.deleteImages;
  }
  return next;
}

function mergeComicResearchPlan(current: ComicResearchPlan, body: Record<string, unknown>): ComicResearchPlan {
  const next = structuredClone(current);
  if (typeof body.enabled === 'boolean') next.enabled = body.enabled;
  if (body.intervalHours != null) next.intervalHours = Math.round(Number(body.intervalHours));
  if (Array.isArray(body.sources)) {
    next.sources = body.sources.filter((s): s is string => typeof s === 'string' && s.trim().length > 0);
  }
  return next;
}

function mergeHotComicPlan(current: HotComicPlan, body: Record<string, unknown>): HotComicPlan {
  const next = structuredClone(current);
  if (typeof body.enabled === 'boolean') next.enabled = body.enabled;
  if (body.intervalHours != null) next.intervalHours = Math.round(Number(body.intervalHours));
  if (body.pages != null) next.pages = Math.round(Number(body.pages));
  if (body.shotStyle === 'wide' || body.shotStyle === 'balanced' || body.shotStyle === 'closeup') next.shotStyle = body.shotStyle;
  return next;
}

function mergeHotVideoPlan(current: HotVideoPlan, body: Record<string, unknown>): HotVideoPlan {
  const next = structuredClone(current);
  if (typeof body.enabled === 'boolean') next.enabled = body.enabled;
  if (body.intervalHours != null) next.intervalHours = Math.round(Number(body.intervalHours));
  if (body.videoSize === 'vertical' || body.videoSize === 'horizontal') next.videoSize = body.videoSize;
  if (body.pages != null) next.pages = Math.round(Number(body.pages));
  if (body.shotStyle === 'wide' || body.shotStyle === 'balanced' || body.shotStyle === 'closeup') {
    next.shotStyle = body.shotStyle;
  }
  /*
   * 2026-11-23：界面上的「自定义一条」和演出参数原来在这里被丢掉
   * —— 保存成功但字段没进磁盘，等于填了白填。
   */
  if (body.director === true || body.director === false) next.director = body.director;
  if (body.maxPanels != null) next.maxPanels = Math.max(2, Math.min(4, Math.round(Number(body.maxPanels))));
  if (body.flipSeconds != null) next.flipSeconds = Math.max(0, Math.min(2, Number(body.flipSeconds)));
  if (body.pageMode === true || body.pageMode === false) next.pageMode = body.pageMode;
  /*
   * 2026-11-24 分步配置：这些字段必须先过 merge 才能进计划。
   * 上次 custom 就是这么丢的 —— merge 里没写，保存成功但磁盘没变。
   */
  const asObj = (value: unknown) =>
    value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  const asNum = (value: unknown, min: number, max: number) => {
    if (value == null) return undefined;
    const n = Number(value);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : undefined;
  };
  const asBool = (value: unknown) => (typeof value === 'boolean' ? value : undefined);
  const asStr = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

  const bgm = asObj(body.bgm);
  if (bgm) {
    next.bgm = {
      mode: bgm.mode === 'file' ? 'file' : 'auto',
      ...(asStr(bgm.file) ? { file: asStr(bgm.file) } : {}),
      ...(asNum(bgm.volume, 0, 1) !== undefined ? { volume: asNum(bgm.volume, 0, 1) } : {}),
      ...(asBool(bgm.duck) !== undefined ? { duck: asBool(bgm.duck) } : {}),
      ...(asBool(bgm.loop) !== undefined ? { loop: asBool(bgm.loop) } : {}),
    };
  }
  const subtitle = asObj(body.subtitle);
  if (subtitle) {
    next.subtitle = {
      ...(asNum(subtitle.scaleRatio, 0.4, 2) !== undefined ? { scaleRatio: asNum(subtitle.scaleRatio, 0.4, 2) } : {}),
      ...(asNum(subtitle.bottomMarginRatio, 0, 0.3) !== undefined
        ? { bottomMarginRatio: asNum(subtitle.bottomMarginRatio, 0, 0.3) }
        : {}),
      ...(asBool(subtitle.showSpeaker) !== undefined ? { showSpeaker: asBool(subtitle.showSpeaker) } : {}),
    };
  }
  const words = asObj(body.words);
  if (words) {
    next.words = {
      on: asBool(words.on) ?? true,
      position: (['auto', 'tl', 'tr', 'bl', 'br', 'center'] as const).includes(words.position as never)
        ? (words.position as 'auto')
        : 'auto',
      ...(asNum(words.scaleRatio, 0.05, 0.4) !== undefined ? { scaleRatio: asNum(words.scaleRatio, 0.05, 0.4) } : {}),
      ...(asStr(words.color) ? { color: asStr(words.color) } : {}),
      ...(asStr(words.outline) ? { outline: asStr(words.outline) } : {}),
      ...(asNum(words.outlineWidth, 0, 0.3) !== undefined ? { outlineWidth: asNum(words.outlineWidth, 0, 0.3) } : {}),
      ...(asNum(words.rotate, -45, 45) !== undefined ? { rotate: asNum(words.rotate, -45, 45) } : {}),
      ...(asNum(words.holdSeconds, 0.2, 3) !== undefined ? { holdSeconds: asNum(words.holdSeconds, 0.2, 3) } : {}),
      ...(words.enter === 'fade' || words.enter === 'pop' || words.enter === 'none' ? { enter: words.enter } : {}),
    };
  }
  const sfx = asObj(body.sfx);
  if (sfx && asBool(sfx.on) !== undefined) next.sfx = { on: asBool(sfx.on) };
  const genChecks = asObj(body.genChecks);
  if (genChecks) {
    next.genChecks = {
      ...(asBool(genChecks.flat) !== undefined ? { flat: asBool(genChecks.flat) } : {}),
      ...(asBool(genChecks.drift) !== undefined ? { drift: asBool(genChecks.drift) } : {}),
      ...(asNum(genChecks.maxRetry, 0, 32) !== undefined ? { maxRetry: Math.round(asNum(genChecks.maxRetry, 0, 32)!) } : {}),
    };
  }
  const dub = asObj(body.dub);
  if (dub && asNum(dub.gapSeconds, 0, 3) !== undefined) next.dub = { gapSeconds: asNum(dub.gapSeconds, 0, 3) };
  if (asNum(body.fps, 12, 60) !== undefined) next.fps = Math.round(asNum(body.fps, 12, 60)!);

  return next;
}

function mergeLoraPullPlan(current: LoraPullSchedulePlan, body: Record<string, unknown>): LoraPullSchedulePlan {
  const next = structuredClone(current);
  if (typeof body.enabled === 'boolean') next.enabled = body.enabled;
  if (typeof body.dailyAt === 'string') next.dailyAt = body.dailyAt;
  if (body.maxDownloads != null) next.maxDownloads = Math.round(Number(body.maxDownloads));
  if (body.minMB != null) next.minMB = Number(body.minMB);
  if (body.maxMB != null) next.maxMB = Number(body.maxMB);
  if (typeof body.autoImport === 'boolean') next.autoImport = body.autoImport;
  if (typeof body.syncManifest === 'boolean') next.syncManifest = body.syncManifest;
  return next;
}

function normalizePutPatches(body: unknown): Array<Record<string, unknown> & { id: string }> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('请求体须为对象');
  const row = body as Record<string, unknown>;
  if (Array.isArray(row.plans)) {
    const patches = row.plans.filter((item) => item && typeof item === 'object' && !Array.isArray(item)) as Record<string, unknown>[];
    return patches.map((patch) => {
      if (typeof patch.id !== 'string' || !patch.id.trim()) throw new Error('plans 条目缺少 id');
      return { ...patch, id: patch.id.trim() };
    });
  }
  if (typeof row.id === 'string' && row.id.trim()) {
    return [{ ...row, id: row.id.trim() }];
  }
  /** 向后兼容：旧 PUT 体直接改生图计划 */
  return [{ id: DEFAULT_IMAGE_PLAN.id, ...row }];
}

export function scheduleGet() {
  const plans = enrichPlans(loadPlans());
  const runs = listRuns();
  const jobs = listScheduledJobs(50);
  const running = plans.filter((plan) => isSchedulePlanRunning(plan.id)).map((plan) => plan.id);
  const image = plans.find(isImagePlan);
  return {
    ok: true,
    plans,
    runs,
    jobs,
    running,
    overview: scheduleOverview(plans),
    /** @deprecated 旧 UI 字段；保留兼容 */
    plan: image,
  };
}

const taskLabels = {
  image: '生图定时',
  'lora-pull': '拉取模型',
  'comic-research': '素材搜集',
  'hot-comic': '漫画',
  'hot-video': '有声视频',
  'character-lib': '角色库更新',
} satisfies Record<SchedulePlan['kind'], string>;

function scheduleOverview(plans: SchedulePlan[]) {
  const { windowStart, windowEnd } = plans.find(isImagePlan) ?? DEFAULT_IMAGE_PLAN;
  return {
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    windowStart,
    windowEnd,
    slots: dailySchedule(plans),
    plans: plans.map(plan => {
      const label = taskLabels[plan.kind];
      const isHot = isHotComicPlan(plan) || isHotVideoPlan(plan);
      return {
        id: plan.id,
        kind: plan.kind,
        enabled: plan.enabled,
        reservedMinutes: reservedMinutes[plan.kind],
        groupId: isHot ? 'hot' : plan.kind,
        groupLabel: isHot ? '热点制作' : label,
        label: isHot ? plan.profileName || label : label,
      };
    }),
  };
}

export function scheduleOverviewGet() {
  return scheduleOverview(loadPlans());
}

export function scheduleReload() {
  refreshPlanNextDue(true);
  return { ok: true, overview: scheduleOverview(loadPlans()) };
}

function requireProfileName(value: unknown): string {
  const name = typeof value === 'string' ? value.trim() : '';
  if (!name || name.length > 40) throw new Error('配置名称须为 1–40 个字符');
  return name;
}

export function scheduleCreateProfile(body: unknown) {
  const row = body as Record<string, unknown> | null;
  const sourceId = typeof row?.sourceId === 'string' ? row.sourceId : '';
  const plans = loadPlans();
  const source = plans.find(plan => plan.id === sourceId);
  if (!source || (!isHotComicPlan(source) && !isHotVideoPlan(source))) throw new Error('请选择要复制的热点制作配置');
  const profile = {
    ...source,
    id: source.kind + '-' + randomUUID(),
    profileName: requireProfileName(row?.profileName),
    enabled: false,
    nextDueAt: undefined,
    lastRunAt: undefined,
  };
  savePlans([...plans, profile]);
  return { ok: true, profile };
}

export function schedulePut(body: unknown) {
  const patches = normalizePutPatches(body);
  let sharedWindowChanged = false;
  for (const patch of patches) {
    const id = patch.id;
    const current = getPlan(id);
    if (!current) throw new Error(`计划不存在：${id}`);
    let merged: SchedulePlan;
    if (isImagePlan(current)) {
      merged = mergeImagePlan(current, patch);
      sharedWindowChanged ||= merged.windowStart !== current.windowStart || merged.windowEnd !== current.windowEnd;
      const issue = validatePlanPatch('image', {
        intervalMinutes: merged.intervalMinutes,
        windowStart: merged.windowStart,
        windowEnd: merged.windowEnd,
        image: merged.image,
        loraCount: merged.loraCount,
        runCount: merged.runCount,
        retention: merged.retention,
      });
      if (issue) throw new Error(issue);
    } else if (isLoraPullPlan(current)) {
      merged = mergeLoraPullPlan(current, patch);
      const issue = validatePlanPatch('lora-pull', {
        dailyAt: merged.dailyAt,
        maxDownloads: merged.maxDownloads,
        minMB: merged.minMB,
        maxMB: merged.maxMB,
      });
      if (issue) throw new Error(issue);
    } else if (isComicResearchPlan(current)) {
      merged = mergeComicResearchPlan(current, patch);
      const issue = validatePlanPatch('comic-research', {
        intervalHours: merged.intervalHours,
        sources: merged.sources,
      });
      if (issue) throw new Error(issue);
    } else if (isHotComicPlan(current)) {
      merged = mergeHotComicPlan(current, patch);
      const issue = validatePlanPatch('hot-comic', { intervalHours: merged.intervalHours, pages: merged.pages });
      if (issue) throw new Error(issue);
    } else if (isHotVideoPlan(current)) {
      merged = mergeHotVideoPlan(current, patch);
      const issue = validatePlanPatch('hot-video', {
        intervalHours: merged.intervalHours,
        videoSize: merged.videoSize,
        pages: merged.pages,
      });
      if (issue) throw new Error(issue);
    } else if (isCharacterLibPlan(current)) {
      merged = {
        ...current,
        enabled: typeof patch.enabled === 'boolean' ? patch.enabled : current.enabled,
        dailyAt: typeof patch.dailyAt === 'string' ? patch.dailyAt.trim() : current.dailyAt,
      };
      const issue = validatePlanPatch('character-lib', merged);
      if (issue) throw new Error(issue);
    } else {
      throw new Error(`未知计划类型：${id}`);
    }
    if (isHotComicPlan(merged) || isHotVideoPlan(merged)) {
      if (patch.profileName != null) merged.profileName = requireProfileName(patch.profileName);
      if (patch.custom !== undefined) {
        merged.custom = normalizeHotTopic(patch.custom);
        if (patch.custom !== null && !merged.custom) throw new Error('自定义题目不能为空');
        const issue = validatePlanPatch('hot-video', { custom: merged.custom });
        if (issue) throw new Error(issue);
      }
    }
    if (!isImagePlan(merged) && patch.intervalMinutes != null) {
      const interval = Number(patch.intervalMinutes);
      if (!Number.isInteger(interval) || interval < 5 || interval > 1440) {
        throw new Error('间隔须为 5–1440 分钟的整数');
      }
      merged.intervalMinutes = interval;
    }
    if (!isImagePlan(merged) && patch.intervalMinutes == null && patch.intervalHours != null && 'intervalHours' in merged) {
      merged.intervalMinutes = merged.intervalHours * 60;
    }
    if (!isImagePlan(merged) && patch.offsetMinutes != null) {
      const offset = Number(patch.offsetMinutes);
      if (!Number.isInteger(offset) || offset < 0 || offset >= 1440) {
        throw new Error('起跑偏移须为 0–1439 分钟的整数');
      }
      merged.offsetMinutes = offset;
    }
    updatePlan(id, { ...merged, nextDueAt: planNextDueIso(merged) });
  }
  refreshPlanNextDue(!sharedWindowChanged);
  const plans = enrichPlans(loadPlans());
  const image = plans.find(isImagePlan);
  return {
    ok: true,
    plans,
    overview: scheduleOverview(plans),
    /** @deprecated */
    plan: image,
  };
}

export async function scheduleRunNow(body?: unknown) {
  let planId = DEFAULT_IMAGE_PLAN.id;
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    const row = body as Record<string, unknown>;
    if (typeof row.planId === 'string' && row.planId.trim()) planId = row.planId.trim();
    else if (typeof row.id === 'string' && row.id.trim()) planId = row.id.trim();
    else if (Number.isFinite(Number(row.count))) {
      /** @deprecated 旧「立即跑 N 次」count 参数，仍只跑生图一次 */
      planId = DEFAULT_IMAGE_PLAN.id;
    }
  }
  const result = await runSchedulePlanNow(planId);
  if (!result.skipped) refreshPlanNextDue(true, planId);
  return {
    ok: result.ok,
    planId,
    jobId: result.jobId,
    jobIds: result.jobIds,
    skipped: result.skipped ?? false,
    reason: result.reason,
  };
}

export function scheduleDefaults() {
  return enrichPlans(loadPlans());
}
