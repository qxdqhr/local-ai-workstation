import { mutate, request } from './request';
interface DownloadJob {
  id: string;
  label: string;
  state: "queued" | "running" | "done" | "error" | "cancelled";
  bytes: number;
  total: number;
  error?: string;
  updatedAt: number;
}

export interface CatalogItem {
  id: string;
  label: string;
  kind: string;
  target: string;
  bytes: number;
  sha256: string;
  urls: string[];
  source?: string;
  license?: string;
  features?: string[];
  required?: boolean;
  note?: string;
  status: "installed" | "partial" | "missing";
  actualBytes: number;
  download: DownloadJob | null;
}


export const modelFilesClient = {
  list: async (signal: AbortSignal) => (await request<{ items?: CatalogItem[] }>('/catalog', { signal })).items ?? [],
  action: (id: string, method: 'POST' | 'DELETE' | 'verify') => mutate<{ ok?: boolean; actual?: string }>('models', '/catalog/' + encodeURIComponent(id) + (method === 'verify' ? '/verify' : '/download'), undefined, method === 'verify' ? 'POST' : method),
};
