/**
 * Host half of `@local/local-ai-workstation`（M1 第一步）。
 *
 * 这一版只做**读**：服务清单与作业清单。写操作（启停、提交作业）下一步再接，
 * 因为写操作要先想清楚 GPU 互斥与取消语义，不能顺手加。
 *
 * 引擎来自 `@ws/core`（`workstation/packages/core`）——与 Next 站、CLI 是同一份实现。
 * 根目录必须显式配置：插件跑在 DSH 宿主进程里，cwd 是 profile 目录，推导不出 `D:\Local_AI`。
 */

import { configureCore, localAiRoot } from '@ws/core';
import { listJobs, readJob, readLogTail } from '@ws/core/store';
import { serviceViews } from '@ws/core/services';

export const name = '@local/local-ai-workstation';
export const inject = ['webServer'];

const VERSION = '0.1.0';
const PREFIX = '/dsh-local/ws';
const DEFAULT_ROOT = 'D:\\Local_AI';

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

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

async function route(req: any, res: any): Promise<void> {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = url.pathname.slice(PREFIX.length).replace(/\/+$/, '') || '/';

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

  if (req.method === 'GET' && path === '/jobs') {
    const limit = Math.min(Number.parseInt(url.searchParams.get('limit') ?? '20', 10) || 20, 100);
    const jobs = listJobs().slice(0, limit);
    sendJson(res, 200, { ok: true, total: jobs.length, jobs });
    return;
  }

  const jobDetail = /^\/jobs\/([\w-]+)$/.exec(path);
  if (req.method === 'GET' && jobDetail) {
    const job = readJob(jobDetail[1]);
    if (!job) {
      sendJson(res, 404, { ok: false, error: '作业不存在', id: jobDetail[1] });
      return;
    }
    sendJson(res, 200, { ok: true, job, log: readLogTail(jobDetail[1], 40) });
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
    sendJson(res, 500, {
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

export function apply(ctx: any, config: any) {
  configureCore({ root: config?.root ?? DEFAULT_ROOT });

  ctx.effect(
    () => ctx.webServer.register({ kind: 'prefix', path: PREFIX, handler }),
    'local-ai-workstation: /dsh-local/ws',
  );
}
