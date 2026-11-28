/**
 * 跨格发色漂移的自动重跑（2026-11-21，第 5 项优化）。
 *
 * 背景：`drift` 能算出全篇发色的圆标准差，判据是 ≤12° 算一致。
 * 但以前只是「报告」，超了就知道了也没人管。
 * 这里把报告变成动作：把离群最远的几格挑出来，重跑它们（换种子）再拼页。
 *
 * 只挑**有资格参与比较**的格（发像素占比够），否则把远景小人也拉来重跑纯属浪费 GPU。
 */
import type { DriftReport } from './types.ts';

/** 单格至少多少像素比例才算"发色清晰可判" */
const MIN_HAIR_PCT = 2;

function circularDistance(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

export interface RetryPlan {
  panels: string[];
  reason: string;
}

/**
 * 决定重跑哪几格。
 * @param report drift 报告
 * @param opts.max 最多重跑几格（默认 3；为 0 表示不重跑）
 * @param opts.thresholdDeg 判定阈值，默认用报告里的 12°
 */
export function planDriftRetries(
  report: DriftReport,
  opts: { max?: number; thresholdDeg?: number } = {},
): RetryPlan {
  const max = opts.max ?? 3;
  if (max <= 0) return { panels: [], reason: '未开启' };
  const threshold = opts.thresholdDeg ?? report.thresholdDeg ?? 12;

  if (report.verdict === '样本不足') return { panels: [], reason: '样本不足，无法判定漂移' };
  const mean = report.hairHueCircularMean;
  const sd = report.hairHueCircularSd;
  if (mean === null || sd === null) return { panels: [], reason: '没有发色样本' };
  if (sd <= threshold) return { panels: [], reason: `色相圆标准差 ${sd.toFixed(1)}° ≤ ${threshold}°，无需重跑` };

  const ranked = report.panels
    .filter((item) => item.hue !== null && item.hairPct >= MIN_HAIR_PCT)
    .map((item) => ({ panel: item.panel, distance: circularDistance(item.hue as number, mean), hue: item.hue as number }))
    .filter((item) => item.distance > threshold)
    .sort((a, b) => b.distance - a.distance)
    .slice(0, max);

  if (!ranked.length) {
    return { panels: [], reason: `标准差 ${sd.toFixed(1)}° 偏大，但没有单格偏离超过 ${threshold}°` };
  }
  return {
    panels: ranked.map((item) => item.panel),
    reason: `标准差 ${sd.toFixed(1)}° > ${threshold}°；离群：${ranked
      .map((item) => `${item.panel}(${item.distance.toFixed(0)}°)`)
      .join('、')}`,
  };
}
