import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { DEFAULT_IMAGE_PLAN } from '../packages/core/src/schedule/types.ts';

function restoreLocalAiHome(prev: string | undefined) {
  if (prev === undefined) delete process.env.LOCAL_AI_HOME;
  else process.env.LOCAL_AI_HOME = prev;
}

function makeJob(id: string, scheduled: boolean, createdAt: string) {
  return {
    id,
    type: 'image' as const,
    status: 'succeeded' as const,
    title: scheduled ? '定时' : '手动',
    createdAt,
    updatedAt: createdAt,
    input: scheduled ? { scheduled: true, positive: 'test' } : { positive: 'test' },
    output: { files: ['image-0.png'] },
  };
}

async function withIsolatedCore<T>(fn: (ctx: {
  writeJob: typeof import('../packages/core/src/store.ts').writeJob;
  runScheduleCleanup: typeof import('../packages/core/src/schedule/cleanup.ts').runScheduleCleanup;
  jobDir: typeof import('../packages/core/src/paths.ts').jobDir;
  root: string;
}) => T): Promise<T> {
  const realJobsDir = path.join(process.cwd(), 'data', 'jobs');
  const realCountBefore = fs.existsSync(realJobsDir) ? fs.readdirSync(realJobsDir).length : 0;
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-sched-clean-'));
  const prev = process.env.LOCAL_AI_HOME;
  process.env.LOCAL_AI_HOME = root;
  const { configureCore, resetCoreConfig } = await import('../packages/core/src/config.ts');
  configureCore({ root, workstation: path.join(root, 'ws') });
  const { writeJob } = await import('../packages/core/src/store.ts');
  const { runScheduleCleanup } = await import('../packages/core/src/schedule/cleanup.ts');
  const { jobDir, PATHS } = await import('../packages/core/src/paths.ts');
  assert.ok(PATHS.jobsDir.startsWith(root), `jobsDir must stay in temp root, got ${PATHS.jobsDir}`);
  try {
    return await fn({ writeJob, runScheduleCleanup, jobDir, root });
  } finally {
    resetCoreConfig();
    restoreLocalAiHome(prev);
    fs.rmSync(root, { recursive: true, force: true });
    const realCountAfter = fs.existsSync(realJobsDir) ? fs.readdirSync(realJobsDir).length : 0;
    assert.equal(realCountAfter, realCountBefore, `real data/jobs changed ${realCountBefore} -> ${realCountAfter}`);
  }
}

test('清理只删过期定时作业，手动作业保留', async () => {
  await withIsolatedCore(async ({ writeJob, runScheduleCleanup, root }) => {
    const old = new Date(Date.now() - 31 * 86_400_000).toISOString();
    writeJob(makeJob('sched-old-1', true, old));
    writeJob(makeJob('sched-old-2', true, old));
    writeJob(makeJob('manual-1', false, old));

    const removed = runScheduleCleanup({
      ...DEFAULT_IMAGE_PLAN,
      retention: { days: 30, deleteImages: false },
    });
    assert.equal(removed, 2);
    assert.equal(fs.existsSync(path.join(root, 'ws', 'data', 'jobs', 'manual-1.json')), true);
    assert.equal(fs.existsSync(path.join(root, 'ws', 'data', 'jobs', 'sched-old-1.json')), false);
  });
});

test('deleteImages 为 true 时删除 output 目录', async () => {
  await withIsolatedCore(async ({ writeJob, runScheduleCleanup, jobDir }) => {
    const old = new Date(Date.now() - 40 * 86_400_000).toISOString();
    const job = makeJob('sched-img', true, old);
    writeJob(job);
    const outDir = path.join(jobDir(job), 'output');
    fs.mkdirSync(outDir, { recursive: true });
    const img = path.join(outDir, 'image-0.png');
    fs.writeFileSync(img, 'png');

    runScheduleCleanup({
      ...DEFAULT_IMAGE_PLAN,
      retention: { days: 30, deleteImages: true },
    });
    assert.equal(fs.existsSync(img), false);
  });
});