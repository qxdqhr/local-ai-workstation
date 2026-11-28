#!/usr/bin/env node
import { runMigrateStyleCategories } from '../packages/core/src/prompts/migrate-style-categories.ts';

const stats = runMigrateStyleCategories();
const preview = stats.movedNames.slice(0, 10).join('、') || '（无）';
console.log(`移到 style：${stats.moved} 条（前 10：${preview}）`);
console.log(`plot 池剩下 ${stats.plotPool} 条`);
console.log(`style 池共 ${stats.stylePool} 条`);
console.log(`词库总数 ${stats.total} 条`);