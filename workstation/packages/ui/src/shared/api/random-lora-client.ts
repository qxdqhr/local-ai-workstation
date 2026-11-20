import { request } from './request';

export interface RandomLoraPickMeta {
  name: string;
  kind: string;
  strength_model: number;
  strength_clip: number;
  strengthSource: 'policy' | 'hint';
  trigger: string;
}

export type RandomLoraPickLocks = Partial<Record<string, boolean>>;
export type RandomLoraPickCurrent = Partial<Record<string, RandomLoraPickMeta>>;

export interface RandomLoraPickResponse {
  loras: RandomLoraPickMeta[];
  triggers: string[];
  picks: RandomLoraPickCurrent;
  empty: boolean;
}

/** 把 trigger 追加到正向提示词末尾，已存在则不重复（与 core 逻辑一致）。 */
export function appendLoraTriggers(positive: string, triggers: string[]): string {
  let out = positive.trim();
  for (const trigger of triggers) {
    const token = trigger.trim();
    if (!token) continue;
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(?:^|[\\s,])${escaped}(?:$|[\\s,])`, 'i').test(out)) continue;
    out = out ? `${out}, ${token}` : token;
  }
  return out;
}

export const randomLoraClient = {
  pick: (body: {
    modelVersion: string;
    count?: 2 | 3;
    locks?: RandomLoraPickLocks;
    current?: RandomLoraPickCurrent;
    excludeKinds?: string[];
  }) =>
    request<RandomLoraPickResponse>('/loras/random-pick', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
};