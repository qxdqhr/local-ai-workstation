import fs from 'node:fs';
import path from 'node:path';
import { jobDir } from '../paths.ts';
import { deleteJobRecord, listJobs } from '../store.ts';
import type { ImageSchedulePlan } from './types.ts';

export function runScheduleCleanup(plan: ImageSchedulePlan): number {
  const cutoff = Date.now() - plan.retention.days * 86_400_000;
  let deleted = 0;
  for (const job of listJobs()) {
    if (job.input?.scheduled !== true) continue;
    if (Date.parse(job.createdAt) >= cutoff) continue;
    if (!['succeeded', 'failed', 'cancelled'].includes(job.status)) continue;
    if (plan.retention.deleteImages) {
      const outDir = path.join(jobDir(job), 'output');
      if (fs.existsSync(outDir)) fs.rmSync(outDir, { recursive: true, force: true });
    }
    try {
      deleteJobRecord(job.id);
      deleted += 1;
    } catch {
      /* 进行中的记录跳过 */
    }
  }
  return deleted;
}