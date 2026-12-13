/**
 * 把 `/dsh-local/ws/comic/*` 接到 `@ws/core` 的漫画 HTTP。
 * 图片地址用插件前缀，避免面板去请求已经不存在的 `/api/comic`。
 */

import {
  comicAnimateGet,
  comicAnimatePut,
  comicAssetsGet,
  comicCollectionGet,
  comicCollectionPost,
  comicDetailGet,
  comicExportGet,
  comicExportHead,
  comicJobDelete,
  comicJobGet,
  comicJobStream,
  comicJobsGet,
  comicJobsPost,
  comicLayoutGet,
  comicLayoutPost,
  comicBubblesPost,
  comicPreviewPost,
  comicProjectDelete,
  comicProjectHead,
  comicProjectPut,
  comicReferenceDelete,
  comicReferencePost,
  comicRunDelete,
  comicRunGet,
  comicRunPut,
  comicRunsGet,
  comicRunsPost,
  comicHotPoolGet,
  comicResearchPoolGet,
} from '@ws/core/comic/http';
import { comicBreakoutGet, comicBreakoutPost, comicBreakoutPreviewGet } from '@ws/core/comic/breakout-http.ts';

const ASSET_BASE = '/dsh-local/ws/comic';

class RequestBodyTooLarge extends Error {}

export async function nodeToRequest(req: any, maxBytes = Infinity): Promise<Request> {
  const method = String(req.method ?? 'GET');
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers ?? {})) {
    if (value == null) continue;
    headers.set(key, Array.isArray(value) ? value.join(', ') : String(value));
  }
  const href = new URL(req.url ?? '/', 'http://127.0.0.1').href;
  if (method === 'GET' || method === 'HEAD') return new Request(href, { method, headers });
  if (Number(headers.get('content-length')) > maxBytes) {
    req.resume?.();
    throw new RequestBodyTooLarge();
  }
  let body: Uint8Array;
  if (typeof req.body === 'string') body = Buffer.from(req.body);
  else if (Buffer.isBuffer(req.body)) body = req.body;
  else if (req.body && typeof req.body === 'object') {
    if (!headers.get('content-type')) headers.set('content-type', 'application/json');
    body = Buffer.from(JSON.stringify(req.body));
  } else if (typeof req[Symbol.asyncIterator] === 'function') {
    const chunks: Buffer[] = [];
    let size = 0;
    const stream = Number.isFinite(maxBytes) ? req.iterator?.({ destroyOnReturn: false }) ?? req : req;
    for await (const chunk of stream) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buffer.length;
      if (size > maxBytes) {
        req.resume?.();
        throw new RequestBodyTooLarge();
      }
      chunks.push(buffer);
    }
    body = Buffer.concat(chunks);
  } else {
    body = Buffer.alloc(0);
  }
  if (body.length > maxBytes) throw new RequestBodyTooLarge();
  // Uint8Array 在运行时就是合法的 BodyInit；TS 5.7 的 DOM 类型把 ArrayBufferLike 卡掉了。
  return new Request(href, { method, headers, body: body as unknown as BodyInit });
}

export async function writeWebResponse(req: any, res: any, response: Response): Promise<void> {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    if (key === 'transfer-encoding') return;
    res.setHeader(key, value);
  });
  if (!response.body) {
    res.end();
    return;
  }
  const type = response.headers.get('content-type') ?? '';
  if (type.includes('text/event-stream')) {
    if (typeof res.flushHeaders === 'function') res.flushHeaders();
    const reader = response.body.getReader();
    const abort = () => {
      void reader.cancel();
    };
    req.on?.('close', abort);
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        res.write(Buffer.from(value));
        if (typeof res.flush === 'function') res.flush();
      }
    } finally {
      req.off?.('close', abort);
      res.end();
    }
    return;
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  res.setHeader('content-length', bytes.length);
  res.end(bytes);
}

