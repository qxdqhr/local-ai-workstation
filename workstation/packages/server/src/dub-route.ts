/**
 * 把 `/dsh-local/ws/dub/*` 接到 `@ws/core` 的有声漫画 HTTP。
 *
 * 大部分是 JSON；只有 `/media` 要回二进制（mp4/wav），复用漫画那边的写回函数。
 */

import {
  dubBgmGet,
  dubBgmPost,
  dubCollectionDelete,
  dubCollectionGet,
  dubCollectionPost,
  dubExportPost,
  dubJobGet,
  dubMediaGet,
  dubPreviewPost,
  dubProjectGet,
  dubProjectPost,
} from '@ws/core/dub/http';
import { writeWebResponse } from './comic-route';
import { nodeRequest } from './body';

/** 写回 JSON 响应；返回值让调用处能写成 `return send(...)`。 */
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

/** 路径属于有声漫画时处理并返回 true。 */
export async function handleDub(req: any, res: any, path: string): Promise<boolean> {
  if (path !== '/dub' && !path.startsWith('/dub/')) return false;
  const method = String(req.method ?? 'GET');

  if (path === '/dub') {
    if (method === 'GET') return send(res, dubCollectionGet());
    if (method === 'POST') return send(res, await dubCollectionPost(await nodeRequest(req)));
    if (method === 'DELETE') return send(res, await dubCollectionDelete(await nodeRequest(req)));
    return notAllowed(res, method);
  }

  const job = /^\/dub\/jobs\/([\w-]+)$/.exec(path);
  if (job) {
    return method === 'GET' ? send(res, dubJobGet(job[1])) : notAllowed(res, method);
  }

  const media = /^\/dub\/([^/]+)\/media$/.exec(path);
  if (media) {
    if (method !== 'GET') return notAllowed(res, method);
    await writeWebResponse(req, res, dubMediaGet(await nodeRequest(req), decodeURIComponent(media[1])));
    return true;
  }

  const preview = /^\/dub\/([^/]+)\/preview$/.exec(path);
  if (preview) {
    return method === 'POST'
      ? send(res, await dubPreviewPost(await nodeRequest(req), decodeURIComponent(preview[1])))
      : notAllowed(res, method);
  }

  const exp = /^\/dub\/([^/]+)\/export$/.exec(path);
  if (exp) {
    return method === 'POST'
      ? send(res, await dubExportPost(await nodeRequest(req), decodeURIComponent(exp[1])))
      : notAllowed(res, method);
  }

  const bgm = /^\/dub\/([^/]+)\/bgm$/.exec(path);
  if (bgm) {
    const name = decodeURIComponent(bgm[1]);
    if (method === 'GET') return send(res, dubBgmGet(name));
    if (method === 'POST') return send(res, await dubBgmPost(await nodeRequest(req), name));
    return notAllowed(res, method);
  }

  const project = /^\/dub\/([^/]+)$/.exec(path);
  if (project) {
    const name = decodeURIComponent(project[1]);
    if (method === 'GET') return send(res, dubProjectGet(name, await nodeRequest(req)));
    if (method === 'POST') return send(res, await dubProjectPost(await nodeRequest(req), name));
  }

  return send(res, Response.json({ error: 'not found', path }, { status: 404 }));
}
