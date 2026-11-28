import type { Speaker, WeightChoice } from '@ws/core/dub/types';
import { mutate, request } from './request';

export interface DubHome {
  summary: { speakerCount: number; weightCount: number; refMissing: string[] };
  speakers: Record<string, Speaker>;
  weights: { gpt: WeightChoice[]; sovits: WeightChoice[] };
  projects: { name: string; title: string; panelCount: number; pageCount: number; generated: number }[];
}
interface SpeakerResult { speakers: Record<string, Speaker> }
export const dubLibraryClient = {
  list: (signal?: AbortSignal) => request<DubHome>('/dub', { signal }),
  register: (speaker: { id: string; name: string; gpt: string; sovits: string }) =>
    mutate<SpeakerResult>('dub', '/dub', speaker, 'POST'),
  remove: (id: string) => mutate<SpeakerResult>('dub', '/dub', { id }, 'DELETE'),
};
