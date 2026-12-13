/**
 * 出图流水线（2026-11-23）：跑图 + 跑完自检（纯色背景 / 发色漂移）+ 自动重跑。
 *
 * 为什么抽出来：这些自检以前只写在 CLI 的 `gen` 里，
 * 一键热点脚本会用（它调 CLI），但 UI 点「生成」走的是作业队列，于是 UI 没有这两个自检。
 * 现在 CLI 与作业队列都调这一个函数，行为一致。
 */
import { loadSpec } from './spec.ts';
import { panelFile } from './paths.ts';
import { runComic } from './runner.ts';
import type { RunResult } from './runner.ts';
import { findFlatPanels, flatRatioOf } from './flat-check.ts';
import { drift } from './drift.ts';
import { planDriftRetries } from './drift-retry.ts';

export interface GenChecksOptions {
  specPath: string;
  only?: string[];
  force?: boolean;
  reshuffleSeed?: boolean;
  /** 纯色背景自检：超阈值的格换种子重跑一次 */
  flatRetry?: boolean;
  /** 发色漂移自检：离群最远的几格换种子重跑一次（只在整批跑时做） */
  driftRetry?: boolean;
  /** 漂移最多重跑几格，默认 3 */
  driftMax?: number;
  /** 自检重出的总上限（定时任务用：防一部片被自检拖到 1.5 小时），默认不限 */
  maxRetryPanels?: number;
  signal?: AbortSignal;
  log?: (line: string) => void;
  onProgress?: Parameters<typeof runComic>[0]['onProgress'];
}

export interface GenChecksResult {
  result: RunResult;
  flat: { hits: string[]; retried: number; remaining: string[]; worst: number } | null;
  driftCheck: { retried: string[]; sdBefore: number | null; sdAfter: number | null; verdict: string } | null;
}

export async function runGenWithChecks(options: GenChecksOptions): Promise<GenChecksResult> {
  const log = options.log ?? (() => undefined);
  const { specPath } = options;
  const only = options.only?.length ? options.only : undefined;

  const result = await runComic({
    project: specPath,
    only,
    force: options.force,
    reshuffleSeed: options.reshuffleSeed,
    signal: options.signal,
    onProgress: options.onProgress,
  });

  let flat: GenChecksResult['flat'] = null;
  let driftCheck: GenChecksResult['driftCheck'] = null;

  // ---- 纯色背景自检 ----
  if (options.flatRetry && !result.failed) {
    const ids = only ?? loadSpec(specPath).spec.panels.map((panel) => panel.id);
    const targets = ids.map((id) => ({
      panel: id,
      file: panelFile(specPath, id),
    }));
    const reports = targets.flatMap(({ panel, file }) => {
      const report = flatRatioOf(file);
      return report ? [{ ...report, panel }] : [];
    });
    const allHits = reports.filter(r => r.flat).sort((a, b) => b.ratio - a.ratio);
    const cap = options.maxRetryPanels ?? Number.POSITIVE_INFINITY;
    const hits = allHits.slice(0, cap);
    if (allHits.length > hits.length) {
      log(`[flat] 超出自检重出上限，只重跑 ${hits.length}/${allHits.length} 格（其余留到下次）`);
    }
    const worst = Math.max(0, ...reports.map(item => item.ratio));
    if (hits.length) {
      log(`[flat] 纯色背景超阈值 ${hits.length} 格：${hits.map((hit) => `${hit.panel} ${(hit.ratio * 100).toFixed(0)}%`).join('、')}`);
      const retry = await runComic({
        project: specPath,
        only: hits.map((hit) => hit.panel),
        force: true,
        reshuffleSeed: true,
        signal: options.signal,
        onProgress: options.onProgress,
      });
      const after = findFlatPanels(targets);
      log(`[flat] 重跑 ${retry.generated} 格，剩余超标 ${after.length} 格`);
      flat = {
        hits: allHits.map((hit) => hit.panel),
        retried: retry.generated,
        remaining: after.map((hit) => hit.panel),
        worst,
      };
    } else {
      const remaining = allHits.map(hit => hit.panel);
      if (!remaining.length) log(`[flat] 已检查 ${reports.length}/${targets.length} 格，最高单色占比 ${(worst * 100).toFixed(0)}%`);
      flat = { hits: remaining, retried: 0, remaining, worst };
    }
  }

  // ---- 发色漂移自检 ----
  if (options.driftRetry && !only && !result.failed) {
    const before = drift(specPath);
    const remaining = Math.max(0, (options.maxRetryPanels ?? Infinity) - (flat?.hits.length ?? 0));
    const plan = planDriftRetries(before, { max: Math.min(options.driftMax ?? 3, remaining) });
    log(`[drift] ${plan.reason}`);
    if (plan.panels.length) {
      log(`[drift] 重跑 ${plan.panels.join(', ')}（换种子）`);
      const retry = await runComic({
        project: specPath,
        only: plan.panels,
        force: true,
        reshuffleSeed: true,
        signal: options.signal,
        onProgress: options.onProgress,
      });
      const after = drift(specPath);
      log(
        `[drift] 重跑完成 ${retry.generated} 格，失败 ${retry.failed} 格；复检标准差 ${after.hairHueCircularSd?.toFixed(1) ?? '—'}° · ${after.verdict}`,
      );
      driftCheck = {
        retried: plan.panels,
        sdBefore: before.hairHueCircularSd ?? null,
        sdAfter: after.hairHueCircularSd ?? null,
        verdict: after.verdict,
      };
    } else {
      driftCheck = { retried: [], sdBefore: before.hairHueCircularSd ?? null, sdAfter: null, verdict: before.verdict };
    }
  }

  return { result, flat, driftCheck };
}
