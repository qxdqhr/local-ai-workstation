import { parseHm } from './clock.ts';
import type { CharacterLibPlan, ComicResearchPlan, HotComicPlan, HotVideoPlan, ImageSchedulePlan, LoraPullSchedulePlan } from './types.ts';

const RESEARCH_SOURCES = new Set(['official', 'bilibili', 'github']);

const HHMM = /^\d{2}:\d{2}$/;

function validateHm(field: string, value: string | undefined): string | null {
  if (value == null) return null;
  if (!HHMM.test(value)) return `${field}格式须为 HH:mm`;
  try {
    parseHm(value);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  return null;
}

export function validateImageSchedulePatch(patch: Partial<ImageSchedulePlan>): string | null {
  if (patch.intervalMinutes != null) {
    if (!Number.isFinite(patch.intervalMinutes) || patch.intervalMinutes < 5) return '间隔不能小于 5 分钟';
  }
  const startIssue = validateHm('窗口开始时间', patch.windowStart);
  if (startIssue) return startIssue;
  const endIssue = validateHm('窗口结束时间', patch.windowEnd);
  if (endIssue) return endIssue;
  if (patch.windowStart != null && patch.windowEnd != null && patch.windowStart === patch.windowEnd) {
    return '窗口起止不能相同';
  }
  const image = patch.image;
  if (image) {
    if (image.width != null && (image.width < 256 || image.width > 2048)) return '宽度须在 256–2048 之间';
    if (image.height != null && (image.height < 256 || image.height > 2048)) return '高度须在 256–2048 之间';
  }
  if (patch.loraCount != null && patch.loraCount !== 2 && patch.loraCount !== 3) return 'LoRA 数量只能是 2 或 3';
  if (patch.runCount != null && (!Number.isFinite(patch.runCount) || patch.runCount < 1 || patch.runCount > 12)) {
    return '一次提交数量须在 1–12 之间';
  }
  if (patch.retention?.days != null && (!Number.isFinite(patch.retention.days) || patch.retention.days < 1)) {
    return '保留天数不能小于 1';
  }
  return null;
}

/** @deprecated 用 validateImageSchedulePatch */
export const validateSchedulePatch = validateImageSchedulePatch;

export function validateLoraPullSchedulePatch(patch: Partial<LoraPullSchedulePlan>): string | null {
  const dailyIssue = validateHm('每日运行时刻', patch.dailyAt);
  if (dailyIssue) return dailyIssue;
  if (patch.maxDownloads != null) {
    if (!Number.isFinite(patch.maxDownloads) || patch.maxDownloads < 1 || patch.maxDownloads > 20) {
      return '每轮最多下载数须在 1–20 之间';
    }
  }
  if (patch.minMB != null && (!Number.isFinite(patch.minMB) || patch.minMB < 0)) return '大小下限无效';
  if (patch.maxMB != null && (!Number.isFinite(patch.maxMB) || patch.maxMB < 1)) return '大小上限无效';
  if (patch.minMB != null && patch.maxMB != null && patch.minMB > patch.maxMB) return '大小下限不能大于上限';
  return null;
}

export function validateComicResearchSchedulePatch(patch: Partial<ComicResearchPlan>): string | null {
  if (patch.intervalHours != null) {
    if (!Number.isFinite(patch.intervalHours) || patch.intervalHours < 1 || patch.intervalHours > 24) {
      return '间隔小时须在 1–24 之间';
    }
  }
  if (patch.sources != null) {
    if (!Array.isArray(patch.sources) || !patch.sources.length) return '至少选择一个来源';
    const bad = patch.sources.find((s) => typeof s !== 'string' || !RESEARCH_SOURCES.has(s));
    if (bad) return `无效来源：${String(bad)}`;
  }
  return null;
}

function validateHotPages(pages: number): string | null {
  if (!Number.isFinite(pages) || pages < 2 || pages > 32 || pages % 2 !== 0) {
    return '页数须为 2–32 的偶数';
  }
  return null;
}

function validateShotStyle(style: unknown): string | null {
  if (style == null) return null;
  if (style !== 'wide' && style !== 'balanced' && style !== 'closeup') return '镜头风格须为 wide / balanced / closeup';
  return null;
}

export function validateHotComicSchedulePatch(patch: Partial<HotComicPlan>): string | null {
  if (patch.intervalHours != null) {
    if (!Number.isFinite(patch.intervalHours) || patch.intervalHours < 1 || patch.intervalHours > 24) {
      return '间隔小时须在 1–24 之间';
    }
  }
  if (patch.pages != null) {
    const issue = validateHotPages(patch.pages);
    if (issue) return issue;
  }
  const shotIssue = validateShotStyle(patch.shotStyle);
  if (shotIssue) return shotIssue;
  return null;
}

export function validateHotVideoSchedulePatch(patch: Partial<HotVideoPlan>): string | null {
  if (patch.intervalHours != null) {
    if (!Number.isFinite(patch.intervalHours) || patch.intervalHours < 1 || patch.intervalHours > 24) {
      return '间隔小时须在 1–24 之间';
    }
  }
  if (patch.videoSize != null && patch.videoSize !== 'vertical' && patch.videoSize !== 'horizontal') {
    return '画面比例须为 vertical 或 horizontal';
  }
  if (patch.pages != null) {
    const issue = validateHotPages(patch.pages);
    if (issue) return issue;
  }
  const shotIssue = validateShotStyle(patch.shotStyle);
  if (shotIssue) return shotIssue;
    // 自定义一条：标题太长会被写稿模型截断，也说明用户没想清楚
  if (patch.custom != null) {
    const title = String(patch.custom.title ?? '').trim();
    if (!title) return '自定义题目不能为空（清空后请删掉自定义，回到热点池）';
    if (title.length > 120) return '自定义题目最多 120 字';
    const note = String(patch.custom.note ?? '');
    if (note.length > 2000) return '设定说明最多 2000 字';
  }
return null;
}

export function validateCharacterLibPatch(patch: Partial<CharacterLibPlan>): string | null {
  if (patch.weeklyDay != null) {
    const day = Number(patch.weeklyDay);
    if (!Number.isInteger(day) || day < 1 || day > 7) return 'weeklyDay 必须是 1~7（1=周一）';
  }
  if (patch.weeklyTime != null) {
    const text = String(patch.weeklyTime).trim();
    if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(text)) return 'weeklyTime 必须是 HH:mm';
  }
  return null;
}

export function validatePlanPatch(
  kind: 'image' | 'lora-pull' | 'comic-research' | 'hot-comic' | 'hot-video' | 'character-lib',
  patch: Partial<ImageSchedulePlan> | Partial<LoraPullSchedulePlan> | Partial<ComicResearchPlan> | Partial<HotComicPlan> | Partial<HotVideoPlan> | Partial<CharacterLibPlan>,
): string | null {
  if (kind === 'image') return validateImageSchedulePatch(patch as Partial<ImageSchedulePlan>);
  if (kind === 'comic-research') return validateComicResearchSchedulePatch(patch as Partial<ComicResearchPlan>);
  if (kind === 'hot-comic') return validateHotComicSchedulePatch(patch as Partial<HotComicPlan>);
  if (kind === 'hot-video') return validateHotVideoSchedulePatch(patch as Partial<HotVideoPlan>);
  if (kind === 'character-lib') return validateCharacterLibPatch(patch as Partial<CharacterLibPlan>);
  return validateLoraPullSchedulePatch(patch as Partial<LoraPullSchedulePlan>);
}