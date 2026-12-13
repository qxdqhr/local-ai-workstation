/**
 * 数据保留与清理（2026-11-20 审计后的优化项）。
 *
 * 背景：`data/logs` 只增不减、`data/schedule/backups` 曾经一天堆 11,600 个文件。
 * 这里给出一个**集中、可调用、可测**的清理入口：
 * - 计划备份：保留 N 天（默认 14）
 * - 日志：保留 N 天（默认 7）
 * - 作业记录目录：保留 N 天（默认 30），只删目录里没有对应记录的残留
 * - 导出 zip：保留 N 天（默认 30），只动 `<项目>/exports/` 下的 zip
 *
 * 刻意**不**碰的东西：`panels/`、`pages/`、`dub/`、`animate/` —— 那是用户的产物，
 * 什么时候删只能由用户决定（项目级删除走 `projects/delete.ts`）。
 */

import fs from "node:fs";
import path from "node:path";
import { PATHS, localAiRoot } from "./paths.ts";
import { pruneScheduleBackups } from "./schedule/store.ts";

export interface PruneOptions {
  /** 计划备份保留天数 */
  backupDays?: number;
  /** 日志保留天数 */
  logDays?: number;
  /** 作业输出目录保留天数（仅清理没有记录指向的孤儿目录） */
  jobDays?: number;
  /** 导出 zip 保留天数 */
  exportDays?: number;
  /** 试运行：只统计不删除 */
  dryRun?: boolean;
  now?: number;
}

export interface PruneResult {
  backups: number;
  logs: number;
  jobs: number;
  exports: number;
  freedBytes: number;
  dryRun: boolean;
}

function olderThan(file: string, cutoff: number): boolean {
  try {
    return fs.statSync(file).mtimeMs < cutoff;
  } catch {
    return false;
  }
}

function sizeOf(target: string): number {
  try {
    const stat = fs.statSync(target);
    if (!stat.isDirectory()) return stat.size;
    let total = 0;
    for (const name of fs.readdirSync(target)) total += sizeOf(path.join(target, name));
    return total;
  } catch {
    return 0;
  }
}

function pruneLogs(days: number, cutoff: number, dryRun: boolean): { count: number; bytes: number } {
  const dir = PATHS.logsDir;
  if (!fs.existsSync(dir)) return { count: 0, bytes: 0 };
  let count = 0;
  let bytes = 0;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (!name.endsWith('.log')) continue;
    if (!olderThan(full, cutoff)) continue;
    bytes += sizeOf(full);
    if (!dryRun) {
      try {
        fs.rmSync(full, { force: true });
      } catch {
        continue;
      }
    }
    count += 1;
  }
  return { count, bytes };
}

function pruneExports(days: number, cutoff: number, dryRun: boolean): { count: number; bytes: number } {
  const projects = path.join(localAiRoot(), "projects", "comic");
  if (!fs.existsSync(projects)) return { count: 0, bytes: 0 };
  let count = 0;
  let bytes = 0;
  for (const project of fs.readdirSync(projects)) {
    const dir = path.join(projects, project, "exports");
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (!name.endsWith(".zip")) continue;
      const full = path.join(dir, name);
      if (!olderThan(full, cutoff)) continue;
      bytes += sizeOf(full);
      if (!dryRun) {
        try {
          fs.rmSync(full, { force: true });
        } catch {
          continue;
        }
      }
      count += 1;
    }
  }
  return { count, bytes };
}

function jobIds(): Set<string> {
  const dir = PATHS.jobsDir;
  const ids = new Set<string>();
  if (!fs.existsSync(dir)) return ids;
  for (const name of fs.readdirSync(dir)) {
    if (name.endsWith('.json')) ids.add(name.replace(/\.json$/, ""));
  }
  return ids;
}

function pruneJobs(days: number, cutoff: number, dryRun: boolean): { count: number; bytes: number } {
  const dir = PATHS.jobsDir;
  if (!fs.existsSync(dir)) return { count: 0, bytes: 0 };
  const live = jobIds();
  let count = 0;
  let bytes = 0;
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (!fs.statSync(full).isDirectory()) continue;
    // 有记录指向的目录不归这里管（记录在，说明作业还能从界面打开）
    if (live.has(name)) continue;
    if (!olderThan(full, cutoff)) continue;
    bytes += sizeOf(full);
    if (!dryRun) {
      try {
        fs.rmSync(full, { recursive: true, force: true });
      } catch {
        continue;
      }
    }
    count += 1;
  }
  return { count, bytes };
}

export function runMaintenance(options: PruneOptions = {}): PruneResult {
  const now = options.now ?? Date.now();
  const dryRun = options.dryRun === true;
  const day = 86_400_000;

  const backups = pruneScheduleBackups(options.backupDays ?? 14, now, 2, dryRun);
  const logs = pruneLogs(options.logDays ?? 7, now - (options.logDays ?? 7) * day, dryRun);
  const jobs = pruneJobs(options.jobDays ?? 30, now - (options.jobDays ?? 30) * day, dryRun);
  const exports = pruneExports(options.exportDays ?? 30, now - (options.exportDays ?? 30) * day, dryRun);

  return {
    backups,
    logs: logs.count,
    jobs: jobs.count,
    exports: exports.count,
    freedBytes: logs.bytes + jobs.bytes + exports.bytes,
    dryRun,
  };
}
