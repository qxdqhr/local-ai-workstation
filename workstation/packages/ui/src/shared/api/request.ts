import { api, routeMissingMessage } from '../../api';

export class ApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly body: unknown) {
    super(message); this.name = 'ApiError';
  }
}
export const errorMessage = (error: unknown): string => error instanceof Error ? error.message : String(error);
export const isCancelled = (error: unknown): boolean => error instanceof Error && error.name === 'AbortError';

/** AbortSignal cancels reads; mutations invalidate only after the server accepts them. */
export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(api(path), { cache: 'no-store', ...init });
  const text = await response.text();
  let body: unknown;
  try { body = text ? JSON.parse(text) : undefined; }
  catch { throw new ApiError(`Invalid JSON (HTTP ${response.status})`, response.status, undefined); }
  if (!response.ok) {
    const message = body && typeof body === 'object' && 'error' in body ? String(body.error) : `HTTP ${response.status}`;
    throw new ApiError(routeMissingMessage(body) || message, response.status, body);
  }
  return body as T;
}

export type Domain = 'comic' | 'script' | 'dub' | 'animate' | 'cloud' | 'models' | 'runtime' | 'settings' | 'mocap' | 'remix';
const events = new EventTarget();
const channelKey = 'ws:invalidate:v1';
export function invalidate(domain: Domain, project?: string) {
  const detail = { domain, project, version: `${Date.now()}-${Math.random()}` };
  events.dispatchEvent(new CustomEvent('invalidate', { detail }));
  try { localStorage.setItem(channelKey, JSON.stringify(detail)); } catch { /* optional persistence */ }
}
export function onInvalidated(domain: Domain, listener: () => void, project?: string): () => void {
  const matches = (detail: { domain?: string; project?: string }) => detail.domain === domain && (!project || !detail.project || detail.project === project);
  const local = (event: Event) => { if (matches((event as CustomEvent).detail)) listener(); };
  const remote = (event: StorageEvent) => {
    if (event.key !== channelKey || !event.newValue) return;
    try { if (matches(JSON.parse(event.newValue))) listener(); } catch { /* malformed foreign payload */ }
  };
  events.addEventListener('invalidate', local);
  window.addEventListener('storage', remote);
  return () => { events.removeEventListener('invalidate', local); window.removeEventListener('storage', remote); };
}
export async function mutate<T>(domain: Domain, path: string, body: unknown, method = 'PUT', project?: string): Promise<T> {
  const result = await request<T>(path, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  if (result && typeof result === 'object' && 'ok' in result && result.ok === false) {
    throw new ApiError('error' in result ? String(result.error) : 'Request rejected', 200, result);
  }
  invalidate(domain, project);
  return result;
}
