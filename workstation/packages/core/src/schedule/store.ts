import fs from 'node:fs';
import path from 'node:path';
import { workstationRoot } from '../config.ts';
import {
  DEFAULT_CHARACTER_LIB_PLAN,
  DEFAULT_COMIC_RESEARCH_PLAN,
  DEFAULT_HOT_COMIC_PLAN,
  DEFAULT_HOT_VIDEO_PLAN,
  DEFAULT_IMAGE_PLAN,
  DEFAULT_LORA_PULL_PLAN,
  DEFAULT_PLANS,
  isCharacterLibPlan,
  isComicResearchPlan,
  isHotComicPlan,
  isHotVideoPlan,
  isImagePlan,
  type ComicResearchPlan,
  type HotComicPlan,
  type HotVideoPlan,
  type ImageSchedulePlan,
  type LoraPullSchedulePlan,
  type SchedulePlan,
} from './types.ts';

function scheduleDir() {
  return path.join(workstationRoot(), 'data', 'schedule');
}

/** 旧单计划文件路径（仅迁移检测用） */
export function planFile() {
  return path.join(scheduleDir(), 'plan.json');
}

export function plansFile() {
  return path.join(scheduleDir(), 'plans.json');
}

function backupDir() {
  return path.join(scheduleDir(), 'backups');
}

function legacyStamp(): string {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

function normalizeImagePlan(raw: unknown, base: ImageSchedulePlan): ImageSchedulePlan {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const row = raw as Record<string, unknown>;
  const out = structuredClone(base);
  if (typeof row.id === 'string') out.id = row.id;
  if (typeof row.enabled === 'boolean') out.enabled = row.enabled;
  if (Number.isFinite(row.intervalMinutes)) out.intervalMinutes = Number(row.intervalMinutes);
  if (typeof row.windowStart === 'string') out.windowStart = row.windowStart;
  if (typeof row.windowEnd === 'string') out.windowEnd = row.windowEnd;
  if (row.image && typeof row.image === 'object' && !Array.isArray(row.image)) {
    const image = row.image as Record<string, unknown>;
    if (Number.isFinite(image.width)) out.image.width = Number(image.width);
    if (Number.isFinite(image.height)) out.image.height = Number(image.height);
    if (typeof image.modelVersion === 'string') out.image.modelVersion = image.modelVersion;
    if (typeof image.negative === 'string') out.image.negative = image.negative;
  }
  if (row.loraCount === 2 || row.loraCount === 3) out.loraCount = row.loraCount;
  if (Number.isFinite(row.runCount)) {
    out.runCount = Math.max(1, Math.min(12, Math.round(Number(row.runCount))));
  }
  if (row.retention && typeof row.retention === 'object' && !Array.isArray(row.retention)) {
    const retention = row.retention as Record<string, unknown>;
    if (Number.isFinite(retention.days)) out.retention.days = Number(retention.days);
    if (typeof retention.deleteImages === 'boolean') out.retention.deleteImages = retention.deleteImages;
  }
  if (typeof row.lastRunAt === 'string') out.lastRunAt = row.lastRunAt;
  if (typeof row.lastJobId === 'string') out.lastJobId = row.lastJobId;
  if (typeof row.nextDueAt === 'string') out.nextDueAt = row.nextDueAt;
  return out;
}

function normalizeLoraPullPlan(raw: unknown, base: LoraPullSchedulePlan): LoraPullSchedulePlan {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const row = raw as Record<string, unknown>;
  const out = structuredClone(base);
  if (typeof row.id === 'string') out.id = row.id;
  if (typeof row.enabled === 'boolean') out.enabled = row.enabled;
  if (typeof row.dailyAt === 'string') out.dailyAt = row.dailyAt;
  if (Number.isFinite(row.maxDownloads)) out.maxDownloads = Math.max(1, Math.round(Number(row.maxDownloads)));
  if (Number.isFinite(row.minMB)) out.minMB = Number(row.minMB);
  if (Number.isFinite(row.maxMB)) out.maxMB = Number(row.maxMB);
  if (typeof row.autoImport === 'boolean') out.autoImport = row.autoImport;
  if (typeof row.syncManifest === 'boolean') out.syncManifest = row.syncManifest;
  if (typeof row.lastRunAt === 'string') out.lastRunAt = row.lastRunAt;
  if (typeof row.nextDueAt === 'string') out.nextDueAt = row.nextDueAt;
  return out;
}

function normalizeComicResearchPlan(raw: unknown, base: ComicResearchPlan): ComicResearchPlan {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const row = raw as Record<string, unknown>;
  const out = structuredClone(base);
  if (typeof row.id === 'string') out.id = row.id;
  if (typeof row.enabled === 'boolean') out.enabled = row.enabled;
  if (Number.isFinite(row.intervalHours)) {
    out.intervalHours = Math.max(1, Math.min(24, Math.round(Number(row.intervalHours))));
  }
  if (Array.isArray(row.sources)) {
    const sources = row.sources.filter((s): s is string => typeof s === 'string' && s.trim().length > 0);
    if (sources.length) out.sources = sources;
  }
  if (typeof row.lastRunAt === 'string') out.lastRunAt = row.lastRunAt;
  if (typeof row.nextDueAt === 'string') out.nextDueAt = row.nextDueAt;
  return out;
}

export function normalizeHotTopic(value: unknown): HotVideoPlan['custom'] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const row = value as Record<string, unknown>;
  const title = typeof row.title === 'string' ? row.title.trim() : '';
  if (!title) return undefined;
  return {
    title,
    ...(typeof row.note === 'string' ? { note: row.note } : {}),
    ...(Array.isArray(row.cast) ? { cast: row.cast.map(item => String(item).trim()).filter(Boolean) } : {}),
    ...(typeof row.lora === 'string' && row.lora ? { lora: row.lora } : {}),
  };
}

