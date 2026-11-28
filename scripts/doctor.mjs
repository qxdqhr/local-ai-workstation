/**
 * 命令行环境自检：node scripts/doctor.mjs
 * 与设置页共用同一份 runDoctor；不修改任何文件。
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { configureCore } from '../workstation/packages/core/src/config.ts';
import { runDoctor } from '../workstation/packages/core/src/doctor.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
configureCore({ root: process.env.LOCAL_AI_HOME || path.resolve(here, '..') });

const report = await runDoctor();
for (const check of report.checks) {
  const mark = check.level === 'ok' ? 'OK  ' : check.level === 'warn' ? 'WARN' : 'ERR ';
  console.log(`${mark} ${check.label}: ${check.detail}`);
  if (check.fix && check.level !== 'ok') console.log(`     -> ${check.fix}`);
}
const { ok, warn, error } = report.summary;
console.log(`\n${ok} 正常 / ${warn} 提醒 / ${error} 错误`);
process.exit(error ? 1 : 0);
