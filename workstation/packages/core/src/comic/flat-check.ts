/**
 * 「背景大片纯色」检测（2026-11-21）。
 *
 * 起因：用户看到成片里某几格上半幅是一整块橙色（模型把"牌"放大成了背景），
 * 看上去像视频卡了。A/B 定位到根因是固定尾缀 `keep headroom / 40-70%`，
 * 但**只改提示词不够** —— 还得有一道生成后的自动拦截，别让这类图进成片。
 *
 * 口径：把图缩到 96×160，按 16 级量化取出现次数最多的颜色，
 * 算它占全图的比例。> 45% 基本就是"半张空"，> 60% 是"几乎全是背景"。
 */
import fs from 'node:fs';
import { decodePng } from './png.ts';

export const FLAT_THRESHOLD = 0.45;

export interface FlatReport {
  panel: string;
  /** 最大单色占比 0~1 */
  ratio: number;
  /** 那个颜色（RGB 0-255） */
  color: [number, number, number];
  /** 是否超过阈值 */
  flat: boolean;
}

/** 量化到 16 级（每通道右移 4 位），同色系的小噪声会被合并。 */
function bucket(r: number, g: number, b: number): number {
  return ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
}

export function flatRatioOf(file: string): FlatReport | null {
  if (!fs.existsSync(file)) return null;
  let img: ReturnType<typeof decodePng>;
  try {
    img = decodePng(file);
  } catch {
    return null;
  }
  const counts = new Map<number, number>();
  const sum = new Map<number, [number, number, number, number]>();
  const stepX = Math.max(1, Math.floor(img.width / 96));
  const stepY = Math.max(1, Math.floor(img.height / 160));
  let total = 0;
  for (let y = 0; y < img.height; y += stepY) {
    for (let x = 0; x < img.width; x += stepX) {
      const i = (y * img.width + x) * 3;
      const r = img.data[i] ?? 0;
      const g = img.data[i + 1] ?? 0;
      const b = img.data[i + 2] ?? 0;
      const key = bucket(r, g, b);
      counts.set(key, (counts.get(key) ?? 0) + 1);
      const acc = sum.get(key) ?? [0, 0, 0, 0];
      sum.set(key, [acc[0] + r, acc[1] + g, acc[2] + b, acc[3] + 1]);
      total += 1;
    }
  }
  if (!total) return null;
  let bestKey = 0;
  let bestCount = 0;
  for (const [key, count] of counts) {
    if (count > bestCount) {
      bestCount = count;
      bestKey = key;
    }
  }
  const acc = sum.get(bestKey) ?? [0, 0, 0, 1];
  const n = acc[3] || 1;
  const ratio = bestCount / total;
  return {
    panel: '',
    ratio,
    color: [Math.round(acc[0] / n), Math.round(acc[1] / n), Math.round(acc[2] / n)],
    flat: ratio >= FLAT_THRESHOLD,
  };
}

/** 一批格检测，返回超阈值的那些（按占比降序）。 */
export function findFlatPanels(
  files: Array<{ panel: string; file: string }>,
  threshold = FLAT_THRESHOLD,
): FlatReport[] {
  const hits: FlatReport[] = [];
  for (const item of files) {
    const report = flatRatioOf(item.file);
    if (!report) continue;
    report.panel = item.panel;
    report.flat = report.ratio >= threshold;
    if (report.flat) hits.push(report);
  }
  return hits.sort((a, b) => b.ratio - a.ratio);
}
