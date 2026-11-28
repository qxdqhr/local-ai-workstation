/**
 * 把 `/dsh-local/ws/script/*` 接到 `@ws/core` 的漫画脚本 HTTP。
 *
 * 与 comic 的差别：这里全是 JSON，不需要 Node ↔ Web 的流式互转。
 */

import {
  scriptCollectionGet,
  scriptCollectionPost,
  scriptDetailGet,
  scriptDetailPost,
} from '@ws/core/script/http';
import { nodeRequest } from './body';

async function send(res: any, response: Response): Promise<void> {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    if (key === 'transfer-encoding') return;
    res.setHeader(key, value);
  });
  res.end(await response.text());
}

/** 路径属于漫画脚本时处理并返回 true。 */
export async function handleScript(req: any, res: any, path: string): Promise<boolean> {
  if (path !== '/script' && !path.startsWith('/script/')) return false;
  const method = String(req.method ?? 'GET');

  if (path === '/script' && method === 'GET') {
    await send(res, scriptCollectionGet());
    return true;
  }
  if (path === '/script' && method === 'POST') {
    await send(res, await scriptCollectionPost(await nodeRequest(req)));
    return true;
  }

  const detail = /^\/script\/([^/]+)$/.exec(path);
  if (!detail) {
    await send(res, Response.json({ error: 'not found', path }, { status: 404 }));
    return true;
  }
  const name = decodeURIComponent(detail[1]);
  if (method === 'GET') {
    await send(res, scriptDetailGet(name));
    return true;
  }
  if (method === 'POST') {
    await send(res, await scriptDetailPost(await nodeRequest(req), name));
    return true;
  }

  await send(res, Response.json({ error: 'method not allowed', method }, { status: 405 }));
  return true;
}
