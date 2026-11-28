/**
 * 漫画 HTTP 处理。Next 路由和 DSH 插件共用。
 *
 * 图片 URL 的前缀由调用方传入：Next 用 `/api/comic`，插件用 `/dsh-local/ws/comic`。
 */

import fs from "node:fs";
import { applyPagePlanCounts, applyPageStructure, describePages } from './layout-plan.ts';
import { autoPlaceBubbles } from './bubble-auto.ts';
import path from "node:path";
import { Readable } from "node:stream";
import { createLogger } from "../log.ts";
import { comfyAlive, comfyUploadImage } from "./comfy.ts";
import { failureOf, ensureService, GpuBusyError } from "../services.ts";
import { buildComicDetail } from "./detail.ts";
import { drift } from "./drift.ts";
import { BusyError, cancelJob, getJob, listJobs, startJob } from "./jobs.ts";
import type { ComicJob, ComicJobAction } from "./jobs.ts";
import { specDir } from "./paths.ts";
import { panelAudioSummary } from "./animate-audio.ts";
import { loadAnimateConfig, saveAnimateConfig, type AnimateConfig } from "./animate.ts";
import { assertProjectDir, createProject, deleteProject, listProjects, saveSpec } from "./project.ts";
import { readCharacterRegistry } from './character-registry.ts';
import { exportZip, previewPanel } from "./render.ts";

const log = createLogger("comic-http");

/**
 * 把磁盘文件当流返回（AUDIT-011）。
 * 原来用 `readFileSync` 整个读进内存再塞进 Response：几百 MB 的 zip / 大图会把
 * 单线程事件循环卡住几百毫秒，期间所有接口一起变慢。
 */
function fileResponse(file: string, headers: Record<string, string>): Response {
  const stat = fs.statSync(file);
  const stream = Readable.toWeb(fs.createReadStream(file)) as unknown as ReadableStream<Uint8Array>;
  return new Response(stream, {
    headers: { ...headers, "Content-Length": String(stat.size) },
  });
}
import { loadPromptLib, loadSpec } from "./spec.ts";
import { promoteTake, removeTake } from "./takes.ts";
import type { ComicSpec, Dialogue, Layout } from "./types.ts";
import { BUBBLE_FONTS, BUBBLE_STYLES } from "./types.ts";
import { validate } from "./validate.ts";
import { countSpecDir, createRuns, deleteRun, downstreamDefaultRun, listRuns, resolveView, setDownstreamDefaultRun } from "./views.ts";
import { ensureThumbnail } from "./thumb.ts";
import { panelFile } from "./paths.ts";
import { readHotPoolSnapshot } from './hot-auto.ts';
import { readResearchPool } from './research-pool.ts';

const ASSET_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
};

function fail(error: unknown, status = 400): Response {
  const message = error instanceof Error ? error.message : String(error);
  return Response.json({ error: message }, { status });
}

export async function comicCollectionGet(): Promise<Response> {
  try {
    const lib = loadPromptLib();
    return Response.json({
      projects: listProjects(),
      options: {
        characters: Object.keys(lib.character),
        styles: Object.keys(lib.style),
        styleStrings: lib.style,
        negatives: Object.keys(lib.negative),
        canvas: lib.canvas,
      },
    });
  } catch (error) {
    return fail(error, 500);
  }
}

export async function comicCollectionPost(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    if (String(body.action ?? "") !== "create") return Response.json({ error: "未知操作" }, { status: 400 });
    const project = createProject({
      characterMode: body.characterMode === 'cast-v1' ? 'cast-v1' : undefined,
      loraPolicy: body.loraPolicy === 'group-only' ? 'group-only' : undefined,
      name: String(body.name ?? ""),
      title: body.title == null ? undefined : String(body.title),
      characterTag: String(body.characterTag ?? ""),
      styleTag: String(body.styleTag ?? ""),
      negativeTag: String(body.negativeTag ?? "panel"),
      panelCount: Number(body.panelCount ?? 8),
      seed: body.seed == null || body.seed === "" ? undefined : Number(body.seed),
    });
    return Response.json({ project, projects: listProjects() });
  } catch (error) {
    return fail(error);
  }
}

