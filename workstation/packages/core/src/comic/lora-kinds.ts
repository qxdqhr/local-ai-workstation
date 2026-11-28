/** LoRA 八类分类体系（随机抽取用 7 类，`other` 不参与）。 */
export const LORA_KINDS = [
  'style',
  'character',
  'action',
  'scene',
  'clothing',
  'quality',
  'slider',
  'other',
] as const;

export type LoraKind = (typeof LORA_KINDS)[number];

export const LORA_PICK_KINDS = LORA_KINDS.filter((k) => k !== 'other') as Exclude<LoraKind, 'other'>[];

export function isLoraKind(value: unknown): value is LoraKind {
  return typeof value === 'string' && (LORA_KINDS as readonly string[]).includes(value);
}

/** 旧 `detail` / `concept` 映射到新体系（只读兼容，不写入清单）。 */
export function normalizeLegacyKind(kind: string | undefined): LoraKind | undefined {
  if (!kind) return undefined;
  if (kind === 'detail') return 'quality';
  if (kind === 'concept') return undefined;
  return isLoraKind(kind) ? kind : undefined;
}