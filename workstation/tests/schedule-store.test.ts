import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { DEFAULT_IMAGE_PLAN, DEFAULT_LORA_PULL_PLAN } from '../packages/core/src/schedule/types.ts';

function restoreLocalAiHome(prev: string | undefined) {
  if (prev === undefined) delete process.env.LOCAL_AI_HOME;
  else process.env.LOCAL_AI_HOME = prev;
}

function writePlansFile(
  file: string,
  imagePatch: Record<string, unknown> = {},
): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({
    schema: 1,
    plans: [
      { ...DEFAULT_IMAGE_PLAN, ...imagePatch },
      DEFAULT_LORA_PULL_PLAN,
    ],
  }, null, 2), 'utf8');
}

test('runCount：读盘时夹在 1–12，PUT 能改并持久化', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-sched-run-count-'));
  const prevHome = process.env.LOCAL_AI_HOME;
  process.env.LOCAL_AI_HOME = root;
  const { configureCore, resetCoreConfig } = await import('../packages/core/src/config.ts');
  configureCore({ root, workstation: path.join(root, 'ws') });
  const { loadPlan, plansFile } = await import('../packages/core/src/schedule/store.ts');
  const { schedulePut } = await import('../packages/core/src/schedule/http.ts');
  try {
    writePlansFile(plansFile(), { runCount: 99 });
    assert.equal(loadPlan().runCount, 12, '超过上限要夹到 12');
    writePlansFile(plansFile(), { runCount: 0 });
    assert.equal(loadPlan().runCount, 1, '小于下限要夹到 1');
    schedulePut({ runCount: 4 });
    assert.equal(loadPlan().runCount, 4);
    assert.throws(() => schedulePut({ runCount: 13 }), /一次提交数量/);
  } finally {
    resetCoreConfig();
    restoreLocalAiHome(prevHome);
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('store 默认值与原子写', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-sched-store-'));
  const prevHome = process.env.LOCAL_AI_HOME;
  process.env.LOCAL_AI_HOME = root;
  const { configureCore, resetCoreConfig } = await import('../packages/core/src/config.ts');
  configureCore({ root, workstation: path.join(root, 'ws') });
  const { loadPlan, plansFile, savePlan } = await import('../packages/core/src/schedule/store.ts');
  try {
    const file = plansFile();
    assert.equal(fs.existsSync(file), false);
    const defaults = loadPlan();
    assert.equal(defaults.id, DEFAULT_IMAGE_PLAN.id);
    assert.equal(defaults.kind, 'image');
    assert.equal(defaults.enabled, DEFAULT_IMAGE_PLAN.enabled);

    savePlan({ ...defaults, enabled: true, intervalMinutes: 45 });
    assert.equal(fs.existsSync(file), true);
    const raw = fs.readFileSync(file, 'utf8');
    assert.ok(!raw.includes('.tmp'));
    const loaded = loadPlan();
    assert.equal(loaded.enabled, true);
    assert.equal(loaded.intervalMinutes, 45);

    const backups = path.join(root, 'ws', 'data', 'schedule', 'backups');
    savePlan({ ...loaded, intervalMinutes: 60 });
    assert.ok(fs.readdirSync(backups).some((name) => name.endsWith('.json')));
    assert.equal(loadPlan().intervalMinutes, 60);
  } finally {
    resetCoreConfig();
    restoreLocalAiHome(prevHome);
    fs.rmSync(root, { recursive: true, force: true });
  }
});