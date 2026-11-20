import { api } from '../api';
import type { LibraryView, PromptCommand, PromptContent, PromptEntry, PromptLibrary } from '@ws/core/prompts/types';

export interface ImportPreview {
  sourceEtag: string; total: number; conflicts: number; personaNeedsConfirmation: boolean;
  candidates: { key: string; content: PromptContent; conflict?: string; duplicates: string[] }[];
}
export interface Backup { name: string; revision: number; at: string }
export interface RollbackPreview { target: PromptLibrary; added: string[]; removed: string[]; changed: string[]; copiesBefore: number; copiesAfter: number }
export class PromptsApiError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}
async function request<T>(suffix = '', body?: unknown): Promise<T> {
  const response = await fetch(api(`/prompts${suffix}`), body === undefined ? undefined : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new PromptsApiError(data.error || '提示词请求失败', response.status);
  return data;
}
export interface RandomPickResponse {
  positive: string;
  picks: Partial<Record<'character' | 'plot' | 'work', { id: string; revision: number; name: string }>>;
  segments: Partial<Record<'character' | 'plot' | 'work', string>>;
  empty: boolean;
  skippedCjk?: number;
}

export const promptsClient = {
  list: (query = '') => request<LibraryView & { entries: PromptEntry[] }>(query),
  randomPick: (body: { locks?: Record<string, boolean>; current?: RandomPickResponse['picks']; maxLength?: number } = {}) =>
    request<RandomPickResponse>('/random-pick', body),
  change: (view: LibraryView, command: PromptCommand) => request<LibraryView>('', { expected: { revision: view.library.revision, etag: view.etag }, command }),
  check: (content: PromptContent, id?: string) => request<{ duplicates: string[]; warnings: string[] }>('/check', { content, id }),
  backups: () => request<{ backups: Backup[] }>('/backups'),
  previewBackup: (name: string) => request<RollbackPreview>(`/backup-preview?name=${encodeURIComponent(name)}`),
  previewImport: (persona: boolean) => request<ImportPreview>(`/import-preview?persona=${persona}`),
};
