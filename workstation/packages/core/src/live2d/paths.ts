/**
 * Live2D 路径。
 *
 * 根目录由 `../config.ts` 提供，不再依赖 cwd。PSD2Live 是 GPL 程序，
 * 只放在 tools/psd2live，由子进程调用，不把源码嵌进工作站。
 */

import path from "node:path";
import { localAiRoot } from "../config.ts";

export { localAiRoot };

export interface Live2dPaths {
  scripts: string;
  presets: string;
  promptLib: string;
  tool: string;
}

let cachedKey = "";
let cached: Live2dPaths | null = null;

function current(): Live2dPaths {
  const root = localAiRoot();
  if (cached === null || cachedKey !== root) {
    cachedKey = root;
    cached = {
      scripts: path.join(root, "scripts", "live2d"),
      presets: path.join(root, "scripts", "live2d", "presets"),
      promptLib: path.join(root, "scripts", "live2d", "promptlib.json"),
      tool: path.join(root, "tools", "psd2live"),
    };
  }
  return cached;
}

export const LIVE2D_PATHS: Live2dPaths = new Proxy({} as Live2dPaths, {
  get(_target, key) {
    return current()[key as keyof Live2dPaths];
  },
  ownKeys() {
    return Reflect.ownKeys(current());
  },
  getOwnPropertyDescriptor() {
    return { enumerable: true, configurable: true };
  },
});

export function projectsDir(): string {
  return process.env.LIVE2D_PROJECTS_DIR || path.join(localAiRoot(), "projects", "live2d");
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
