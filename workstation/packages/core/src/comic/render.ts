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

import { spawnSync, execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { COMIC_PATHS, firstExistingFont, pagesDir, specDir } from "./paths.ts";
import { workstationRoot } from "../config.ts";
import { resolveView } from "./views.ts";
import { resolvePython, resolveThumbnailPython } from "./python.ts";

const execFileAsync = promisify(execFile);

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

/** Render one page with the production renderer without touching the published page files. */
export async function previewComicPage(specPath: string, page: number, video = false): Promise<Buffer> {
  const dir = specDir(specPath);
  const output = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'comic-page-preview-'));
  try {
    const python = await resolveThumbnailPython();
    const args = [
      COMIC_PATHS.renderer, 'page', specPath, '--layout', path.join(dir, 'layout.json'),
      '--fonts', JSON.stringify(firstExistingFont()), '--out', output, '--only-page', String(page),
    ];
    if (video) args.push('--no-bubbles');
    const { stderr } = await execFileAsync(python, args, {
      cwd: dir, timeout: 30_000, windowsHide: true,
      env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
    });
    const warning = stderr.split(/\r?\n/).find(line => line.includes('出格前景未叠加'));
    if (warning) throw new RenderError(warning);
    return await fs.promises.readFile(path.join(output, 'page_' + String(page).padStart(2, '0') + '.png'));
  } finally {
    await fs.promises.rm(output, { recursive: true, force: true });
  }
}

/** 拼页 + 叠中文对白。纯 CPU，秒级，不占 GPU。 */
/**
 * 斜切分格的「整页预合成」（2026-12-01）
 *
 * 为什么必须这么做：渲染器（scripts/comic/comic.py）只按矩形**不透明**贴图，
 * 既不吃多边形遮罩也不吃 alpha；而斜切的两块是互相咬合的梯形、bbox 必然重叠，
 * 谁后贴谁就把对方的斜边涂成页底色 —— 于是中间留一条越来越宽的白缝。
 *
 * 所以拼页前先把「页底色 + 每格按多边形 alpha 合成」做成一整张页底图，
 * 影子 spec 里只留一个覆盖整页的格子，对白框换算成整页比例挂到它上面，
 * 渲染器就只负责「贴图 + 画气泡」。
 */
interface PolygonBake {
  specPath: string;
  layoutPath: string;
  cleanup: () => void;
}

function hasPolygonCells(specPath: string): boolean {
  try {
    const spec = JSON.parse(fs.readFileSync(specPath, "utf8")) as {
      pages?: Array<{ cells?: Array<{ poly?: unknown }> }>;
    };
    return (spec.pages ?? []).some((page) => (page.cells ?? []).some((cell) => Array.isArray(cell.poly)));
  } catch {
    return false;
  }
}

function bakePolygonPages(specPath: string, layoutPath: string): PolygonBake | null {
  if (!hasPolygonCells(specPath)) return null;
  const tool = path.join(workstationRoot(), "tools", "comic", "mask-panels.py");
  if (!fs.existsSync(tool)) {
    throw new RenderError(`斜切分格需要预合成工具，但找不到: ${tool}`);
  }
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "comic-poly-"));
  const res = spawnSync(resolvePython(), [tool, "--spec", specPath, "--out", outDir], {
    cwd: path.dirname(specPath),
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
    windowsHide: true,
    env: { ...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8" },
  });
  if (res.status !== 0) {
    fs.rmSync(outDir, { recursive: true, force: true });
    throw new RenderError(`斜切分格预合成失败（退出码 ${res.status}）: ${(res.stderr || "").trim()}`);
  }
  return {
    specPath: path.join(outDir, "comic.json"),
    layoutPath: path.join(outDir, "layout.json"),
    cleanup: () => fs.rmSync(outDir, { recursive: true, force: true }),
  };
}

