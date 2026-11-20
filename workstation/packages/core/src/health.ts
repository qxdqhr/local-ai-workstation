/**
 * 健康检查（2026-11-20 优化项）。
 *
 * 目的：出问题时不用只翻日志。一个 GET 就能看到
 * - 队列里排了多少、正在跑什么
 * - 显卡租约被谁拿着
 * - 每个定时计划下次什么时候触发
 * - 数据目录占了多少（日志/备份/作业）
 *
 * 只读、无副作用；本机访问（和别的接口同一套准入）。
 */

import fs from "node:fs";
import path from "node:path";
import { PATHS } from "./paths.ts";
import { workstationRoot } from "./config.ts";
import { currentGpuLease, serviceViews } from "./services.ts";
import { loadPlans } from "./schedule/store.ts";
import { listJobs } from "./store.ts";

function dirSize(target: string): number {
  try {
    const stat = fs.statSync(target);
    if (!stat.isDirectory()) return stat.size;
    let total = 0;
    for (const name of fs.readdirSync(target)) total += dirSize(path.join(target, name));
    return total;
  } catch {
    return 0;
  }
}

export interface HealthPayload {
  ok: boolean;
  at: string;
  queue: { total: number; running: number; queued: number };
  gpuLease: { owner: string; task: string; phase: string } | null;
  services: { id: string; listening: boolean; ready: boolean }[];
  plans: { id: string; kind: string; enabled: boolean; nextDueAt?: string }[];
  disk: { logsBytes: number; backupsBytes: number; jobsBytes: number; backupsCount: number };
}

export async function healthPayload(): Promise<HealthPayload> {
  const jobs = listJobs();
  const running = jobs.filter((job) => job.status === 'running' || job.status === 'cancelling').length;
  const queued = jobs.filter((job) => job.status === 'queued').length;

  const backupsDir = path.join(workstationRoot(), 'data', 'schedule', 'backups');
  let backupsCount = 0;
  try {
    backupsCount = fs.existsSync(backupsDir) ? fs.readdirSync(backupsDir).length : 0;
  } catch {
    backupsCount = 0;
  }

  return {
    ok: true,
    at: new Date().toISOString(),
    queue: { total: jobs.length, running, queued },
    gpuLease: currentGpuLease() ?? null,
    services: (await serviceViews()).map((svc) => ({ id: svc.id, listening: svc.listening, ready: svc.ready })),
    plans: loadPlans().map((plan) => ({
      id: plan.id,
      kind: plan.kind,
      enabled: plan.enabled,
      nextDueAt: 'nextDueAt' in plan ? plan.nextDueAt : undefined,
    })),
    disk: {
      logsBytes: dirSize(PATHS.logsDir),
      backupsBytes: dirSize(backupsDir),
      jobsBytes: dirSize(PATHS.jobsDir),
      backupsCount,
    },
  };
}
