import type { AnimateConfig, AnimateProjectView } from '../../animate/animate-project';
import { invalidate, mutate, request } from './request';
export interface AnimateJob {
  id: string; status: string; error?: string;
  output?: { files?: string[]; dir?: string; projectDir?: string; seconds?: number };
}
export const animateActionsClient = {
  save: (name: string, config: AnimateConfig) => mutate<{ config?: AnimateConfig }>('animate', `/comic/${encodeURIComponent(name)}/animate`, config, 'PUT', name),
  submit: (body: Record<string, unknown>) => mutate<{ job?: AnimateJob }>('animate', '/jobs', body, 'POST', String(body.project)),
  job: (id: string, signal: AbortSignal) => request<{ job?: AnimateJob; log?: string }>(`/jobs/${encodeURIComponent(id)}`, { signal }),
  detail: (name: string, signal?: AbortSignal) => request<AnimateProjectView>(`/comic/${encodeURIComponent(name)}/animate`, { signal }),
  reveal: (id: string) => request<{ dir?: string }>(`/jobs/${encodeURIComponent(id)}/reveal`, { method: 'POST' }),
  async cancel(id: string, project: string) {
    await mutate('animate', `/jobs/${encodeURIComponent(id)}/cancel`, undefined, 'POST', project);
    invalidate('runtime');
  },
};
