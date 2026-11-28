import type { AnimateConfig, AnimateProjectView } from '../../animate/animate-project';
import { invalidate, mutate, request } from './request';
const runQuery = (run: string | null) => (run ? `?run=${encodeURIComponent(run)}` : '');
export interface AnimateJob {
  id: string; status: string; error?: string;
  output?: { files?: string[]; dir?: string; projectDir?: string; seconds?: number };
}
export const animateActionsClient = {
  /* 组必须写进 URL：写丢 run 会把参数存进基准的 animate.json，改的却不是眼前这一组 */
  save: (name: string, run: string | null, config: AnimateConfig) =>
    mutate<{ config?: AnimateConfig }>('animate', `/comic/${encodeURIComponent(name)}/animate?run=${encodeURIComponent(run ?? '')}`, config, 'PUT', name),
  submit: (body: Record<string, unknown>) => mutate<{ job?: AnimateJob }>('animate', '/jobs', body, 'POST', String(body.project)),
  job: (id: string, signal: AbortSignal) => request<{ job?: AnimateJob; log?: string }>(`/jobs/${encodeURIComponent(id)}`, { signal }),
  detail: (name: string, run: string | null, signal?: AbortSignal) => request<AnimateProjectView>(`/comic/${encodeURIComponent(name)}/animate${runQuery(run)}`, { signal }),
  reveal: (id: string) => request<{ dir?: string }>(`/jobs/${encodeURIComponent(id)}/reveal`, { method: 'POST' }),
  async cancel(id: string, project: string) {
    await mutate('animate', `/jobs/${encodeURIComponent(id)}/cancel`, undefined, 'POST', project);
    invalidate('runtime');
  },
};
