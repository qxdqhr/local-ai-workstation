import { request } from './request';
export interface LoraCatalogItem {
  name: string; label?: string; kind?: string; kindPending?: boolean; trigger?: string; baseModels: string[];
  strengthHint?: { model: number; clip: number }; note?: string;
  downloadUrl?: string; downloadNote?: string; previewUrl?: string;
  createdAt?: string; updatedAt?: string; sizeBytes?: number; source?: string; downloads?: number;
  preview: boolean; present: boolean; catalogued: boolean; usedBy: string[];
}
type Result<T> = { ok: true; data: T };
const endpoint = (name: string) => `/loras/${encodeURIComponent(name)}`;
async function json<T>(path: string, method: string, body?: unknown): Promise<T> {
  return (await request<Result<T>>(path, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })).data;
}
export const loraCatalogClient = {
  list: async (signal?: AbortSignal) => (await request<{ items?: LoraCatalogItem[] }>('/loras', { signal })).items ?? [],
  save: (name: string | null, body: unknown) => json<LoraCatalogItem>(name === null ? '/loras' : endpoint(name), name === null ? 'POST' : 'PATCH', body),
  remove: (name: string, purge = false) => json(endpoint(name) + `?purge=${purge}`, 'DELETE'),
  scan: () => json<string[]>('/loras/import-local', 'POST', { scan: true }),
  importLocal: (names: string[]) => json<LoraCatalogItem[]>('/loras/import-local', 'POST', { names }),
  preview: async (name: string, file: File | null) => {
    const body = new FormData(); if (file) body.set('file', file); else body.set('remove', 'true');
    return (await request<Result<LoraCatalogItem>>(endpoint(name) + '/preview', { method: 'POST', body })).data;
  },
};
