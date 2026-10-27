import { request } from './request';

export interface ComicCard {
  name: string; title: string; characterTag: string; styleTag: string;
  panelCount: number; generated: number; pageCount: number; composed: number; updatedAt: string;
}
export interface ScriptCard {
  name: string; title: string; label: string; pageCount: number; panelCount: number;
  handedOff: boolean; updatedAt: string;
}
export const projectListsClient = {
  comic: async (signal: AbortSignal) => (await request<{ projects?: ComicCard[] }>('/comic', { signal })).projects ?? [],
  script: async (signal: AbortSignal) => (await request<{ scripts?: ScriptCard[] }>('/script', { signal })).scripts ?? [],
};