function normalizeHotComicPlan(raw: unknown, base: HotComicPlan): HotComicPlan {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const row = raw as Record<string, unknown>;
  const out = structuredClone(base);
  if (typeof row.profileName === 'string' && row.profileName.trim()) out.profileName = row.profileName.trim().slice(0, 40);
  out.custom = normalizeHotTopic(row.custom);
  if (typeof row.id === 'string') out.id = row.id;
  if (typeof row.enabled === 'boolean') out.enabled = row.enabled;
  if (Number.isFinite(row.intervalHours)) {
    out.intervalHours = Math.max(1, Math.min(24, Math.round(Number(row.intervalHours))));
  }
  if (Number.isFinite(row.pages)) {
    const p = Math.round(Number(row.pages));
    if (p >= 2 && p <= 32 && p % 2 === 0) out.pages = p;
  }
  if (row.shotStyle === 'wide' || row.shotStyle === 'balanced' || row.shotStyle === 'closeup') {
    out.shotStyle = row.shotStyle;
  }
  if (typeof row.lastRunAt === 'string') out.lastRunAt = row.lastRunAt;
  if (typeof row.nextDueAt === 'string') out.nextDueAt = row.nextDueAt;
  return out;
}

function normalizeHotVideoPlan(raw: unknown, base: HotVideoPlan): HotVideoPlan {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const row = raw as Record<string, unknown>;
  const out = structuredClone(base);
  if (typeof row.profileName === 'string' && row.profileName.trim()) out.profileName = row.profileName.trim().slice(0, 40);
  out.custom = normalizeHotTopic(row.custom);
  if (typeof row.id === 'string') out.id = row.id;
  if (typeof row.enabled === 'boolean') out.enabled = row.enabled;
  if (Number.isFinite(row.intervalHours)) {
    out.intervalHours = Math.max(1, Math.min(24, Math.round(Number(row.intervalHours))));
  }
  if (row.videoSize === 'vertical' || row.videoSize === 'horizontal') out.videoSize = row.videoSize;
  // 2026-11-24：分步配置新增的字段（不写进来就会「保存成功但不落盘」）
  const obj = (value: unknown) => (value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null);
  const num = (value: unknown, min: number, max: number) => {
    const n = Number(value);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : undefined;
  };
  const str = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined);
  const bool = (value: unknown) => (typeof value === 'boolean' ? value : undefined);

  const bgm = obj(row.bgm);
  if (bgm) {
    out.bgm = {
      mode: bgm.mode === 'file' ? 'file' : 'auto',
      ...(str(bgm.file) ? { file: str(bgm.file) } : {}),
      ...(num(bgm.volume, 0, 1) !== undefined ? { volume: num(bgm.volume, 0, 1) } : {}),
      ...(bool(bgm.duck) !== undefined ? { duck: bool(bgm.duck) } : {}),
      ...(bool(bgm.loop) !== undefined ? { loop: bool(bgm.loop) } : {}),
    };
  }
  const subtitle = obj(row.subtitle);
  if (subtitle) {
    out.subtitle = {
      ...(num(subtitle.scaleRatio, 0.4, 2) !== undefined ? { scaleRatio: num(subtitle.scaleRatio, 0.4, 2) } : {}),
      ...(num(subtitle.bottomMarginRatio, 0, 0.3) !== undefined ? { bottomMarginRatio: num(subtitle.bottomMarginRatio, 0, 0.3) } : {}),
      ...(bool(subtitle.showSpeaker) !== undefined ? { showSpeaker: bool(subtitle.showSpeaker) } : {}),
    };
  }
  const words = obj(row.words);
  if (words) {
    out.words = {
      on: bool(words.on) ?? true,
      position: (['auto', 'tl', 'tr', 'bl', 'br', 'center'] as const).includes(words.position as never)
        ? (words.position as 'auto')
        : 'auto',
      ...(num(words.scaleRatio, 0.05, 0.4) !== undefined ? { scaleRatio: num(words.scaleRatio, 0.05, 0.4) } : {}),
      ...(str(words.color) ? { color: str(words.color) } : {}),
      ...(str(words.outline) ? { outline: str(words.outline) } : {}),
      ...(num(words.outlineWidth, 0, 0.3) !== undefined ? { outlineWidth: num(words.outlineWidth, 0, 0.3) } : {}),
      ...(num(words.rotate, -45, 45) !== undefined ? { rotate: num(words.rotate, -45, 45) } : {}),
      ...(num(words.holdSeconds, 0.2, 3) !== undefined ? { holdSeconds: num(words.holdSeconds, 0.2, 3) } : {}),
      ...(words.enter === 'fade' || words.enter === 'pop' || words.enter === 'none' ? { enter: words.enter } : {}),
    };
  }
  const sfx = obj(row.sfx);
  if (sfx && bool(sfx.on) !== undefined) out.sfx = { on: bool(sfx.on) };
  const genChecks = obj(row.genChecks);
  if (genChecks) {
    out.genChecks = {
      ...(bool(genChecks.flat) !== undefined ? { flat: bool(genChecks.flat) } : {}),
      ...(bool(genChecks.drift) !== undefined ? { drift: bool(genChecks.drift) } : {}),
      ...(num(genChecks.maxRetry, 0, 32) !== undefined ? { maxRetry: Math.round(num(genChecks.maxRetry, 0, 32)!) } : {}),
    };
  }
  const dub = obj(row.dub);
  if (dub && num(dub.gapSeconds, 0, 3) !== undefined) out.dub = { gapSeconds: num(dub.gapSeconds, 0, 3) };
  if (num(row.fps, 12, 60) !== undefined) out.fps = Math.round(num(row.fps, 12, 60)!);
  // 2026-11-23：演出与自定义一条也要落盘，否则界面填完一保存就丢掉
  if (row.director === true || row.director === false) out.director = row.director;
  if (Number.isFinite(row.maxPanels)) {
    out.maxPanels = Math.max(2, Math.min(4, Math.round(Number(row.maxPanels))));
  }
  if (Number.isFinite(row.flipSeconds)) {
    out.flipSeconds = Math.max(0, Math.min(2, Number(row.flipSeconds)));
  }
  if (row.pageMode === true || row.pageMode === false) out.pageMode = row.pageMode;
  if (Number.isFinite(row.pages)) {
    const p = Math.round(Number(row.pages));
    if (p >= 2 && p <= 32 && p % 2 === 0) out.pages = p;
  }
  if (row.shotStyle === 'wide' || row.shotStyle === 'balanced' || row.shotStyle === 'closeup') {
    out.shotStyle = row.shotStyle;
  }
  if (typeof row.lastRunAt === 'string') out.lastRunAt = row.lastRunAt;
  if (typeof row.nextDueAt === 'string') out.nextDueAt = row.nextDueAt;
  return out;
}

