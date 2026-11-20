/**
 * `/remix` —— FMW 中国风 Remix 环境自检与 REAPER 工程入口。
 */

import { remixGet, remixOpenPost } from '@ws/core/remix/http';
import { nodeRequest } from './body';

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

export async function handleRemix(req: { method?: string }, res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: string) => void }, path: string): Promise<boolean> {
  if (path !== '/remix' && !path.startsWith('/remix/')) return false;
  const method = String(req.method ?? 'GET');

  if (path === '/remix') {
    if (method === 'GET') return send(res, remixGet());
    return notAllowed(res, method);
  }

  if (path === '/remix/open' && method === 'POST') {
    return send(res, await remixOpenPost(await nodeRequest(req)));
  }

  return send(res, Response.json({ error: 'not found', path }, { status: 404 }));
}