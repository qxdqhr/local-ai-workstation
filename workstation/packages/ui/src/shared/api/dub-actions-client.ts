import type { DubJob, DubMode, DubProjectView } from '@ws/core/dub/types';
import { mutate, request } from './request';
const runQuery = (run?: string | null) => run === undefined ? "" : "?run=" + encodeURIComponent(run ?? "");
const projectPath = (name: string) => `/dub/${encodeURIComponent(name)}`;
export const dubActionsClient = {
  bind: (name: string, panel: string, index: number, speaker: string, tone: string, run?: string | null) => mutate<DubProjectView>('dub', projectPath(name) + runQuery(run), { panel, index, speaker, tone }, 'POST', name),
  preview: (name: string, panel: string, index: number, run?: string | null) => mutate<{ job?: DubJob }>('dub', projectPath(name) + '/preview' + runQuery(run), { panel, index }, 'POST', name),
  export: (name: string, mode: DubMode, run?: string | null) => mutate<{ job?: DubJob }>('dub', projectPath(name) + '/export' + runQuery(run), { mode }, 'POST', name),
  job: (id: string, signal: AbortSignal) => request<{ job?: DubJob }>(`/dub/jobs/${encodeURIComponent(id)}`, { signal }),
  detail: (name: string, signal: AbortSignal, run?: string | null) => request<DubProjectView>(projectPath(name) + runQuery(run), { signal }),
  services: () => request<{ jobs?: { type?: string; status?: string }[] }>('/services'),
  stopService: (id: string) => mutate('runtime', '/services', { id, action: 'stop' }, 'POST'),
};
