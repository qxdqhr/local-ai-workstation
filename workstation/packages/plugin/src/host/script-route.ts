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

function send(res: any, response: Response): void {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    if (key === 'transfer-encoding') return;
    res.setHeader(key, value);
  });
  void response.text().then((text) => res.end(text));
}

/** 路径属于漫画脚本时处理并返回 true。 */
export async function handleScript(req: any, res: any, path: string): Promise<boolean> {
  if (path !== '/script' && !path.startsWith('/script/')) return false;
  const method = String(req.method ?? 'GET');

  if (path === '/script' && method === 'GET') {
    send(res, scriptCollectionGet());
    return true;
  }
  if (path === '/script' && method === 'POST') {
    send(res, await scriptCollectionPost(await nodeRequest(req)));
    return true;
  }

  const detail = /^\/script\/([^/]+)$/.exec(path);
  if (!detail) {
    send(res, Response.json({ error: 'not found', path }, { status: 404 }));
    return true;
  }
  const name = decodeURIComponent(detail[1]);
  if (method === 'GET') {
    send(res, scriptDetailGet(name));
    return true;
  }
  if (method === 'POST') {
    send(res, await scriptDetailPost(await nodeRequest(req), name));
    return true;
  }

  send(res, Response.json({ error: 'method not allowed', method }, { status: 405 }));
  return true;
}

export async function nodeRequest(req: any): Promise<Request> {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers ?? {})) {
    if (value == null) continue;
    headers.set(key, Array.isArray(value) ? value.join(', ') : String(value));
  }
  let text = '';
  if (typeof req.body === 'string') text = req.body;
  else if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    text = JSON.stringify(req.body);
    if (!headers.get('content-type')) headers.set('content-type', 'application/json');
  } else if (typeof req[Symbol.asyncIterator] === 'function') {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    text = Buffer.concat(chunks).toString('utf8');
  }
  return new Request(new URL(req.url ?? '/', 'http://127.0.0.1').href, {
    method: String(req.method ?? 'GET'),
    headers,
    body: text || undefined,
  });
}
