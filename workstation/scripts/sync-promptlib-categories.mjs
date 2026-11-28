#!/usr/bin/env node
import { runPromptlibSync } from '../packages/core/src/prompts/promptlib-sync.ts';

const stats = runPromptlibSync();
console.log(`补分类 ${stats.backfilled} 条 / 新增 ${stats.added} 条 / 跳过 ${stats.skipped} 条 / 词库现在 ${stats.total} 条`);
console.log(`分类统计：character ${stats.categoryCounts.character} · plot ${stats.categoryCounts.plot} · work ${stats.categoryCounts.work}`);
const works = Object.entries(stats.workCounts).sort(([a], [b]) => a.localeCompare(b));
if (works.length) {
  console.log('work 分类：');
  for (const [work, count] of works) console.log(`  ${work}: ${count} 条`);
}