function normalizePlan(raw: unknown): SchedulePlan | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const row = raw as Record<string, unknown>;
  const kind = row.kind;
  if (kind === 'image') {
    const id = typeof row.id === 'string' ? row.id : DEFAULT_IMAGE_PLAN.id;
    return normalizeImagePlan(row, { ...structuredClone(DEFAULT_IMAGE_PLAN), id, kind: 'image' });
  }
  if (kind === 'lora-pull') {
    const id = typeof row.id === 'string' ? row.id : DEFAULT_LORA_PULL_PLAN.id;
    return normalizeLoraPullPlan(row, { ...structuredClone(DEFAULT_LORA_PULL_PLAN), id, kind: 'lora-pull' });
  }
  if (kind === 'comic-research') {
    const id = typeof row.id === 'string' ? row.id : DEFAULT_COMIC_RESEARCH_PLAN.id;
    return normalizeComicResearchPlan(row, { ...structuredClone(DEFAULT_COMIC_RESEARCH_PLAN), id, kind: 'comic-research' });
  }
  if (kind === 'hot-comic') {
    const id = typeof row.id === 'string' ? row.id : DEFAULT_HOT_COMIC_PLAN.id;
    return normalizeHotComicPlan(row, { ...structuredClone(DEFAULT_HOT_COMIC_PLAN), id, kind: 'hot-comic' });
  }
  if (kind === 'hot-video') {
    const id = typeof row.id === 'string' ? row.id : DEFAULT_HOT_VIDEO_PLAN.id;
    return normalizeHotVideoPlan(row, { ...structuredClone(DEFAULT_HOT_VIDEO_PLAN), id, kind: 'hot-video' });
  }
  if (kind === 'character-lib') {
    const out = { ...DEFAULT_CHARACTER_LIB_PLAN };
    if (typeof row.id === 'string') out.id = row.id;
    if (typeof row.enabled === 'boolean') out.enabled = row.enabled;
    const time = typeof row.dailyAt === 'string' ? row.dailyAt : row.weeklyTime;
    if (typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time.trim())) out.dailyAt = time.trim();
    if (typeof row.lastRunAt === 'string') out.lastRunAt = row.lastRunAt;
    if (typeof row.dailyAt === 'string' && typeof row.nextDueAt === 'string') out.nextDueAt = row.nextDueAt;
    return out;
  }
  return null;
}

