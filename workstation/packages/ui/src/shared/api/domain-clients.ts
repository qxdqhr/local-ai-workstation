import type { ComicSpec } from '@ws/core/comic';
import type { ComicScript } from '@ws/core/script/logic';
import type { DubProjectView } from '@ws/core/dub/types';
import type { AnimateProjectView } from '../../animate/animate-project';
import type { Detail, Job, DriftReport } from '../../comic/comic-contracts';
import { mutate, request } from './request';
const namePath = (domain: string, name: string) => `/${domain}/${encodeURIComponent(name)}`;
const runQuery = (run: string | null) => run ? `?run=${encodeURIComponent(run)}` : '';
export interface ScriptOptions { characters: { tag: string; text: string }[]; styles: string[]; negatives: string[] }
export interface ComicHome { projects: { name: string; title: string; panelCount: number; pageCount: number; generated: number }[] }
export const comicClient = {
  list: (signal?: AbortSignal) => request<ComicHome>('/comic', { signal }),
  detail: (name: string, run: string | null, signal?: AbortSignal) => request<Detail>(`${namePath('comic', name)}/detail${runQuery(run)}`, { signal }),
  save: (name: string, run: string | null, spec: ComicSpec) => mutate<{ ok: boolean }>('comic', namePath('comic', name) + runQuery(run), { spec }, 'PUT', name),
  generate: (name: string, run: string | null, action: string, extra: Record<string, unknown>) => mutate<{ job?: Job; validation?: Detail['validation']; drift?: DriftReport }>('comic', '/comic/jobs', { project: name, run, action, ...extra }, 'POST', name),
  cancel: (id: string) => mutate<void>('comic', `/comic/jobs/${encodeURIComponent(id)}`, undefined, 'DELETE'),
};
export const scriptClient = {
  detail: (name: string, signal?: AbortSignal) => request<{ script: ComicScript; handedOff: boolean }>(namePath('script', name), { signal }),
  list: (signal?: AbortSignal) => request<{ options: ScriptOptions; scripts?: { name: string; title: string }[] }>('/script', { signal }),
};
export const dubClient = { detail: (name: string, signal?: AbortSignal) => request<DubProjectView>(namePath('dub', name), { signal }) };
export const animateClient = { detail: (name: string, run: string | null, signal?: AbortSignal) => request<AnimateProjectView>(`${namePath('comic', name)}/animate${runQuery(run)}`, { signal }) };
