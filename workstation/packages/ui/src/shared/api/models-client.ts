import { request, mutate } from './request';
export interface ModelItem {
  id: string;
  label: string;
  checkpoint: string;
  clip_name: string;
  vae: string;
  sampling?: { steps?: number; cfg?: number; sampler_name?: string; scheduler?: string; denoise?: number };
  files?: { checkpoint: boolean; clip: boolean; vae: boolean };
}

export interface ModelIssue {
  level: "error" | "warn";
  id: string;
  message: string;
}

export interface ModelsBody {
  current?: string;
  items?: ModelItem[];
  issues?: ModelIssue[];
  error?: string;
}

export const modelsClient = {
  list: (signal?: AbortSignal) => request<ModelsBody>('/models', { signal }),
  use: (id: string) => mutate<ModelsBody>('models', '/models', { action: 'use', id }, 'POST'),
};
