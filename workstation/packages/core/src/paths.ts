/**
 * 引擎路径。
 *
 * `PATHS` 是惰性的：模块加载时不求值，第一次读某个字段时才按当前配置算一次并缓存。
 * 这样 `store.ts` 里 `const jobsDir = PATHS.jobsDir` 这种模块级写法仍然成立，
 * 而插件可以在导入之后、使用之前 `configureCore({ root })`。
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  configuredFfmpegDir,
  configuredGptsovitsPython,
  configuredRvcPython,
  localAiRoot,
  workstationRoot,
} from './config.ts';

export { localAiRoot, workstationRoot };

export interface CorePaths {
  jobsDir: string;
  logsDir: string;
  workJobs: string;
  voices: string;
  rvcWeights: string;
  rvcIndexes: string;
  uvrWeights: string;
  comfy: string;
  indexTts: string;
  indexPython: string;
  rvc: string;
  rvcPython: string;
  gptsovits: string;
  gptsovitsPython: string;
  pythonDir: string;
  ffmpegDir: string;
}

function compute(): CorePaths {
  const root = localAiRoot();
  const ws = workstationRoot();
  return {
    jobsDir: path.join(ws, 'data', 'jobs'),
    logsDir: path.join(ws, 'data', 'logs'),
    workJobs: path.join(root, 'work', 'jobs'),
    voices: path.join(root, 'models', 'voices'),
    rvcWeights: path.join(root, 'models', 'rvc', 'weights'),
    rvcIndexes: path.join(root, 'models', 'rvc', 'indexes'),
    uvrWeights: path.join(root, 'models', 'uvr'),
    comfy: path.join(root, 'tools', 'ComfyUI'),
    indexTts: path.join(root, 'tools', 'IndexTTS'),
    indexPython: path.join(root, 'tools', 'IndexTTS', '.venv', 'Scripts', 'python.exe'),
    rvc: path.join(root, 'tools', 'RVC'),
    rvcPython: configuredRvcPython(),
    gptsovits: path.join(root, 'tools', 'GPT-SoVITS'),
    gptsovitsPython: configuredGptsovitsPython(),
    pythonDir: fileURLToPath(new URL('../python', import.meta.url)),
    ffmpegDir: configuredFfmpegDir(),
  };
}

let cachedKey = '';
let cached: CorePaths | null = null;

function current(): CorePaths {
  const key = `${localAiRoot()}|${workstationRoot()}|${configuredFfmpegDir()}|${configuredRvcPython()}|${configuredGptsovitsPython()}`;
  if (cached === null || key !== cachedKey) {
    cached = compute();
    cachedKey = key;
  }
  return cached;
}

export const PATHS: CorePaths = new Proxy({} as CorePaths, {
  get(_target, key) {
    return current()[key as keyof CorePaths];
  },
  ownKeys() {
    return Reflect.ownKeys(current());
  },
  getOwnPropertyDescriptor() {
    return { enumerable: true, configurable: true };
  },
});

export function jobWorkDir(id: string): string {
  return path.join(PATHS.workJobs, id);
}
