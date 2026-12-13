import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { nextDueHotComic } from '../packages/core/src/schedule/clock.ts';
import {
  formatHotComicLogName,
  isTerminalJobStatus,
  waitForComicJob,
} from '../packages/core/src/schedule/runner-hot-comic.ts';
import {
  DEFAULT_HOT_COMIC_PLAN,
  DEFAULT_IMAGE_PLAN,
  DEFAULT_LORA_PULL_PLAN,
  type HotComicPlan,
} from '../packages/core/src/schedule/types.ts';
import { validateHotComicSchedulePatch } from '../packages/core/src/schedule/validate.ts';

function restoreLocalAiHome(prev: string | undefined) {
  if (prev === undefined) delete process.env.LOCAL_AI_HOME;
  else process.env.LOCAL_AI_HOME = prev;
}

function withTempRoot(run: (root: string) => void | Promise<void>) {
  return async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-sched-hot-comic-'));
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

test('默认六条计划含 hot-comic 与 hot-video', withTempRoot(async () => {
  const { loadPlans } = await import('../packages/core/src/schedule/store.ts');
  const plans = loadPlans();
  assert.equal(plans.length, 6);
  const ids = plans.map((p) => p.id).sort();
  assert.deepEqual(ids, ['character-lib', 'comic-research', 'hot-comic', 'hot-video', 'image-main', 'lora-pull']);
  const hot = plans.find((p) => p.id === 'hot-comic');
  assert.equal(hot?.kind, 'hot-comic');
  assert.equal(hot && hot.kind === 'hot-comic' ? hot.enabled : undefined, DEFAULT_HOT_COMIC_PLAN.enabled);
  assert.equal(hot && hot.kind === 'hot-comic' ? hot.intervalHours : undefined, 6);
  assert.equal(hot && hot.kind === 'hot-comic' ? hot.pages : undefined, 16);
}));

test('旧 plans.json 缺 hot-comic 时自动补上', withTempRoot(async (root) => {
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
  assert.ok(plans.some((p) => p.id === 'hot-comic'));

  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.ok(raw.plans.some((p: { id: string }) => p.id === 'hot-comic'));
}));

test('nextDueHotComic 间隔 6 小时对齐网格', () => {
  const plan: HotComicPlan = { ...DEFAULT_HOT_COMIC_PLAN, enabled: true };
  const now = new Date(2026, 10, 18, 7, 0, 0, 0);
  const due = nextDueHotComic(plan, now);
  assert.ok(due);
  assert.equal(due!.getHours(), 12);
});

test('validateHotComicSchedulePatch 间隔 1–24', () => {
  assert.equal(validateHotComicSchedulePatch({ intervalHours: 0 }), '间隔小时须在 1–24 之间');
  assert.equal(validateHotComicSchedulePatch({ intervalHours: 25 }), '间隔小时须在 1–24 之间');
  assert.equal(validateHotComicSchedulePatch({ intervalHours: 6 }), null);
});

test('formatHotComicLogName 格式', () => {
  const name = formatHotComicLogName(new Date(2026, 10, 18, 9, 5, 0, 0));
  assert.match(name, /^hot-comic-20261118-0905\.log$/);
});

test('waitForComicJob 等到终态', async () => {
  let seen = 0;
  const job = {
    id: 'c1',
    project: 'hot-test',
    specPath: 'x',
    action: 'generate' as const,
    only: [],
    force: false,
    reshuffleSeed: false,
    status: 'running' as const,
    createdAt: '',
    updatedAt: '',
    events: [],
    progress: { done: 0, total: 8 },
  };
  const result = await waitForComicJob('c1', {
    timeoutMs: 500,
    pollMs: 10,
    getJobImpl: () => {
      seen += 1;
      if (seen >= 3) return { ...job, status: 'succeeded' };
      return { ...job };
    },
    sleep: async () => undefined,
  });
  assert.equal(result.status, 'succeeded');
  assert.ok(isTerminalJobStatus('succeeded'));
});

test('漫画配置走共用制作流程，拼页后直接结束', withTempRoot(async (root) => {
  const specPath = path.join(root, 'comic.json');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
  for (const dir of ['panels', 'pages']) fs.mkdirSync(path.join(root, dir));
  fs.writeFileSync(path.join(root, 'panels/p01.png'), png);
  fs.writeFileSync(path.join(root, 'pages/page_01.png'), png);
  const { runHotProductionOnce } = await import('../packages/core/src/schedule/runner-hot-video.ts');
  const actions: string[] = [];
  const result = await runHotProductionOnce({
    ...DEFAULT_HOT_COMIC_PLAN,
    custom: { title: '测试选题' },
  }, {
    runningJob: () => null,
    createHotComic: async (options) => {
      actions.push('create');
      assert.equal(options?.hot?.title, '测试选题');
      return { dryRun: false, name: 'hot-test', specPath } as Awaited<ReturnType<typeof import('../packages/core/src/comic/hot-auto.ts').createHotComic>>;
    },
    readSpec: () => ({
      specPath: 'comic.json',
      spec: { title: '测试选题', character_tag: '', style_tag: '', negative_tag: '', pages: [{page: 1, panels: ['p01']}], panels: [{id:'p01', scene:'test'}] },
    }),
    startJob: (options) => {
      if (options.action === 'generate') {
        assert.equal(options.flatRetry, true);
        assert.equal(options.genMaxRetry, 3);
      }
      actions.push(options.action);
      return { job: { id: options.action } } as ReturnType<typeof import('../packages/core/src/comic/jobs.ts').startJob>;
    },
    waitComicJob: async (id) => ({ id, status: 'succeeded' }) as Awaited<ReturnType<typeof waitForComicJob>>,
    bindSpeakers: () => { throw new Error('漫画配置不应进入配音'); },
  });
  assert.equal(result.ok, true);
  assert.deepEqual(actions, ['create', 'generate', 'compose']);
  assert.equal(result.summary.composeJobId, 'compose');
}));

test('缺失、截断和空输出不能进入下一阶段', withTempRoot(async root => {
  const { requireImages, videoInfo } = await import('../packages/core/src/schedule/output-check.ts');
  const broken = path.join(root, 'page_02.png');
  const absent = path.join(root, 'page_03.png');
  fs.writeFileSync(broken, Buffer.from('89504e470d0a1a0a', 'hex'));
  assert.throws(() => requireImages('拼页', [broken, absent]), /page_02.png、page_03.png/);
  assert.throws(() => requireImages('分格', []), /清单为空/);
  fs.writeFileSync(broken, '');
  await assert.rejects(videoInfo(broken), /为空/);
}));
