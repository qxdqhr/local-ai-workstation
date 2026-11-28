/**
 * 漂移重跑计划的回归（2026-11-21，第 5 项优化）。
 *
 * 守三件事：
 * 1. 色相一致时不动 GPU（别没事找事重跑）
 * 2. 有漂移时只挑真正离群、且发像素够多的格
 * 3. 样本不足时老实说"判不了"，不要瞎重跑
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { planDriftRetries } from '../packages/core/src/comic/drift-retry.ts';
import type { DriftReport } from '../packages/core/src/comic/types.ts';

function report(over: Partial<DriftReport> = {}): DriftReport {
  return {
    spec: 'x',
    panels: [],
    compared: [],
    hairHueCircularMean: 20,
    hairHueCircularSd: 4,
    concentration: 0.8,
    distinctSeeds: 1,
    verdict: '一致',
    thresholdDeg: 12,
    ...over,
  };
}

test('一致时不重跑', () => {
  const plan = planDriftRetries(report({ hairHueCircularSd: 5 }));
  assert.deepEqual(plan.panels, []);
  assert.match(plan.reason, /无需重跑/);
});

test('有漂移时挑离群最远的几格，且跳过发像素太少的格', () => {
  const plan = planDriftRetries(
    report({
      verdict: '有漂移',
      hairHueCircularMean: 20,
      hairHueCircularSd: 28,
      panels: [
        { panel: 'p01', seed: '1', hairPct: 8, hue: 22, concentration: 0.8 },
        { panel: 'p02', seed: '1', hairPct: 9, hue: 95, concentration: 0.7 }, // 离群 75°
        { panel: 'p03', seed: '1', hairPct: 7, hue: 350, concentration: 0.8 }, // 离群 30°
        { panel: 'p04', seed: '1', hairPct: 0.4, hue: 200, concentration: 0.3 }, // 发像素太少，不该选
      ],
    }),
    { max: 2 },
  );
  assert.deepEqual(plan.panels, ['p02', 'p03']);
  assert.match(plan.reason, /离群/);
});

test('样本不足 / max=0 时不动手', () => {
  assert.deepEqual(planDriftRetries(report({ verdict: '样本不足', hairHueCircularMean: null, hairHueCircularSd: null })).panels, []);
  assert.deepEqual(planDriftRetries(report({ hairHueCircularSd: 40, verdict: '有漂移' }), { max: 0 }).panels, []);
});

test('标准差大但没有单格越界时不重跑', () => {
  const plan = planDriftRetries(
    report({
      verdict: '有漂移',
      hairHueCircularMean: 20,
      hairHueCircularSd: 15,
      panels: [
        { panel: 'p01', seed: '1', hairPct: 8, hue: 25, concentration: 0.8 },
        { panel: 'p02', seed: '1', hairPct: 8, hue: 18, concentration: 0.8 },
      ],
    }),
    { thresholdDeg: 30 },
  );
  assert.deepEqual(plan.panels, []);
});
