/**
 * 把 Node 的 IncomingMessage 还原成 Web Request。
 * 路由之间不要互相引用：JSON 用 nodeRequest，multipart 用 rawRequest。
 */

/** JSON 正文读成文本。multipart 会被边界弄坏，那种请求用 rawRequest。 */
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
