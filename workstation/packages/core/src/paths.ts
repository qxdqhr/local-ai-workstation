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
  detectComfyPython,
  detectGptsovitsPython,
  detectIndexPython,
  detectRvcPython,
  ffmpegBinDir,
} from './env.ts';
import { localAiRoot, workstationRoot } from './config.ts';

export { localAiRoot, workstationRoot };

export function managedComfyOutputDir(): string {
  return path.join(workstationRoot(), "data", "comfy-output");
}

export interface CorePaths {
  jobsDir: string;
  logsDir: string;
  workJobs: string;
  voices: string;
  rvcWeights: string;
  rvcIndexes: string;
  uvrWeights: string;
  comfy: string;
  comfyPython: string;
  indexTts: string;
  indexPython: string;
  rvc: string;
  rvcPython: string;
  gptsovits: string;
  gptsovitsPython: string;
  /** 词格工具（lyric-grid-tool）源码目录，2026-11-20 接入 */
  lyricGrid: string;
  pythonDir: string;
  ffmpegDir: string;
}

function compute(): CorePaths {
  const root = localAiRoot();
  const ws = workstationRoot();
  return {
    jobsDir: path.join(ws, 'data', 'jobs'),
    logsDir: path.join(ws, 'data', 'logs'),
    // 单次作业（单图、念稿）的产物：projects\simple\jobs\<id>
    // 不再使用 D:\Local_AI\work —— 所有产物都在 projects 下，随工程一起管理。
    workJobs: path.join(root, 'projects', 'simple', 'jobs'),
    voices: path.join(root, 'models', 'voices'),
    rvcWeights: path.join(root, 'models', 'rvc', 'weights'),
    rvcIndexes: path.join(root, 'models', 'rvc', 'indexes'),
    uvrWeights: path.join(root, 'models', 'uvr'),
    comfy: path.join(root, 'tools', 'ComfyUI'),
    comfyPython: detectComfyPython(root),
    indexTts: path.join(root, 'tools', 'IndexTTS'),
    indexPython: detectIndexPython(root) || path.join(root, 'tools', 'IndexTTS', '.venv', 'Scripts', 'python.exe'),
    rvc: path.join(root, 'tools', 'RVC'),
    rvcPython: detectRvcPython(),
    gptsovits: path.join(root, 'tools', 'GPT-SoVITS'),
    gptsovitsPython: detectGptsovitsPython(),
    lyricGrid: path.join(root, 'tools', 'lyric-grid'),
    pythonDir: fileURLToPath(new URL('../python', import.meta.url)),
    ffmpegDir: ffmpegBinDir(root),
  };
}

let cachedKey = '';
let cached: CorePaths | null = null;

function current(): CorePaths {
  const key = `${localAiRoot()}|${workstationRoot()}`;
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

/**
 * 作业的中间产物目录。
 *
 * 带工程的作业（动画等）落在 `projects/comic/<项目>/jobs/<id>/`，
 * 这样中间产物跟着工程走，删项目就一起清掉；
 * 没工程的作业（文生图、念稿、建模）继续放在 `<work>/jobs/<id>/`。
 */
export function jobWorkDir(id: string, projectDir?: string | null): string {
  if (projectDir) return path.join(projectDir, "jobs", id);
  return path.join(PATHS.workJobs, id);
}

/** 从作业记录推导产物目录；老作业没有 projectDir 就回退到公共目录。 */
export function jobDir(job: { id: string; input?: Record<string, unknown> | null }): string {
  const raw = job.input?.projectDir;
  const projectDir = typeof raw === "string" && raw.trim() ? raw : null;
  return jobWorkDir(job.id, projectDir);
}
