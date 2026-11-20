import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { nextDueComicResearch } from '../packages/core/src/schedule/clock.ts';
import { parseComicResearchSummary } from '../packages/core/src/schedule/runner-research.ts';
import {
  DEFAULT_COMIC_RESEARCH_PLAN,
  DEFAULT_IMAGE_PLAN,
  DEFAULT_LORA_PULL_PLAN,
  type ComicResearchPlan,
} from '../packages/core/src/schedule/types.ts';

function restoreLocalAiHome(prev: string | undefined) {
  if (prev === undefined) delete process.env.LOCAL_AI_HOME;
  else process.env.LOCAL_AI_HOME = prev;
}

function withTempRoot(run: (root: string) => void | Promise<void>) {
  return async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-sched-research-'));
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

test('默认六条计划含 comic-research', withTempRoot(async () => {
  const { loadPlans } = await import('../packages/core/src/schedule/store.ts');
  const plans = loadPlans();
  assert.equal(plans.length, 6);
  const ids = plans.map((p) => p.id).sort();
  assert.deepEqual(ids, ['character-lib', 'comic-research', 'hot-comic', 'hot-video', 'image-main', 'lora-pull']);
  const research = plans.find((p) => p.id === 'comic-research');
  assert.equal(research?.kind, 'comic-research');
  assert.equal(research && research.kind === 'comic-research' ? research.intervalHours : undefined, 6);
  assert.deepEqual(
    research && research.kind === 'comic-research' ? research.sources : undefined,
    DEFAULT_COMIC_RESEARCH_PLAN.sources,
  );
}));

test('旧 plans.json 缺 comic-research 时自动补上', withTempRoot(async (root) => {
  const schedDir = path.join(root, 'ws', 'data', 'schedule');
  fs.mkdirSync(schedDir, { recursive: true });
  const file = path.join(schedDir, 'plans.json');
  fs.writeFileSync(file, JSON.stringify({
    schema: 1,
    plans: [DEFAULT_IMAGE_PLAN, DEFAULT_LORA_PULL_PLAN],
  }, null, 2), 'utf8');

  const { loadPlans } = await import('../packages/core/src/schedule/store.ts');
  const plans = loadPlans();
  assert.ok(plans.length >= 3);
  assert.ok(plans.some((p) => p.id === 'comic-research'));

  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.ok(raw.plans.some((p: { id: string }) => p.id === 'comic-research'));
  assert.ok(raw.plans.some((p: { id: string }) => p.id === 'comic-research'));
}));

test('nextDueComicResearch 间隔 6 小时对齐网格', () => {
  const plan: ComicResearchPlan = { ...DEFAULT_COMIC_RESEARCH_PLAN, enabled: true };
  const now = new Date(2026, 10, 18, 7, 0, 0, 0);
  const due = nextDueComicResearch(plan, now);
  assert.ok(due);
  assert.equal(due!.getDate(), 18);
  assert.equal(due!.getHours(), 12);
  assert.equal(due!.getMinutes(), 0);

  const slots = [0, 6, 12, 18].map((h) => {
    const at = new Date(2026, 10, 18, h, 0, 0, 0);
    return nextDueComicResearch(plan, at)!.getHours();
  });
  assert.deepEqual(slots, [6, 12, 18, 0]);
  assert.equal(slots[3], 0);
  const dueNextDay = nextDueComicResearch(plan, new Date(2026, 10, 18, 18, 0, 0, 0));
  assert.equal(dueNextDay!.getDate(), 19);
  assert.equal(dueNextDay!.getHours(), 0);
});

test('parseComicResearchSummary 解析摘要行', () => {
  const output = [
    '[10:00:00] 本轮抓到 46 条',
    '[10:00:01] 新增 12 条 / 待用 38 张 / 池内共 50 条',
  ].join('\n');
  const summary = parseComicResearchSummary(output);
  assert.equal(summary.caught, 46);
  assert.equal(summary.added, 12);
  assert.equal(summary.pending, 38);
});