#!/usr/bin/env node
import { runMigrateCharacterStyle } from '../packages/core/src/prompts/migrate-character-style.ts';

const stats = runMigrateCharacterStyle();
console.log(`清洗 character 画风：${stats.cleaned} 条`);
for (const row of stats.details) {
  console.log(`\n【${row.name}】`);
  console.log(`  删除片段：${row.removed.join('、') || '（无）'}`);
  console.log(`  清洗后：${row.after}`);
}
console.log(`\ncharacter 池 ${stats.characterPool} 条`);
console.log(`plot 池 ${stats.plotPool} 条`);
console.log(`style 池 ${stats.stylePool} 条`);
console.log(`词库总数 ${stats.total} 条`);