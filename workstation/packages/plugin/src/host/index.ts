import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const VERSION = '0.1.0';
const PREFIX = '/dsh-local/ws';

/** 只接受本机来源；非 loopback 一律 403。 */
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

/** 用宿主自己的 node 跑一个一次性子进程，证明 spawn 通路可用。 */
function probeSpawn(): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let child;
    try {
      child = spawn(process.execPath, ['-e', 'process.stdout.write("pong")'], {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (error) {
      resolve({ ok: false, reason: String(error) });
      return;
    }
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        /* 已经退出 */
      }
      resolve({ ok: false, reason: 'timeout' });
    }, 8000);
    child.stdout?.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr?.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', (error) => {
      clearTimeout(timer);
      resolve({ ok: false, reason: String(error) });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ ok: code === 0 && stdout === 'pong', code, stdout, stderr });
    });
  });
}

function probeFs(): Record<string, unknown> {
  const cwd = process.cwd();
  let entries: string[];
  try {
    entries = fs.readdirSync(cwd).slice(0, 12);
  } catch (error) {
    entries = [`readdir 失败: ${String(error)}`];
  }
  return {
    cwd,
    readable: true,
    isLocalAiRoot: fs.existsSync(path.join(cwd, 'workstation')),
    docs: fs.existsSync(path.join(cwd, 'docs')),
    entries,
  };
}

async function handler(req: any, res: any): Promise<void> {
  // push 与 socket 拆除竞态会在 res 上抛 error；不吞掉可能打崩宿主。
  res.on('error', () => {});

  if (!isLoopback(req)) {
    sendJson(res, 403, { ok: false, error: 'loopback only' });
    return;
  }

  const url = new URL(req.url ?? '/', 'http://localhost');
  const route = url.pathname.slice(PREFIX.length).replace(/\/+$/, '') || '/';

  if (req.method === 'GET' && (route === '/ping' || route === '/')) {
    sendJson(res, 200, {
      ok: true,
      plugin: '@local/local-ai-workstation',
      version: VERSION,
      node: process.version,
      pid: process.pid,
      platform: process.platform,
      arch: process.arch,
      uptimeSeconds: Math.round(process.uptime()),
      now: new Date().toISOString(),
    });
    return;
  }

  if (req.method === 'GET' && route === '/diag') {
    sendJson(res, 200, {
      ok: true,
      plugin: '@local/local-ai-workstation',
      fs: probeFs(),
      spawn: await probeSpawn(),
      env: {
        DSH_PROFILE: process.env.DSH_PROFILE ?? null,
        DSH_PROFILE_DIR: process.env.DSH_PROFILE_DIR ?? null,
      },
    });
    return;
  }

  sendJson(res, 404, { ok: false, error: 'not found', route });
}

export const name = '@local/local-ai-workstation';
export const inject = ['webServer'];

export function apply(ctx: any) {
  ctx.effect(
    () => ctx.webServer.register({ kind: 'prefix', path: PREFIX, handler }),
    'local-ai-workstation: /dsh-local/ws',
  );
}
