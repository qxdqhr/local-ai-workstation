/**
 * Live2D 路径。
 *
 * 不改 lib/paths.ts：那份被现有作业共用。PSD2Live 是 GPL 程序，
 * 只放在 tools/psd2live，由子进程调用，不把源码嵌进工作站。
 */

import path from "node:path";

export const LOCAL_AI_ROOT = path.resolve(process.cwd(), "..");

export const LIVE2D_PATHS = {
  scripts: path.join(LOCAL_AI_ROOT, "scripts", "live2d"),
  presets: path.join(LOCAL_AI_ROOT, "scripts", "live2d", "presets"),
  promptLib: path.join(LOCAL_AI_ROOT, "scripts", "live2d", "promptlib.json"),
  tool: path.join(LOCAL_AI_ROOT, "tools", "psd2live"),
};

export function projectsDir(): string {
  return process.env.LIVE2D_PROJECTS_DIR || path.join(LOCAL_AI_ROOT, "projects", "live2d");
}

const NAME_RE = /^[A-Za-z0-9_\u4e00-\u9fa5-]+$/;

export function assertProjectName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 64 || !NAME_RE.test(trimmed)) {
    throw new Error("项目名只能用字母、数字、中文、下划线和短横，且不超过 64 字");
  }
  return trimmed;
}

export function projectDir(name: string): string {
  return path.join(projectsDir(), assertProjectName(name));
}
