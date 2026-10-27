import { mutate, request } from './request';
export interface LoraImportJob {
  id: string; url: string; phase: 'validating' | 'downloading' | 'preview' | 'completed' | 'failed';
  name?: string; bytes: number; totalBytes?: number; result?: { name: string; bytes: number }; error?: string;
}
export const loraImportClient = {
  start: async (url: string) => {
    const body = await mutate<{ job?: LoraImportJob }>('models', '/loras/import', { url }, 'POST');
    if (!body.job) throw new Error('导入任务未返回');
    return body.job;
  },
  job: async (id: string, signal: AbortSignal) => {
    const body = await request<{ job?: LoraImportJob }>(`/loras/import/${encodeURIComponent(id)}`, { signal });
    if (!body.job) throw new Error('导入任务已失效');
    return body.job;
  },
};
