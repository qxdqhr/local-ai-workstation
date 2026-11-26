/**
 * 缩略图（按需生成 + 落盘缓存）
 *
 * 为什么不在浏览器端缩：一格是 896×1152 约 600KB，概览网格和成品图 tab
 * 一次要显示十几张，原图直出既慢又吃内存。服务端缩一次、缓存起来最省。
 *
 * 缓存键是「源文件 mtime + 目标宽度」：重跑一格后 mtime 变，键变，
 * 自然拿到新缩略图，不会出现「图换了但缩略图还是旧的」。
 * 缓存放 <项目目录>/.thumbs/，和 panels/、pages/ 并列，删掉也无副作用。
 *
 * 用 PIL 而不用 Node 图像库：绘图层已经依赖 Pillow（scripts/comic/comic.py），
 * 这里复用它，不引入新的原生依赖。
 */

import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { runCommand } from "../proc.ts";

const pending = new Map<string, Promise<ThumbResult>>();
const workers = [Promise.resolve(), Promise.resolve()];
let nextWorker = 0;
import { resolveThumbnailPython } from "./python.ts";

const THUMB_DIR = ".thumbs";

export interface ThumbResult {
  file: string;
  width: number;
  height: number;
}

/**
 * 返回缩略图路径；已缓存则直接返回，否则用 Python/Pillow 生成。
 * 失败会抛错，由调用方决定是否退化成「返回原图」。
 */
export async function ensureThumbnail(source: string, width: number): Promise<ThumbResult> {
  const stat = fs.statSync(source);
  const dir = path.join(path.dirname(source), "..", THUMB_DIR);
  fs.mkdirSync(dir, { recursive: true });

  const base = path.basename(source, path.extname(source));
  const key = `${base}-w${width}-${Math.round(stat.mtimeMs)}`;
  const dest = path.join(dir, `${key}.png`);

  if (fs.existsSync(dest)) {
    return { file: dest, width, height: 0 };
  }

  const existing = pending.get(dest);
  if (existing) return existing;
  const worker = nextWorker++ % workers.length;
  const task = workers[worker].then(() => createThumbnail(source, dest, dir, width));
  workers[worker] = task.then(() => {}, () => {});
  pending.set(dest, task);
  try {
    return await task;
  } finally {
    pending.delete(dest);
  }
}

async function createThumbnail(source: string, dest: string, dir: string, width: number): Promise<ThumbResult> {
  const python = await resolveThumbnailPython();
  const temp = `${dest}.${randomUUID()}.tmp`;
  // 用 -c 而不是脚本文件：这段逻辑很短，不值得单独维护一个 .py
  const code = [
    "import sys",
    "from PIL import Image",
    "src, dst, w = sys.argv[1], sys.argv[2], int(sys.argv[3])",
    "im = Image.open(src).convert('RGB')",
    "h = max(1, round(im.height * w / im.width))",
    "im.resize((w, h), Image.LANCZOS).save(dst, format='PNG', optimize=True)",
    "print(im.width, im.height)",
  ].join("\n");

  try {
    await runCommand(python, ["-c", code, source, temp, String(width)], { timeoutMs: 60_000 });
    await fs.promises.rename(temp, dest);
  } finally {
    await fs.promises.rm(temp, { force: true });
  }
  pruneThumbs(dir);
  return { file: dest, width, height: 0 };
}

/**
 * 缩略图缓存上限（2026-11-20 优化项）。
 *
 * 缓存键带 mtime，重跑一格就多一个文件；几个项目几十格跑下来 `.thumbs` 会一直涨。
 * 每次生成后检查一下：超过 `MAX_THUMBS` 就按 mtime 删最旧的，留 `KEEP_THUMBS` 个。
 * 删掉只是下次再缩一次，不影响正确性。
 */
const MAX_THUMBS = 400;
const KEEP_THUMBS = 300;

function pruneThumbs(dir: string): void {
  let names: string[];
  try {
    names = fs.readdirSync(dir).filter((name) => name.endsWith('.png'));
  } catch {
    return;
  }
  if (names.length <= MAX_THUMBS) return;
  const stats = names
    .map((name) => {
      const full = path.join(dir, name);
      try {
        return { full, mtime: fs.statSync(full).mtimeMs };
      } catch {
        return null;
      }
    })
    .filter((row): row is { full: string; mtime: number } => row !== null)
    .sort((a, b) => b.mtime - a.mtime);
  for (const row of stats.slice(KEEP_THUMBS)) {
    try {
      fs.rmSync(row.full, { force: true });
    } catch {
      /* 删不掉就下次再说 */
    }
  }
}

/** 清掉项目的缩略图缓存（源图被删或项目重跑很多次后可以调）。 */
export function clearThumbs(projectDir: string): number {
  const dir = path.join(projectDir, THUMB_DIR);
  if (!fs.existsSync(dir)) return 0;
  const files = fs.readdirSync(dir);
  for (const name of files) fs.rmSync(path.join(dir, name), { force: true });
  return files.length;
}
