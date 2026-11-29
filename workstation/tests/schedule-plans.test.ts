import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  dailySchedule,
  nextDue,
  nextDueImage,
  nextDueLoraPull,
  reservedMinutes,
} from '../packages/core/src/schedule/clock.ts';
import {
  DEFAULT_COMIC_RESEARCH_PLAN,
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

test('旧计划转换为分钟并采用生图窗口，触发时刻错开', withTempRoot(async () => {
  const { loadPlans, savePlans, updatePlan } = await import('../packages/core/src/schedule/store.ts');
  savePlans([
    { ...DEFAULT_IMAGE_PLAN, windowStart: '22:00', windowEnd: '06:00' },
    { ...DEFAULT_LORA_PULL_PLAN, enabled: true },
    { ...DEFAULT_COMIC_RESEARCH_PLAN, enabled: true, intervalHours: 7 },
  ]);
  const plans = loadPlans();
  const research = plans.find((plan) => plan.id === 'comic-research');
  assert.equal(research?.intervalMinutes, 420);
  assert.equal(research?.windowStart, '22:00');
  assert.equal(research?.windowEnd, '06:00');
  const slots = dailySchedule(plans, new Date(2026, 10, 29, 12));
  assert.ok(slots.every((slot) => slot.planIds.length === 1));
  assert.equal(slots.filter((slot) => slot.planIds.includes('comic-research')).length, 2);
  let previousEnd = 0;
  for (const slot of slots) {
    assert.ok(isWithinWindow(new Date('2026-11-29T' + slot.time), '22:00', '06:00'));
    assert.ok(slot.minute >= previousEnd, `预留时段在 ${slot.time} 重叠`);
    const plan = plans.find((entry) => entry.id === slot.planIds[0])!;
    previousEnd = slot.minute + reservedMinutes[plan.kind];
  }
  updatePlan('comic-research', { intervalMinutes: 95 });
  updatePlan('image-main', { windowStart: '01:00', windowEnd: '18:00' });
  const updated = loadPlans().find((plan) => plan.id === 'comic-research');
  assert.equal(updated?.intervalMinutes, 95);
  assert.equal(updated?.windowStart, '01:00');
  assert.equal(updated?.windowEnd, '18:00');
}));

test('重算保留已到期任务，执行后按原预约推进', withTempRoot(async () => {
  const { loadPlans, updatePlan } = await import('../packages/core/src/schedule/store.ts');
  const { refreshPlanNextDue } = await import('../packages/core/src/schedule/loop.ts');
  const dueAt = new Date(2026, 10, 29, 1).toISOString();
  const now = new Date();
  const pastDue = new Date(now.getTime() - 120_000).toISOString();
  updatePlan('lora-pull', { nextDueAt: pastDue });
  updatePlan('image-main', { nextDueAt: dueAt });
  refreshPlanNextDue(true, 'image-main', dueAt);
  const plans = loadPlans();
  assert.equal(plans.find((plan) => plan.id === 'lora-pull')?.nextDueAt, pastDue);
  const image = plans.find((plan) => plan.id === 'image-main')!;
  assert.ok(image.nextDueAt && Date.parse(image.nextDueAt) > Date.parse(dueAt));
}));

test('复制热点配置后独立保存，启用才进入排程', withTempRoot(async () => {
  const { scheduleCreateProfile, scheduleOverviewGet, schedulePut } = await import('../packages/core/src/schedule/http.ts');
  const { getPlan } = await import('../packages/core/src/schedule/store.ts');
  const { profile } = scheduleCreateProfile({ sourceId: 'hot-comic', profileName: '短篇漫画' });
  assert.equal(profile.kind, 'hot-comic');
  assert.equal(profile.enabled, false);
  assert.equal(getPlan(profile.id)?.nextDueAt, undefined);
  const saved = schedulePut({
    id: profile.id, enabled: true, intervalMinutes: 1440, pages: 4,
    shotStyle: 'wide', custom: { title: '固定选题' },
  });
  assert.ok(saved.overview.slots.some(slot => slot.planIds.includes(profile.id)));
  assert.equal(getPlan('hot-comic')?.intervalMinutes, 360);
  const updated = getPlan(profile.id);
  assert.equal(updated?.kind === 'hot-comic' && updated.custom?.title, '固定选题');
  assert.equal(updated?.kind === 'hot-comic' && updated.shotStyle, 'wide');
  const overview = scheduleOverviewGet();
  const hot = overview.plans.filter(plan => plan.groupId === 'hot');
  assert.deepEqual(hot.map(plan => plan.label), ['漫画', '有声视频', '短篇漫画']);
  assert.ok(hot.every(plan => plan.groupLabel === '热点制作'));
  schedulePut({ id: profile.id, enabled: false });
  assert.ok(!scheduleOverviewGet().slots.some(slot => slot.planIds.includes(profile.id)));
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