/** 路径属于漫画时处理并返回 true。 */
export async function handleComic(req: any, res: any, path: string, assetBase = ASSET_BASE): Promise<boolean> {
  if (path !== '/comic' && !path.startsWith('/comic/')) return false;
  const method = String(req.method ?? 'GET');
  let request: Request;
  try {
    request = await nodeToRequest(req, path === '/comic/breakout' && method === 'POST' ? 12 * 1024 * 1024 : Infinity);
  } catch (error) {
    if (!(error instanceof RequestBodyTooLarge)) throw error;
    await writeWebResponse(req, res, Response.json({ error: '前景请求体过大' }, { status: 413 }));
    return true;
  }
  let response: Response;

  if (path === '/comic' && method === 'GET') response = await comicCollectionGet();
  else if (path === '/comic' && method === 'POST') response = await comicCollectionPost(request);
  else if (path === '/comic/jobs' && method === 'GET') response = await comicJobsGet(request);
  else if (path === '/comic/jobs' && method === 'POST') response = await comicJobsPost(request);
  else if (path === '/comic/layout' && method === 'GET') response = comicLayoutGet(request);
  else if (path === '/comic/layout' && method === 'POST') response = await comicLayoutPost(request);
  else if (path === '/comic/breakout' && method === 'GET') response = comicBreakoutGet(request);
  else if (path === '/comic/breakout' && method === 'POST') response = await comicBreakoutPost(request);
  else if (path === '/comic/breakout/preview' && method === 'GET') response = await comicBreakoutPreviewGet(request);
  else if (path === '/comic/bubbles' && method === 'POST') response = await comicBubblesPost(request);
  else if (path === '/comic/research-pool' && method === 'GET') response = await comicResearchPoolGet();
  else if (path === '/comic/hot-pool' && method === 'GET') response = await comicHotPoolGet();
  else {
    const stream = /^\/comic\/jobs\/([\w-]+)\/stream$/.exec(path);
    const job = /^\/comic\/jobs\/([\w-]+)$/.exec(path);
    const runs = /^\/comic\/([^/]+)\/runs$/.exec(path);
    const run = /^\/comic\/([^/]+)\/runs\/([^/]+)$/.exec(path);
    const detail = /^\/comic\/([^/]+)\/detail$/.exec(path);
    const animate = /^\/comic\/([^/]+)\/animate$/.exec(path);
    const preview = /^\/comic\/([^/]+)\/preview$/.exec(path);
    const exp = /^\/comic\/([^/]+)\/export$/.exec(path);
    const reference = /^\/comic\/([^/]+)\/reference$/.exec(path);
    const assets = /^\/comic\/([^/]+)\/assets$/.exec(path);
    const project = /^\/comic\/([^/]+)$/.exec(path);

    if (stream && method === 'GET') response = comicJobStream(request, stream[1]);
    else if (job && method === 'GET') response = comicJobGet(job[1]);
    else if (job && method === 'DELETE') response = comicJobDelete(job[1]);
    else if (runs && method === 'GET') response = await comicRunsGet(runs[1]);
    else if (runs && method === 'POST') response = await comicRunsPost(request, runs[1]);
    else if (run && method === 'GET') response = await comicRunGet(run[1], run[2]);
    else if (run && method === 'PUT') response = await comicRunPut(request, run[1], run[2]);
    else if (run && method === 'DELETE') response = await comicRunDelete(run[1], run[2]);
    else if (detail && method === 'GET') response = await comicDetailGet(request, detail[1], assetBase);
    else if (animate && method === 'GET') response = await comicAnimateGet(request, animate[1]);
    else if (animate && method === 'PUT') response = await comicAnimatePut(request, animate[1]);
    else if (preview && method === 'POST') response = await comicPreviewPost(request, preview[1]);
    else if (exp && method === 'GET') response = await comicExportGet(request, exp[1]);
    else if (exp && method === 'HEAD') response = await comicExportHead(request, exp[1]);
    else if (reference && method === 'POST') response = await comicReferencePost(request, reference[1]);
    else if (reference && method === 'DELETE') response = await comicReferenceDelete(request, reference[1]);
    else if (assets && method === 'GET') response = await comicAssetsGet(request, assets[1]);
    else if (project && method === 'PUT') response = await comicProjectPut(request, project[1]);
    else if (project && method === 'DELETE') response = await comicProjectDelete(project[1]);
    else if (project && method === 'HEAD') response = await comicProjectHead(project[1]);
    else response = Response.json({ ok: false, error: 'not found', path }, { status: 404 });
  }

  await writeWebResponse(req, res, response);
  return true;
}
