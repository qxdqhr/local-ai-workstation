/**
 * 请求准入判断（AUDIT-001 / AUDIT-006）。
 *
 * 单独成文件的原因：`packages/server/src/index.ts` 用了 `@ws/core/*` 别名，
 * node 直接 import 会解析失败，测试只能走 esbuild 打包。把这几条**纯判断**抽出来，
 * 就能用普通 node 测试直接守住：只允许本机 + 同源（或旧客户端无 Sec-Fetch-Site）。
 */

export interface GateHeaders {
  origin?: string;
  host?: string;
  'sec-fetch-site'?: string | string[];
}

export interface GateResult {
  status: number;
  error: string;
}

/** 环回地址判定：IPv4/IPv6 与本机名。 */
export function isLoopbackAddress(remote: string | undefined): boolean {
  const text = String(remote ?? '').trim();
  if (!text) return false;
  return (
    text === '127.0.0.1' ||
    text === '::1' ||
    text === '::ffff:127.0.0.1' ||
    text.startsWith('127.')
  );
}

/**
 * 准入门槛：不通过就返回 { status, error }，通过返回 null。
 * - Origin 存在时必须与 Host 同源（挡 fetch/XHR 的跨站）
 * - Sec-Fetch-Site 为 cross-site 时直接拒（挡 `<img>`、`<form>` 这类不带 Origin 的跨站请求）
 */
export function requestGate(headers: GateHeaders): GateResult | null {
  const host = String(headers.host ?? '');
  const origin = headers.origin ? String(headers.origin) : '';
  if (origin && origin !== `http://${host}`) {
    return { status: 403, error: 'cross-origin request denied' };
  }
  const site = String(Array.isArray(headers['sec-fetch-site']) ? headers['sec-fetch-site'][0] : headers['sec-fetch-site'] ?? '')
    .toLowerCase();
  if (site === 'cross-site') {
    return { status: 403, error: 'cross-site request denied' };
  }
  return null;
}
