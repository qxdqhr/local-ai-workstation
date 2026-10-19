/**
 * 把 `/dsh-local/ws/live2d/*` 接到 `@ws/core` 的 Live2D HTTP。
 *
 * 参考图和图层是 multipart。用 body.ts 的 rawRequest 保留字节和 boundary。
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
import { rawRequest } from './body';
import { writeWebResponse } from './comic-route';

async function send(res: any, response: Response): Promise<true> {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    if (key === 'transfer-encoding') return;
    res.setHeader(key, value);
  });
  res.end(await response.text());
  return true;
}

function notAllowed(res: any, method: string): Promise<true> {
  return send(res, Response.json({ error: 'method not allowed', method }, { status: 405 }));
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
