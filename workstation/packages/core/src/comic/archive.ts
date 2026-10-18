/**
 * 历史版本（take）的归档原语。
 *
 * 为什么单独一个模块：**归档这件事有两个调用方**，而且必须是同一套行为。
 *   - `runner.ts`：重跑出图时，覆盖之前先把当前版归档。
 *   - `takes.ts`：用户点「采用某一版」时，同样要先归档再覆盖。
 *
 * 最初只有 runner 用得到，函数就写在 runner.ts 里面；后来加了「采用」这个入口，
 * 而它漏掉了归档 —— 于是界面承诺的「当前版会进历史，可再换回」是假的，
 * 点一下就把当前图永久删了（正是 critique 的 P1）。把原语提到共享模块，
 * 就是为了让两个入口没法再各写一份、`丢一次`。
 *
 * 依赖方向：archive.ts → paths.ts。runner.ts 和 takes.ts 都从这里 import，
 * 互不依赖，所以没有循环引用。
 */

import fs from "node:fs";
import path from "node:path";
import { promptDumpFile, takeDir, takeFile } from "./paths.ts";

/** 历史最多留这么多版。每版 1~2MB，留太多会吃掉磁盘。 */
export const MAX_TAKES = 5;

/**
 * 两个文件是否逐字节相同。
 *
 * 先比长度（便宜的短路），再比内容。图是 1~2MB，读进内存比一次没问题；
 * 比完就用结果决定「这次重跑到底有没有产生新东西」。
 */
export function sameBytes(a: string, b: string): boolean {
  try {
    const sa = fs.statSync(a);
    const sb = fs.statSync(b);
    if (sa.size !== sb.size) return false;
    return fs.readFileSync(a).equals(fs.readFileSync(b));
  } catch {
    // 读不到就当作「不同」：宁可多留一份历史，也不要因为比较失败丢掉旧版
    return false;
  }
}

/**
 * 从上一版的 prompt dump 里读种子（`seed=12345` 那一行）。
 * 读不到就返回 null —— 调用方会记成 unknown，文件名仍可排序，只是少一个线索。
 */
export function readSeedFromDump(specPath: string, panelId: string): string | null {
  try {
    const file = promptDumpFile(specPath, panelId);
    if (!fs.existsSync(file)) return null;
    const m = /^seed=(.+)$/m.exec(fs.readFileSync(file, "utf8"));
    return m ? m[1].trim() : null;
  } catch {
    return null;
  }
}

/** 超出上限时删掉最旧的几版（文件名前缀是紧凑 ISO 时间戳，字典序即时间序）。 */
export function pruneTakes(specPath: string, panelId: string): void {
  const dir = takeDir(specPath, panelId);
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".png")).sort();
  for (const f of files.slice(0, Math.max(0, files.length - MAX_TAKES))) {
    try {
      fs.unlinkSync(path.join(dir, f));
    } catch {
      /* 删不掉就算了 */
    }
  }
}

/**
 * 把当前这一版归档进 `panels/.takes/<格id>/`。
 *
 * 用**复制**而不是移动：调用方随后要覆盖 `panels/<id>.png`，
 * 而归档必须留一份完整的、能再换回来的副本。
 *
 * 调用约定（两个调用方都必须遵守）：**先 archiveCurrent，再覆盖目标文件。**
 * 顺序反了就变成「把新版归档成旧版」，历史全错。
 */
export function archiveCurrent(specPath: string, panelId: string, currentFile: string): void {
  const seed = readSeedFromDump(specPath, panelId) ?? "unknown";
  // 紧凑 ISO 时间戳，去掉分隔符，可直接按字典序排序
  const stamp = new Date().toISOString().replace(/[-:.]/g, "").replace("Z", "");
  const dst = takeFile(specPath, panelId, stamp, seed);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(currentFile, dst);
  pruneTakes(specPath, panelId);
}
