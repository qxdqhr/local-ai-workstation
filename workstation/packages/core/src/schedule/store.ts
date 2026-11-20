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

function normalizeHotComicPlan(raw: unknown, base: HotComicPlan): HotComicPlan {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const row = raw as Record<string, unknown>;
  const out = structuredClone(base);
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
  if (typeof row.id === 'string') out.id = row.id;
  if (typeof row.enabled === 'boolean') out.enabled = row.enabled;
  if (Number.isFinite(row.intervalHours)) {
    out.intervalHours = Math.max(1, Math.min(24, Math.round(Number(row.intervalHours))));
  }
  if (row.videoSize === 'vertical' || row.videoSize === 'horizontal') out.videoSize = row.videoSize;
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

function writePlansAtomic(plans: SchedulePlan[]): void {
  const dir = scheduleDir();
  fs.mkdirSync(dir, { recursive: true });
  const file = plansFile();
  if (fs.existsSync(file)) {
    const backups = backupDir();
    fs.mkdirSync(backups, { recursive: true });
    fs.copyFileSync(file, path.join(backups, `${legacyStamp()}.json`));
  }
  const payload = { schema: 1 as const, plans };
  const temp = `${file}.tmp`;
  try {
    fs.writeFileSync(temp, JSON.stringify(payload, null, 2), { flag: 'wx' });
    fs.renameSync(temp, file);
  } finally {
    if (fs.existsSync(temp)) fs.unlinkSync(temp);
  }
}

export function loadPlans(): SchedulePlan[] {
  const file = plansFile();
  if (!fs.existsSync(file)) {
    archiveLegacyPlan();
    const defaults = structuredClone(DEFAULT_PLANS);
    writePlansAtomic(defaults);
    return defaults;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as { plans?: unknown };
    const rawPlans = Array.isArray(parsed.plans) ? parsed.plans : [];
    const plans = rawPlans.map((row) => normalizePlan(row)).filter((p): p is SchedulePlan => p != null);
    if (!plans.length) {
      const defaults = structuredClone(DEFAULT_PLANS);
      writePlansAtomic(defaults);
      return defaults;
    }
    return ensureDefaultPlans(plans);
  } catch {
    const defaults = structuredClone(DEFAULT_PLANS);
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