export function composePages(options: ComposeOptions): RenderResult {
  const { specPath, dir } = viewOf(options.project, options.run);
  const layoutPath = options.layout ?? path.join(dir, "layout.json");
  // 斜切页：先整页预合成，再让渲染器贴图 + 画气泡
  const bake = bakePolygonPages(specPath, layoutPath);
  const renderSpec = bake?.specPath ?? specPath;
  const renderLayout = bake?.layoutPath ?? layoutPath;
  try {
  /*
   * 出图目录必须显式传：斜切预合成用的是临时目录里的影子 spec，
   * 不传 --out 的话渲染器会把页写进影子目录（第一个版本就是这么丢的）。
   */
  const outDir = options.out ?? path.join(dir, "pages");
  const args = [
    "page",
    renderSpec,
    "--layout",
    renderLayout,
    "--fonts",
    JSON.stringify(firstExistingFont()),
    "--out",
    outDir,
  ];

  const { status, stdout, stderr } = runRenderer(args, dir);
  const lines = stdout.split(/\r?\n/).filter(Boolean);
  if (status !== 0) {
    throw new RenderError(`拼页失败（退出码 ${status}）: ${stderr.trim() || lines.join(" / ")}`);
  }
  lines.push(...stderr.split(/\r?\n/).filter(line => line.includes("保留普通分格")));

  /*
   * 2026-11-23：再拼一份「只有画面、没有台词气泡」的页，专门给视频用。
   * 视频里的台词靠底部字幕；页面上再压一遍气泡等于一页两处文字，还挡脸。
   * 漫画产物（pages/）仍然带气泡。这一版失败不影响拼页结果。
   */
  try {
    runRenderer(
      [
        "page",
        renderSpec,
        "--layout",
        renderLayout,
        "--fonts",
        JSON.stringify(firstExistingFont()),
        "--out",
        path.join(dir, "pages_video"),
        "--no-bubbles",
      ],
      dir,
    );
  } catch {
    /* 视频版拼页失败就用带气泡那版兜底，不阻塞流程 */
  }
  return { ok: true, lines, pages: collectPages(specPath), stderr };
  } finally {
    bake?.cleanup();
  }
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

/**
 * 把每条对白的框撑到刚好装下它自己的台词（只改高度，位置/宽度不动）。
 *
 * 为什么需要它：`at`/`size` 早先是「可用区域」语义 —— 气泡按文字自己缩身，
 * 所以早先拖出来的框普遍比台词矮。改成「框 = 气泡」之后那些框会裁字，
 * 这条命令就是一次性迁移。默认只试算，apply=true 才写回。
 */
export function fitDialogue(options: {
  project: string;
  run?: string | null;
  apply?: boolean;
}): { lines: string[] } {
  const { specPath, dir } = viewOf(options.project, options.run);
  const args = [
    "fit-dialogue",
    specPath,
    "--layout",
    path.join(dir, "layout.json"),
    "--fonts",
    JSON.stringify(firstExistingFont()),
  ];
  if (options.apply) args.push("--apply");
  const { status, stdout, stderr } = runRenderer(args, dir);
  const lines = stdout.split(/\r?\n/).filter(Boolean);
  if (status !== 0) {
    throw new RenderError(`撑开对白框失败（退出码 ${status}）: ${stderr.trim() || lines.join(" / ")}`);
  }
  return { lines };
}

export interface StaleInfo {
  /** 成品页比「分格图」或「comic.json」旧 —— 现在导出会拿到改动之前的页 */
  stale: boolean;
  /** 人话原因，直接给界面用；不过期时为 null */
  reason: string | null;
  pagesAt: number | null;
  panelsAt: number | null;
  specAt: number | null;
}

/**
 * 成品页过期了没？
 *
 * 判据有**两条**，早先只看了第一条：
 *   1. 分格图比重拼之后更新（重跑了某一格）—— 图变了；
 *   2. `comic.json` 比重拼之后更新 —— **对白框的位置/大小、标题、页结构都只影响拼页**，
 *      改完不重拼，界面和导出拿到的都还是改动之前那一版。
 *      这一条以前没人看，于是「我调了台词框，成品图不动」。
 */
export function pagesStale(project: string, run?: string | null): StaleInfo {
  const { specPath, dir } = viewOf(project, run);
  const mtimes = (target: string, keep: (name: string) => boolean): number[] => {
    if (!fs.existsSync(target)) return [];
    return fs
      .readdirSync(target, { withFileTypes: true })
      .filter((e) => e.isFile() && keep(e.name))
      .map((e) => fs.statSync(path.join(target, e.name)).mtimeMs);
  };
  const pageTimes = mtimes(path.join(dir, "pages"), (n) => /^page_\d+\.png$/.test(n));
  const panelTimes = mtimes(path.join(dir, "panels"), (n) => n.endsWith(".png"));
  const specStat = fs.existsSync(specPath) ? fs.statSync(specPath) : null;
  const pagesAt = pageTimes.length ? Math.min(...pageTimes) : null;
  const panelsAt = panelTimes.length ? Math.max(...panelTimes) : null;
  const specAt = specStat ? specStat.mtimeMs : null;

  if (pagesAt === null) return { stale: false, reason: null, pagesAt, panelsAt, specAt };
  if (panelsAt !== null && panelsAt > pagesAt + 1000) {
    return { stale: true, reason: "有分格图比重拼之后更新过", pagesAt, panelsAt, specAt };
  }
  if (specAt !== null && specAt > pagesAt + 1000) {
    return { stale: true, reason: "comic.json 比重拼之后改过（对白框/标题/分页）", pagesAt, panelsAt, specAt };
  }
  const breakoutAt = fs.statSync(path.join(dir, 'breakouts.json'), { throwIfNoEntry: false })?.mtimeMs;
  if (breakoutAt !== undefined && breakoutAt > pagesAt) {
    return { stale: true, reason: "出格前景已变更，请重新拼页", pagesAt, panelsAt, specAt };
  }
  return { stale: false, reason: null, pagesAt, panelsAt, specAt };
}

export interface PreviewShot {
  index: number;
  /** 这张图是按哪个 at/size 画的（界面拿它做「还没回图时先跟着指针走」的变换） */
  at: [number, number];
  size: [number, number];
  /** data:image/png;base64,… 直接给 <img src> */
  url: string;
  need_h: number;
  box_h: number;
  /** 这条台词放不进框（界面直接标出来，不用等拼页日志） */
  clipped: boolean;
  /**
   * 这条尾巴**实际画在哪**（渲染器自己回报的，归一化 0~1）：
   * base = 底边中点、tip = 尖、width = 根部宽度。界面拿它把那条虚线正好画成三角形的中线。
   * 没画尾巴就是 null。界面**不要**自己再推一遍「自动贴哪条边」—— 推第二遍必然分叉。
   */
  tail: { base: [number, number]; tip: [number, number]; width: number } | null;
}

export interface PreviewResult {
  width: number;
  height: number;
  shots: PreviewShot[];
}

/**
 * 单格对白的**真实预览**：把界面上的当前值交给同一个 `draw_bubble` 画成透明 PNG。
 *
 * 为什么不让浏览器自己画气泡：那就成了两套排版实现（canvas + PIL），
 * 断行位置、圆角、云朵稍有差别，「预览和成品不一样」立刻又回来。
 * 所以这里走和成品完全相同的那份代码，一条对白一张图。
 *
 * ⚠️ 用异步 execFile，不用别处那条 spawnSync 的 runRenderer：
 *    spawnSync 会**阻塞 Node 事件循环**（一次约 300ms，Python 启动占大头），
 *    而拖动时这个接口是连着调的 —— 阻塞会把同一时刻的轮询和其它请求一起卡住。
 */
export async function previewPanel(options: {
  project: string;
  run?: string | null;
  panelId: string;
  dialogue: unknown;
  defaults?: unknown;
}): Promise<PreviewResult> {
  const { specPath, dir } = viewOf(options.project, options.run);
  const tmp = path.join(os.tmpdir(), `comic-preview-${process.pid}-${Date.now()}.json`);
  fs.writeFileSync(tmp, JSON.stringify({ dialogue: options.dialogue ?? [], defaults: options.defaults }), "utf8");
  try {
    const { stdout } = await execFileAsync(
      resolvePython(),
      [
        COMIC_PATHS.renderer,
        "preview",
        specPath,
        "--layout",
        path.join(dir, "layout.json"),
        "--panel",
        options.panelId,
        "--dialogue",
        tmp,
        "--fonts",
        JSON.stringify(firstExistingFont()),
      ],
      {
        cwd: dir,
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
        windowsHide: true,
        env: { ...process.env, PYTHONIOENCODING: "utf-8", PYTHONUTF8: "1" },
      },
    );
    const line = stdout.split(/\r?\n/).filter(Boolean).pop() ?? "";
    const parsed = JSON.parse(line) as {
      size: [number, number];
      shots: {
        index: number;
        at: [number, number];
        size: [number, number];
        need_h: number;
        box_h: number;
        clipped: boolean;
        tail: { base: [number, number]; tip: [number, number]; width: number } | null;
        png: string;
      }[];
    };
    return {
      width: parsed.size[0],
      height: parsed.size[1],
      shots: (parsed.shots ?? []).map((s) => ({
        index: s.index,
        at: s.at,
        size: s.size,
        need_h: s.need_h,
        box_h: s.box_h,
        clipped: s.clipped,
        tail: s.tail ?? null,
        url: `data:image/png;base64,${s.png}`,
      })),
    };
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

export interface ExportResult {
  file: string;
  /** 建议的下载文件名 */
  downloadName: string;
  pages: number;
  bytes: number;
  lines: string[];
  /** 导出前发现成品页过期，已经自动重拼过一次 */
  recomposed: boolean;
}

/**
 * 打包成品页为 zip（附 manifest.txt）。
 *
 * 导出前先看一眼成品页是不是过期了（分格图或 comic.json 更新过）。
 * 过期就**自动重拼一次**：拼页是纯 CPU、秒级，不占 GPU，
 * 而带着过期页导出正是「导出的成品也不对」的成因。
 *
 * 用 Python 的 zipfile 而不是引一个 npm 的压缩库：绘图层已经在跑 Python，
 * zipfile 是标准库，不用新增依赖。这是「调 Python 渲染器」这条线的自然延伸。
 */
export function exportZip(options: {
  project: string;
  run?: string | null;
  includePanels?: boolean;
  includeSpec?: boolean;
  /** AUDIT-001：跨站来源的 GET 不允许顺手拼页（拼页会写盘），默认允许同源行为 */
  allowRecompose?: boolean;
}): ExportResult {
  const { specPath, dir } = viewOf(options.project, options.run);
  // 用目录名当导出名的前缀：组的话就是 <风格>-<时间戳>，一眼能看出是哪一组
  const name = path.basename(dir);

  let recomposed = false;
  let lines: string[] = [];
  const stale = pagesStale(options.project, options.run);
  if (stale.stale && options.allowRecompose === false) {
    throw new RenderError("成品页已过期，请先在页面里重新拼页再导出（跨站请求不允许自动拼页）");
  }
  if (stale.stale) {
    const composed = composePages({ project: specPath });
    recomposed = true;
    lines = composed.lines;
  }

  // 文件名带时间戳：既方便你区分多次导出，也天然解决浏览器缓存
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  const downloadName = `${name}-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.zip`;
  const dest = path.join(dir, "exports", downloadName);

  const args = ["export", specPath, "--out", dest];
  if (options.includePanels) args.push("--include-panels");
  if (options.includeSpec) args.push("--include-spec");

  const { status, stdout, stderr } = runRenderer(args, dir);
  const outLines = stdout.split(/\r?\n/).filter(Boolean);
  if (status !== 0) {
    throw new RenderError(`导出失败（退出码 ${status}）: ${stderr.trim() || outLines.join(" / ")}`);
  }
  if (!fs.existsSync(dest)) throw new RenderError("导出结束但没找到 zip");

  return {
    file: dest,
    downloadName,
    pages: fs.readdirSync(path.join(dir, "pages")).filter((f) => /^page_\d+\.png$/.test(f)).length,
    bytes: fs.statSync(dest).size,
    lines: [...lines, ...outLines],
    recomposed,
  };
}