function ensureComicResearchPlan(plans: SchedulePlan[]): SchedulePlan[] {
  if (plans.some(isComicResearchPlan)) return plans;
  const next = [...plans, structuredClone(DEFAULT_COMIC_RESEARCH_PLAN)];
  writePlansAtomic(next);
  return next;
}

function ensureHotComicPlan(plans: SchedulePlan[]): SchedulePlan[] {
  if (plans.some(isHotComicPlan)) return plans;
  const next = [...plans, structuredClone(DEFAULT_HOT_COMIC_PLAN)];
  writePlansAtomic(next);
  return next;
}

function ensureHotVideoPlan(plans: SchedulePlan[]): SchedulePlan[] {
  if (plans.some(isHotVideoPlan)) return plans;
  const next = [...plans, structuredClone(DEFAULT_HOT_VIDEO_PLAN)];
  writePlansAtomic(next);
  return next;
}

function ensureCharacterLibPlan(plans: SchedulePlan[]): SchedulePlan[] {
  if (plans.some(isCharacterLibPlan)) return plans;
  const next = [...plans, structuredClone(DEFAULT_CHARACTER_LIB_PLAN)];
  writePlansAtomic(next);
  return next;
}

function ensureDefaultPlans(plans: SchedulePlan[]): SchedulePlan[] {
  return ensureCharacterLibPlan(ensureHotVideoPlan(ensureHotComicPlan(ensureComicResearchPlan(plans))));
}

