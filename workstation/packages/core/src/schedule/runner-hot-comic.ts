import fs from 'node:fs';
import path from 'node:path';
import { workstationRoot } from '../config.ts';
import { createHotComic } from '../comic/hot-auto.ts';
import { getJob, runningJob, startJob, type ComicJob, type ComicJobStatus } from '../comic/jobs.ts';
import { loadSpec } from '../comic/spec.ts';
import { tryAcquireHotPipeline, releaseHotPipeline } from './hot-pipeline.ts';
import type { HotComicPlan } from './types.ts';

const LOG = '[workstation schedule]';
const GENERATE_TIMEOUT_MS = 45 * 60 * 1000;
const COMPOSE_TIMEOUT_MS = 15 * 60 * 1000;
const POLL_MS = 2_000;

export interface HotComicSummary {
  name?: string;
  title?: string;
  pages?: number;
  panels?: number;
  jobId?: string;
  composeJobId?: string;
  durationSec?: number;
  skipped?: string;
  logFile?: string;
}

export interface HotComicRunResult {
  ok: boolean;
  summary: HotComicSummary;
  error?: string;
  logFile: string;
}

export function formatHotComicLogName(when = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${when.getFullYear()}${pad(when.getMonth() + 1)}${pad(when.getDate())}-${pad(when.getHours())}${pad(when.getMinutes())}`;
  return `hot-comic-${stamp}.log`;
}

export function isTerminalJobStatus(status: ComicJobStatus): boolean {
  return status === 'succeeded' || status === 'failed' || status === 'cancelled';
}

export async function waitForComicJob(
  jobId: string,
  opts: {
    timeoutMs: number;
    pollMs?: number;
    getJobImpl?: (id: string) => ComicJob | null;
    sleep?: (ms: number) => Promise<void>;
  },
): Promise<ComicJob> {
  const poll = opts.pollMs ?? POLL_MS;
  const read = opts.getJobImpl ?? getJob;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const deadline = Date.now() + opts.timeoutMs;
  while (Date.now() < deadline) {
    const job = read(jobId);
    if (!job) throw new Error(`作业丢失：${jobId}`);
    if (isTerminalJobStatus(job.status)) return job;
    await sleep(poll);
  }
  throw new Error(`作业超时（${Math.round(opts.timeoutMs / 60_000)} 分钟）`);
}

export async function runHotComicOnce(
  plan: HotComicPlan,
  deps: {
    createHotComic?: typeof createHotComic;
    runningJob?: typeof runningJob;
    startJob?: typeof startJob;
    waitJob?: typeof waitForComicJob;
  } = {},
): Promise<HotComicRunResult> {
  const create = deps.createHotComic ?? createHotComic;
  const busyCheck = deps.runningJob ?? runningJob;
  const launch = deps.startJob ?? startJob;
  const waitJob = deps.waitJob ?? waitForComicJob;

  const logDir = path.join(workstationRoot(), 'data', 'logs');
  fs.mkdirSync(logDir, { recursive: true });
  const logFile = path.join(logDir, formatHotComicLogName(new Date()));
  const started = Date.now();

  const writeLog = (line: string) => {
    const text = `${line}\n`;
    fs.appendFileSync(logFile, text, 'utf8');
    process.stdout.write(line.endsWith('\n') ? line : `${line}\n`);
  };

  writeLog(`[hot-comic] start plan=${plan.id} at ${new Date().toISOString()}`);

  if (!tryAcquireHotPipeline('hot-comic')) {
    const message = '热点管线忙（另一档热点任务在跑）';
    writeLog(`SKIP: ${message}`);
    console.log(LOG, message);
    return {
      ok: false,
      summary: { skipped: 'pipeline-busy', logFile },
      error: message,
      logFile,
    };
  }

  try {
    const active = busyCheck();
    if (active) {
      const message = `漫画队列忙（${active.action} · ${active.project}）`;
      writeLog(`SKIP: ${message}`);
      console.log(LOG, message);
      return {
        ok: false,
        summary: { skipped: 'comic-busy', logFile },
        error: message,
        logFile,
      };
    }
    writeLog(`[hot-comic] creating script + comic.json pages=${plan.pages}`);
    const created = await create({ dryRun: false, pages: plan.pages, shotStyle: plan.shotStyle ?? 'balanced' });
    if (created.dryRun) throw new Error('createHotComic 未落盘');
    const { name, specPath } = created;
    const spec = loadSpec(name).spec;
    writeLog(`[hot-comic] project=${name} title=${spec.title}`);

    writeLog('[hot-comic] starting generate');
    const gen = launch({ project: name, specPath, action: 'generate' });
    const genJob = await waitJob(gen.job.id, { timeoutMs: GENERATE_TIMEOUT_MS });
    if (genJob.status !== 'succeeded') {
      const message = genJob.error ?? `生成失败（${genJob.status}）`;
      writeLog(`ERROR: ${message}`);
      return {
        ok: false,
        summary: {
          name,
          title: spec.title,
          pages: spec.pages.length,
          panels: spec.panels.length,
          jobId: gen.job.id,
          durationSec: Math.round((Date.now() - started) / 1000),
          logFile,
        },
        error: message,
        logFile,
      };
    }

    writeLog('[hot-comic] starting compose');
    const comp = launch({ project: name, specPath, action: 'compose' });
    const compJob = await waitJob(comp.job.id, { timeoutMs: COMPOSE_TIMEOUT_MS });
    if (compJob.status !== 'succeeded') {
      const message = compJob.error ?? `拼页失败（${compJob.status}）`;
      writeLog(`ERROR: ${message}`);
      return {
        ok: false,
        summary: {
          name,
          title: spec.title,
          pages: spec.pages.length,
          panels: spec.panels.length,
          jobId: gen.job.id,
          composeJobId: comp.job.id,
          durationSec: Math.round((Date.now() - started) / 1000),
          logFile,
        },
        error: message,
        logFile,
      };
    }

    const durationSec = Math.round((Date.now() - started) / 1000);
    writeLog(`[hot-comic] done project=${name} duration=${durationSec}s`);
    console.log(LOG, `热点出漫画完成 plan=${plan.id} project=${name}`);
    return {
      ok: true,
      summary: {
        name,
        title: spec.title,
        pages: spec.pages.length,
        panels: spec.panels.length,
        jobId: gen.job.id,
        composeJobId: comp.job.id,
        durationSec,
        logFile,
      },
      logFile,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    writeLog(`ERROR: ${message}`);
    console.error(LOG, message);
    return {
      ok: false,
      summary: { durationSec: Math.round((Date.now() - started) / 1000), logFile },
      error: message,
      logFile,
    };
  } finally {
    releaseHotPipeline('hot-comic');
  }
}