import { invalidate, mutate, request } from './request';
export interface BgmConfig {
  mode: 'none' | 'file'; file: string; volume: number; loop: boolean; fadeIn: number; fadeOut: number; duck: boolean;
}
export const EMPTY_BGM: BgmConfig = { mode: 'none', file: '', volume: 0.25, loop: true, fadeIn: 1, fadeOut: 2, duck: true };
export interface BgmFile { name: string; bytes: number }
export const bgmClient = {
  list: (project: string, signal: AbortSignal) => request<{ files?: BgmFile[] }>(`/bgm?project=${encodeURIComponent(project)}`, { signal }),
  config: (project: string, signal: AbortSignal) => request<{ bgm?: BgmConfig | null }>(`/dub/${encodeURIComponent(project)}/bgm`, { signal }),
  save: (project: string, bgm: BgmConfig) => mutate('dub', `/dub/${encodeURIComponent(project)}/bgm`, { bgm: bgm.mode === 'none' ? null : bgm }, 'POST', project),
  async upload(project: string, file: File) {
    const result = await request<{ ok?: boolean; error?: string; files?: BgmFile[] }>(`/bgm/upload?project=${encodeURIComponent(project)}&name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file });
    if (result.ok === false) throw new Error(result.error || 'Upload failed');
    invalidate('dub', project); invalidate('animate', project);
    return result;
  },
  reveal: (project: string) => request(`/bgm/reveal?project=${encodeURIComponent(project)}`, { method: 'POST' }),
  /** 按主题自动挑一首（与一键流程同一套挑法），挑完复制进项目 */
  async autoPick(project: string) {
    const result = await request<{ ok?: boolean; file?: string; files?: BgmFile[]; error?: string }>(
      `/bgm/auto?project=${encodeURIComponent(project)}`,
      { method: 'POST' },
    );
    if (result.ok === false) throw new Error(result.error || '没有挑到曲子');
    invalidate('animate', project);
    return result;
  },
};
export function isBgm(value: unknown): value is BgmConfig {
  if (!value || typeof value !== 'object') return false;
  const v = value as BgmConfig;
  return (v.mode === 'none' || v.mode === 'file') && typeof v.file === 'string' && typeof v.loop === 'boolean' && typeof v.duck === 'boolean'
    && [v.volume, v.fadeIn, v.fadeOut].every(n => typeof n === 'number' && Number.isFinite(n));
}
