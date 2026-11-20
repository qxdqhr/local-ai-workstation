#!/usr/bin/env node
import { runComicImport } from '../packages/core/src/prompts/import-comic.ts';

const stats = runComicImport();
console.log(`新增 ${stats.added} 条 / 跳过 ${stats.skipped} 条 / 词库现在 ${stats.total} 条`);
const works = Object.entries(stats.workCounts).sort(([a], [b]) => a.localeCompare(b));
if (works.length) {
  console.log('work 分类：');
  for (const [work, count] of works) console.log(`  ${work}: ${count} 条`);
} else {
  console.log('work 分类：（无）');
}