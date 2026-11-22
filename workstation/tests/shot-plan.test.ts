/**
 * 有声漫画演出层的回归（2026-11-22 P0/P5）。
 *
 * 守四件事：
 * 1. 口播格不给大幅运镜（否则看不清字）
 * 2. 动作/冲击格给强推镜
 * 3. 同页相邻两格不撞同一个运镜
 * 4. 导演输出不可用/幻觉格 id 时，退回启发式而不是让整片失败
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  normalizeDirectorShots,
  planShotsHeuristic,
  shotsToOverrides,
} from '../packages/core/src/comic/shot-plan.ts';

const input = {
  title: '测试',
  panels: [
    { id: 'p01', page: 1, scene: 'wide shot, girl sitting at desk, silent' },
    { id: 'p02', page: 1, scene: 'medium shot, girl slamming a card on the table' },
    { id: 'p03', page: 2, scene: 'medium close-up, girl talking, surprised' },
    { id: 'p04', page: 2, scene: 'wide shot, classroom, quiet' },
  ],
  dialogue: {
    p01: { lines: 1, chars: 8 },
    p03: { lines: 2, chars: 20 },
  },
};

test('普通口播格用呼吸+轻手持', () => {
  const plan = planShotsHeuristic(input);
  const shot = plan.shots.find((s) => s.panelId === 'p01')!;
  assert.equal(shot.motion, 'breathe');
  assert.ok(shot.handheld > 0 && shot.handheld <= 0.15, `handheld=${shot.handheld}`);
  assert.ok(shot.strength <= 20, `strength=${shot.strength}`);
});

test('说话格一律不给大运镜（冲击型也只小幅推）', () => {
  const plan = planShotsHeuristic(input);
  const shot = plan.shots.find((s) => s.panelId === 'p03')!;
  assert.ok(shot.strength <= 30, `说话格 strength 应 ≤30，实际 ${shot.strength}`);
  assert.ok(shot.zoom <= 1.06, `说话格 zoom 应 ≤1.06，实际 ${shot.zoom}`);
  assert.ok(shot.handheld <= 0.15, `说话格 handheld 应 ≤0.15，实际 ${shot.handheld}`);
});

test('动作格给强推镜', () => {
  const plan = planShotsHeuristic(input);
  const shot = plan.shots.find((s) => s.panelId === 'p02')!;
  assert.equal(shot.motion, 'push');
  assert.ok(shot.strength >= 40, `strength=${shot.strength}`);
  assert.ok(shot.zoom > 1.06);
});

test('同页相邻两格不撞运镜', () => {
  const plan = planShotsHeuristic(input);
  const byPage = new Map<number, string[]>();
  for (const panel of input.panels) {
    const shot = plan.shots.find((s) => s.panelId === panel.id)!;
    const list = byPage.get(panel.page) ?? [];
    list.push(shot.motion);
    byPage.set(panel.page, list);
  }
  for (const [page, motions] of byPage) {
    if (motions.length < 2) continue;
    assert.notEqual(motions[0], motions[1], `第 ${page} 页两格运镜撞了：${motions.join('/')}`);
  }
});

test('导演输出不可用/幻觉格 id 时退回启发式', () => {
  const fallback = planShotsHeuristic(input);
  const garbage = normalizeDirectorShots({ shots: [{ panelId: 'p99', motion: 'push' }] }, fallback);
  assert.equal(garbage.source, 'heuristic');
  assert.equal(garbage.shots.length, fallback.shots.length);

  const partial = normalizeDirectorShots(
    {
      shots: [
        { panelId: 'p01', motion: 'tilt-up', strength: 30, zoom: 1.05, dof: 0.3, handheld: 0, ease: 'out', reason: '抬头' },
        { panelId: 'p02', motion: 'push', strength: 50, zoom: 1.09, dof: 0.25, handheld: 0, ease: 'out', emphasis: true },
        { panelId: 'p03', motion: 'breathe', strength: 14, zoom: 1.03, dof: 0.4, handheld: 0.1, ease: 'linear' },
        { panelId: 'p04', motion: 'tilt-down', strength: 22, zoom: 1.04, dof: 0.5, handheld: 0.05, ease: 'in' },
      ],
      transition: 0.25,
    },
    fallback,
  );
  assert.equal(partial.source, 'director');
  assert.equal(partial.transition, 0.25);
  assert.equal(partial.shots.find((s) => s.panelId === 'p02')?.emphasis, true);
});

test('镜头表能摊成 panelOverrides', () => {
  const plan = planShotsHeuristic(input);
  const overrides = shotsToOverrides(plan);
  assert.equal(Object.keys(overrides).length, plan.shots.length);
  assert.ok(overrides.p01.motion);
  assert.equal(typeof overrides.p02.strength, 'number');
});
