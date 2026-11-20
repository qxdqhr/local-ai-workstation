#!/usr/bin/env node
import { runMigratePromptUsage } from '../packages/core/src/prompts/migrate-usage.ts';

const stats = runMigratePromptUsage();
console.log(`大纲标记 ${stats.outlined} 条`);
console.log(`下架 ${stats.archived} 条（archived: true，保留可查）`);
console.log(`漫画导入：新增 ${stats.importAdded} 条 / 跳过 ${stats.importSkipped} 条`);
console.log(
  `重建后 plot 池 ${stats.plotPool} 条（visual ${stats.plotVisual} 条、outline ${stats.plotOutline} 条）`,
);
console.log(`词库总数 ${stats.total} 条`);