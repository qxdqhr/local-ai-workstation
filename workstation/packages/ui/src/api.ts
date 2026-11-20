/**
 * 接口基址。
 *
 * 组件里一律写相对路径（`/comic/<项目>/detail`），由这里补上壳自己的前缀：
 *   - Next 壳：`/api`，由 `app/api/**` 承接（默认值，不用显式设置）；
 *   - 插件壳：`/dsh-local/ws`，在 client 半的 `apply` 里调用 `setApiBase`。
 *
 * 这样同一份组件两边都能跑，组件里不再出现写死的前缀。
 */

const DEFAULT_BASE = '/api';

let base = DEFAULT_BASE;

/** 设置当前壳的接口前缀；传空串或 `/` 视为非法，回退默认值。 */
export function setApiBase(next: string): void {
  const trimmed = String(next ?? '').replace(/\/+$/, '');
  base = trimmed === '' || trimmed === '/' ? DEFAULT_BASE : trimmed;
}

export function getApiBase(): string {
  return base;
}

/** 把组件里的相对路径拼成当前壳的完整 URL。 */
export function api(path: string): string {
  if (typeof path !== 'string' || !path.startsWith('/')) {
    throw new Error(`api() 只接受以 / 开头的路径，收到：${String(path)}`);
  }
  return `${base}${path}`;
}

/** 宿主还没挂上这条路由时，接口回的是 `{ error: 'not found' }`。 */
export function routeMissingMessage(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const error = (body as { error?: unknown }).error;
  if (error === 'not found') return '宿主还没加载这条路由，重启工作站服务 后再试';
  return null;
}
