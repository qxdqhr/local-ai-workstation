/**
 * 「这次改动会不会影响拼页」的指纹 —— 纯函数，不依赖 React/DOM。
 *
 * 为什么需要它：对白框的位置/大小（`at`/`size`/`tail`）、页标题、分页结构
 * **只影响拼页**，不改分格图。所以「改完保存」之后必须补一次拼页，
 * 否则成品图和导出里拿到的都还是改动之前那一版。
 *
 * 但也不能每次保存都拼：改剧情提示词（只影响出图）时白白重写一遍 `pages/`
 * 会让成品页的 mtime 无谓变化，界面上的缩略图也跟着刷。
 * 指纹只装「拼页真正读的东西」，两边一比就知道该不该拼。
 *
 * 单独成文件的原因和 dialogue-drag.ts 一样：能在 node 里直接跑测试。
 * 指纹漏一个字段的后果是「改了它、成品不更新」——正是这个文件要防的 bug，
 * 所以它必须能被测，而不是靠肉眼。
 */

interface DialogueLike {
  kind?: string;
  font_family?: string;
  font_size?: number;
  bubble_style?: string;
  border_width?: number;
  at?: [number, number];
  size?: [number, number];
  tail?: [number, number];
  /** 尾巴起点；不填 = 自动贴边 */
  tail_from?: [number, number];
  /** 尾巴根部宽度（占格子宽度）；不填 = 自动 */
  tail_width?: number;
  /** 不画尾巴 */
  no_tail?: boolean;
  /** 不画白底（文字 + 白描边直压画面） */
  no_fill?: boolean;
  text?: string;
  zh?: string;
  lead?: number;
}

interface PanelLike {
  dialogueDefaults?: Pick<DialogueLike, 'bubble_style' | 'font_family' | 'font_size'>;
  id?: string;
  /** 剧情段：只影响出图，不影响拼页 —— 列在这里是为了让类型容纳真实 spec */
  scene?: string;
  title?: string;
  dialogue?: DialogueLike[];
}

interface PageLike {
  page?: number;
  caption?: string;
  panels?: string[];
  dialogue?: Record<string, DialogueLike[]>;
}

export interface SpecLike {
  dialogueDefaults?: Pick<DialogueLike, 'bubble_style' | 'font_family' | 'font_size'>;
  panels?: PanelLike[];
  pages?: PageLike[];
  seed?: number | string;
  persona?: string;
  negative?: string;
  loras?: unknown[];
}

/**
 * 一条气泡里所有会被画进成品页的字段。
 *
 * ⚠️ 加了新的气泡字段（no_fill / no_tail / tail_from …）必须同步加进这里，
 *    否则「改了它、保存后不自动重拼」—— 正是这个文件存在的理由。
 */
function bubble(b: DialogueLike) {
  return [
    b.kind ?? "speech",
    b.font_family ?? null,
    b.font_size ?? null,
    b.bubble_style ?? null,
    b.border_width ?? null,
    b.at ?? null,
    b.size ?? null,
    b.tail ?? null,
    b.tail_from ?? null,
    b.tail_width ?? null,
    Boolean(b.no_tail),
    Boolean(b.no_fill),
    b.text ?? "",
    b.zh ?? "",
  ];
}

export function composeFingerprint(spec: SpecLike | null | undefined, layout: unknown = null): string {
  if (!spec) return "";
  const style = (value: SpecLike["dialogueDefaults"]) => [value?.bubble_style, value?.font_family, value?.font_size];
  const panels = (spec.panels ?? []).map((p) => [p.id ?? "", (p.dialogue ?? []).map(bubble), style(p.dialogueDefaults)]);
  const pages = (spec.pages ?? []).map((p) => [
    p.page ?? 0,
    p.caption ?? "",
    p.panels ?? [],
    // 页级追加的气泡：键的顺序不该影响结论，所以按键名排一遍
    Object.keys(p.dialogue ?? {})
      .sort()
      .map((k) => [k, (p.dialogue?.[k] ?? []).map(bubble)]),
  ]);
  return JSON.stringify({ panels, pages, dialogueDefaults: style(spec.dialogueDefaults), layout: layout ?? null });
}
