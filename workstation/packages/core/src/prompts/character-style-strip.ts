/**
 * 角色串画风片段黑名单：描述画法/表现形式，不属于角色外貌与身份。
 * 随机 LoRA 负责画风；character 词条只保留 trigger、人数、发色瞳色、角尾、服装、表情等。
 * 迁移与导入共用此表，整段（逗号分隔）精确匹配后删除（大小写不敏感）。
 */
export const CHARACTER_STYLE_FRAGMENTS = [
  // Q版 / 变形
  'chibi',
  'super deformed',
  '1 head tall',
  'big head small body',
  'round chibi face',
  // 平涂 / 赛璐璐 / 卡通
  'flat 2d cartoon character',
  'flat 2d cartoon',
  'cel shading',
  'flat color',
  'flat colors',
  'solid color blocks',
  // 眼睛画法（非瞳色 tag）
  'large rounded rectangle eyes',
  // 线稿 / 印刷 / 单色
  'lineart',
  'line art',
  'screentone',
  'monochrome',
  'black and white',
] as const;

const BLACKLIST = new Set(CHARACTER_STYLE_FRAGMENTS.map((s) => s.toLowerCase()));

export interface StripCharacterStyleResult {
  text: string;
  removed: string[];
  /** 是否删掉了画风段或做了去重/规范化 */
  changed: boolean;
}

function splitSegments(text: string): string[] {
  return text
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** 从角色正向提示词串中删除画风黑名单片段，重排为干净逗号串（去重、trim）。幂等。 */
export function stripCharacterStyleFragments(text: string): StripCharacterStyleResult {
  const trimmed = text.trim();
  const removed: string[] = [];
  const kept: string[] = [];
  const seen = new Set<string>();

  for (const seg of splitSegments(trimmed)) {
    if (BLACKLIST.has(seg.toLowerCase())) {
      removed.push(seg);
      continue;
    }
    const key = seg.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(seg);
  }

  const next = kept.join(', ');
  return {
    text: next,
    removed,
    changed: removed.length > 0 || next !== trimmed,
  };
}