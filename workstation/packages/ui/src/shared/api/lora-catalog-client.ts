import { request } from './request';

export interface LoraCatalogItem {
  name: string; label?: string; kind?: string; trigger?: string; baseModels: string[];
  strengthHint?: { model: number; clip: number }; note?: string;
  downloadUrl?: string; downloadNote?: string; previewUrl?: string;
  preview: boolean; present: boolean; catalogued: boolean; usedBy: string[];
}
export const loraCatalogClient = {
  list: async (signal?: AbortSignal) => (await request<{ items?: LoraCatalogItem[] }>('/loras', { signal })).items ?? [],
};
