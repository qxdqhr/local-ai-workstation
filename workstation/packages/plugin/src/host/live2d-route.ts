/**
 * 把 `/dsh-local/ws/live2d/*` 接到 `@ws/core` 的 Live2D HTTP。
 *
 * 参考图和图层是 multipart。不能用 script-route 的 nodeRequest：
 * 它把 body 读成文本，boundary 一丢 formData() 就失败。
 * 这里按 Buffer 原样拼回去，并保留带 boundary 的 content-type。
 */

import {
  live2dCollectionGet,
  live2dCollectionPost,
  live2dJobCancelPost,
  live2dJobGet,
  live2dLayerPost,
  live2dMediaGet,
  live2dProjectGet,
  live2dProjectPost,
  live2dReferencePost,
} from '@ws/core/live2d/http';
import { writeWebResponse } from './comic-route';

function send(res: any, response: Response): true {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    if (key === 'transfer-encoding') return;
    res.setHeader(key, value);
  });
  void response.text().then((text) => res.end(text));
  return true;
}

function notAllowed(res: any, method: string): true {
  return send(res, Response.json({ error: 'method not allowed', method }, { status: 405 }));
}

/** 保留原始字节和 content-type，JSON 与 multipart 都能重建成 Request。 */
export async function rawRequest(req: any): Promise<Request> {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers ?? {})) {
    if (value == null) continue;
    headers.set(key, Array.isArray(value) ? value.join(', ') : String(value));
  }
  let body: Buffer | undefined;
  if (Buffer.isBuffer(req.body)) body = req.body;
  else if (typeof req.body === 'string') body = Buffer.from(req.body);
  else if (req.body && typeof req.body === 'object') {
    body = Buffer.from(JSON.stringify(req.body));
    if (!headers.get('content-type')) headers.set('content-type', 'application/json');
  } else if (typeof req[Symbol.asyncIterator] === 'function') {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    if (chunks.length) body = Buffer.concat(chunks);
  }
  return new Request(new URL(req.url ?? '/', 'http://127.0.0.1').href, {
    method: String(req.method ?? 'GET'),
    headers,
    body: body && body.length ? (body as unknown as BodyInit) : undefined,
  });
}

/** 路径属于 Live2D 时处理并返回 true。 */
export async function handleLive2d(req: any, res: any, path: string): Promise<boolean> {
  if (path !== '/live2d' && !path.startsWith('/live2d/')) return false;
  const method = String(req.method ?? 'GET');

  if (path === '/live2d') {
    if (method === 'GET') return send(res, live2dCollectionGet());
    if (method === 'POST') return send(res, await live2dCollectionPost(await rawRequest(req)));
    return notAllowed(res, method);
  }

  const jobCancel = /^\/live2d\/jobs\/([\w-]+)\/cancel$/.exec(path);
  if (jobCancel) {
    return method === 'POST' ? send(res, live2dJobCancelPost(jobCancel[1])) : notAllowed(res, method);
  }

  const job = /^\/live2d\/jobs\/([\w-]+)$/.exec(path);
  if (job) {
    return method === 'GET' ? send(res, live2dJobGet(job[1])) : notAllowed(res, method);
  }

  const media = /^\/live2d\/([^/]+)\/media$/.exec(path);
  if (media) {
    if (method !== 'GET') return notAllowed(res, method);
    await writeWebResponse(req, res, live2dMediaGet(await rawRequest(req), decodeURIComponent(media[1])));
    return true;
  }

  const reference = /^\/live2d\/([^/]+)\/reference$/.exec(path);
  if (reference) {
    return method === 'POST'
      ? send(res, await live2dReferencePost(await rawRequest(req), decodeURIComponent(reference[1])))
      : notAllowed(res, method);
  }

  const layer = /^\/live2d\/([^/]+)\/layer$/.exec(path);
  if (layer) {
    return method === 'POST'
      ? send(res, await live2dLayerPost(await rawRequest(req), decodeURIComponent(layer[1])))
      : notAllowed(res, method);
  }

  const project = /^\/live2d\/([^/]+)$/.exec(path);
  if (project) {
    const name = decodeURIComponent(project[1]);
    if (method === 'GET') return send(res, live2dProjectGet(name));
    if (method === 'POST') return send(res, await live2dProjectPost(await rawRequest(req), name));
    return notAllowed(res, method);
  }

  return send(res, Response.json({ error: 'not found', path }, { status: 404 }));
}
