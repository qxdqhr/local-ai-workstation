/**
 * 提示词拼装和「能不能导出」。
 *
 * 图层提示词不是让人每次手写的。预设写死 PSD2Live 要求的约束
 * （正立、只画这一层、嘴张到最大、睫毛只要上睫毛），用户只填角色。
 */

import type { Live2dPreset, Live2dProject } from "./types.ts";

export function joinPrompt(parts: Array<string | undefined>): string {
  return parts
    .map((part) => (part ?? "").trim().replace(/^,+|,+$/g, ""))
    .filter(Boolean)
    .join(", ");
}

export function layerDenoise(project: Live2dProject, preset: Live2dPreset, layerId: string): number {
  const override = project.denoise[layerId];
  if (typeof override === "number" && Number.isFinite(override)) return clampDenoise(override);
  const layer = preset.layers.find((item) => item.id === layerId);
  return clampDenoise(layer?.denoise ?? 0.75);
}

export function clampDenoise(value: number): number {
  if (!Number.isFinite(value)) return 0.75;
  return Math.min(1, Math.max(0.05, value));
}

export function referencePrompt(project: Live2dProject, preset: Live2dPreset): string {
  return joinPrompt([project.prompt, preset.style, preset.referenceExtra]);
}

export function layerPrompt(project: Live2dProject, preset: Live2dPreset, layerId: string): string {
  const layer = preset.layers.find((item) => item.id === layerId);
  if (!layer) throw new Error(`预设里没有图层 ${layerId}`);
  return joinPrompt([
    layer.character === false ? undefined : project.prompt,
    preset.style,
    layer.positive,
    preset.partFrame,
  ]);
}

export function negativePrompt(project: Live2dProject, preset: Live2dPreset, layerId?: string): string {
  const layer = layerId ? preset.layers.find((item) => item.id === layerId) : undefined;
  return joinPrompt([preset.negative, layer?.negative, project.negative]);
}

export function exportBlocker(input: {
  confirmed: boolean;
  missingLabels: string[];
}): string | null {
  if (!input.confirmed) return "先勾选「叠图已确认」，再导出";
  if (input.missingLabels.length) return `还缺图层：${input.missingLabels.join("、")}`;
  return null;
}
