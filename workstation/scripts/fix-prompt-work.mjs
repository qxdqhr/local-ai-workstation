#!/usr/bin/env node
import { runFixPromptWork } from '../packages/core/src/prompts/fix-prompt-work.ts';

const stats = runFixPromptWork();
console.log(`修正 ${stats.fixed} 条 / 跳过 ${stats.skipped} 条 / 词库现在 ${stats.total} 条`);
const works = Object.entries(stats.workCounts).sort(([a], [b]) => a.localeCompare(b));
if (works.length) {
  console.log('work 统计：');
  for (const [work, count] of works) console.log(`  ${work}: ${count} 条`);
} else {
  console.log('work 统计：（无）');
}