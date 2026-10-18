/**
 * 历史 take（同一格的旧版本）。
 *
 * 为什么要它：这个工具的核心循环是「出 8 张 → 挑 → 重跑坏的那几张」。
 * 而重跑原本会**原地覆盖**上一版，于是：
 *   - 没法 A/B 对比（想判断「新的是不是更好」必须能同时看到两张）
 *   - 没法反悔（新的一版更差时，旧的那版已经没了）
 * 这是 critique 明确点名「比任何样式问题都大」的产品缺口。
 *
 * 设计取舍：
 *   - **`panels/<id>.png` 永远是「当前这一版」**，路径不变。
 *     落版、缩略图缓存、导出、漂移统计全都直接读它，所以一行都不用改 —— 零回归。
 *   - 旧版归档到 `panels/.takes/<id>/<时间戳>-<id>-seed<种子>.png`。
 *   - 「采用」= 把某个归档复制回 `<id>.png`。因为路径不变，采用之后
 *     落版/导出自然就跟上了，不需要再动别的代码。
 */

import fs from "node:fs";
import path from "node:path";
import { archiveCurrent } from "./archive.ts";
import { panelFile, takeDir } from "./paths.ts";

export interface Take {
  /** 文件名，作为这一版的唯一 id（列表里的 key，也是采用/删除的入参） */
  id: string;
  /** 文件名里带的种子；老数据可能没有 */
  seed: string | null;
  /** 归档时间（文件名前缀解析而来，ISO 字符串） */
  at: string | null;
  bytes: number;
}

/**
 * 从紧凑时间戳（`20261010T203045123`）解析回可读时间。
 * 解析不了就返回 null —— 不要编一个假时间出来。
 */
export function parseStamp(stamp: string): string | null {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(\d{3})$/.exec(stamp);
  if (!m) return null;
  const [, y, mo, d, h, mi, s, ms] = m;
  const dt = new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}.${ms}Z`);
  return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
}

/** 从文件名里取种子。形如 `20261010T203045123-p03-seed12345.png`。 */
export function seedFromName(file: string): string | null {
  const m = /-seed(.+)\.png$/i.exec(file);
  return m ? m[1] : null;
}

/**
 * 列出某一格的历史版本，**新的在前**。
 * 文件名前缀是紧凑 ISO，字典序即时间序。
 */
export function listTakes(specPath: string, panelId: string): Take[] {
  const dir = takeDir(specPath, panelId);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith(".png"))
    .sort()
    .reverse()
    .map((f) => {
      const full = path.join(dir, f);
      let bytes = 0;
      try {
        bytes = fs.statSync(full).size;
      } catch {
        /* 并发删除时读不到就记 0 */
      }
      const stamp = f.split("-")[0];
      return { id: f, seed: seedFromName(f), at: parseStamp(stamp), bytes };
    });
}

/** 校验文件名是这一格自己的归档，防止用相对路径跳出目录。 */
export function assertTakeId(takeId: string): string {
  // 只允许我们生成的形状：不含分隔符、不以点开头、以 .png 结尾
  if (!/^[0-9A-Za-z]+-[\w.-]+-seed[\w.-]+\.png$/.test(takeId)) {
    throw new Error(`不是合法的历史版本名: ${takeId}`);
  }
  return takeId;
}

/**
 * 采用某一版：复制回 `panels/<id>.png`。
 *
 * 复制而不是移动 —— 历史里那一版要留着，用户可能看完又想换回去。
 *
 * **先归档当前版，再覆盖。** 这一步不能省：
 * 界面两处都写着「当前版会进历史，可再换回」，而在补上归档之前那是个**假承诺** ——
 * 只要当前图不是 runner 产生的（手工放进去的、或早于归档机制就存在的），
 * 点一下「采用」就把它**永久删掉**了，而且界面告诉用户这是安全的。
 * 这是 critique 唯一一处「把丢工作说成安全」的路径（P1）。
 *
 * 顺序至关重要：先 archiveCurrent（它复制的是**旧的** `panels/<id>.png`），
 * 再 copyFileSync 覆盖。反了就等于把新版归档成旧版，整个历史都错。
 *
 * 归档失败不阻断采用：宁可少一份历史，也不能让用户点了没反应。
 */
export function promoteTake(specPath: string, panelId: string, takeId: string): string {
  const src = path.join(takeDir(specPath, panelId), assertTakeId(takeId));
  if (!fs.existsSync(src)) throw new Error(`找不到这一版: ${takeId}`);
  const dst = panelFile(specPath, panelId);
  try {
    archiveCurrent(specPath, panelId, dst);
  } catch {
    /* 归档失败不该让采用失败 —— 与 runner 里的处理一致 */
  }
  fs.copyFileSync(src, dst);
  return dst;
}

/** 删掉某一个历史版本。 */
export function removeTake(specPath: string, panelId: string, takeId: string): void {
  const file = path.join(takeDir(specPath, panelId), assertTakeId(takeId));
  if (fs.existsSync(file)) fs.unlinkSync(file);
}
