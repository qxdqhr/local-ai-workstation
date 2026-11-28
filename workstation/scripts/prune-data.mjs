/**
 * 手动清理数据（2026-11-20）。
 *
 * 用法：
 *   npm run prune              # 按默认保留期删（备份 14 天 / 日志 7 天 / 孤儿作业 30 天 / 导出 30 天）
 *   npm run prune -- --dry     # 只统计，不删
 *   npm run prune -- --backup-days 30 --log-days 3
 *
 * 只清「可再生的」：计划备份、日志、没有记录指向的作业目录、旧导出 zip。
 * panels / pages / dub / animate 这些产物一律不动。
 */
import { runMaintenance } from '../packages/core/src/maintenance.ts';

const args = process.argv.slice(2);
const num = (flag, fallback) => {
  const index = args.indexOf(flag);
  if (index < 0) return fallback;
  const value = Number(args[index + 1]);
  return Number.isFinite(value) ? value : fallback;
};

const result = runMaintenance({
  dryRun: args.includes('--dry') || args.includes('--dry-run'),
  backupDays: num('--backup-days', 14),
  logDays: num('--log-days', 7),
  jobDays: num('--job-days', 30),
  exportDays: num('--export-days', 30),
});

const mb = (bytes) => `${(bytes / 1024 / 1024).toFixed(2)} MB`;
console.log(
  [
    result.dryRun ? '（试运行，未删除）' : '',
    `计划备份 ${result.backups} 个`,
    `日志 ${result.logs} 个`,
    `孤儿作业目录 ${result.jobs} 个`,
    `旧导出 ${result.exports} 个`,
    `释放 ${mb(result.freedBytes)}`,
  ]
    .filter(Boolean)
    .join(' · '),
);
