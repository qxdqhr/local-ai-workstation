import { mutate, request } from './request';

export interface RemixArchiveStatus {
  name: string;
  path: string;
  present: boolean;
  sizeBytes: number | null;
}

export interface RemixProjectEntry {
  name: string;
  relPath: string;
  absPath: string;
  mtime: string;
  sizeBytes: number;
}

export interface RemixGuideView {
  sourceDoc: string;
  bpm: number;
  timeSignature: string;
  key: string;
  pentatonicNotes: string[];
  melodyRules: { from: string; action: string }[];
  chordRules: { title: string; body: string }[];
  acceptance: string;
}

export interface RemixStatusView {
  reaper: { installed: boolean; path: string };
  kongAudio: { installed: boolean; path: string; executables: string[] };
  archives: RemixArchiveStatus[];
  projects: RemixProjectEntry[];
  guide: RemixGuideView;
}

export const remixClient = {
  status: (signal?: AbortSignal) => request<{ ok: boolean; data: RemixStatusView }>('/remix', { signal }).then((b) => b.data),
  open: (relPath: string) =>
    mutate<{ ok: boolean; path: string; data: RemixStatusView }>('remix', '/remix/open', { path: relPath }, 'POST'),
};