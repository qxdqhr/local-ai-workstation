import { mutate, request } from './request';

export interface ComicCreationOptions { characters: string[]; styles: string[]; negatives: string[] }
interface Creation {
  characterMode?: 'cast-v1';
  loraPolicy?: 'group-only';
  action: 'create'; name: string; title: string; characterTag: string; styleTag: string;
  negativeTag: string; panelCount: number; seed: string;
}
export const comicCreationClient = {
  options: async (signal: AbortSignal) => (await request<{ options: ComicCreationOptions }>('/comic', { signal })).options,
  create: (body: Creation) => mutate<{ project: { name: string } }>('comic', '/comic', body, 'POST'),
};
