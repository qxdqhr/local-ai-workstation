import type { LoraKind } from './lora-kinds.ts';

/**
 * 清单缺省 strengthHint（model / clip 均未手工调整时的占位值）。
 * 与 lora 管理页、随机抽取的旧默认一致。
 */
export const LORA_HINT_DEFAULT = 0.8;

/**
 * 按 LoRA 分类的随机抽取强度策略。
 *
 * 依据（2026-11-17 验收 `20261117-043053-sjsh`）：
 * - action / scene / clothing 等内容型 LoRA 需要压过角色先验，否则画面只剩角色没有情境；
 * - style / quality 过高会把底模画风糊掉，保持与清单 hint 相近的 0.8 档；
 * - character 略低于内容型但高于默认，兼顾脸型与情节；
 * - slider 类对形体扰动敏感，略低于默认。
 */
export const LORA_STRENGTH_BY_KIND: Record<LoraKind, number> = {
  action: 1.05,
  scene: 1.05,
  clothing: 1.05,
  style: 0.8,
  quality: 0.8,
  character: 0.9,
  slider: 0.7,
  other: LORA_HINT_DEFAULT,
};

export type LoraStrengthSource = 'policy' | 'hint';

export function isDefaultStrengthHint(hint: { model: number; clip: number } | undefined): boolean {
  const model = hint?.model ?? LORA_HINT_DEFAULT;
  const clip = hint?.clip ?? LORA_HINT_DEFAULT;
  return model === LORA_HINT_DEFAULT && clip === LORA_HINT_DEFAULT;
}

/** 根据分类策略或条目 hint 计算最终强度。hint 偏离默认 0.8 时视为手工调整，以 hint 为准。 */
export function resolveLoraStrength(
  kind: LoraKind,
  hint: { model: number; clip: number } | undefined,
): { strength_model: number; strength_clip: number; strengthSource: LoraStrengthSource } {
  const model = hint?.model ?? LORA_HINT_DEFAULT;
  const clip = hint?.clip ?? LORA_HINT_DEFAULT;
  if (!isDefaultStrengthHint(hint)) {
    return { strength_model: model, strength_clip: clip, strengthSource: 'hint' };
  }
  const policy = LORA_STRENGTH_BY_KIND[kind] ?? LORA_HINT_DEFAULT;
  return { strength_model: policy, strength_clip: policy, strengthSource: 'policy' };
}