function archiveLegacyPlan(): void {
  const legacy = planFile();
  if (!fs.existsSync(legacy)) return;
  const archived = `${legacy}.legacy-${legacyStamp()}`;
  fs.renameSync(legacy, archived);
}

/**
 * 写计划文件。
 *
 * 2026-11-20 修（备份爆炸）：之前**每次写都复制一份备份**，而 `loop.ts` 在下次运行时间变化时
 * 就会 savePlans，结果一天堆出 11,600 个备份文件（19.9MB）。
 * 现在：
 * - 内容没变就完全不写（连临时文件都不建）
 * - 备份改成**每天最多一份**（`YYYY-MM-DD.json`），当天已有就跳过
 * - 旧备份交给 `pruneScheduleBackups()` 按保留天数清
 */
function writePlansAtomic(plans: SchedulePlan[]): void {
  const dir = scheduleDir();
  fs.mkdirSync(dir, { recursive: true });
  const file = plansFile();
  const payload = { schema: 1 as const, plans };
  const text = JSON.stringify(payload, null, 2);

  // 内容没变就直接返回：既省 IO，也不会把备份刷成瀑布
  try {
    if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text) return;
  } catch {
    /* 读不出来就照常写，让真正的错误在写盘时暴露 */
  }

  if (fs.existsSync(file)) {
    const backups = backupDir();
    fs.mkdirSync(backups, { recursive: true });
    const day = new Date().toISOString().slice(0, 10);
    const daily = path.join(backups, `${day}.json`);
    if (!fs.existsSync(daily)) fs.copyFileSync(file, daily);
  }

  const temp = `${file}.tmp`;
  try {
    fs.writeFileSync(temp, text, { flag: 'wx' });
    fs.renameSync(temp, file);
  } finally {
    if (fs.existsSync(temp)) fs.unlinkSync(temp);
  }
}

/**
 * 清计划备份。
 *
 * 两条规则，缺一不可：
 * 1. 超过 `keepDays` 的全删（按 mtime）
 * 2. **同一天最多留 `perDay` 份**（最新的几份）—— 2026-11-19 之前每写一次就复制一份备份，
 *    留下 11,673 个文件全在同一天里，光靠「保留 14 天」一个都删不掉。
 */
export function pruneScheduleBackups(keepDays = 14, now = Date.now(), perDay = 2, dryRun = false): number {
  const dir = backupDir();
  if (!fs.existsSync(dir)) return 0;
  const cutoff = now - Math.max(1, keepDays) * 24 * 60 * 60 * 1000;
  const byDay = new Map<string, { file: string; mtime: number }[]>();
  let removed = 0;

  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.json')) continue;
    const full = path.join(dir, name);
    let mtime = 0;
    try {
      mtime = fs.statSync(full).mtimeMs;
    } catch {
      continue;
    }
    if (mtime < cutoff) {
      try {
        if (!dryRun) fs.unlinkSync(full);
        removed += 1;
      } catch {
        /* 删不掉就下次再说 */
      }
      continue;
    }
    const day = new Date(mtime).toISOString().slice(0, 10);
    const bucket = byDay.get(day) ?? [];
    bucket.push({ file: full, mtime });
    byDay.set(day, bucket);
  }

  for (const bucket of byDay.values()) {
    bucket.sort((a, b) => b.mtime - a.mtime);
    for (const extra of bucket.slice(Math.max(1, perDay))) {
      try {
        if (!dryRun) fs.unlinkSync(extra.file);
        removed += 1;
      } catch {
        /* 同上 */
      }
    }
  }

  return removed;
}

const windowOffset = {
  'lora-pull': 604,
  'comic-research': 8,
  'hot-comic': 12,
  'hot-video': 16,
  'character-lib': 195,
} as const;

