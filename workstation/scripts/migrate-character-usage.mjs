#!/usr/bin/env node
import { runMigrateCharacterUsage } from '../packages/core/src/prompts/migrate-character-usage.ts';

const stats = runMigrateCharacterUsage();
console.log(`迁移 ${stats.migrated} 条 → usage:character`);
console.log(`清除 legacy:character 标签 ${stats.tagsCleared} 条`);
console.log(`用途统计：character ${stats.character} · visual ${stats.visual} · outline ${stats.outline}`);
console.log(`词库总数 ${stats.total} 条`);