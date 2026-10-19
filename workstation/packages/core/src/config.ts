/**
 * 引擎配置：根目录从哪来。
 *
 * 以前三个 paths 模块都写 `path.resolve(process.cwd(), "..")`，只有「cwd 恰好是
 * workstation/」时才成立。插件跑在 DSH 宿主进程里，cwd 是 profile 目录，那套推导
 * 直接失效 —— 所以根目录改成显式配置。
 *
 * 默认值保持旧行为（cwd 名为 workstation 时取上级），这样 CLI、Next 站、
 * 现有脚本一行都不用改。
 */

import path from 'node:path';

export interface CoreConfig {
  /** `D:\Local_AI`。 */
  root?: string;
  /** `D:\Local_AI\workstation`；默认 root/workstation。 */
  workstation?: string;
  /** ffmpeg 所在目录；给空串表示用 PATH 里的 ffmpeg。 */
  ffmpegDir?: string;
  /** RVC 的 Python。空串回退默认 conda 环境。 */
  rvcPython?: string;
  /** GPT-SoVITS 的 Python。空串回退默认 conda 环境。 */
  gptsovitsPython?: string;
}

let override: CoreConfig = {};

/** 覆盖推导出的根目录。插件在 apply 里调用；可多次调用，后写的字段生效。 */
export function configureCore(next: CoreConfig): void {
  override = { ...override, ...next };
}

/** 主要给测试用：恢复默认推导。 */
export function resetCoreConfig(): void {
  override = {};
}

function defaultRoot(): string {
  const cwd = process.cwd();
  return path.basename(cwd).toLowerCase() === 'workstation' ? path.resolve(cwd, '..') : cwd;
}

export function localAiRoot(): string {
  return path.resolve(override.root ?? defaultRoot());
}

export function workstationRoot(): string {
  return path.resolve(override.workstation ?? path.join(localAiRoot(), 'workstation'));
}

/** 本机 ffmpeg 的默认位置；不在 PATH 里时用它。 */
export const DEFAULT_FFMPEG_DIR =
  'C:\\Users\\95166\\AppData\\Local\\ffmpeg\\ffmpeg-9.0.2-essentials_build\\bin';

export const DEFAULT_RVC_PYTHON = 'D:\\anaconda3\\envs\\rvc\\python.exe';
export const DEFAULT_GPTSOVITS_PYTHON = 'D:\\anaconda3\\envs\\GPTSoVits\\python.exe';

export function configuredFfmpegDir(): string {
  return override.ffmpegDir ?? DEFAULT_FFMPEG_DIR;
}

function configuredExe(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

export function configuredRvcPython(): string {
  return configuredExe(override.rvcPython, DEFAULT_RVC_PYTHON);
}

export function configuredGptsovitsPython(): string {
  return configuredExe(override.gptsovitsPython, DEFAULT_GPTSOVITS_PYTHON);
}
