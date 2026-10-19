/**
 * Host half of `@local/local-ai-workstation`（M1：读 + 写）。
 *
 * 引擎来自 `@ws/core`。根目录必须显式配置：插件跑在 DSH 宿主进程里，
 * cwd 是 profile 目录，推导不出 `D:\Local_AI`。
 *
 * 写操作与 Agent 工具共用 `actions.ts`。启停会真的拉起本机进程，冒烟测试只打拒绝路径。
 */

import z from 'schemastery';
import { configureCore, localAiRoot } from '@ws/core';
import { recoverInterruptedJobs } from '@ws/core/queue';
import { failureOf, reapOwned, serviceViews, stopOwnedAll } from '@ws/core/services';
import { createJob } from '@ws/core/create-job';
import { jobMediaGet } from '@ws/core/media-http';
import { listJobs } from '@ws/core/store';
import { voicesGet } from '@ws/core/voices-http';
import { cancelJobAction, continueJobAction, jobStatus, runServiceAction, type ServiceAction } from './actions';
import { rawRequest } from './body';
import { lorasGet } from '@ws/core/comic/loras-http';
import { modelsGet, modelsPost } from '@ws/core/comic/models-http';
import { handleComic, writeWebResponse } from './comic-route';
import { handleDub } from './dub-route';
import { handleLive2d } from './live2d-route';
import { handleScript } from './script-route';
import { wsComicTool, wsDubTool, wsJobTool, wsLive2dTool, wsScriptTool, wsServiceTool } from './tools';

export const name = '@local/local-ai-workstation';
export const inject = ['webServer', 'tools'];

const VERSION = '0.1.0';
const PREFIX = '/dsh-local/ws';

/** 宿主在 apply 之前用它补默认值。空串留给 apply 转成 undefined。 */
export const Config = z.object({
  root: z.string().default('D:\\Local_AI')
    .description('Local_AI 根目录（含 models/、tools/、projects/）'),
  workstation: z.string().default('')
    .description('workstation 目录，留空表示 root/workstation'),
  ffmpegDir: z.string().default('')
    .description('ffmpeg 所在目录，留空用内置默认值'),
  rvcPython: z.string().default('')
    .description('RVC 的 python.exe，留空用 D:\\anaconda3\\envs\\rvc\\python.exe'),
  gptsovitsPython: z.string().default('')
    .description('GPT-SoVITS 的 python.exe，留空用 D:\\anaconda3\\envs\\GPTSoVits\\python.exe'),
  manageProcesses: z.boolean().default(true)
    .description('是否在启动/卸载时对账并回收本插件拉起过的进程'),
});

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const SERVICE_ACTIONS = new Set<ServiceAction>(['start', 'stop', 'open']);

function isLoopback(req: any): boolean {
  const address = req?.socket?.remoteAddress;
  return typeof address === 'string' && LOOPBACK.has(address);
}

function sendJson(res: any, status: number, body: unknown): void {
  const text = JSON.stringify(body);
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.setHeader('content-length', Buffer.byteLength(text));
  res.end(text);
}

async function readJson(req: any): Promise<unknown> {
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

async function route(req: any, res: any): Promise<void> {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = url.pathname.slice(PREFIX.length).replace(/\/+$/, '') || '/';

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
  if (path === '/loras' && req.method === 'GET') {
    await writeWebResponse(req, res, lorasGet());
    return;
  }

  if (await handleComic(req, res, path)) return;
  if (await handleScript(req, res, path)) return;
  if (await handleDub(req, res, path)) return;
  if (await handleLive2d(req, res, path)) return;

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
    await writeWebResponse(req, res, jobMediaGet(new Request(href)));
    return;
  }

  if (req.method === 'GET' && path === '/voices') {
    await writeWebResponse(req, res, voicesGet());
    return;
  }

  if (req.method === 'GET' && path === '/jobs') {
    const limit = Math.min(Number.parseInt(url.searchParams.get('limit') ?? '20', 10) || 20, 100);
    const jobs = listJobs().slice(0, limit);
    sendJson(res, 200, { ok: true, total: jobs.length, jobs });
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

  const jobDetail = /^\/jobs\/([\w-]+)$/.exec(path);
  if (req.method === 'GET' && jobDetail) {
    const result = jobStatus(jobDetail[1]);
    sendJson(res, result.status, result.body);
    return;
  }

  sendJson(res, 404, { ok: false, error: 'not found', path });
}

async function handler(req: any, res: any): Promise<void> {
  // push 与 socket 拆除竞态会在 res 上抛 error；不吞掉可能打崩宿主。
  res.on('error', () => {});

  if (!isLoopback(req)) {
    sendJson(res, 403, { ok: false, error: 'loopback only' });
    return;
  }

  try {
    await route(req, res);
  } catch (error) {
    const failure = failureOf(error);
    sendJson(res, failure.status, failure.body);
  }
}

async function startupReconcile(): Promise<void> {
  try {
    recoverInterruptedJobs();
    await reapOwned();
  } catch (error) {
    console.error('[local-ai-workstation] 启动对账失败', error);
  }
}

async function releaseManaged(): Promise<void> {
  try {
    await stopOwnedAll();
    await reapOwned();
  } catch (error) {
    console.error('[local-ai-workstation] 释放托管进程失败', error);
  }
}

export function apply(ctx: any, config: any) {
  // configureCore 后写覆盖，空串也算值，会把 workstation / ffmpeg 盖成 ''。
  configureCore({
    root: config.root,
    workstation: config.workstation || undefined,
    ffmpegDir: config.ffmpegDir || undefined,
    rvcPython: config.rvcPython || undefined,
    gptsovitsPython: config.gptsovitsPython || undefined,
  });

  // 冒烟测试传入 manageProcesses: false，避免对真实作业和已记录的 pid 动手。
  if (config.manageProcesses !== false) void startupReconcile();

  ctx.effect(
    () => ctx.webServer.register({ kind: 'prefix', path: PREFIX, handler }),
    'local-ai-workstation: /dsh-local/ws',
  );

  // 卸载时停掉本插件拉起的进程。effect 只持有 disposer，注册本身不放进回调。
  ctx.effect(() => () => {
    void releaseManaged();
  }, 'local-ai-workstation: release owned');

  // 在 apply 里直接注册。放进 effect 回调会把归属记成外壳。
  ctx.tools.register(wsServiceTool());
  ctx.tools.register(wsJobTool());
  ctx.tools.register(wsComicTool());
  ctx.tools.register(wsScriptTool());
  ctx.tools.register(wsDubTool());
  ctx.tools.register(wsLive2dTool());
}
