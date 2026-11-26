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
  setDefaultRun: (name: string, run: string | null) => mutate<{ defaultRun: string | null }>('comic', namePath('comic', name) + '/runs', { action: 'setDefault', run }, 'POST', name),
  detail: (name: string, run: string | null, signal?: AbortSignal) => request<Detail>(`${namePath('comic', name)}/detail${runQuery(run)}`, { signal }),
  save: (name: string, run: string | null, spec: ComicSpec) => mutate<{ ok: boolean }>('comic', namePath('comic', name) + runQuery(run), { spec }, 'PUT', name),
  generate: (name: string, run: string | null, action: string, extra: Record<string, unknown>) => mutate<{ job?: Job; validation?: Detail['validation']; drift?: DriftReport }>('comic', '/comic/jobs', { project: name, run, action, ...extra }, 'POST', name),
  cancel: (id: string) => mutate<void>('comic', `/comic/jobs/${encodeURIComponent(id)}`, undefined, 'DELETE'),
  /**
   * 排版（2026-11-23）：读每页格数/版式；改完让 core 重算 cells 与每格分辨率。
   * 只写 comic.json，不动图片 —— 需要重出的格由返回值 needRegen 提示。
   */
  layout: (name: string, run: string | null, signal?: AbortSignal) =>
    request<{
      ok: boolean;
      pages: Array<{
        page: number;
        panels: string[];
        layout: string;
        options: string[];
        canvases?: Array<{ width: number; height: number } | null>;
      }>;
      layoutOptions: string[];
      /** 版式定义（界面用它画缩略图；视图层不 import core 实现） */
      layoutDefs: Array<{
        id: string;
        label: string;
        cols: number;
        rows: number;
        cells: Array<[number, number, number, number]>;
        colWeights?: number[];
        rowWeights?: number[];
        marginScale?: number;
      }>;
    }>(`/comic/layout?project=${encodeURIComponent(name)}${run ? `&run=${encodeURIComponent(run)}` : ''}`, { signal }),
  /** 按画面自动排气泡（只改 at/size） */
  autoBubbles: (
    name: string,
    run: string | null,
    payload: { only?: string[]; dryRun?: boolean },
  ) =>
    mutate<{ ok: boolean; changed: Array<{ panel: string; count: number }>; skipped: Array<{ panel: string; reason: string }> }>(
      'comic',
      '/comic/bubbles',
      { project: name, run, ...payload },
      'POST',
      name,
    ),
  applyLayout: (
    name: string,
    run: string | null,
    payload: { pages?: string[][]; counts?: number[]; layouts?: Array<string | null> },
  ) =>
    mutate<{ ok: boolean; pages: Array<{ page: number; count: number; layout: string; panels: string[] }>; needRegen: string[]; notes: string[] }>(
      'comic',
      '/comic/layout',
      { project: name, run, ...payload },
      'POST',
      name,
    ),
};
export const scriptClient = {
  detail: (name: string, signal?: AbortSignal) => request<{ script: ComicScript; handedOff: boolean }>(namePath('script', name), { signal }),
  list: (signal?: AbortSignal) => request<{ options: ScriptOptions; scripts?: { name: string; title: string }[] }>('/script', { signal }),
};
export const dubClient = { detail: (name: string, signal?: AbortSignal) => request<DubProjectView>(namePath('dub', name), { signal }) };
export const animateClient = { detail: (name: string, run: string | null, signal?: AbortSignal) => request<AnimateProjectView>(`${namePath('comic', name)}/animate${run === null ? '' : '?run=' + encodeURIComponent(run)}`, { signal }) };
