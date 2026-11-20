#!/usr/bin/env node
import { runLoraClassify } from '../packages/core/src/comic/classify-loras.ts';

const stats = runLoraClassify();
console.log('分类结果：');
for (const kind of ['style', 'character', 'action', 'scene', 'clothing', 'quality', 'slider', 'other']) {
  console.log(`  ${kind}: ${stats.counts[kind]} 条`);
}
console.log(`other 剩余: ${stats.otherRemaining} 条`);
console.log(`kind 变化: ${stats.changed} 条`);