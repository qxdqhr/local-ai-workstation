import type { DubJob, DubMode, DubProjectView } from '@ws/core/dub/types';
import { mutate, request } from './request';
const projectPath = (name: string) => `/dub/${encodeURIComponent(name)}`;
export const dubActionsClient = {
  bind: (name: string, panel: string, index: number, speaker: string, tone: string) => mutate<DubProjectView>('dub', projectPath(name), { panel, index, speaker, tone }, 'POST', name),
  preview: (name: string, panel: string, index: number) => mutate<{ job?: DubJob }>('dub', projectPath(name) + '/preview', { panel, index }, 'POST', name),
  export: (name: string, mode: DubMode) => mutate<{ job?: DubJob }>('dub', projectPath(name) + '/export', { mode }, 'POST', name),
  job: (id: string, signal: AbortSignal) => request<{ job?: DubJob }>(`/dub/jobs/${encodeURIComponent(id)}`, { signal }),
  detail: (name: string, signal: AbortSignal) => request<DubProjectView>(projectPath(name), { signal }),
  services: () => request<{ jobs?: { type?: string; status?: string }[] }>('/services'),
  stopService: (id: string) => mutate('runtime', '/services', { id, action: 'stop' }, 'POST'),
};
