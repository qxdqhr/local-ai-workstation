/**
 * 角色配色漂移度量 —— 把「看着差不多」变成可比较的数。
 *
 * 口径（必须说清楚，别把它当角色识别）：
 *   - 统计的是**红棕发像素的色相**：H < 30° 或 H > 340°，饱和 > 0.42，亮度 0.20~0.80。
 *   - 红橙调背景会被算进来。p01 是手机闹钟特写，占比 62% 主要是暖色环境光，
 *     不代表那 62% 都是头发。所以只在**发像素占比够高**的格之间比色相。
 *   - 色相是环形量：346° 和 7° 只差 21°，不能直接相减。必须用圆统计。
 *
 * 判据：跨格色相**圆标准差 <= 12°** 视为一致（差 12° 人眼已能看出偏色）。
 *
 * 覆盖范围：只覆盖**配色**。发型结构、脸型、身高比例不在指标内，
 * 那部分只能靠人眼过联络表。drift 是筛子，不是判官。
 */

import fs from "node:fs";
import { panelFile } from "./paths.ts";
import { decodePng } from "./png.ts";
import { loadFixes, loadPromptLib, loadSpec } from "./spec.ts";
import { compilePrompt } from "./compile.ts";
import type { DriftReport, PanelDrift } from "./types.ts";

export const DRIFT_THRESHOLD_DEG = 12;

/** 采样尺寸。必须与 scripts/comic/comic_kit.py 的 thumbnail((224,288)) 一致，
 *  否则两边数字无法互相校对。896x1152 恰好整除，是精确的 1/4 缩放。 */
const SAMPLE_W = 224;
const SAMPLE_H = 288;

interface Options {
  minPct?: number;
}

// ---------------------------------------------------------------- 颜色数学

/** RGB(0-255) -> HSV，H 单位是度，S/V 是 0~1 */
export function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

/** 环形统计：返回圆均值(度)、圆标准差(度)、集中度 R(0~1，越接近 1 越集中) */
export function circularStats(degrees: number[]): { mean: number; sd: number; R: number } {
  if (!degrees.length) return { mean: NaN, sd: NaN, R: 0 };
  let x = 0;
  let y = 0;
  for (const d of degrees) {
    const a = (d * Math.PI) / 180;
    x += Math.cos(a);
    y += Math.sin(a);
  }
  x /= degrees.length;
  y /= degrees.length;
  const R = Math.hypot(x, y);
  let mean = (Math.atan2(y, x) * 180) / Math.PI;
  if (mean < 0) mean += 360;
  const sd = R > 0 ? (Math.sqrt(-2 * Math.log(R)) * 180) / Math.PI : NaN;
  return { mean, sd, R };
}

// ---------------------------------------------------------------- 取样

/** 最近邻缩放到固定采样尺寸，只取需要的像素（省内存）。 */
function sampleRgb(img: { width: number; height: number; data: Uint8Array }): number[] {
  const out: number[] = [];
  for (let y = 0; y < SAMPLE_H; y++) {
    const sy = Math.min(img.height - 1, Math.round((y * img.height) / SAMPLE_H));
    for (let x = 0; x < SAMPLE_W; x++) {
      const sx = Math.min(img.width - 1, Math.round((x * img.width) / SAMPLE_W));
      const i = (sy * img.width + sx) * 3;
      out.push(img.data[i], img.data[i + 1], img.data[i + 2]);
    }
  }
  return out;
}

/**
 * 量一张图里「红棕发」像素的色相分布。
 * 与 comic_kit.py 的 hair_hue() 同口径。
 */
export function hairHue(file: string): { pct: number; hue: number | null; concentration: number } {
  const img = decodePng(file);
  const px = sampleRgb(img);
  const total = px.length / 3;
  const hues: number[] = [];
  for (let i = 0; i < px.length; i += 3) {
    const [h, s, v] = rgbToHsv(px[i], px[i + 1], px[i + 2]);
    if (s > 0.42 && v > 0.2 && v < 0.8 && (h < 30 || h > 340)) hues.push(h);
  }
  if (!hues.length) return { pct: 0, hue: null, concentration: 0 };
  const stats = circularStats(hues);
  return {
    pct: (100 * hues.length) / total,
    hue: stats.mean,
    concentration: stats.R,
  };
}

