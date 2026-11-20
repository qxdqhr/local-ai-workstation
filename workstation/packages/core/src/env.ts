/**
 * 固定位置与自动探测。
 *
 * 工作站不再让用户填 ffmpeg 目录或各个组件的 Python ——
 * ffmpeg 内聚在 `<root>/tools/ffmpeg/bin`，Python 一律自动找：
 * 优先项目自带 venv，其次同名 conda 环境，最后交给 PATH。
 *
 * 想强行指定，用环境变量兜底（不进设置页）：
 * `COMFY_PYTHON` / `INDEXTTS_PYTHON` / `RVC_PYTHON` / `GPTSOVITS_PYTHON`。
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { configuredCondaEnvs } from './settings.ts';

const IS_WIN = process.platform === 'win32';
const exe = (name: string) => (IS_WIN ? `${name}.exe` : name);

/** `<root>/tools/ffmpeg/bin` */
export function ffmpegBinDir(root: string): string {
  return path.join(root, 'tools', 'ffmpeg', 'bin');
}

/** 优先用内聚的 ffmpeg，找不到就交给 PATH。ffprobe 同目录。 */
export function ffmpegPath(root: string): string {
  const candidate = path.join(ffmpegBinDir(root), exe('ffmpeg'));
  return fs.existsSync(candidate) ? candidate : exe('ffmpeg');
}

export function ffprobePath(root: string): string {
  const candidate = path.join(ffmpegBinDir(root), exe('ffprobe'));
  return fs.existsSync(candidate) ? candidate : exe('ffprobe');
}

function firstExisting(candidates: string[]): string {
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  return '';
}

function envOverride(name: string): string {
  return (process.env[name] ?? '').trim();
}

/**
 * conda 的 envs 根目录（2026-11-20 迁移解耦）。
 *
 * 优先级：`config.json` 的 `condaEnvs` → 环境变量 `CONDA_ENVS_DIRS` →
 * `CONDA_PREFIX` 反推 → 各平台常见安装位置。
 * 装到非常规目录（比如 `E:\conda\envs`）时，填配置或设环境变量即可，不用改代码。
 */
function condaEnvRoots(): string[] {
  const roots: string[] = [];
  const prefix = (process.env.CONDA_PREFIX ?? '').trim();
  if (prefix) {
    // <root>/envs/<name> → 取出 envs 目录
    const envsDir = path.dirname(prefix);
    if (path.basename(envsDir).toLowerCase() === 'envs') roots.push(envsDir);
  }
  roots.push(...configuredCondaEnvs());
  const home = os.homedir();
  roots.push(
    path.join(home, 'anaconda3', 'envs'),
    path.join(home, 'miniconda3', 'envs'),
    path.join(home, 'miniforge3', 'envs'),
    'D:\\anaconda3\\envs',
    'C:\\ProgramData\\anaconda3\\envs',
    '/opt/conda/envs',
  );
  return [...new Set(roots.filter(Boolean))];
}

/** 在 conda 的 envs 里按名字找 python。 */
export function detectCondaPython(envName: string): string {
  const candidates: string[] = [];
  for (const root of condaEnvRoots()) {
    candidates.push(path.join(root, envName, IS_WIN ? 'python.exe' : 'bin/python'));
  }
  return firstExisting(candidates);
}

/** ComfyUI：项目自带 venv 优先，否则空（调用方会退回 PATH 里的 python）。 */
export function detectComfyPython(root: string): string {
  return (
    envOverride('COMFY_PYTHON') ||
    firstExisting([
      path.join(root, 'tools', 'ComfyUI', '.venv', 'Scripts', exe('python')),
      path.join(root, 'tools', 'ComfyUI', 'venv', 'Scripts', exe('python')),
      path.join(root, 'tools', 'ComfyUI', '.venv', 'bin', 'python'),
    ])
  );
}

export function detectIndexPython(root: string): string {
  return (
    envOverride('INDEXTTS_PYTHON') ||
    firstExisting([
      path.join(root, 'tools', 'IndexTTS', '.venv', 'Scripts', exe('python')),
      path.join(root, 'tools', 'IndexTTS', 'venv', 'Scripts', exe('python')),
      path.join(root, 'tools', 'IndexTTS', '.venv', 'bin', 'python'),
    ])
  );
}

export function detectRvcPython(): string {
  return envOverride('RVC_PYTHON') || detectCondaPython('rvc');
}

export function detectGptsovitsPython(): string {
  return envOverride('GPTSOVITS_PYTHON') || detectCondaPython('GPTSoVits') || detectCondaPython('GPT-SoVITS');
}
