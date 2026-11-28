import {
  publishDraft,
  publishGet,
  publishPatchRecord,
  publishPoll,
  publishRetry,
  publishSettingsGet,
  publishSettingsPut,
  publishUpload,
} from '@ws/core/publish/http';

export async function handlePublish(req: any, res: any, pathname: string): Promise<boolean> {
  if (pathname !== '/publish' && !pathname.startsWith('/publish/')) return false;

  const send = (status: number, body: unknown) => {
    const text = JSON.stringify(body);
    res.statusCode = status;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.setHeader('cache-control', 'no-store');
    res.setHeader('content-length', Buffer.byteLength(text));
    res.end(text);
  };

  const readBody = async (): Promise<unknown> => {
    if (req.body != null && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
    if (typeof req[Symbol.asyncIterator] !== 'function') return {};
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    const raw = Buffer.concat(chunks).toString('utf8').trim();
    return raw ? JSON.parse(raw) : {};
  };

  try {
    if (pathname === '/publish' && req.method === 'GET') {
      send(200, await publishGet());
      return true;
    }
    if (pathname === '/publish/draft' && req.method === 'POST') {
      send(200, publishDraft(await readBody()));
      return true;
    }
    if (pathname === '/publish/upload' && req.method === 'POST') {
      send(200, await publishUpload(await readBody()));
      return true;
    }
    if (pathname === '/publish/retry' && req.method === 'POST') {
      send(200, await publishRetry(await readBody()));
      return true;
    }
    if (pathname === '/publish/settings' && req.method === 'GET') {
      send(200, publishSettingsGet());
      return true;
    }
    if (pathname === '/publish/settings' && req.method === 'PUT') {
      send(200, publishSettingsPut(await readBody()));
      return true;
    }
    if (pathname === '/publish/poll' && req.method === 'POST') {
      send(200, await publishPoll());
      return true;
    }
    const patch = /^\/publish\/([\w-]+)$/.exec(pathname);
    if (patch && req.method === 'PUT') {
      send(200, publishPatchRecord(patch[1]!, await readBody()));
      return true;
    }
    send(404, { ok: false, error: 'not found' });
    return true;
  } catch (error) {
    send(400, { ok: false, error: error instanceof Error ? error.message : String(error) });
    return true;
  }
}