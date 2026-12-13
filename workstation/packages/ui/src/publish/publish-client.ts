import { request } from '../shared/api/request';

export type PublishVisibility = 'public' | 'private';

export interface PublishRecord {
  coverAvailable?: boolean;
  id: string;
  provider: 'bilibili';
  videoPath: string;
  projectName: string;
  title: string;
  tags: string[];
  desc: string;
  coverPath: string;
  visibility: PublishVisibility;
  status: string;
  bvid: string;
  error: string;
  attempts: number;
  dryRun?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublishSettings {
  dailyLimit: number;
  retries: number;
  defaultVisibility: PublishVisibility;
  tags: string[];
  aiDeclare: boolean;
  statusPoll: boolean;
  pollMinutes: number;
}

export interface PublishOverview {
  ok: boolean;
  records: PublishRecord[];
  biliList: unknown;
  biliListCount: number | null;
  biliError?: string;
  settings: PublishSettings;
  todayCount: number;
  dailyLimit: number;
}

export function fetchPublishOverview() {
  return request<PublishOverview>('/publish');
}

export function draftPublish(videoPath: string, visibility?: PublishVisibility) {
  return request<{ ok: boolean; record: PublishRecord; meta: Record<string, unknown> }>('/publish/draft', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ videoPath, visibility }),
  });
}

export function patchPublishRecord(id: string, patch: Record<string, unknown>) {
  return request<{ ok: boolean; record: PublishRecord }>(`/publish/${id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(patch),
  });
}

export function uploadPublishRecord(id: string, opts: { confirm: true; dryRun?: boolean }) {
  return request<Record<string, unknown>>('/publish/upload', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id, ...opts }),
  });
}

export function retryPublishRecord(id: string) {
  return request<Record<string, unknown>>('/publish/retry', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id, confirm: true }),
  });
}

export function fetchPublishSettings() {
  return request<{ ok: boolean; settings: PublishSettings; todayCount: number }>('/publish/settings');
}

export function savePublishSettings(patch: Partial<PublishSettings>) {
  return request<{ ok: boolean; settings: PublishSettings }>('/publish/settings', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(patch),
  });
}