import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { trimRunsPerPlan } from '../packages/core/src/schedule/runs.ts';
import type { ScheduleRunRecord } from '../packages/core/src/schedule/runs.ts';

function restoreLocalAiHome(prev: string | undefined) {
  if (prev === undefined) delete process.env.LOCAL_AI_HOME;
  else process.env.LOCAL_AI_HOME = prev;
}

function makeRun(planId: string, finishedAt: string, ok = true): ScheduleRunRecord {
  return {
    id: `${planId}-${finishedAt}`,
    planId,
    kind: planId === 'lora-pull' ? 'lora-pull' : 'image',
    startedAt: finishedAt,
    finishedAt,
    ok,
    summary: {},
  };
}

test('trimRunsPerPlan 每计划只留最近 20 条', () => {
  const runs: ScheduleRunRecord[] = [];
  for (let index = 0; index < 25; index += 1) {
    runs.push(makeRun('image-main', new Date(2026, 0, 1, 0, index).toISOString()));
  }
  for (let index = 0; index < 5; index += 1) {
    runs.push(makeRun('lora-pull', new Date(2026, 1, 1, 0, index).toISOString()));
  }
  const trimmed = trimRunsPerPlan(runs);
  assert.equal(trimmed.filter((row) => row.planId === 'image-main').length, 20);
  assert.equal(trimmed.filter((row) => row.planId === 'lora-pull').length, 5);
});

test('appendRun 失败记录带 error', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-sched-runs-'));
  const prevHome = process.env.LOCAL_AI_HOME;
  process.env.LOCAL_AI_HOME = root;
  const { configureCore, resetCoreConfig } = await import('../packages/core/src/config.ts');
  configureCore({ root, workstation: path.join(root, 'ws') });
  const { appendRun, listRuns } = await import('../packages/core/src/schedule/runs.ts');
  try {
    appendRun({
      planId: 'lora-pull',
      kind: 'lora-pull',
      startedAt: '2026-11-18T03:00:00.000Z',
      finishedAt: '2026-11-18T03:05:00.000Z',
      ok: false,
      summary: { scoutSuccess: 0 },
      error: 'scout 退出码 1',
    });
    appendRun({ ...makeRun('character-lib', '2026-11-18T04:16:00.000Z'), kind: 'character-lib' });
    assert.equal(listRuns('character-lib')[0]?.kind, 'character-lib');
    const runs = listRuns('lora-pull');
    assert.equal(runs.length, 1);
    assert.equal(runs[0]!.ok, false);
    assert.equal(runs[0]!.error, 'scout 退出码 1');
  } finally {
    resetCoreConfig();
    restoreLocalAiHome(prevHome);
    fs.rmSync(root, { recursive: true, force: true });
  }
});