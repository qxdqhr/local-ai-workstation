import { listLoraPresets, saveLoraPreset, presetIssues, loraPresetUsage, LoraPresetConflictError } from '@ws/core/comic/lora-presets';
import { getCivitaiToken, saveCivitaiToken } from '@ws/core/civitai-token';
import { loraManage } from "@ws/core/models/lora-management";
import { nodeToRequest } from "./comic-route";
export { configureCore as configureRuntime } from '@ws/core';
/**
 * Host half of `@local/local-ai-workstation`（M1：读 + 写）。
 *
 * 引擎来自 `@ws/core`。根目录必须显式配置：插件跑在 DSH 宿主进程里，
 * cwd 是 profile 目录，推导不出 `D:\Local_AI`。
 *
 * 写操作与 Agent 工具共用 `actions.ts`。启停会真的拉起本机进程，冒烟测试只打拒绝路径。
 */

import { spawn } from 'node:child_process';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { basename, dirname, join as joinPath, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * AUDIT-006：以前这里全是 `any`，等于没有类型边界。
 * 真实载荷就是 Node 的 IncomingMessage / ServerResponse，插件宿主会额外挂一个 wsPrefix。
 */
type WsReq = IncomingMessage & { wsPrefix?: string; /** Next/插件宿主可能已解析好 body */ body?: unknown };
import fs from 'node:fs';
import { findOutputDirectory } from './output-directory.ts';
import os from 'node:os';

import {
  configureCore,
  currentSettings,
  getSettings,
  localAiRoot,
  mergeSettings,
  reloadSettings,
  saveSettings,
} from '@ws/core';
import { dispose as disposeScheduler, recoverInterruptedJobs } from '@ws/core/queue';
import { failureOf, serviceViews } from '@ws/core/services';
export { currentGpuLease } from '@ws/core/services';
import { createJob } from '@ws/core/create-job';
import { externalMediaFileGet, externalMediaListGet, jobMediaGet } from '@ws/core/media-http';
import { deleteLinkedComfyImages, externalMediaFileDelete } from '@ws/core/media-external';
import { deleteJobRecord, deleteJobWithOutputs, listJobs, readJob } from '@ws/core/store';
import { readJobPromptLists, updateJobPromptList } from '@ws/core/prompts/job-prompt-lists.ts';
import { jobDir, jobWorkDir } from '@ws/core/paths';
import { voicesGet } from '@ws/core/voices-http';
import { cancelJobAction, continueJobAction, jobStatus, runServiceAction, type ServiceAction } from './actions';
import { rawRequest } from './body';
import { lorasGet, loraPreviewGet } from '@ws/core/comic/loras-http';
import { startLoraImport, getLoraImport } from '@ws/core/comic/loras-import';
import { modelsGet, modelsPost } from '@ws/core/comic/models-http';
import { catalogDownloadCancel, catalogDownloadStart, catalogGet, catalogVerify } from '@ws/core/models';
import { runDoctor } from '@ws/core/doctor';
import { deleteProject, type ProjectKind } from '@ws/core/projects/delete.ts';
import { handleComic, writeWebResponse } from './comic-route';
import { handleCloud } from './cloud-route';
import { bgmDirs, listBgmFiles } from '@ws/core/comic/bgm';
import { handleDub } from './dub-route';
import { handleMocap } from './mocap-route';
import { handleRemix } from './remix-route';
import { handleScript } from './script-route';
import { handlePrompts } from './prompts-route';
import { handleCharacters } from './characters-route.ts';
import { handleSchedule } from './schedule-route';
import { handlePublish } from './publish-route';
import { handleMeishi } from './meishi-route';
import { requestGate } from './request-gate';
import { healthPayload } from '@ws/core/health';
import { runMaintenance } from '@ws/core/maintenance';
import { bootSchedule, disposeSchedule, refreshPlanNextDue } from '@ws/core/schedule/loop';
import { bootPublishPoll, disposePublishPoll } from '@ws/core/publish/status-poll';


export const name = '@local/local-ai-workstation';

const PWSH_FALLBACK = joinPath(
  process.env.USERPROFILE ?? os.homedir(),
  '.dsh', 'profiles', 'desktop', 'node_modules', '@dsh-ops', 'pwsh-win32-x64', 'bin', 'pwsh.exe',
);
export const inject = ['webServer', 'tools'];

const VERSION = '0.1.0';
const PREFIX = '/dsh-local/ws';

/**
 * 插件在目录链接安装时的仓库根：
 * `<root>/workstation/packages/plugin/dist/host.js` → 上四级。
 * 只作为 Config.root 的默认值，不写死盘符。
 */
const PLUGIN_ROOT = resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const DIST_DIR = resolve(PLUGIN_ROOT, 'workstation/packages/plugin/dist');
const WINDOW_JS = path.join(DIST_DIR, 'window.js');

const WINDOW_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Local_AI 工作站</title>
<style>html,body,#ws-window-root{height:100%;margin:0;background:#111}</style>
</head>
<body><div id="ws-window-root"></div><script src="/dsh-local/ws/window.js"></script></body>
</html>`;

/** 独立窗口最近一次心跳；用于尽量只保留一个。 */
let windowAliveUntil = 0;
/** 最近一次从 DSH 主题采集到的别名颜色；只保存在内存里。 */
let windowTheme: Record<string, string> = {};

/** 缺任何一个关键色，就不用这套主题，整份回退到独立窗口兜底。 */
const REQUIRED_THEME = [
  '--dsw-alias-bg-base',
  '--dsw-alias-bg-layer-1',
  '--dsw-alias-border-l1',
  '--dsw-alias-label-primary',
  '--dsw-alias-brand-primary',
];

function sanitizeTheme(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^--dsw-alias-[a-z0-9-]+$/.test(key)) continue;
    if (typeof value !== 'string') continue;
    if (value.length > 120 || /[;{}<>]/.test(value)) continue;
    if (!/^(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|hwb|color|color-mix)\(/i.test(value) && !/^#[0-9a-f]{3,8}$/i.test(value)) continue;
    out[key] = value;
  }
  return REQUIRED_THEME.every((key) => key in out) ? out : {};
}

function windowHtml(): string {
  const style = Object.entries(windowTheme)
    .map(([key, value]) => `${key}:${value};`)
    .join('');
  return WINDOW_HTML.replace('</head>', `${style ? `<style>:root{${style}}</style>` : ''}</head>`).replace(
    '<body>',
    `<body${style ? ' data-dsh-theme="1"' : ''}>`,
  );
}

function browserCandidates(): string[] {
  const local = process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local');
  const pf = process.env.ProgramFiles ?? 'C:\\Program Files';
  const pf86 = process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)';
  return [
    path.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(local, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
  ];
}

function findBrowser(): string | null {
  return browserCandidates().find((file) => fs.existsSync(file)) ?? null;
}

function spawnDetached(command: string, args: string[], options: Record<string, unknown>): void {
  try {
    const child = spawn(command, args, options);
    child.on('error', () => {});
    child.unref();
  } catch {
    /* 启动失败由调用方/用户重试处理 */
  }
}

function focusWindow(): void {
  const script = "$w=New-Object -ComObject WScript.Shell; $null=$w.AppActivate('Local_AI 工作站')";
  spawnDetached('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
}

/** 由宿主拉起独立浏览器窗口；绕过 DSH/浏览器对 window.open 的拦截。 */
function openWindow(req: WsReq): { ok: boolean; mode?: string; already?: boolean; error?: string } {
  if (Date.now() < windowAliveUntil) {
    focusWindow();
    return { ok: true, already: true };
  }
  const hostPort = Number(String(req?.headers?.host ?? '').split(':').pop());
  const port = req?.socket?.localPort || (Number.isInteger(hostPort) ? hostPort : 0);
  if (!port) return { ok: false, error: '读不到宿主端口' };
  const url = `http://127.0.0.1:${port}/dsh-local/ws/window`;
  try {
    const browser = findBrowser();
    if (browser) {
      const profile = path.join(localAiRoot(), 'cache', 'window-profile');
      fs.mkdirSync(profile, { recursive: true });
      spawnDetached(
        browser,
        [
          `--app=${url}`,
          `--user-data-dir=${profile}`,
          '--window-size=1280,900',
          '--no-first-run',
          '--no-default-browser-check',
        ],
        { detached: true, stdio: 'ignore' },
      );
      // 给窗口一个加载宽限期，防止双击开出两个。
      windowAliveUntil = Date.now() + 3000;
      return { ok: true, mode: 'app' };
    }
    spawnDetached('cmd.exe', ['/d', '/c', 'start', '', url], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    windowAliveUntil = Date.now() + 3000;
    return { ok: true, mode: 'default-browser' };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const SERVICE_ACTIONS = new Set<ServiceAction>(['start', 'stop', 'open']);

function isLoopback(req: WsReq): boolean {
  const address = req?.socket?.remoteAddress;
  return typeof address === 'string' && LOOPBACK.has(address);
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const text = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.setHeader('content-length', Buffer.byteLength(text));
  res.end(text);
}

function sendHtml(res: ServerResponse, html: string): void {
  res.statusCode = 200;
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.setHeader('content-length', Buffer.byteLength(html));
  res.end(html);
}


function sendWindowJs(res: ServerResponse): void {
  try {
    const body = fs.readFileSync(WINDOW_JS);
    res.statusCode = 200;
    res.setHeader('content-type', 'text/javascript; charset=utf-8');
    res.setHeader('cache-control', 'no-store');
    res.setHeader('content-length', body.length);
    res.end(body);
  } catch {
    sendJson(res, 404, { ok: false, error: 'window.js 还没构建' });
  }
}

async function readJson(req: WsReq): Promise<unknown> {
  if (req.body != null && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  let text = '';
  if (typeof req.body === 'string') text = req.body;
  else if (typeof req[Symbol.asyncIterator] === 'function') {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    text = Buffer.concat(chunks).toString('utf8');
  }
  const trimmed = text.trim();
  if (!trimmed) return {};
  return JSON.parse(trimmed);
}

async function route(req: WsReq, res: ServerResponse): Promise<void> {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = url.pathname.slice((req.wsPrefix ?? PREFIX).length).replace(/\/+$/, '') || '/';

  /*
   * 健康检查与数据清理（2026-11-20 优化项）。
   * /health 只读；/maintenance/prune 会删文件，走 POST 且只清日志/备份/孤儿目录/旧导出。
   */
  if (path === '/health' && req.method === 'GET') {
    sendJson(res, 200, await healthPayload());
    return;
  }
  if (path === '/maintenance/prune' && req.method === 'POST') {
    let body: Record<string, unknown> = {};
    try { body = (await readJson(req)) as Record<string, unknown>; } catch { body = {}; }
    const result = runMaintenance({
      dryRun: body.dryRun === true,
      backupDays: typeof body.backupDays === 'number' ? body.backupDays : undefined,
      logDays: typeof body.logDays === 'number' ? body.logDays : undefined,
      jobDays: typeof body.jobDays === 'number' ? body.jobDays : undefined,
      exportDays: typeof body.exportDays === 'number' ? body.exportDays : undefined,
    });
    sendJson(res, 200, { ok: true, ...result });
    return;
  }

  if (path === '/catalog' && req.method === 'GET') {
    await writeWebResponse(req, res, catalogGet());
    return;
  }
  const catalogDownload = /^\/catalog\/([\w.-]+)\/download$/.exec(path);
  if (catalogDownload && req.method === 'POST') {
    await writeWebResponse(req, res, catalogDownloadStart(catalogDownload[1]));
    return;
  }
  if (catalogDownload && req.method === 'DELETE') {
    await writeWebResponse(req, res, catalogDownloadCancel(catalogDownload[1]));
    return;
  }
  const catalogCheck = /^\/catalog\/([\w.-]+)\/verify$/.exec(path);
  if (catalogCheck && req.method === 'POST') {
    await writeWebResponse(req, res, await catalogVerify(catalogCheck[1]));
    return;
  }

  if (path === '/lora-presets' && req.method === 'GET') {
    sendJson(res,200,{items:listLoraPresets().map(p=>({...p,issues:presetIssues(p),usedBy:loraPresetUsage(p.id)}))}); return;
  }
  if (path === '/lora-presets' && req.method === 'POST') {
    try { sendJson(res,200,{item:saveLoraPreset(await readJson(req))}); }
    catch(error) {
      const conflict = error instanceof LoraPresetConflictError;
      sendJson(res, conflict ? 409 : 400, { error: error instanceof Error ? error.message : String(error), ...(conflict ? { code: 'LORA_PRESET_CONFLICT' } : {}) });
    }
    return;
  }
  if (path === '/models' && req.method === 'GET') {
    await writeWebResponse(req, res, modelsGet());
    return;
  }
  if (path === '/models' && req.method === 'POST') {
    let body: unknown = {};
    try {
      body = await readJson(req);
    } catch {
      sendJson(res, 400, { ok: false, error: '请求体不是 JSON' });
      return;
    }
    const request = new Request('http://127.0.0.1/models', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    await writeWebResponse(req, res, await modelsPost(request));
    return;
  }
  const loraPreview = /^\/loras\/preview\/(.+)$/.exec(path);
  if (loraPreview && req.method === 'GET') {
    let name = loraPreview[1];
    try {
      name = decodeURIComponent(name);
    } catch {
      name = '';
    }
    await writeWebResponse(req, res, loraPreviewGet(name));
    return;
  }
  const loraImport = /^\/loras\/import\/([a-zA-Z0-9-]+)$/.exec(path);
  if (loraImport && req.method === 'GET') {
    const job = getLoraImport(loraImport[1]);
    res.setHeader('cache-control', 'no-store');
    sendJson(res, job ? 200 : 404, job ? { ok: true, job } : { ok: false, error: '导入任务已失效，请重新导入链接' });
    return;
  }
  /** POST /loras/import —— 启动校验 → 下载 → 登记，立即返回任务编号。 */
  if (path === '/loras/import' && req.method === 'POST') {
    try {
      const body = (await readJson(req)) as { url?: string };
      const url = typeof body?.url === 'string' ? body.url.trim() : '';
      if (!url) {
        sendJson(res, 400, { ok: false, error: '缺 url' });
        return;
      }
      const job = startLoraImport(url);
      sendJson(res, 202, { ok: true, job });
    } catch (error) {
      sendJson(res, 400, { ok: false, error: error instanceof Error ? error.message : String(error) });
    }
    return;
  }

  if (path === '/loras' && req.method === 'GET') {
    await writeWebResponse(req, res, lorasGet());
    return;
  }

  if (path === '/loras' || path.startsWith('/loras/')) {
    const response = await loraManage(await nodeToRequest(req), path);
    if (response) { await writeWebResponse(req, res, response); return; }
  }
  if (await handleCloud(req, res, path)) return;
  if (await handleComic(req, res, path, `${req.wsPrefix ?? PREFIX}/comic`)) return;
  if (await handleScript(req, res, path)) return;
  if (await handlePrompts(req, res, path)) return;
  if (await handleCharacters(req, res, path)) return;
  if (await handleDub(req, res, path)) return;
  if (await handleMocap(req, res, path)) return;
  if (await handleRemix(req, res, path)) return;
  if (await handleSchedule(req, res, path)) return;
  if (await handlePublish(req, res, path)) return;
  if (await handleMeishi(req, res, path)) return;

  if (req.method === 'POST' && path === '/window/open') {
    try {
      const body = (await readJson(req)) as { theme?: unknown };
      windowTheme = sanitizeTheme(body.theme);
    } catch {
      /* 没带主题也能打开；用兜底配色 */
    }
    const result = openWindow(req);
    sendJson(res, result.ok ? 200 : 500, result);
    return;
  }
  if (req.method === 'GET' && path === '/window-heartbeat') {
    windowAliveUntil = Date.now() + 6000;
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method === 'GET' && path === '/window') {
    sendHtml(res, windowHtml());
    return;
  }
  if (req.method === 'GET' && path === '/window.js') {
    sendWindowJs(res);
    return;
  }
  if (req.method === 'GET' && path === '/window-version') {
    try {
      const stat = fs.statSync(WINDOW_JS);
      sendJson(res, 200, { version: String(stat.mtimeMs) });
    } catch {
      sendJson(res, 404, { error: 'window.js 还没构建' });
    }
    return;
  }

  if (req.method === 'GET' && path === '/doctor') {
    await writeWebResponse(req, res, Response.json(await runDoctor()));
    return;
  }

  if (path === '/config/civitai-token' && req.method === 'GET') {
    sendJson(res, 200, {configured: Boolean(getCivitaiToken())}); return;
  }
  if (path === '/config/civitai-token' && req.method === 'PUT') {
    try { const body = await readJson(req); saveCivitaiToken(body && typeof body === 'object' && 'token' in body ? body.token : undefined); sendJson(res, 200, {ok:true, configured:Boolean(getCivitaiToken())}); }
    catch { sendJson(res, 400, {ok:false,error:'Token 保存失败，请检查格式或本地文件写入权限'}); }
    return;
  }
  if (req.method === 'GET' && path === '/config') {
    const loaded = currentSettings();
    sendJson(res, 200, {
      ok: true,
      file: loaded.file,
      exists: loaded.exists,
      settings: loaded.settings,
      issues: loaded.issues,
    });
    return;
  }

  if (req.method === 'PUT' && path === '/config') {
    try {
      const current = currentSettings();
      const { next, issues } = mergeSettings(current.settings, await readJson(req));
      if (issues.length) {
        sendJson(res, 400, { ok: false, error: issues[0], issues });
        return;
      }
      const file = saveSettings(next, current.file);
      reloadSettings();
      sendJson(res, 200, { ok: true, file, settings: getSettings(), issues: [] });
    } catch (error) {
      sendJson(res, 400, { ok: false, error: error instanceof Error ? error.message : String(error) });
    }
    return;
  }

  if (req.method === 'GET' && (path === '/' || path === '/ping')) {
    sendJson(res, 200, {
      ok: true,
      plugin: name,
      version: VERSION,
      node: process.version,
      pid: process.pid,
      root: localAiRoot(),
      now: new Date().toISOString(),
    });
    return;
  }

  if (req.method === 'GET' && path === '/services') {
    sendJson(res, 200, { ok: true, root: localAiRoot(), services: await serviceViews() });
    return;
  }

  const serviceWrite = /^\/services\/([^/]+)\/(start|stop|open)$/.exec(path);
  if (req.method === 'POST' && serviceWrite && SERVICE_ACTIONS.has(serviceWrite[2] as ServiceAction)) {
    const result = await runServiceAction(serviceWrite[1], serviceWrite[2] as ServiceAction);
    sendJson(res, result.status, result.body);
    return;
  }

  if (req.method === 'GET' && path === '/media') {
    const href = new URL(req.url ?? '/', 'http://127.0.0.1').href;
    const range = req.headers.range;
    await writeWebResponse(req, res, jobMediaGet(new Request(href, {
      headers: typeof range === 'string' ? { Range: range } : undefined,
    })));
    return;
  }

  if (req.method === 'GET' && path === '/media/external') {
    const href = new URL(req.url ?? '/', 'http://127.0.0.1').href;
    await writeWebResponse(req, res, externalMediaListGet(new Request(href)));
    return;
  }

  if (req.method === 'GET' && path === '/media/external/file') {
    const href = new URL(req.url ?? '/', 'http://127.0.0.1').href;
    await writeWebResponse(req, res, externalMediaFileGet(new Request(href)));
    return;
  }
  if (req.method === 'DELETE' && path === '/media/external/file') {
    await writeWebResponse(req, res, externalMediaFileDelete(new Request(url, { method: 'DELETE' })));
    return;
  }

  if (req.method === 'GET' && path === '/voices') {
    await writeWebResponse(req, res, voicesGet());
    return;
  }

  const deleteProjectRoute = /^\/projects\/([^/]+)\/([^/]+)$/.exec(path);
  if (req.method === 'DELETE' && deleteProjectRoute) {
    const kind = deleteProjectRoute[1] as ProjectKind;
    let projectName = deleteProjectRoute[2];
    try {
      projectName = decodeURIComponent(projectName);
    } catch {
      sendJson(res, 400, { ok: false, error: '项目名无效' });
      return;
    }
    const valid = new Set(['script', 'comic', 'dub', 'animate']);
    if (!valid.has(kind)) {
      sendJson(res, 400, { ok: false, error: `未知类型：${kind}` });
      return;
    }
    try {
      const result = deleteProject(kind, projectName, { cascade: url.searchParams.get('cascade') === '1' });
      sendJson(res, result.ok ? 200 : 409, result);
    } catch (error) {
      sendJson(res, 400, { ok: false, error: error instanceof Error ? error.message : String(error) });
    }
    return;
  }

  if (path === '/job-prompt-lists' && req.method === 'GET') {
    sendJson(res, 200, readJobPromptLists());
    return;
  }
  if (path === '/job-prompt-lists' && req.method === 'POST') {
    const body = (await readJson(req)) as { list?: unknown; id?: unknown; remove?: unknown } | null;
    if (!body || (body.list !== 'favorites' && body.list !== 'blocked') || typeof body.id !== 'string' || !/^[\w-]+$/.test(body.id)) {
      sendJson(res, 400, { error: '无效的提示词列表操作' });
      return;
    }
    const job = body.remove === true ? undefined : readJob(body.id);
    if (body.remove !== true && (job?.type !== 'image' || !String(job.input.positive ?? '').trim())) {
      sendJson(res, 404, { error: '找不到带提示词的图片作业' });
      return;
    }
    sendJson(res, 200, updateJobPromptList(body.list, body.id, job ?? undefined));
    return;
  }
  if (req.method === 'POST' && path === '/jobs/delete-failed') {
    const failed = listJobs().filter(job => job.status === 'failed');
    const deleted: string[] = [];
    const failures: string[] = [];
    const warnings: string[] = [];
    for (const job of failed) {
      try {
        if (deleteJobWithOutputs(job.id)) {
          deleted.push(job.id);
          if (url.searchParams.get('comfy') === '1') warnings.push(...deleteLinkedComfyImages(job.output?.comfyImages));
        }
      } catch (error) {
        failures.push(`${job.id}：${error instanceof Error ? error.message : String(error)}`);
      }
    }
    sendJson(res, 200, { deleted, failures, warnings, failedCount: failures.length });
    return;
  }
  const deleteJob = /^\/jobs\/([\w-]+)$/.exec(path);
  if (req.method === 'DELETE' && deleteJob) {
    /*
     * `?files=1` = 连这次生成的原图/产物一起删（不可恢复）。
     * 不带参数保持旧语义「只删索引」，脚本与其它调用方不受影响。
     */
    const withFiles = url.searchParams.get('files') === '1';
    try {
      const withComfy = withFiles && url.searchParams.get('comfy') === '1';
      const job = withComfy ? readJob(deleteJob[1]) : null;
      const removed = withFiles ? deleteJobWithOutputs(deleteJob[1]) : deleteJobRecord(deleteJob[1]);
      const warnings = removed && withComfy ? deleteLinkedComfyImages(job?.output?.comfyImages) : [];
      sendJson(res, removed ? 200 : 404, { ok: true, files: withFiles, warnings });
    }
    catch (error) { sendJson(res, 409, {ok: false, error: error instanceof Error ? error.message : String(error)}); }
    return;
  }
  if (req.method === 'GET' && path === '/jobs') {
    const limit = Math.max(1, Math.min(Number.parseInt(url.searchParams.get('limit') ?? '20', 10) || 20, 100));
    const before = url.searchParams.get('before');
    const beforeId = url.searchParams.get('beforeId');
    if ((before !== null || beforeId !== null) && (!before || !Number.isFinite(Date.parse(before)) || !beforeId || !/^[\w-]+$/.test(beforeId))) {
      sendJson(res, 400, { ok: false, error: '无效的作业分页位置' });
      return;
    }
    // 产物目录被手动清掉的作业不再出现在「最近作业」里
    const all = listJobs();
    const alive = all.filter((job) => fs.existsSync(jobDir(job)));
    alive.sort((a, b) => a.createdAt === b.createdAt ? (a.id > b.id ? -1 : a.id < b.id ? 1 : 0) : a.createdAt > b.createdAt ? -1 : 1);
    const candidates = before && beforeId ? alive.filter(job =>
      job.createdAt < before || (job.createdAt === before && job.id < beforeId)) : alive;
    const jobs = candidates.slice(0, limit);
    const last = jobs.at(-1);
    const next = last && candidates.length > limit ? { createdAt: last.createdAt, id: last.id } : null;
    sendJson(res, 200, { ok: true, total: alive.length, failedCount: all.filter(job => job.status === 'failed').length, jobs, next });
    return;
  }

  if (req.method === 'POST' && path === '/jobs') {
    const job = await createJob(await rawRequest(req));
    sendJson(res, 200, { ok: true, job });
    return;
  }

  const jobCancel = /^\/jobs\/([\w-]+)\/cancel$/.exec(path);
  if (req.method === 'POST' && jobCancel) {
    const result = await cancelJobAction(jobCancel[1]);
    sendJson(res, result.status, result.body);
    return;
  }

  const jobContinue = /^\/jobs\/([\w-]+)\/continue$/.exec(path);
  if (req.method === 'POST' && jobContinue) {
    let body: unknown = {};
    try {
      body = await readJson(req);
    } catch {
      sendJson(res, 400, { ok: false, error: '请求体不是 JSON' });
      return;
    }
    const record = body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
    const result = await continueJobAction(jobContinue[1], {
      keep: Array.isArray(record.keep) ? record.keep.map(String) : [],
      restore: Array.isArray(record.restore) ? record.restore.map(String) : [],
      ref: typeof record.ref === 'string' ? record.ref : null,
    });
    sendJson(res, result.status, result.body);
    return;
  }

  if (req.method === 'GET' && path === '/bgm') {
    // 支持 ?project=<项目名>：先找项目自己的 media/bgm，再回退全局库
    let project = '';
    try {
      project = new URL(String(req.url ?? '/bgm'), 'http://127.0.0.1').searchParams.get('project') ?? '';
    } catch {
      project = '';
    }
    const projectDir = project ? joinPath(localAiRoot(), 'projects', 'comic', project) : null;
    sendJson(res, 200, {
      ok: true,
      dirs: bgmDirs(projectDir),
      files: listBgmFiles(projectDir),
    });
    return;
  }

  /** POST /bgm/upload?project=&name= —— 把浏览器选中的音乐写进项目的 media/bgm。 */
  if (req.method === 'POST' && path === '/bgm/upload') {
    const project = url.searchParams.get('project') ?? '';
    const rawName = url.searchParams.get('name') ?? '';
    if (!project) {
      sendJson(res, 400, { ok: false, error: '缺项目名' });
      return;
    }
    const name = joinPath(rawName).replace(/[\\/]/g, '');
    if (!name || name.startsWith('.')) {
      sendJson(res, 400, { ok: false, error: '文件名不合法' });
      return;
    }
    const ext = name.slice(name.lastIndexOf('.')).toLowerCase();
    if (!['.mp3', '.wav', '.m4a', '.flac', '.ogg', '.aac'].includes(ext)) {
      sendJson(res, 400, { ok: false, error: `不支持的格式 ${ext || '(无扩展名)'}` });
      return;
    }
    const projectDir = joinPath(localAiRoot(), 'projects', 'comic', project);
    if (!fs.existsSync(projectDir)) {
      sendJson(res, 404, { ok: false, error: '项目不存在' });
      return;
    }
    const dir = joinPath(projectDir, 'media', 'bgm');
    fs.mkdirSync(dir, { recursive: true });
    const chunks: Uint8Array[] = [];
    let total = 0;
    for await (const chunk of req as AsyncIterable<Uint8Array>) {
      total += chunk.length;
      if (total > 80 * 1024 * 1024) {
        sendJson(res, 413, { ok: false, error: '文件超过 80 MB' });
        return;
      }
      chunks.push(chunk);
    }
    if (!total) {
      sendJson(res, 400, { ok: false, error: '文件是空的' });
      return;
    }
    fs.writeFileSync(joinPath(dir, name), Buffer.concat(chunks));
    sendJson(res, 200, { ok: true, name, dir, files: listBgmFiles(projectDir) });
    return;
  }

  /** POST /bgm/auto?project= —— 按主题自动挑一首 BGM 并放进项目（与一键流程同一套挑法）。 */
  if (req.method === 'POST' && path === '/bgm/auto') {
    const project = url.searchParams.get('project') ?? '';
    if (!project) {
      sendJson(res, 400, { ok: false, error: '缺项目名' });
      return;
    }
    try {
      const { autoPickBgmForProject } = await import('@ws/core/comic/bgm');
      const picked = await autoPickBgmForProject(project);
      if (!picked) {
        sendJson(res, 404, { ok: false, error: '曲库是空的，或项目不存在' });
        return;
      }
      const projectDir = joinPath(localAiRoot(), 'projects', 'comic', project);
      sendJson(res, 200, { ok: true, file: picked.file, staged: picked.staged, themeHint: picked.themeHint, files: listBgmFiles(projectDir) });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
    }
    return;
  }

  /** POST /bgm/reveal?project= —— 在资源管理器里打开项目的音乐目录。 */
  if (req.method === 'POST' && path === '/bgm/reveal') {
    const project = url.searchParams.get('project') ?? '';
    if (!project) {
      sendJson(res, 400, { ok: false, error: '缺项目名' });
      return;
    }
    const dir = joinPath(localAiRoot(), 'projects', 'comic', project, 'media', 'bgm');
    fs.mkdirSync(dir, { recursive: true });
    spawn('explorer.exe', [dir], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
    sendJson(res, 200, { ok: true, dir });
    return;
  }

  const jobDetail = /^\/jobs\/([\w-]+)$/.exec(path);
  if (req.method === 'GET' && jobDetail) {
    const result = jobStatus(jobDetail[1]);
    sendJson(res, result.status, result.body);
    return;
  }

  /** 用系统默认程序打开作业的产物文件（body.name 可选，缺省取首个产物）。 */
  const jobOpen = /^\/jobs\/([\w-]+)\/open$/.exec(path);
  if (req.method === 'POST' && jobOpen) {
    const job = readJob(jobOpen[1]);
    if (!job) {
      sendJson(res, 404, { ok: false, error: '作业不存在' });
      return;
    }
    let body: Record<string, unknown> = {};
    try {
      body = (await rawRequest(req)) as unknown as Record<string, unknown>;
    } catch {
      body = {};
    }
    const outDir =
      typeof job.output?.dir === 'string' ? String(job.output.dir) : joinPath(jobDir(job), 'output');
    const wanted = typeof body.name === 'string' && body.name.trim() ? basename(String(body.name)) : '';
    const listed = Array.isArray(job.output?.files)
      ? (job.output.files as unknown[]).filter((n): n is string => typeof n === 'string' && Boolean(n))
      : [];
    const single = typeof job.output?.file === 'string' ? String(job.output.file) : '';
    const name = wanted || single || listed[0] || '';
    if (!name) {
      sendJson(res, 400, { ok: false, error: '这个作业没有可打开的产物' });
      return;
    }
    const file = resolve(outDir, name);
    const root = resolve(localAiRoot());
    if (file !== root && !file.startsWith(root + sep)) {
      sendJson(res, 400, { ok: false, error: '路径越界' });
      return;
    }
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      sendJson(res, 404, { ok: false, error: '文件不存在' });
      return;
    }
    spawn('explorer.exe', [file], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
    sendJson(res, 200, { ok: true, file });
    return;
  }

  /** 在资源管理器中打开作业产物目录（仅限 Local_AI 根下）。 */
  const jobReveal = /^\/jobs\/([\w-]+)\/reveal$/.exec(path);
  if (req.method === 'POST' && jobReveal) {
    const job = readJob(jobReveal[1]);
    if (!job) {
      sendJson(res, 404, { ok: false, error: '作业不存在' });
      return;
    }
    const candidates = [
      typeof job.output?.dir === 'string' ? String(job.output.dir) : '',
      joinPath(jobDir(job), 'output'),
      joinPath(jobWorkDir(job.id), 'output'),
    ].filter(Boolean);
      const target = findOutputDirectory(candidates, localAiRoot());
    if (!target) {
        sendJson(res, 404, { ok: false, error: '找不到作业目录及根目录内的上级目录。请检查设置中的 Local_AI 根目录、恢复目录或重新生成产物。' });
      return;
    }
    /*
     * AUDIT-012：不再 `cmd.exe /c start <path>` —— 那会把路径交给 shell 解释，
     * 目录名里带 `&`/`|` 就能注入命令。explorer.exe 用数组传参，不过 shell。
     */
    spawn('explorer.exe', [target], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
    sendJson(res, 200, { ok: true, dir: target });
    return;
  }

  /**
   * POST /restart —— 重启 DSH 本体。
   *
   * 直接用子进程重启会「关了不回来」：Electron 退出时把自己的进程树一起收走。
   * 所以这里只是去跑 scripts/launch-restart.ps1，由它用 WMI 创建真正干活的进程。
   */
  if (req.method === 'POST' && path === '/restart') {
    const launcher = joinPath(localAiRoot(), 'scripts', 'launch-restart.ps1');
    if (!fs.existsSync(launcher)) {
      sendJson(res, 404, { ok: false, error: `找不到 ${launcher}` });
      return;
    }
    // Windows PowerShell 在 WMI 上下文里会「拒绝访问」，统一走 pwsh
    const shell = fs.existsSync(PWSH_FALLBACK) ? PWSH_FALLBACK : 'pwsh';
    spawn(shell, ['-NoProfile', '-File', launcher], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    }).unref();
    sendJson(res, 200, { ok: true, message: '重启任务已投递，大约 10 秒后窗口会关掉再打开' });
    return;
  }

  sendJson(res, 404, { ok: false, error: 'not found', path });
}

export async function handler(req: WsReq, res: ServerResponse): Promise<void> {
  // push 与 socket 拆除竞态会在 res 上抛 error；不吞掉可能打崩宿主。
  res.on('error', () => {});

  if (!isLoopback(req)) {
    sendJson(res, 403, { ok: false, error: 'loopback only' });
    return;
  }

  /*
   * 准入判断抽到 request-gate.ts（AUDIT-001）：Origin 只出现在 fetch/XHR 里，
   * `<img>`/`<form>` 这类跨站请求不带 Origin，必须额外看 Sec-Fetch-Site。
   * 那段逻辑是纯函数，单测能直接守住（见 tests/audit-fixes.test.ts）。
   */
  const gate = requestGate(req.headers as Record<string, string | string[] | undefined>);
  if (gate) {
    sendJson(res, gate.status, { ok: false, error: gate.error });
    return;
  }
  if (req.wsPrefix === '/api' && /^\/(restart|window(?:\/|$)|window-)/.test(new URL(req.url ?? '/', 'http://localhost').pathname.slice(4))) {
    sendJson(res, 410, { error: '此操作属于旧插件宿主，请使用浏览器或启动脚本。' }); return;
  }
  try {
    await route(req, res);
  } catch (error) {
    const failure = failureOf(error);
    sendJson(res, failure.status, failure.body);
  }
}

export async function startupReconcile(): Promise<void> {
  try {
    recoverInterruptedJobs();
    // 每次启动做一次轻量清理：备份/日志/孤儿作业目录（不动 panels/pages 这些产物）
    try {
      const pruned = runMaintenance({});
      if (pruned.logs || pruned.jobs || pruned.exports || pruned.backups) {
        console.log('[local-ai-workstation] 启动清理', pruned);
      }
    } catch (error) {
      console.error('[local-ai-workstation] 启动清理失败', error);
    }
    refreshPlanNextDue();
    bootSchedule();
    bootPublishPoll();
  } catch (error) {
    console.error('[local-ai-workstation] 启动对账失败', error);
  }
}

export async function releaseManaged(): Promise<void> {
  try {
    disposeSchedule();
    disposePublishPoll();
    await disposeScheduler();
  } catch (error) {
    console.error('[local-ai-workstation] 释放托管进程失败', error);
    throw error;
  }
}

