/**
 * 漫画模块的路径与外部程序定位。
 *
 * 根目录不再由 `process.cwd()` 推导：插件跑在 DSH 宿主里，cwd 不是 workstation/。
 * 统一走 `../config.ts`，默认行为与旧实现一致，插件可用 `configureCore` 覆盖。
 */

import fs from "node:fs";
import path from "node:path";
import { localAiRoot, localAiSourceRoot } from "../config.ts";
import { configuredFonts } from "../settings.ts";
import { detectComfyPython, detectIndexPython } from "../env.ts";

export { localAiRoot };

export interface ComicPaths {
  /** 漫画脚本定义里的那个模块目录（Python 渲染器 + 提示词库） */
  scripts: string;
  promptLib: string;
  renderer: string;
  /** 所有漫画项目 */
  projects: string;
}

let cachedKey = "";
let cached: ComicPaths | null = null;

function current(): ComicPaths {
  const root = localAiRoot();
  const source = localAiSourceRoot();
  const key = JSON.stringify([root, source]);
  if (cached === null || cachedKey !== key) {
    cachedKey = key;
    cached = {
      scripts: path.join(root, "scripts", "comic"),
      promptLib: path.join(root, "scripts", "comic", "promptlib.json"),
      renderer: path.join(source, "scripts", "comic", "comic.py"),
      projects: path.join(root, "projects", "comic"),
    };
  }
  return cached;
}

/** 惰性：第一次读字段时才按当前配置求值，之后按根目录缓存。 */
export const COMIC_PATHS: ComicPaths = new Proxy({} as ComicPaths, {
  get(_target, key) {
    return current()[key as keyof ComicPaths];
  },
  ownKeys() {
    return Reflect.ownKeys(current());
  },
  getOwnPropertyDescriptor() {
    return { enumerable: true, configurable: true };
  },
});

/**
 * 中文气泡字体候选（2026-11-20 迁移解耦）。
 *
 * 以前只有 4 条 Windows 路径，换到 macOS/Linux 直接没字可用。
 * 现在按优先级合并三处，谁先命中用谁：
 * 1. `config.json` 的 `fonts`（数组，绝对路径）
 * 2. 环境变量 `WS_FONTS`（`;` 或 `:` 分隔）
 * 3. 按平台猜的默认清单
 * 最终清单会通过 `--fonts` 传给 `scripts/comic/comic.py`，两边不用各维护一份。
 */
function platformFontDefaults(): string[] {
  if (process.platform === 'win32') {
    return [
      'C:\\Windows\\Fonts\\msyhbd.ttc',
      'C:\\Windows\\Fonts\\msyh.ttc',
      'C:\\Windows\\Fonts\\simhei.ttf',
      'C:\\Windows\\Fonts\\simsun.ttc',
    ];
  }
  if (process.platform === 'darwin') {
    return [
      '/System/Library/Fonts/PingFang.ttc',
      '/System/Library/Fonts/STHeiti Medium.ttc',
      '/Library/Fonts/Arial Unicode.ttf',
    ];
  }
  return [
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc',
    '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
    '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',
    '/usr/share/fonts/truetype/arphic/uming.ttc',
  ];
}

export const FONT_CANDIDATES: string[] = (() => {
  const fromEnv = (process.env.WS_FONTS ?? '').trim();
  const envList = fromEnv ? fromEnv.split(process.platform === 'win32' ? ';' : ':').map((s) => s.trim()).filter(Boolean) : [];
  return [...configuredFonts(), ...envList, ...platformFontDefaults()];
})();

/** 优先返回「真的存在」的字体；一个都没有就把候选清单原样交出去（让 Python 报清晰错误）。 */
export function firstExistingFont(): string[] {
  const found = FONT_CANDIDATES.filter((p) => fs.existsSync(p));
  return found.length ? found : FONT_CANDIDATES;
}

/**
 * 找能跑 PIL 的 Python。漫画渲染只需要 Pillow，不需要 torch，
 * 所以优先级和 ComfyUI 那边不同：谁有 Pillow 用谁。
 *
 * 找不到就返回空数组，交给调用方报错——不在这里抛，
 * 因为「生成」这一步并不需要 Python。
 */
export function pythonCandidates(): string[] {
  const root = localAiRoot();
  const candidates = [
    // 项目自带的 venv：仓库内的解释器不会随机器 PATH 变化而失效。
    // IndexTTS 环境里实测带 Pillow，拼页/联络表够用。
    detectIndexPython(root),
    detectComfyPython(root),
    path.join(root, "tools", "IndexTTS", ".venv", "Scripts", "python.exe"),
    "python",
    "py",
  ].filter(Boolean);
  return candidates.filter((p) => !p.includes(":") || fs.existsSync(p));
}

// ---------------------------------------------------------------- 项目定位

/** 漫画项目目录：projects/comic/<name>/ */
export function comicProjectDir(name: string): string {
  if (!/^[A-Za-z0-9_\u4e00-\u9fa5-]+$/.test(name)) throw new Error(`非法项目名: ${name}`);
  return path.join(COMIC_PATHS.projects, name);
}

export function resolveSpecPath(projectOrSpec: string): string {
  // 允许传项目名，也允许直接传 comic.json 的路径
  if (projectOrSpec.endsWith(".json")) return path.resolve(projectOrSpec);
  return path.join(comicProjectDir(projectOrSpec), "comic.json");
}

export function specDir(specPath: string): string {
  return path.dirname(path.resolve(specPath));
}

export function panelsDir(specPath: string): string {
  return path.join(specDir(specPath), "panels");
}

export function pagesDir(specPath: string): string {
  return path.join(specDir(specPath), "pages");
}

export function layoutPath(specPath: string, override?: string): string {
  return override ?? path.join(specDir(specPath), "layout.json");
}

export function fixesPath(specPath: string): string {
  return path.join(specDir(specPath), "fixes.json");
}

export function panelFile(specPath: string, panelId: string): string {
  return path.join(panelsDir(specPath), `${panelId}.png`);
}

/*
 * 历史 take（旧版）的存放。
 *
 * 为什么放在 panels/ 下的点子目录里：`<id>.png` 必须继续是「当前这一版」，
 * 因为落版脚本、缩略图缓存、导出、漂移统计全都直接读它。
 * 所以历史另存一份，不动现有路径 —— 零回归。
 *
 * 命名 `<时间戳>-<种子>.png`：种子是复现的关键，放在文件名里
 * 不用打开文件就能看出这次用的是哪个种子。
 * 时间戳用紧凑 ISO（去掉分隔符），排序即时间序。
 */
export function takesDir(specPath: string): string {
  return path.join(panelsDir(specPath), ".takes");
}

export function takeDir(specPath: string, panelId: string): string {
  return path.join(takesDir(specPath), panelId);
}

/** 文件名形如 `20261010T203045123-p03-seed12345.png`。 */
export function takeFile(specPath: string, panelId: string, stamp: string, seed: number | string): string {
  return path.join(takeDir(specPath, panelId), `${stamp}-${panelId}-seed${seed}.png`);
}

export function promptDumpFile(specPath: string, panelId: string): string {
  return path.join(panelsDir(specPath), `${panelId}.prompt.txt`);
}