function applySharedWindow(plans: SchedulePlan[], rows: unknown[] = []): SchedulePlan[] {
  const { windowStart, windowEnd } = plans.find(isImagePlan) ?? DEFAULT_IMAGE_PLAN;
  return plans.map((plan) => {
    if (isImagePlan(plan)) return plan;
    const row = rows.find((entry): entry is Record<string, unknown> =>
      !!entry && typeof entry === 'object' && (entry as Record<string, unknown>).id === plan.id);
    const minutes = row?.intervalMinutes;
    const offset = row?.offsetMinutes;
    return {
      ...plan,
      windowStart,
      windowEnd,
      intervalMinutes: typeof minutes === 'number' && Number.isInteger(minutes) && minutes >= 5 && minutes <= 1440
        ? minutes : 'intervalHours' in plan ? plan.intervalHours * 60 : 1440,
      offsetMinutes: typeof offset === 'number' && Number.isInteger(offset) && offset >= 0 && offset < 1440
        ? offset : windowOffset[plan.kind],
    };
  });
}

export function loadPlans(): SchedulePlan[] {
  const file = plansFile();
  if (!fs.existsSync(file)) {
    archiveLegacyPlan();
    const defaults = applySharedWindow(structuredClone(DEFAULT_PLANS));
    writePlansAtomic(defaults);
    return defaults;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as { plans?: unknown };
    const rawPlans = Array.isArray(parsed.plans) ? parsed.plans : [];
    const plans = rawPlans.map((row) => normalizePlan(row)).filter((p): p is SchedulePlan => p != null);
    if (!plans.length) {
      const defaults = applySharedWindow(structuredClone(DEFAULT_PLANS));
      writePlansAtomic(defaults);
      return defaults;
    }
    return applySharedWindow(ensureDefaultPlans(plans), rawPlans);
  } catch {
    const defaults = applySharedWindow(structuredClone(DEFAULT_PLANS));
    writePlansAtomic(defaults);
    return defaults;
  }
}

export function savePlans(plans: SchedulePlan[]): void {
  writePlansAtomic(plans);
}

export function getPlan(id: string): SchedulePlan | undefined {
  return loadPlans().find((p) => p.id === id);
}

export function updatePlan(id: string, patch: Partial<SchedulePlan>): SchedulePlan {
  const plans = loadPlans();
  const index = plans.findIndex((p) => p.id === id);
  if (index < 0) throw new Error(`计划不存在：${id}`);
  const current = plans[index]!;
  if (current.kind === 'image' && patch.kind != null && patch.kind !== 'image') {
    throw new Error('不能变更计划类型');
  }
  if (current.kind === 'lora-pull' && patch.kind != null && patch.kind !== 'lora-pull') {
    throw new Error('不能变更计划类型');
  }
  if (current.kind === 'comic-research' && patch.kind != null && patch.kind !== 'comic-research') {
    throw new Error('不能变更计划类型');
  }
  if (current.kind === 'hot-comic' && patch.kind != null && patch.kind !== 'hot-comic') {
    throw new Error('不能变更计划类型');
  }
  if (current.kind === 'hot-video' && patch.kind != null && patch.kind !== 'hot-video') {
    throw new Error('不能变更计划类型');
  }
  const merged = { ...current, ...patch, id, kind: current.kind } as SchedulePlan;
  const next = [...plans];
  next[index] = merged;
  savePlans(next);
  return merged;
}

/** 生图计划读写（loop/runner/http 过渡期桥接） */
export function loadPlan(): ImageSchedulePlan {
  const plans = loadPlans();
  const image = plans.find(isImagePlan);
  if (image) return image;
  const fallback = structuredClone(DEFAULT_IMAGE_PLAN);
  savePlans([
    fallback,
    structuredClone(DEFAULT_LORA_PULL_PLAN),
    structuredClone(DEFAULT_COMIC_RESEARCH_PLAN),
    structuredClone(DEFAULT_HOT_COMIC_PLAN),
    structuredClone(DEFAULT_HOT_VIDEO_PLAN),
  ]);
  return fallback;
}

export function savePlan(plan: ImageSchedulePlan): void {
  const plans = loadPlans();
  const index = plans.findIndex((p) => p.id === plan.id);
  const imagePlan = { ...plan, kind: 'image' as const };
  if (index >= 0) {
    const next = [...plans];
    next[index] = imagePlan;
    savePlans(next);
  } else {
    savePlans([...plans.filter((p) => p.id !== imagePlan.id), imagePlan]);
  }
}
