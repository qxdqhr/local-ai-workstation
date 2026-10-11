/**
 * 落版（调 Python 渲染器）
 *
 * 为什么绘图层交给 Python：
 *   「拼页 + 叠中文对白」要画中文字、圆角气泡、三角尾巴。PIL + 微软雅黑
 *   在这台机器上已验证、且已跑通对拍（重构前后逐字节一致）。
 *   纯 Node 要引入 @napi-rs/canvas 这类原生依赖，中文字体在 TTC 字体集合上的
 *   注册还得另验。所以这一层被包在这里，将来想换成 node-canvas 只改本文件，
 *   runner / CLI / 页面都不用动。
 *
 * 本文件只负责：定位 Python、拼参数、传字体清单、把 stdout/stderr 带回来。
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { COMIC_PATHS, firstExistingFont, pagesDir, specDir } from "./paths.ts";
import { resolveView } from "./views.ts";
import { resolvePython } from "./python.ts";

export class RenderError extends Error {}

export interface RenderResult {
  ok: boolean;
  /** Python 的 stdout，按行拆好 */
  lines: string[];
  /** 生成的页文件绝对路径 */
  pages: string[];
  stderr: string;
}

function runRenderer(args: string[], cwd: string): { status: number | null; stdout: string; stderr: string } {
  const python = resolvePython();
  const script = COMIC_PATHS.renderer;
  if (!fs.existsSync(script)) throw new RenderError(`找不到渲染器: ${script}`);
  const res = spawnSync(python, [script, ...args], {
    cwd,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    windowsHide: true,
    env: {
      ...process.env,
      // Windows 上子进程默认用 ANSI 代码页输出，中文会变乱码。
      // 显式钉住 UTF-8，Node 侧才拿得到正确的中文日志。
      PYTHONIOENCODING: "utf-8",
      PYTHONUTF8: "1",
    },
  });
  if (res.error) throw new RenderError(`调用渲染器失败: ${res.error.message}`);
  return { status: res.status, stdout: res.stdout ?? "", stderr: res.stderr ?? "" };
}

function collectPages(specPath: string): string[] {
  const dir = pagesDir(specPath);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => /^page_\d+\.png$/.test(name))
    .sort()
    .map((name) => path.join(dir, name));
}

export interface ComposeOptions {
  /** 项目名或 comic.json 路径 */
  project: string;
  /** 组名：给了就操作 projects/comic/<项目>/runs/<组>/ */
  run?: string | null;
  layout?: string;
  out?: string;
}

/**
 * 把「项目 + 可选组」解析成实际要操作的目录。
 *
 * 传的是具体 .json 路径时（CLI 用法）直接用，不做项目解析 ——
 * 这样命令行那套 `--spec` 仍然能指向任意位置。
 */
function viewOf(project: string, run?: string | null) {
  if (project.endsWith(".json")) {
    const specPath = path.resolve(project);
    return { specPath, dir: specDir(specPath) };
  }
  const view = resolveView(project, run);
  return { specPath: view.specPath, dir: view.dir };
}

/** 拼页 + 叠中文对白。纯 CPU，秒级，不占 GPU。 */
export function composePages(options: ComposeOptions): RenderResult {
  const { specPath, dir } = viewOf(options.project, options.run);
  const args = [
    "page",
    specPath,
    "--layout",
    options.layout ?? path.join(dir, "layout.json"),
    "--fonts",
    JSON.stringify(firstExistingFont()),
  ];
  if (options.out) args.push("--out", options.out);

  const { status, stdout, stderr } = runRenderer(args, dir);
  const lines = stdout.split(/\r?\n/).filter(Boolean);
  if (status !== 0) {
    throw new RenderError(`拼页失败（退出码 ${status}）: ${stderr.trim() || lines.join(" / ")}`);
  }
  return { ok: true, lines, pages: collectPages(specPath), stderr };
}

/** 把所有 panel 拼成一张联络表，用来挑要重跑的格。 */
export function contactSheet(options: {
  project: string;
  run?: string | null;
}): { ok: boolean; file: string; lines: string[] } {
  const { specPath, dir } = viewOf(options.project, options.run);
  const { status, stdout, stderr } = runRenderer(
    ["contact", specPath, "--fonts", JSON.stringify(firstExistingFont())],
    dir,
  );
  const lines = stdout.split(/\r?\n/).filter(Boolean);
  if (status !== 0) {
    throw new RenderError(`出联络表失败（退出码 ${status}）: ${stderr.trim() || lines.join(" / ")}`);
  }
  return { ok: true, file: path.join(dir, "contact_sheet.png"), lines };
}

export interface ExportResult {
  file: string;
  /** 建议的下载文件名 */
  downloadName: string;
  pages: number;
  bytes: number;
  lines: string[];
}

/**
 * 打包成品页为 zip（附 manifest.txt）。
 *
 * 用 Python 的 zipfile 而不是引一个 npm 的压缩库：绘图层已经在跑 Python，
 * zipfile 是标准库，不用新增依赖。这是「调 Python 渲染器」这条线的自然延伸。
 */
export function exportZip(options: {
  project: string;
  run?: string | null;
  includePanels?: boolean;
  includeSpec?: boolean;
}): ExportResult {
  const { specPath, dir } = viewOf(options.project, options.run);
  // 用目录名当导出名的前缀：组的话就是 <风格>-<时间戳>，一眼能看出是哪一组
  const name = path.basename(dir);

  // 文件名带时间戳：既方便你区分多次导出，也天然解决浏览器缓存
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  const downloadName = `${name}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.zip`;
  const dest = path.join(dir, "exports", downloadName);

  const args = ["export", specPath, "--out", dest];
  if (options.includePanels) args.push("--include-panels");
  if (options.includeSpec) args.push("--include-spec");

  const { status, stdout, stderr } = runRenderer(args, dir);
  const lines = stdout.split(/\r?\n/).filter(Boolean);
  if (status !== 0) {
    throw new RenderError(`导出失败（退出码 ${status}）: ${stderr.trim() || lines.join(" / ")}`);
  }
  if (!fs.existsSync(dest)) throw new RenderError("导出结束但没找到 zip");

  return {
    file: dest,
    downloadName,
    pages: fs.readdirSync(path.join(dir, "pages")).filter((f) => /^page_\d+\.png$/.test(f)).length,
    bytes: fs.statSync(dest).size,
    lines,
  };
}
