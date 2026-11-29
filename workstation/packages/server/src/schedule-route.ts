import { scheduleCreateProfile, scheduleGet, scheduleOverviewGet, schedulePut, scheduleReload, scheduleRunNow } from '@ws/core/schedule/http';

export async function handleSchedule(req: any, res: any, pathname: string): Promise<boolean> {
  if (pathname !== '/schedule' && !pathname.startsWith('/schedule/')) return false;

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
    if (pathname === '/schedule' && req.method === 'GET') {
      send(200, scheduleGet());
      return true;
    }
    if (pathname === '/schedule' && req.method === 'PUT') {
      send(200, schedulePut(await readBody()));
      return true;
    }
    if (pathname === '/schedule/overview' && req.method === 'GET') {
      send(200, scheduleOverviewGet());
      return true;
    }
    if (pathname === '/schedule/profiles' && req.method === 'POST') {
      send(200, scheduleCreateProfile(await readBody()));
      return true;
    }
    if (pathname === '/schedule/run-now' && req.method === 'POST') {
      send(200, await scheduleRunNow(await readBody()));
      return true;
    }
    if (pathname === '/schedule/reload' && req.method === 'POST') {
      send(200, scheduleReload());
      return true;
    }
    send(404, { ok: false, error: 'not found' });
    return true;
  } catch (error) {
    send(400, { ok: false, error: error instanceof Error ? error.message : String(error) });
    return true;
  }
}
