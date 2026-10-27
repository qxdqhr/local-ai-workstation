import { mutate, request } from './request';
export interface CloudJobView {
  id: string; status: 'running' | 'succeeded' | 'failed'; phase: string; message: string;
  error: string | null; createdAt: number; hasVideo: boolean; videoUrl: string | null; posterUrl: string | null;
}
export interface CloudSubmission {
  url: string; imageBase64: string; filename: string; positive: string; negative: string;
  width: number; height: number; length: number; steps: number; cfg: number; shift: number;
}
export const cloudClient = {
  health: (url: string, signal: AbortSignal) => request<{ ok: boolean; detail?: string }>(`/cloud/health?url=${encodeURIComponent(url)}`, { signal }),
  job: async (id: string, signal: AbortSignal) => {
    const body = await request<{ job?: CloudJobView }>(`/cloud/job/${encodeURIComponent(id)}`, { signal });
    if (!body.job) throw new Error('Cloud job missing');
    return body.job;
  },
  submit: async (body: CloudSubmission) => {
    const result = await mutate<{ job?: CloudJobView }>('cloud', '/cloud/wan', body, 'POST');
    if (!result.job) throw new Error('Cloud job missing');
    return result.job;
  },
};
