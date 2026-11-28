import { detectWork } from './import-comic.ts';
import { resolveCategories, resolveUsage } from './types.ts';
import type { PromptEntry, PromptLibrary } from './types.ts';

/** Anima / SD CLIP 单段上限 77 token；按保守拉丁字符估算（约 3.6 字/token）。 */
export const CLIP77_CHAR_LIMIT = 280;

export type PromptCategory = 'character' | 'plot' | 'work';

export interface PromptPickMeta {
  id: string;
  revision: number;
  name: string;
}

export interface RandomPickLocks {
  character?: boolean;
  plot?: boolean;
  work?: boolean;
}

export interface RandomPickCurrent {
  character?: PromptPickMeta;
  plot?: PromptPickMeta;
  work?: PromptPickMeta;
}

export interface RandomPickResult {
  positive: string;
  picks: Partial<Record<PromptCategory, PromptPickMeta>>;
  segments: Partial<Record<PromptCategory, string>>;
  empty: boolean;
  /** 本次抽取前因含 CJK 而未进入候选池的正向条目数（库内仍保留）。 */
  skippedCjk?: number;
}

/** 中日韩字符：生图 CLIP 以英文标签为主，原样拼接的 CJK 剧情模型无法理解，抽取时先排除。日后可改为翻译后再纳入。 */
const CJK_PATTERN = /[\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/;

export function isPromptSafe(text: string): boolean {
  return !CJK_PATTERN.test(text);
}

type Rng = () => number;

const baseEligible = (entries: PromptEntry[]) =>
  entries.filter(
    (e) =>
      !e.archived &&
      resolveUsage(e) !== 'outline' &&
      resolveUsage(e) !== 'character' &&
      e.polarity === 'positive' &&
      (e.state === 'draft' || e.state === 'published'),
  );

const eligible = (entries: PromptEntry[]) =>
  baseEligible(entries).filter((e) => isPromptSafe(e.text));

export function countSkippedCjk(entries: PromptEntry[]): number {
  return baseEligible(entries).filter((e) => !isPromptSafe(e.text)).length;
}

export function poolCharacter(entries: PromptEntry[]) {
  return eligible(entries).filter((e) => resolveCategories(e.categories).character.length > 0);
}

/** plot 槽位仅从 plot 分类抽取；style 分类不参与随机提示词。 */
export function poolPlot(entries: PromptEntry[]) {
  return eligible(entries).filter((e) => {
    const cats = resolveCategories(e.categories);
    return cats.plot.length > 0;
  });
}

function poolWork(entries: PromptEntry[]): { tag: string; entry: PromptEntry }[] {
  const map = new Map<string, PromptEntry>();
  for (const e of eligible(entries)) {
    for (const tag of e.categories.work) {
      const trimmed = tag.trim();
      if (trimmed && !map.has(trimmed)) map.set(trimmed, e);
    }
  }
  return [...map.entries()].map(([tag, entry]) => ({ tag, entry }));
}

function pickOne<T>(items: T[], rng: Rng): T | undefined {
  if (!items.length) return undefined;
  return items[Math.floor(rng() * items.length)];
}

function meta(entry: PromptEntry): PromptPickMeta {
  return { id: entry.id, revision: entry.revision, name: entry.name };
}

function resolveLocked(
  category: PromptCategory,
  locked: RandomPickLocks | undefined,
  current: RandomPickCurrent | undefined,
  library: PromptLibrary,
): PromptPickMeta | undefined {
  if (!locked?.[category] || !current?.[category]) return undefined;
  const entry = library.entries.find(
    (e) => e.id === current[category]!.id && e.revision === current[category]!.revision,
  );
  return entry ? meta(entry) : current[category];
}

function pickCharacter(
  library: PromptLibrary,
  locks: RandomPickLocks | undefined,
  current: RandomPickCurrent | undefined,
  rng: Rng,
): { meta?: PromptPickMeta; text?: string } {
  const kept = resolveLocked('character', locks, current, library);
  if (kept) {
    const entry = library.entries.find((e) => e.id === kept.id);
    return entry ? { meta: kept, text: entry.text } : { meta: kept };
  }
  const entry = pickOne(poolCharacter(library.entries), rng);
  return entry ? { meta: meta(entry), text: entry.text } : {};
}

function pickPlot(
  library: PromptLibrary,
  locks: RandomPickLocks | undefined,
  current: RandomPickCurrent | undefined,
  rng: Rng,
): { meta?: PromptPickMeta; text?: string } {
  const kept = resolveLocked('plot', locks, current, library);
  if (kept) {
    const entry = library.entries.find((e) => e.id === kept.id);
    return entry ? { meta: kept, text: entry.text } : { meta: kept };
  }
  const entry = pickOne(poolPlot(library.entries), rng);
  return entry ? { meta: meta(entry), text: entry.text } : {};
}

function resolveWorkTag(
  library: PromptLibrary,
  character?: { meta?: PromptPickMeta; text?: string },
): string {
  if (character?.text) {
    const fromText = detectWork(character.text);
    if (fromText) return fromText;
  }
  if (character?.meta) {
    const entry = library.entries.find((e) => e.id === character.meta!.id);
    const tag = entry?.categories.work.find(Boolean);
    if (tag) return tag;
  }
  return '';
}

function pickWork(
  library: PromptLibrary,
  locks: RandomPickLocks | undefined,
  current: RandomPickCurrent | undefined,
  rng: Rng,
  character?: { meta?: PromptPickMeta; text?: string },
): { meta?: PromptPickMeta; text?: string } {
  const kept = resolveLocked('work', locks, current, library);
  if (kept) {
    return { meta: kept, text: kept.name };
  }
  const aligned = resolveWorkTag(library, character);
  if (aligned) {
    const row = poolWork(library.entries).find((r) => r.tag === aligned);
    const entry = row?.entry;
    return {
      meta: {
        id: entry?.id ?? character?.meta?.id ?? aligned,
        revision: entry?.revision ?? character?.meta?.revision ?? 1,
        name: aligned,
      },
      text: aligned,
    };
  }
  const row = pickOne(poolWork(library.entries), rng);
  return row ? { meta: { id: row.entry.id, revision: row.entry.revision, name: row.tag }, text: row.tag } : {};
}

function joinSegments(
  parts: Partial<Record<PromptCategory, string>>,
  maxLen: number,
): { positive: string; segments: Partial<Record<PromptCategory, string>> } {
  let character = parts.character?.trim();
  let plot = parts.plot?.trim();
  let work = parts.work?.trim();

  const tryJoin = () => [character, plot, work].filter(Boolean).join(', ');

  let positive = tryJoin();
  if (positive.length <= maxLen) {
    return {
      positive,
      segments: { ...(character ? { character } : {}), ...(plot ? { plot } : {}), ...(work ? { work } : {}) },
    };
  }

  if (plot) {
    plot = undefined;
    positive = tryJoin();
    if (positive.length <= maxLen) {
      return {
        positive,
        segments: { ...(character ? { character } : {}), ...(work ? { work } : {}) },
      };
    }
  }

  if (work) {
    work = undefined;
    positive = tryJoin();
  }

  return {
    positive,
    segments: { ...(character ? { character } : {}), ...(plot ? { plot } : {}), ...(work ? { work } : {}) },
  };
}

/** 从词库快照中按分类各抽一条，支持锁定与长度上限。 */
export function pickRandomPrompts(
  library: PromptLibrary,
  options: {
    maxLength?: number;
    locks?: RandomPickLocks;
    current?: RandomPickCurrent;
    rng?: Rng;
  } = {},
): RandomPickResult {
  const rng = options.rng ?? Math.random;
  const maxLength = options.maxLength ?? CLIP77_CHAR_LIMIT;

  const character = pickCharacter(library, options.locks, options.current, rng);
  const plot = pickPlot(library, options.locks, options.current, rng);
  const work = pickWork(library, options.locks, options.current, rng, character);

  const rawParts: Partial<Record<PromptCategory, string>> = {};
  if (character.text) rawParts.character = character.text;
  if (plot.text) rawParts.plot = plot.text;
  if (work.text) rawParts.work = work.text;

  const picks: Partial<Record<PromptCategory, PromptPickMeta>> = {};
  if (character.meta) picks.character = character.meta;
  if (plot.meta) picks.plot = plot.meta;
  if (work.meta) picks.work = work.meta;

  const skippedCjk = countSkippedCjk(library.entries);

  if (!Object.keys(rawParts).length) {
    return { positive: '', picks: {}, segments: {}, empty: true, skippedCjk };
  }

  const { positive, segments } = joinSegments(rawParts, maxLength);
  return { positive, picks, segments, empty: !positive.trim(), skippedCjk };
}