// ---------------------------------------------------------------- 报告

export function drift(specPathOrProject: string, options: Options = {}): DriftReport {
  const minPct = options.minPct ?? 5;
  const { spec, specPath } = loadSpec(specPathOrProject);
  const lib = loadPromptLib();
  const fixes = loadFixes(specPath);

  const panels: PanelDrift[] = [];
  for (const panel of spec.panels) {
    const file = panelFile(specPath, panel.id);
    if (!fs.existsSync(file)) continue;
    const { pct, hue, concentration } = hairHue(file);
    panels.push({
      panel: panel.id,
      seed: String(compilePrompt(lib, spec, panel, fixes[panel.id]).seed),
      hairPct: Math.round(pct * 100) / 100,
      hue: pct ? Math.round(hue! * 10) / 10 : null,
      concentration: Math.round(concentration * 10000) / 10000,
    });
  }

  // 只有发像素占比够高的格才有资格参与色相比较
  const eligible = panels.filter((p) => p.hairPct >= minPct && p.hue !== null);
  const stats = eligible.length >= 2
    ? circularStats(eligible.map((p) => p.hue!))
    : { mean: NaN, sd: NaN, R: NaN };

  const seeds = new Set(panels.map((p) => p.seed));
  const hasStats = Number.isFinite(stats.sd);

  return {
    spec: specPath,
    panels,
    compared: eligible.map((p) => p.panel),
    hairHueCircularMean: Number.isFinite(stats.mean) ? Math.round(stats.mean * 10) / 10 : null,
    hairHueCircularSd: hasStats ? Math.round(stats.sd * 10) / 10 : null,
    concentration: Number.isFinite(stats.R) ? Math.round(stats.R * 10000) / 10000 : null,
    distinctSeeds: seeds.size,
    verdict: !hasStats ? "样本不足" : stats.sd <= DRIFT_THRESHOLD_DEG ? "一致" : "有漂移",
    thresholdDeg: DRIFT_THRESHOLD_DEG,
  };
}

export function formatDrift(report: DriftReport): string {
  const lines: string[] = [];
  lines.push(`=== drift ${report.spec} ===`);
  lines.push(`口径：红棕发像素的色相圆统计。只对发像素占比 >= 5% 的格之间下结论。`);
  lines.push("");
  lines.push("  格    种子         发像素%    色相圆均值   集中度R");
  for (const p of report.panels) {
    const hue = p.hue === null ? "   --  " : `${p.hue.toFixed(1).padStart(6)}°`;
    lines.push(
      `  ${p.panel.padEnd(5)} ${p.seed.padEnd(12)} ${p.hairPct.toFixed(2).padStart(7)}   ${hue}   ${p.concentration.toFixed(4)}`,
    );
  }
  lines.push("");
  lines.push(`参与比较的格: ${report.compared.join(", ") || "（无）"}`);
  if (report.hairHueCircularSd !== null) {
    lines.push(
      `发色圆均值 ${report.hairHueCircularMean}°  圆标准差 ${report.hairHueCircularSd}°  集中度 R=${report.concentration}`,
    );
    lines.push(`判据：圆标准差 <= ${report.thresholdDeg}° 视为一致（差 ${report.thresholdDeg}° 人眼已能看出偏色）`);
  }
  lines.push(`结论：${report.verdict}`);
  lines.push("");
  lines.push(`种子分组数: ${report.distinctSeeds}`);
  if (report.distinctSeeds > 1) {
    const counts = new Map<string, number>();
    for (const p of report.panels) counts.set(p.seed, (counts.get(p.seed) ?? 0) + 1);
    const odd = report.panels.filter((p) => counts.get(p.seed) === 1).map((p) => p.panel);
    if (odd.length) lines.push(`独立种子的格: ${odd.join(", ")} —— 这几格最可能出现比例/发型漂移`);
  }
  lines.push("");
  lines.push("提醒：色相紧只说明**配色**一致。发型结构、脸型、比例不在本指标覆盖范围内，");
  lines.push("      那部分只能靠人眼过联络表。drift 是筛子，不是判官。");
  return lines.join("\n");
}