export async function comicProjectDelete(name: string): Promise<Response> {
  try {
    deleteProject(decodeURIComponent(name));
    return Response.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}

export async function comicProjectHead(name: string): Promise<Response> {
  try {
    const dir = assertProjectDir(decodeURIComponent(name));
    return new Response(null, { status: fs.existsSync(path.join(dir, "comic.json")) ? 200 : 404 });
  } catch {
    return new Response(null, { status: 404 });
  }
}

export async function comicProjectPut(request: Request, name: string): Promise<Response> {
  try {
    const url = new URL(request.url);
    const view = resolveView(decodeURIComponent(name), url.searchParams.get("run"));
    const clearFix = url.searchParams.get("clearFix");
    if (clearFix) {
      const { loadFixes, saveFixes } = await import("./spec.ts");
      const fixes = loadFixes(view.specPath);
      if (fixes[clearFix]) {
        delete fixes[clearFix];
        saveFixes(view.specPath, fixes);
      }
      return Response.json({ ok: true, cleared: clearFix, file: view.specPath });
    }

    const body = (await request.json()) as {
      spec?: ComicSpec;
      action?: "promoteTake" | "removeTake";
      panelId?: string;
      takeId?: string;
    };
    if (body.action === "promoteTake" || body.action === "removeTake") {
      const panelId = String(body.panelId ?? "");
      const takeId = String(body.takeId ?? "");
      if (!panelId) return Response.json({ error: "缺少 panelId" }, { status: 400 });
      const known = new Set(loadSpec(view.specPath).spec.panels.map((panel) => panel.id));
      if (!known.has(panelId)) return Response.json({ error: `没有这一格: ${panelId}` }, { status: 400 });
      if (body.action === "promoteTake") {
        const file = promoteTake(view.specPath, panelId, takeId);
        return Response.json({ ok: true, adopted: takeId, panelId, file });
      }
      removeTake(view.specPath, panelId, takeId);
      return Response.json({ ok: true, removed: takeId, panelId });
    }
    if (!body.spec || !Array.isArray(body.spec.panels)) {
      return Response.json({ error: "缺少 spec.panels" }, { status: 400 });
    }
    saveSpec(view.dir, body.spec);
    return Response.json({ ok: true, file: view.specPath, savedAt: new Date().toISOString() });
  } catch (error) {
    return fail(error);
  }
}

export async function comicDetailGet(request: Request, name: string, assetBase = "/api/comic"): Promise<Response> {
  try {
    const project = decodeURIComponent(name);
    const run = new URL(request.url).searchParams.get("run");
    return Response.json(await buildComicDetail(project, run, assetBase));
  } catch (error) {
    return fail(error, 404);
  }
}

export async function comicPreviewPost(request: Request, name: string): Promise<Response> {
  try {
    const project = decodeURIComponent(name);
    const run = new URL(request.url).searchParams.get("run");
    const view = resolveView(project, run);
    const body = (await request.json()) as { panelId?: unknown; dialogue?: unknown; defaults?: unknown };
    const panelId = String(body.panelId ?? "");
    const { spec } = loadSpec(view.specPath);
    if (!panelId || !spec.panels.some((panel) => panel.id === panelId)) {
      return Response.json({ error: `没有这一格: ${panelId}` }, { status: 400 });
    }
    const result = await previewPanel({
      project,
      run: view.run,
      panelId,
      dialogue: sanitizeDialogue(body.dialogue),
      defaults: body.defaults === undefined ? undefined : sanitizeDialogue([body.defaults])[0],
    });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return fail(error);
  }
}

export async function comicExportGet(request: Request, name: string): Promise<Response> {
  try {
    const project = decodeURIComponent(name);
    const params = new URL(request.url).searchParams;
    const view = resolveView(project, params.get("run"));
    /*
     * AUDIT-001：导出是 GET（浏览器要能直接下载），但「拼页」会写盘。
     * 只有同源导航（Sec-Fetch-Site: same-origin / none，或没有该头的老客户端）才允许顺手拼页；
     * 跨站来的请求一律不写盘，成品过期就让它先自己拼。
     */
    const site = String(request.headers.get("sec-fetch-site") ?? "").toLowerCase();
    const allowRecompose = site === "" || site === "same-origin" || site === "none";
    const result = exportZip({
      project,
      run: view.run,
      includePanels: params.get("panels") === "1",
      includeSpec: params.get("spec") === "1",
      allowRecompose,
    });
    return fileResponse(result.file, {
      "Content-Type": "application/zip",
      "Cache-Control": "no-store",
      "Content-Disposition": `attachment; filename="${result.downloadName}"`,
      "X-Export-Pages": String(result.pages),
      "X-Export-Bytes": String(result.bytes),
      "X-Export-Recomposed": result.recomposed ? "1" : "0",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const status = message.includes("还没有成品页") || message.includes("成品页已过期") ? 409 : 400;
    return Response.json({ error: message }, { status });
  }
}

export async function comicExportHead(request: Request, name: string): Promise<Response> {
  try {
    const run = new URL(request.url).searchParams.get("run");
    const view = resolveView(decodeURIComponent(name), run);
    const exportsDir = path.join(view.dir, "exports");
    const files = fs.existsSync(exportsDir) ? fs.readdirSync(exportsDir).filter((file) => file.endsWith(".zip")) : [];
    return new Response(null, { status: 200, headers: { "X-Export-Count": String(files.length) } });
  } catch {
    return new Response(null, { status: 404 });
  }
}

export async function comicAssetsGet(request: Request, name: string): Promise<Response> {
  try {
    const params = new URL(request.url).searchParams;
    const view = resolveView(decodeURIComponent(name), params.get("run"));
    const rel = params.get("name") ?? "";
    const ext = path.extname(rel).toLowerCase();
    if (!ASSET_TYPES[ext]) return new Response("不支持的文件类型", { status: 400 });
    // mp4 只放行工程内 animate/ 下的成片，避免任意路径被当媒体拉出
    if (ext === ".mp4" && !rel.replace(/\\/g, "/").startsWith("animate/")) {
      return new Response("只允许预览 animate/ 下的视频", { status: 400 });
    }
    const abs = path.resolve(view.dir, rel);
    const root = path.resolve(view.dir);
    if (abs !== root && !abs.startsWith(root + path.sep)) return new Response("路径越界", { status: 400 });
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) return new Response("找不到文件", { status: 404 });
    let served = abs;
    const want = Number(params.get("w") ?? 0);
    if (ext !== ".mp4" && Number.isFinite(want) && want >= 64 && want <= 1024) {
      try {
        served = (await ensureThumbnail(abs, Math.round(want))).file;
      } catch (error) {
        // AUDIT-010：降级成原图要留痕，否则「缩略图没生效」永远查不出来
        log.warn('缩略图生成失败，回退原图', { file: path.basename(abs), error: String(error) });
        served = abs;
      }
    }
    const data = fs.statSync(served);
    return fileResponse(served, {
      "Content-Type": ASSET_TYPES[ext] ?? "application/octet-stream",
      "Cache-Control": "no-cache",
      ETag: `"${data.mtimeMs.toString(36)}-${data.size.toString(36)}"`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return new Response(message, { status: 400 });
  }
}

export async function comicRunsGet(name: string): Promise<Response> {
  try {
    const project = decodeURIComponent(name);
    assertProjectDir(project);
    return Response.json({ runs: listRuns(project) });
  } catch (error) {
    return fail(error, 404);
  }
}

export async function comicRunsPost(request: Request, name: string): Promise<Response> {
  try {
    const project = decodeURIComponent(name);
    assertProjectDir(project);
    const body = (await request.json()) as Record<string, unknown>;
    if (body.action === "setDefault") {
      if (body.run !== null && typeof body.run !== "string") return fail("无效的默认组");
      if (body.run === "") return fail("无效的默认组");
      setDownstreamDefaultRun(project, body.run);
      return Response.json({ defaultRun: body.run });
    }
    const styles = Array.isArray(body.styles) ? body.styles.map((item) => String(item)).filter(Boolean) : [];
    const runs = createRuns({
      project,
      styles,
      presetIds: Array.isArray(body.presetIds) ? body.presetIds.map(String) : undefined,
      sourceRun: typeof body.sourceRun === 'string' ? body.sourceRun : null,
      copyCurrent: body.copyCurrent === true,
      copyScenes: body.copyScenes === undefined ? true : Boolean(body.copyScenes),
      reshuffleSeed: Boolean(body.reshuffleSeed),
      titlePrefix: body.titlePrefix == null ? undefined : String(body.titlePrefix),
    });
    return Response.json({ runs, all: listRuns(project) });
  } catch (error) {
    return fail(error);
  }
}

export async function comicRunGet(name: string, run: string): Promise<Response> {
  try {
    const view = resolveView(decodeURIComponent(name), decodeURIComponent(run));
    const layout = JSON.parse(fs.readFileSync(path.join(view.dir, "layout.json"), "utf8")) as Layout;
    return Response.json({ run: view.run, dir: view.dir, layout });
  } catch (error) {
    return fail(error, 404);
  }
}

export async function comicRunPut(request: Request, name: string, run: string): Promise<Response> {
  try {
    const view = resolveView(decodeURIComponent(name), decodeURIComponent(run));
    const body = (await request.json()) as { spec?: ComicSpec };
    if (!body.spec || !Array.isArray(body.spec.panels)) {
      return Response.json({ error: "缺少 spec.panels" }, { status: 400 });
    }
    saveSpec(view.dir, body.spec);
    return Response.json({ ok: true, file: view.specPath, savedAt: new Date().toISOString() });
  } catch (error) {
    return fail(error);
  }
}

export async function comicRunDelete(name: string, run: string): Promise<Response> {
  try {
    deleteRun(decodeURIComponent(name), decodeURIComponent(run));
    return Response.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}

export async function comicJobsGet(request: Request): Promise<Response> {
  const project = new URL(request.url).searchParams.get("project");
  const jobs = listJobs().filter((job) => !project || job.project === project);
  return Response.json({ jobs });
}

const ASYNC_ACTIONS: ComicJobAction[] = ["generate", "compose", "contact"];

/** GET /comic/layout?project=&run= —— 当前每页格数/版式 + 可选版式 */
export function comicLayoutGet(request: Request): Response {
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    const project = url.searchParams.get('project') ?? '';
    const run = url.searchParams.get('run') ?? '';
    const view = resolveView(project, run === '' ? null : run);
    return Response.json({ ok: true, ...describePages(view.specPath) });
  } catch (error) {
    return fail(error, 400);
  }
}

/** POST /comic/layout —— 改每页格数/版式，重算 cells 与每格分辨率 */
export async function comicLayoutPost(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const project = String(body.project ?? '');
    const run = body.run == null || body.run === '' ? null : String(body.run);
    const view = resolveView(project, run);
    const layouts = Array.isArray(body.layouts) ? body.layouts.map((item) => (item == null ? null : String(item))) : [];
    /*
     * 两种入参（2026-11-23）：
     * - pages: 显式页面结构（每页装哪些格）→ 支持增删页、跨页移动
     * - counts: 只给每页格数 → 按顺序重新切片
     */
    const result = Array.isArray(body.pages)
      ? applyPageStructure(view.specPath, {
          pages: body.pages.map((page) => (Array.isArray(page) ? page.map((id) => String(id)) : [])),
          layouts,
        })
      : applyPagePlanCounts(view.specPath, {
          counts: Array.isArray(body.counts) ? body.counts.map((n) => Number(n)) : [],
          layouts,
        });
    return Response.json(result, { status: result.ok ? 200 : 400 });
  } catch (error) {
    return fail(error, 400);
  }
}

/**
 * POST /comic/bubbles —— 按画面把这一项目的对白气泡自动排一遍（2026-11-26）。
 *
 * 只改 `dialogue[].at / size`（以及尾巴），不动文字、页结构、图片。
 * `only` 传格 id 数组可只排几格；`dryRun` 只回结果不落盘。
 */
export async function comicBubblesPost(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const project = String(body.project ?? '');
    const run = body.run == null || body.run === '' ? null : String(body.run);
    const view = resolveView(project, run);
    const only = Array.isArray(body.only) ? body.only.map((id) => String(id)) : undefined;
    const dryRun = body.dryRun === true;
    const result = autoPlaceBubbles(view.specPath, { only, dryRun });
    return Response.json({ ...result, dryRun });
  } catch (error) {
    return fail(error, 400);
  }
}

export async function comicJobsPost(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const project = String(body.project ?? "");
    const action = String(body.action ?? "") as ComicJobAction;
    const view = resolveView(project, body.run == null || body.run === "" ? null : String(body.run));
    if (action === "validate") return Response.json({ sync: true, validation: validate({ specPath: view.specPath }) });
    if (action === "drift") {
      const minPct = body.minPct == null ? 5 : Number(body.minPct);
      return Response.json({ sync: true, drift: drift(view.specPath, { minPct }) });
    }
    if (!ASYNC_ACTIONS.includes(action)) return Response.json({ error: `未知动作: ${action}` }, { status: 400 });
    if (action === "generate") {
      const report = validate({ specPath: view.specPath });
      if (!report.ok) {
        return Response.json(
          { error: `校验未通过，先修好再出图：\n${report.errors.join("\n")}`, validation: report },
          { status: 400 },
        );
      }
      if (!(await comfyAlive())) await ensureService("comfyui");
    }
    const { spec } = loadSpec(view.specPath);
    const only = Array.isArray(body.only)
      ? body.only.map((item) => String(item)).filter((id) => spec.panels.some((panel) => panel.id === id))
      : [];
    const { job } = startJob({
      project: view.run ? `${project} / ${view.run}` : project,
      specPath: view.specPath,
      action,
      only,
      force: Boolean(body.force),
      reshuffleSeed: Boolean(body.reshuffleSeed),
      // 出图后自检（与 CLI --flat-retry / --drift-retry 同源）
      flatRetry: Boolean(body.flatRetry),
      driftRetry: Boolean(body.driftRetry),
      ...(body.genMaxRetry != null ? { genMaxRetry: Number(body.genMaxRetry) } : {}),
    });
    return Response.json({ job });
  } catch (error) {
    if (error instanceof GpuBusyError) {
      const failure = failureOf(error);
      return Response.json(failure.body, { status: failure.status });
    }
    const status = error instanceof BusyError ? 409 : 400;
    return fail(error, status);
  }
}

export function comicJobGet(id: string): Response {
  const job = getJob(id);
  if (!job) return Response.json({ error: "找不到作业" }, { status: 404 });
  return Response.json({ job });
}

export function comicJobDelete(id: string): Response {
  const ok = cancelJob(id);
  const job = getJob(id);
  if (!job) return Response.json({ error: "找不到作业" }, { status: 404 });
  return Response.json({ ok, job });
}

export function comicJobStream(request: Request, id: string): Response {
  const initial = getJob(id);
  if (!initial) return Response.json({ error: "找不到作业" }, { status: 404 });
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let finished = false;
      let timer: ReturnType<typeof setInterval> | null = null;
      let lastSignature = "";
      const stopTimer = () => {
        if (timer) clearInterval(timer);
        timer = null;
      };
      const enqueue = (chunk: string): boolean => {
        if (finished) return false;
        try {
          controller.enqueue(encoder.encode(chunk));
          return true;
        } catch {
          finished = true;
          stopTimer();
          return false;
        }
      };
      const send = (event: string, data: unknown) => enqueue(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      const close = () => {
        try {
          controller.close();
        } catch {
          /* 已经关了 */
        }
      };
      const finish = (job: ComicJob) => {
        if (finished) return;
        stopTimer();
        send("end", { job });
        setTimeout(() => {
          finished = true;
          close();
        }, 0);
      };
      const tick = () => {
        const job = getJob(id);
        if (!job) {
          finish({ ...initial, status: "failed", error: "作业记录已被回收" });
          return;
        }
        const signature = `${job.status}|${job.events.length}|${job.progress.done}/${job.progress.total}`;
        if (signature !== lastSignature) {
          lastSignature = signature;
          if (!send("job", job)) return;
        }
        if (job.status !== "running" && job.status !== "cancelling") finish(job);
      };
      timer = setInterval(tick, 1000);
      tick();
      request.signal.addEventListener("abort", () => {
        if (finished) return;
        finished = true;
        stopTimer();
        close();
      });
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

const ID_RE = /^[A-Za-z0-9_-]{1,32}$/;
const EXT_OK = new Set([".png", ".jpg", ".jpeg", ".webp"]);
const MAX_BYTES = 32 * 1024 * 1024;

function deriveId(filename: string): string {
  const stem = path.basename(filename, path.extname(filename));
  const cleaned = stem
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32);
  return cleaned || `ref_${Date.now().toString(36)}`;
}

export async function comicReferencePost(request: Request, name: string): Promise<Response> {
  try {
    const view = resolveView(decodeURIComponent(name), null);
    const { spec } = loadSpec(view.specPath);
    const ctype = request.headers.get("content-type") ?? "";
    let bytes: Buffer;
    let ext: string;
    let rawName = "";
    let idWanted = "";
    let label = "";
    if (ctype.includes("multipart/form-data")) {
      let form: FormData;
      try {
        form = await request.formData();
      } catch {
        return Response.json({ error: "表单解析失败" }, { status: 400 });
      }
      const file = form.get("image");
      if (!(file instanceof File)) return Response.json({ error: "缺少 image 文件" }, { status: 400 });
      if (file.size === 0) return Response.json({ error: "文件是空的" }, { status: 400 });
      if (file.size > MAX_BYTES) {
        return Response.json(
          { error: `文件 ${(file.size / 1024 / 1024).toFixed(1)} MB 超过 ${MAX_BYTES / 1024 / 1024} MB 上限` },
          { status: 400 },
        );
      }
      rawName = file.name || "upload";
      ext = path.extname(rawName).toLowerCase();
      if (!ext) {
        const mime = file.type;
        ext = mime === "image/jpeg" ? ".jpg" : mime === "image/webp" ? ".webp" : ".png";
      }
      idWanted = String(form.get("id") ?? "").trim();
      label = String(form.get("label") ?? "").trim();
      bytes = Buffer.from(await file.arrayBuffer());
    } else {
      let body: { path?: string; label?: string; id?: string };
      try {
        body = (await request.json()) as typeof body;
      } catch {
        return Response.json({ error: "请求体既不是 multipart 也不是合法 JSON" }, { status: 400 });
      }
      const src = String(body.path ?? "").trim();
      if (!src) return Response.json({ error: "缺少 path（本机图片路径）" }, { status: 400 });
      if (!fs.existsSync(src) || !fs.statSync(src).isFile()) {
        return Response.json({ error: `找不到这个文件：${src}` }, { status: 400 });
      }
      ext = path.extname(src).toLowerCase();
      rawName = path.basename(src);
      idWanted = String(body.id ?? "").trim();
      label = String(body.label ?? "").trim();
      bytes = fs.readFileSync(src);
    }
    if (!EXT_OK.has(ext)) {
      return Response.json({ error: `不支持的格式 ${ext || "（未知）"}，只接受 ${[...EXT_OK].join(" / ")}` }, { status: 400 });
    }
    const head8 = bytes.subarray(0, 8);
    const isPng =
      head8.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) &&
      bytes.length > 33 &&
      bytes.subarray(12, 16).toString("ascii") === "IHDR";
    const isJpg =
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes.length > 128 &&
      bytes[bytes.length - 2] === 0xff &&
      bytes[bytes.length - 1] === 0xd9;
    const isWebp =
      bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
      bytes.subarray(8, 12).toString("ascii") === "WEBP" &&
      bytes.length > 30;
    if (!isPng && !isJpg && !isWebp) {
      return Response.json(
        { error: "这个文件的内容不像是完整的 PNG / JPEG / WebP（可能是截断的、或扩展名不对）" },
        { status: 400 },
      );
    }
    const id = idWanted || deriveId(rawName);
    if (!ID_RE.test(id)) {
      return Response.json({ error: `引用名 "${id}" 不合法，只能用字母数字下划线短横（≤32 字）` }, { status: 400 });
    }
    if ((spec.references ?? []).some((item) => item.id === id)) {
      return Response.json({ error: `引用名 "${id}" 已存在，换一个或先删掉` }, { status: 409 });
    }
    const dir = path.join(specDir(view.specPath), "references");
    fs.mkdirSync(dir, { recursive: true });
    const rel = `references/${id}${ext}`;
    const dest = path.join(specDir(view.specPath), rel);
    fs.writeFileSync(dest, bytes);
    let staged = false;
    let stageError = "";
    try {
      await comfyUploadImage(dest);
      staged = true;
    } catch (error) {
      stageError = error instanceof Error ? error.message : String(error);
    }
    try {
      saveSpec(view.dir, {
        ...spec,
        references: [...(spec.references ?? []), { id, file: rel, label: label || id }],
      });
    } catch (error) {
      fs.rmSync(dest, { force: true });
      throw error;
    }
    return Response.json({
      reference: { id, file: rel, label: label || id },
      staged,
      stageError,
      bytes: bytes.length,
      references: loadSpec(view.specPath).spec.references ?? [],
    });
  } catch (error) {
    return fail(error);
  }
}

export async function comicReferenceDelete(request: Request, name: string): Promise<Response> {
  try {
    const id = new URL(request.url).searchParams.get("id") ?? "";
    const view = resolveView(decodeURIComponent(name), null);
    const { spec } = loadSpec(view.specPath);
    const hit = (spec.references ?? []).find((item) => item.id === id);
    if (!hit) return Response.json({ error: `没有登记过 "${id}"` }, { status: 404 });
    const characters = readCharacterRegistry(view.specPath)?.characters ?? spec.characters ?? [];
    const used = characters.filter(c => c.referenceIds?.includes(id));
    if (used.length) return Response.json({ error: `先解除角色参考图关联：${used.map(c => c.name).join('、')}` }, { status: 409 });
    const file = path.join(specDir(view.specPath), hit.file);
    if (fs.existsSync(file)) fs.rmSync(file, { force: true });
    const next = { ...spec, references: (spec.references ?? []).filter((item) => item.id !== id) };
    saveSpec(view.dir, next);
    return Response.json({ removed: id, references: next.references });
  } catch (error) {
    return fail(error);
  }
}

const DIALOGUE_KEYS = ["kind", "at", "size", "tail", "tail_from", "tail_width", "no_tail", "no_fill", "text", "zh", "lead", "font_family", "font_size", "bubble_style", "border_width"] as const;
const KINDS = new Set(["speech", "thought", "narration"]);

/**
 * GET /comic/<name>/animate —— 运镜参数 + 可出动画的分格。
 *
 * `?run=` 决定在**哪一组**上做动画（基准 = 不带参数）：
 *   - 分格的 imageRel 是相对**这一组**的目录，前端拼 URL 时必须带同一个 run，
 *     否则图会从基准目录取走（「选了变体组，动画页还是基准的图」就是这个）；
 *   - 顺带把「基准 + 各组」的清单一起发回去，让动画页能自己换组，
 *     不必先回漫画页。
 */
export async function comicAnimateGet(request: Request, name: string): Promise<Response> {
  try {
    const run = new URL(request.url).searchParams.get("run");
    const project = decodeURIComponent(name);
    const view = resolveView(project, run ?? downstreamDefaultRun(project));
    const { spec } = loadSpec(view.specPath);
    const config = loadAnimateConfig(view.project, view.run);
    const panels = spec.panels.map((panel) => {
      const file = panelFile(view.specPath, panel.id);
      const exists = fs.existsSync(file);
      const videoSec = config.panels[panel.id]?.seconds ?? config.seconds;
      return {
        id: panel.id,
        title: panel.title ?? panel.id,
        ready: exists,
        imageRel: exists ? path.relative(view.dir, file).replace(/\\/g, "/") : null,
        override: config.panels[panel.id] ?? null,
        audio: panelAudioSummary(view.project, panel.id, videoSec, view.run),
      };
    });
    const pages = [...spec.pages].sort((a, b) => a.page - b.page).map(page => {
      const filename = `page_${String(page.page).padStart(2, "0")}.png`;
      const imageRel = ["pages_video", "pages"].map(dir => `${dir}/${filename}`)
        .find(file => fs.existsSync(path.join(view.dir, file))) ?? null;
      return { number: page.page, panels: page.panels, imageRel };
    });
    const animateDir = path.join(view.dir, "animate");
    const book = path.join(animateDir, "animate.mp4");

    // 基准自己的计数（不随 ?run= 变），用来在分组下拉里显示「基准 8/8 格」
    const baseView = resolveView(project, null);
    const baseSpec = view.run ? loadSpec(baseView.specPath).spec : spec;
    const base = countSpecDir(baseView.dir, baseSpec, project);
    const runs = listRuns(project).map((item) => ({
      id: item.id,
      title: item.title,
      panelCount: item.panelCount,
      generated: item.generated,
      createdAt: item.createdAt,
    }));

    return Response.json({
      project: view.project,
      run: view.run,
      title: spec.title ?? view.label,
      dir: view.dir,
      config,
      panels,
      pages,
      base: { title: base.title, panelCount: base.panelCount, generated: base.generated },
      runs,
      video: fs.existsSync(book) ? { file: "animate/animate.mp4", mtimeMs: fs.statSync(book).mtimeMs } : null,
    });
  } catch (error) {
    return fail(error, 404);
  }
}

/** PUT /comic/<name>/animate —— 保存 animate.json。 */
export async function comicAnimatePut(request: Request, name: string): Promise<Response> {
  try {
    const run = new URL(request.url).searchParams.get("run");
    const body = (await request.json()) as Partial<AnimateConfig>;
    const project = decodeURIComponent(name);
    const config = saveAnimateConfig(project, body, run ?? downstreamDefaultRun(project));
    return Response.json({ ok: true, config });
  } catch (error) {
    return fail(error);
  }
}

function pair(value: unknown): [number, number] | undefined {
  if (!Array.isArray(value) || value.length !== 2) return undefined;
  const out = value.map(Number);
  if (!out.every((item) => Number.isFinite(item))) return undefined;
  return [Math.min(1, Math.max(0, out[0])), Math.min(1, Math.max(0, out[1]))];
}

function sanitizeDialogue(input: unknown): Dialogue[] {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 12).map((raw) => {
    const src = (raw ?? {}) as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of DIALOGUE_KEYS) {
      if (!(key in src)) continue;
      const value = src[key];
      if (key === "text" || key === "zh") out[key] = String(value ?? "").slice(0, 500);
      else if (key === "at" || key === "size" || key === "tail" || key === "tail_from") {
        const point = pair(value);
        if (point) out[key] = point;
      } else if (key === "no_tail" || key === "no_fill") out[key] = Boolean(value);
      else if (key === "tail_width") {
        const n = Number(value);
        if (Number.isFinite(n) && n > 0) out[key] = Math.min(0.5, Math.max(0.004, n));
      } else if (key === "font_family" && BUBBLE_FONTS.some(font => font === value)) out[key] = value;
      else if (key === "bubble_style" && BUBBLE_STYLES.some(style => style === value)) out[key] = value;
      else if (key === "border_width" && typeof value === "number" && Number.isFinite(value)) {
        out[key] = Math.min(32, Math.max(1, Math.round(value)));
      }
      else if (key === "font_size" && typeof value === "number" && Number.isFinite(value)) {
        out[key] = Math.min(160, Math.max(6, Math.round(value)));
      } else if (key === "kind") out[key] = KINDS.has(String(value)) ? String(value) : "speech";
      else if (key === "lead") {
        const n = Number(value);
        if (Number.isFinite(n)) out[key] = n;
      }
    }
    if (typeof out.text !== "string") out.text = "";
    return out as unknown as Dialogue;
  });
}

export async function comicResearchPoolGet(): Promise<Response> {
  try {
    const pool = readResearchPool();
    return Response.json({ ok: true, ...pool });
  } catch (error) {
    return fail(error, 500);
  }
}

export async function comicHotPoolGet(): Promise<Response> {
  try {
    const pool = readHotPoolSnapshot();
    return Response.json({ ok: true, ...pool });
  } catch (error) {
    return fail(error, 500);
  }
}
