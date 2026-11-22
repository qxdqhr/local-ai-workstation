/**
 * 表情差分（P3）：同一格同 seed，只把表情词换掉，出一张「这一句该有的表情」。
 *
 * 为什么这么做：商业动态漫画里最廉价的"动"就是表情切换 —— 比让整张图动起来便宜得多，
 * 观众感知到的却是「有人在演」。我们的渲染器一次只能吃一张图，所以这一版先做
 * **每格选一张最贴情绪的表情**（按 dub 的语气标记挑），不做格内切换。
 *
 * 命名：`panels/.expr/<panelId>.<tone>.png`，与原图并存，随时可回退。
 */
import fs from 'node:fs';
import path from 'node:path';

export interface ExpressionPick {
  panelId: string;
  tone: string;
  /** 追加到 scene 末尾的表情词 */
  words: string;
  file: string;
}

/** 语气 → 表情词（尽量用 booru tag，模型认得）。 */
const TONE_WORDS: Record<string, string> = {
  轻快: 'light smile, cheerful expression',
  认真: 'serious expression, focused eyes',
  害羞: 'blush, shy smile, looking down',
  惊讶: 'surprised, wide eyes, open mouth',
  慌张: 'panicked expression, sweat drop',
  欣喜: 'happy, big smile, sparkling eyes',
  激动: 'excited, shouting, energetic',
  活力: 'energetic smile, bright eyes',
  敷衍: 'deadpan expression, half-lidded eyes',
  委屈: 'teary eyes, pouting, sad',
  撒娇: 'playful pout, pleading eyes',
  别扭: 'tsundere, frowning, blushing',
  抓狂: 'frustrated, gritted teeth',
  吐槽: 'deadpan, raised eyebrow',
  无特殊感情: '',
};

/** 语气标记 → 表情词；没命中返回空串（表示这张不需要差分）。 */
export function expressionWords(tone: string): string {
  const key = tone.trim();
  if (!key) return '';
  if (TONE_WORDS[key] !== undefined) return TONE_WORDS[key];
  for (const [name, words] of Object.entries(TONE_WORDS)) {
    if (key.includes(name)) return words;
  }
  return '';
}

/** 差分图路径（与原图并存，不覆盖）。 */
export function expressionPath(specPath: string, panelId: string, tone: string): string {
  const dir = path.join(path.dirname(specPath), 'panels', '.expr');
  fs.mkdirSync(dir, { recursive: true });
  const safeTone = tone.replace(/[\\/:*?"<>|]/g, '_') || 'expr';
  return path.join(dir, `${panelId}.${safeTone}.png`);
}

/** 已存在的差分图（按语气找）。 */
export function findExpression(specPath: string, panelId: string, tone: string): string | null {
  const file = expressionPath(specPath, panelId, tone);
  return fs.existsSync(file) ? file : null;
}

/**
 * 从剧本+dub 里挑「值得做表情差分」的格：语气明确、且不是默认无情绪。
 * 返回 panelId → tone（每格一个问题：这一格谁的情绪最重）
 */
export function pickExpressionPanels(
  dubLines: Array<{ panel: string; tone?: string; silent?: boolean }>,
): Record<string, string> {
  const picked: Record<string, string> = {};
  for (const line of dubLines) {
    if (line.silent) continue;
    const tone = (line.tone ?? '').trim();
    if (!tone || tone === '无特殊感情') continue;
    if (!expressionWords(tone)) continue;
    if (!picked[line.panel]) picked[line.panel] = tone;
  }
  return picked;
}
