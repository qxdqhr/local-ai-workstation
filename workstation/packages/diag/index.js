/**
 * 临时诊断插件（不属于交付物）。
 *
 *   GET /dsh-local/diag/graph   客户端构建图里与本插件相关的片段
 *   GET /dsh-local/diag/bundle  外壳实际会下发的那份 client bundle（内容指纹）
 *   GET /dsh-local/diag/keys    graph 对象的顶层键，便于摸清结构
 *
 * 用完 remove_bundle。
 */

const PREFIX = '/dsh-local/diag';
const TARGET = 'local-ai-workstation';

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

function sendJson(res, status, body) {
  const text = JSON.stringify(body, (_key, value) => (typeof value === 'function' ? '[fn]' : value));
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(text);
}

function excerpt(text, needle, pad) {
  const at = text.indexOf(needle);
  if (at < 0) return null;
  return text.slice(Math.max(0, at - pad), Math.min(text.length, at + pad));
}

export const name = '@local/ws-diag';
export const inject = ['webServer', 'clientModules'];

export function apply(ctx) {
  const modules = ctx.clientModules;

  async function handler(req, res) {
    res.on('error', () => {});
    if (!LOOPBACK.has(req.socket?.remoteAddress)) {
      sendJson(res, 403, { ok: false, error: 'loopback only' });
      return;
    }
    const url = new URL(req.url ?? '/', 'http://localhost');
    const route = url.pathname.slice(PREFIX.length).replace(/\/+$/, '') || '/';

    try {
      if (route === '/graph') {
        const graph = modules?.graph?.();
        const text = JSON.stringify(graph, (_key, value) =>
          typeof value === 'function' ? '[fn]' : value,
        );
        sendJson(res, 200, {
          ok: true,
          hasModules: Boolean(modules),
          graphKeys: graph && typeof graph === 'object' ? Object.keys(graph) : null,
          graphBytes: text ? text.length : 0,
          mentionsTarget: text ? text.includes(TARGET) : false,
          excerpt: text ? excerpt(text, TARGET, 900) : null,
        });
        return;
      }

      if (route === '/bundle') {
        if (!modules?.fetchBundle) {
          sendJson(res, 500, { ok: false, error: 'clientModules.fetchBundle 不可用' });
          return;
        }
        const target = new URL(url.searchParams.get('path') ?? '/plugins/@local/local-ai-workstation/client.js', 'http://127.0.0.1');
        const response = await modules.fetchBundle(new Request(target));
        const body = await response.text();
        sendJson(res, 200, {
          ok: true,
          requested: target.pathname,
          status: response.status,
          bytes: body.length,
          hasWsCard: body.includes('ws-card'),
          hasScopedTheme: body.includes('@layer theme{.ws-app{'),
          hasOldInlineStyles: body.includes('0 0 132px'),
          head: body.slice(0, 180),
        });
        return;
      }

      if (route === '/keys') {
        const graph = modules?.graph?.();
        sendJson(res, 200, {
          ok: true,
          keys: graph && typeof graph === 'object' ? Object.keys(graph) : null,
          sample: graph && typeof graph === 'object' ? Object.keys(graph).slice(0, 8) : null,
        });
        return;
      }

      sendJson(res, 404, { ok: false, error: 'not found', route });
    } catch (error) {
      sendJson(res, 500, { ok: false, error: String(error), stack: error?.stack ?? null });
    }
  }

  ctx.effect(
    () => ctx.webServer.register({ kind: 'prefix', path: PREFIX, handler }),
    'ws-diag: routes',
  );
}
