import assert from 'node:assert/strict';
import test from 'node:test';
import {
  alignToInterval,
  isWithinWindow,
  nextDue,
} from '../packages/core/src/schedule/clock.ts';
import { DEFAULT_IMAGE_PLAN, type ImageSchedulePlan } from '../packages/core/src/schedule/types.ts';

const basePlan = (): ImageSchedulePlan => ({
  ...DEFAULT_IMAGE_PLAN,
  enabled: true,
});

test('01:00 含、18:00 不含', () => {
  const d = (h: number, m: number) => new Date(2026, 10, 17, h, m, 0, 0);
  assert.equal(isWithinWindow(d(1, 0), '01:00', '18:00'), true);
  assert.equal(isWithinWindow(d(17, 59), '01:00', '18:00'), true);
  assert.equal(isWithinWindow(d(18, 0), '01:00', '18:00'), false);
  assert.equal(isWithinWindow(d(0, 59), '01:00', '18:00'), false);
});

test('跨零点窗口', () => {
  const d = (h: number, m: number) => new Date(2026, 10, 17, h, m, 0, 0);
  assert.equal(isWithinWindow(d(22, 0), '22:00', '06:00'), true);
  assert.equal(isWithinWindow(d(3, 0), '22:00', '06:00'), true);
  assert.equal(isWithinWindow(d(12, 0), '22:00', '06:00'), false);
  assert.equal(isWithinWindow(d(6, 0), '22:00', '06:00'), false);
});

test('间隔对齐到 00:00 网格', () => {
  const now = new Date(2026, 10, 17, 10, 47, 22, 0);
  const aligned = alignToInterval(now, 30);
  assert.equal(aligned.getHours(), 10);
  assert.equal(aligned.getMinutes(), 30);
  assert.equal(aligned.getSeconds(), 0);
});

test('停机不补：due 早于 now 时跳到未来网格点', () => {
  const plan = basePlan();
  plan.lastRunAt = '2026-11-17T01:00:00.000+08:00';
  const now = new Date(2026, 10, 17, 10, 0, 0, 0);
  const due = nextDue(plan, now);
  assert.ok(due);
  assert.ok(due! > now);
  assert.equal(due!.getMinutes() % 30, 0);
});

test('nextDue 在窗口外推到下一窗口', () => {
  const plan = basePlan();
  plan.lastRunAt = '2026-11-17T17:30:00+08:00';
  const now = new Date(2026, 10, 17, 17, 31, 0, 0);
  const due = nextDue(plan, now);
  assert.ok(due);
  assert.equal(due!.getDate(), 18);
  assert.equal(due!.getHours(), 1);
  assert.equal(due!.getMinutes(), 0);
});