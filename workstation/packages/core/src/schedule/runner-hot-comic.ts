import { getJob, type ComicJob, type ComicJobStatus } from '../comic/jobs.ts';

const POLL_MS = 2_000;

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
