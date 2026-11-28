/**
 * 画风主导判定：用于将误归入 plot 池的视觉词条迁到 style 分类。
 * 画风应由随机 LoRA 负责，不应与场景描述混抽。
 */

/** 强画风词：命中越多越像纯画风描述，而非场景/人物动作。 */
export const STYLE_KEYWORDS = [
  'cel shading',
  'lineart',
  'line art',
  'flat color',
  'screentone',
  'monochrome',
  'black and white',
  'watercolor',
  'oil painting',
  'sketch',
  'pixel art',
  '3d render',
  'photorealistic',
  'pop art',
  'screen print',
  'op art',
  'manga style',
  'comic book style',
  'cartoon',
  'chibi',
  'super deformed',
  'flat 2d cartoon',
  'solid color blocks',
] as const;

/** 人物/场景动作词：存在则说明文本更像场景而非纯画风。 */
export const SCENE_ACTION_KEYWORDS = [
  'standing',
  'sitting',
  'walking',
  'running',
  'lying',
  'room',
  'street',
  'hall',
  'locker',
  'classroom',
  'outdoor',
  'indoor',
  'background',
  'she ',
  'he ',
  'girl',
  'boy',
  '1girl',
  '1boy',
  'solo',
  'duo',
  'holding',
  'looking',
  'smile',
  'sitting on',
  'in front of',
  'beside',
  'wearing',
] as const;

/** promptlib style 条目典型开头，直接判画风主导。 */
const PROMPTLIB_STYLE_PREFIX = /^masterpiece,\s*best quality,\s*score_9/i;

function countHits(text: string, keywords: readonly string[]): number {
  const lower = text.toLowerCase();
  let n = 0;
  for (const kw of keywords) {
    if (lower.includes(kw.toLowerCase())) n++;
  }
  return n;
}

/** 判定正向 visual 文本是否画风主导（应归入 style 而非 plot 池）。 */
export function isStyleDominant(text: string): boolean {
  const trimmed = text.trim();
  if (PROMPTLIB_STYLE_PREFIX.test(trimmed)) return true;
  const styleHits = countHits(trimmed, STYLE_KEYWORDS);
  if (styleHits >= 2) return true;
  if (styleHits >= 1 && countHits(trimmed, SCENE_ACTION_KEYWORDS) === 0) return true;
  return false;
}