/**
 * 定位「能跑 PIL 的 Python」。
 *
 * 漫画渲染（拼页、叠中文气泡、联络表）走 scripts/comic/comic.py。
 * 这件事只需要 Pillow，不需要 torch —— 所以候选顺序和 ComfyUI 那边**不同**：
 * 这里谁有 Pillow 用谁，而不是谁有 torch 用谁。
 *
 * 找到的路径会缓存，避免每格都去起一个进程试 import。
 */

import { spawnSync } from "node:child_process";
import { runCommand } from "../proc.ts";
import { pythonCandidates } from "./paths.ts";

export class PythonError extends Error {}

let cached: string | null = null;
let pendingProbe: Promise<string> | undefined;

/** 该解释器能否 import PIL。用 -c，失败就是非 0 退出。 */
function hasPillow(exe: string): boolean {
  const probe = spawnSync(exe, ["-c", "import PIL, PIL.Image"], {
    encoding: "utf8",
    timeout: 30_000,
    windowsHide: true,
  });
  return probe.status === 0;
}

/**
 * 返回可用的 python 可执行文件。
 * 找不到就抛错，并把试过的候选都列出来——这类问题几乎都是环境问题，
 * 报清楚比让人猜强。
 */
export function resolvePython(force = false): string {
  if (cached && !force) return cached;
  const tried: string[] = [];
  for (const exe of pythonCandidates()) {
    tried.push(exe);
    if (hasPillow(exe)) {
      cached = exe;
      return exe;
    }
  }
  throw missingPillow(tried);
}

export async function resolveThumbnailPython(): Promise<string> {
  if (cached) return cached;
  pendingProbe ??= probeThumbnailPython().finally(() => { pendingProbe = undefined; });
  return pendingProbe;
}

async function probeThumbnailPython(): Promise<string> {
  const candidates = pythonCandidates();
  for (const exe of candidates) {
    try {
      await runCommand(exe, ["-c", "import PIL, PIL.Image"], { timeoutMs: 30_000 });
      cached = exe;
      return exe;
    } catch {
      // Try the next interpreter when Pillow is unavailable.
    }
  }
  throw missingPillow(candidates);
}

function missingPillow(tried: string[]): PythonError {
  return new PythonError(
    `找不到带 Pillow 的 Python。试过：${tried.join(", ")}。\n` +
      `拼页/联络表需要 Pillow；可用 scripts/comic/comic.py 所在的解释器，` +
      `或先 pip install Pillow。`,
  );
}

/** 供诊断用：不抛错，只报告结果。 */
export function pythonStatus(): { exe: string; ok: boolean }[] {
  return pythonCandidates().map((exe) => ({ exe, ok: hasPillow(exe) }));
}
