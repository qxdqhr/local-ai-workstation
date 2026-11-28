import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import type { Job } from '../packages/core/src/types.ts';

function restoreLocalAiHome(prev: string | undefined) {
  if (prev === undefined) delete process.env.LOCAL_AI_HOME;
  else process.env.LOCAL_AI_HOME = prev;
}

async function withIsolatedCore<T>(fn: (ctx: {
  writeJob: typeof import('../packages/core/src/store.ts').writeJob;
  queueBusy: typeof import('../packages/core/src/schedule/runner.ts').queueBusy;
  createImageJob: typeof import('../packages/core/src/create-job.ts').createImageJob;
  jobsDir: string;
}) => Promise<T> | T): Promise<T> {
  const realJobsDir = path.join(process.cwd(), 'data', 'jobs');
  const realCountBefore = fs.existsSync(realJobsDir) ? fs.readdirSync(realJobsDir).length : 0;
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-sched-runner-'));
  const prevHome = process.env.LOCAL_AI_HOME;
  process.env.LOCAL_AI_HOME = root;
  const { configureCore, resetCoreConfig } = await import('../packages/core/src/config.ts');
  configureCore({ root, workstation: path.join(root, 'ws') });
  const { writeJob } = await import('../packages/core/src/store.ts');
  const { queueBusy } = await import('../packages/core/src/schedule/runner.ts');
  const { createImageJob } = await import('../packages/core/src/create-job.ts');
  const { PATHS } = await import('../packages/core/src/paths.ts');
  const dir = PATHS.jobsDir;
  try {
    return await fn({ writeJob, queueBusy, createImageJob, jobsDir: dir });
  } finally {
    resetCoreConfig();
    restoreLocalAiHome(prevHome);
    fs.rmSync(root, { recursive: true, force: true });
    const realCountAfter = fs.existsSync(realJobsDir) ? fs.readdirSync(realJobsDir).length : 0;
    assert.equal(realCountAfter, realCountBefore, `real data/jobs changed ${realCountBefore} -> ${realCountAfter}`);
  }
}

test('queueBusy：running 或 queued 时返回 true', async () => {
  await withIsolatedCore(({ writeJob, queueBusy, jobsDir }) => {
    const job: Job = {
      id: 'q1',
      type: 'image',
      status: 'queued',
      title: 't',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      input: { positive: 'x' },
    };
    writeJob(job);
    assert.ok(job.id, jobsDir);
    assert.equal(fs.existsSync(path.join(jobsDir, `${job.id}.json`)), true);
    assert.equal(queueBusy(), true);
    job.status = 'running';
    writeJob(job);
    assert.equal(queueBusy(), true);
    job.status = 'succeeded';
    writeJob(job);
    assert.equal(queueBusy(), false);
  });
});

test('createImageJob 写入 scheduled 标记且不启动队列', async () => {
  await withIsolatedCore(({ createImageJob, jobsDir }) => {
    const job = createImageJob({
      positive: 'test prompt',
      width: 512,
      height: 512,
      scheduled: true,
      modelVersion: 'test',
      loras: [],
    });
    assert.equal(job.input.scheduled, true);
    assert.equal(job.status, 'queued');
    assert.equal(fs.existsSync(path.join(jobsDir, `${job.id}.json`)), true);
    const booted = (globalThis as { __wsBooted?: boolean }).__wsBooted;
    assert.notEqual(booted, true, '测试不得启动 queue.boot()');
  });
});