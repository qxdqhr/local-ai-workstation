import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  nextDue,
  nextDueImage,
  nextDueLoraPull,
} from '../packages/core/src/schedule/clock.ts';
import {
  DEFAULT_IMAGE_PLAN,
  DEFAULT_LORA_PULL_PLAN,
  type LoraPullSchedulePlan,
} from '../packages/core/src/schedule/types.ts';

function restoreLocalAiHome(prev: string | undefined) {
  if (prev === undefined) delete process.env.LOCAL_AI_HOME;
  else process.env.LOCAL_AI_HOME = prev;
}

function withTempRoot(run: (root: string) => void | Promise<void>) {
  return async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-sched-plans-'));
    const prevHome = process.env.LOCAL_AI_HOME;
    process.env.LOCAL_AI_HOME = root;
    const { configureCore, resetCoreConfig } = await import('../packages/core/src/config.ts');
    configureCore({ root, workstation: path.join(root, 'ws') });
    try {
      await run(root);
    } finally {
      resetCoreConfig();
      restoreLocalAiHome(prevHome);
      fs.rmSync(root, { recursive: true, force: true });
    }
  };
}

test('默认计划结构与六条 id', withTempRoot(async () => {
  const { loadPlans } = await import('../packages/core/src/schedule/store.ts');
  const plans = loadPlans();
  assert.equal(plans.length, 6);
  const ids = plans.map((p) => p.id).sort();
  assert.deepEqual(ids, ['character-lib', 'comic-research', 'hot-comic', 'hot-video', 'image-main', 'lora-pull']);
  const image = plans.find((p) => p.id === 'image-main');
  assert.equal(image?.kind, 'image');
  assert.equal(image?.enabled, DEFAULT_IMAGE_PLAN.enabled);
  assert.equal(image?.intervalMinutes, DEFAULT_IMAGE_PLAN.intervalMinutes);
  const lora = plans.find((p) => p.id === 'lora-pull');
  assert.equal(lora?.kind, 'lora-pull');
  assert.equal(lora?.dailyAt, DEFAULT_LORA_PULL_PLAN.dailyAt);
}));

test('旧 plan.json 被改名留档、新文件生成', withTempRoot(async (root) => {
  const schedDir = path.join(root, 'ws', 'data', 'schedule');
  fs.mkdirSync(schedDir, { recursive: true });
  const legacy = path.join(schedDir, 'plan.json');
  fs.writeFileSync(legacy, JSON.stringify({ enabled: true, intervalMinutes: 99 }), 'utf8');

  const { loadPlans, plansFile } = await import('../packages/core/src/schedule/store.ts');
  loadPlans();

  assert.equal(fs.existsSync(legacy), false);
  const archived = fs.readdirSync(schedDir).filter((name) => name.startsWith('plan.json.legacy-'));
  assert.equal(archived.length, 1);
  assert.equal(fs.existsSync(plansFile()), true);
  const payload = JSON.parse(fs.readFileSync(plansFile(), 'utf8'));
  assert.equal(payload.schema, 1);
  assert.equal(payload.plans.length, 6);
}));

test('nextDue image：窗口内与窗口外', () => {
  const planInside = { ...DEFAULT_IMAGE_PLAN, enabled: true };
  const inside = new Date(2026, 10, 18, 10, 0, 0, 0);
  const dueInside = nextDueImage(planInside, inside);
  assert.ok(dueInside);
  assert.ok(dueInside! > inside);
  assert.equal(isWithinWindow(dueInside!, planInside.windowStart, planInside.windowEnd), true);

  const planOutside = { ...DEFAULT_IMAGE_PLAN, enabled: true, lastRunAt: '2026-11-18T17:30:00+08:00' };
  const outside = new Date(2026, 10, 18, 17, 31, 0, 0);
  const dueOutside = nextDueImage(planOutside, outside);
  assert.ok(dueOutside);
  assert.equal(dueOutside!.getDate(), 19);
  assert.equal(dueOutside!.getHours(), 1);
  assert.equal(dueOutside!.getMinutes(), 0);
});

test('nextDue lora-pull：每日时刻未到与已过', () => {
  const plan: LoraPullSchedulePlan = { ...DEFAULT_LORA_PULL_PLAN, enabled: true };

  const before = new Date(2026, 10, 18, 10, 0, 0, 0);
  const dueBefore = nextDueLoraPull(plan, before);
  assert.ok(dueBefore);
  assert.equal(dueBefore!.getDate(), 18);
  assert.equal(dueBefore!.getHours(), 11);
  assert.equal(dueBefore!.getMinutes(), 0);

  const after = new Date(2026, 10, 18, 12, 0, 0, 0);
  const dueAfter = nextDueLoraPull(plan, after);
  assert.ok(dueAfter);
  assert.equal(dueAfter!.getDate(), 19);
  assert.equal(dueAfter!.getHours(), 11);

  const viaUnion = nextDue(plan, before);
  assert.deepEqual(viaUnion, dueBefore);
});

test('updatePlan 只改对应 id', withTempRoot(async () => {
  const { loadPlans, updatePlan } = await import('../packages/core/src/schedule/store.ts');
  loadPlans();
  updatePlan('image-main', { intervalMinutes: 45, enabled: false });
  const plans = loadPlans();
  const image = plans.find((p) => p.id === 'image-main');
  const lora = plans.find((p) => p.id === 'lora-pull');
  assert.ok(image && image.kind === 'image');
  assert.equal(image.intervalMinutes, 45);
  assert.equal(image.enabled, false);
  assert.ok(lora && lora.kind === 'lora-pull');
  assert.equal(lora.enabled, DEFAULT_LORA_PULL_PLAN.enabled);
  assert.equal(lora.dailyAt, DEFAULT_LORA_PULL_PLAN.dailyAt);
}));

function isWithinWindow(now: Date, start: string, end: string): boolean {
  const parse = (hm: string) => {
    const [h, m] = hm.split(':').map(Number);
    return h! * 60 + m!;
  };
  const startMin = parse(start);
  const endMin = parse(end);
  const cur = now.getHours() * 60 + now.getMinutes();
  if (startMin < endMin) return cur >= startMin && cur < endMin;
  return cur >= startMin || cur < endMin;
}