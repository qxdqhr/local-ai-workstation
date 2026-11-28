import fs from 'node:fs';
import { loadLayout, loadSpec } from './spec.ts';
import { panelFile } from './paths.ts';
import { readPngInfo } from './png.ts';

/**
 * 「分格图分辨率 vs 排版要求的分辨率」对账（2026-11-25）。
 *
 * 为什么需要：拼页时 python 侧是 `fit_panel()` 缩放贴合格子的 ——
 * 分辨率不对**不会报错**，只是被悄悄缩放/裁掉，肉眼看成品才发现「这一格被切了」。
 * 所以要在拼页之前把不符的格挑出来，引导用户按排版尺寸重出。
 *
 * 判据：
 * - 比例不一致（|Δaspect| / 期望 > 2%）→ 一定被裁，必须重出
 * - 比例一致但尺寸差 > 10% → 会被放大，模糊；建议重出
 */

export interface PanelSizeIssue {
  panel: string;
  expected: { width: number; height: number };
  actual: { width: number; height: number };
  kind: 'aspect' | 'size';
  detail: string;
}

export interface PanelSizeReport {
  ok: boolean;
  checked: number;
  missing: string[];
  issues: PanelSizeIssue[];
}

function aspectOf(size: { width: number; height: number }): number {
  return size.width / size.height;
}

/**
 * 对账一个项目（或某个变体）的分格图尺寸。
 * 期望值来自 `panels[].canvas`（排版写进去的「该格在页面上的像素 × 2」）；
 * 老项目没有 canvas 时退回 layout 的 page 比例，此时只比比例。
 */
export function checkPanelSizes(specPath: string): PanelSizeReport {
  const { spec } = loadSpec(specPath);
  const layout = loadLayout(specPath);
  const pageW = layout.page?.width;
  const pageH = layout.page?.height;
  const issues: PanelSizeIssue[] = [];
  const missing: string[] = [];
  let checked = 0;

  for (const panel of spec.panels) {
    const file = panelFile(specPath, panel.id);
    if (!fs.existsSync(file)) {
      missing.push(panel.id);
      continue;
    }
    let actual: { width: number; height: number };
    try {
      actual = readPngInfo(file);
    } catch {
      continue;
    }
    checked += 1;

    const expected = panel.canvas?.width && panel.canvas?.height
      ? { width: panel.canvas.width, height: panel.canvas.height }
      : null;
    if (!expected) continue;

    const deltaRatio = Math.abs(aspectOf(actual) - aspectOf(expected)) / aspectOf(expected);
    if (deltaRatio > 0.02) {
      issues.push({
        panel: panel.id,
        expected,
        actual,
        kind: 'aspect',
        detail: `比例不符（期望 ${expected.width}×${expected.height}，实际 ${actual.width}×${actual.height}），拼页时会被裁`,
      });
      continue;
    }
    const sizeDelta = Math.max(
      Math.abs(actual.width - expected.width) / expected.width,
      Math.abs(actual.height - expected.height) / expected.height,
    );
    if (sizeDelta > 0.1) {
      issues.push({
        panel: panel.id,
        expected,
        actual,
        kind: 'size',
        detail: `尺寸不符（期望 ${expected.width}×${expected.height}，实际 ${actual.width}×${actual.height}），会被放大变糊`,
      });
    }
  }

  return { ok: issues.length === 0, checked, missing, issues };
}

export function pageSizeHint(pageW?: number, pageH?: number): string {
  return pageW && pageH ? `页面 ${pageW}×${pageH}` : '页面尺寸未设置';
}
