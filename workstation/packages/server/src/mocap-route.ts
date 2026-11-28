/**
 * `/mocap` —— FlowHMR 动捕 Web 服务启停与状态。
 */

import { mocapCheckPost, mocapGet, mocapStartPost, mocapStopPost } from '@ws/core/mocap/http';

async function send(res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: string) => void }, response: Response): Promise<true> {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    if (key === 'transfer-encoding') return;
    res.setHeader(key, value);
  });
  res.end(await response.text());
  return true;
}

function notAllowed(res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: string) => void }, method: string): Promise<true> {
  return send(res, Response.json({ error: 'method not allowed', method }, { status: 405 }));
}

export async function handleMocap(req: { method?: string }, res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: string) => void }, path: string): Promise<boolean> {
  if (path !== '/mocap' && !path.startsWith('/mocap/')) return false;
  const method = String(req.method ?? 'GET');

  if (path === '/mocap') {
    if (method === 'GET') return send(res, await mocapGet());
    return notAllowed(res, method);
  }

  if (path === '/mocap/start' && method === 'POST') return send(res, await mocapStartPost());
  if (path === '/mocap/stop' && method === 'POST') return send(res, await mocapStopPost());
  if (path === '/mocap/check' && method === 'POST') return send(res, await mocapCheckPost());

  return send(res, Response.json({ error: 'not found', path }, { status: 404 }));
}