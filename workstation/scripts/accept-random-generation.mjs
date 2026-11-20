#!/usr/bin/env node
/**
 * HTTP 随机生成验收：调用 gen-random.mjs --check，保留原有断言与退出码约定。
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const gen = path.join(path.dirname(fileURLToPath(import.meta.url)), 'gen-random.mjs');
const result = spawnSync(process.execPath, [gen, '--check'], {
  stdio: 'inherit',
  env: process.env,
});
process.exit(result.status ?? 1);