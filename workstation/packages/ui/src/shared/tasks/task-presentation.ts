import type { JobRow } from '../../hub/runtime';
import type { Job } from '../../comic/comic-contracts';
import type { DubJob } from '@ws/core/dub/types';
import { api } from '../../api';
import { comicClient } from '../api/domain-clients';
export type TaskDomain = 'single' | 'comic' | 'dub' | 'animate' | 'cloud';
export type TaskStatus = 'queued' | 'running' | 'cancelling' | 'succeeded' | 'failed' | 'cancelled' | 'unknown';
export interface TaskPresentation {
  id: string; domain: TaskDomain; title: string; status: TaskStatus; rawStatus: string;
  phase?: string; progress?: { done: number; total: number }; error?: string;
  href?: string; cancel?: () => Promise<unknown>; artifacts: { label: string; url: string }[];
}
export function taskStatus(raw: string): TaskStatus {
  return ['queued','running','cancelling','succeeded','failed','cancelled'].includes(raw) ? raw as TaskStatus : 'unknown';
}
export function presentJob(job: JobRow): TaskPresentation {
  const domain = job.type === 'animate' ? 'animate' : 'single';
  const files = [...new Set([...(job.output?.files ?? []), ...(job.output?.file ? [job.output.file] : [])])];
  return { id: job.id, domain, title: job.type, status: taskStatus(job.status), rawStatus: job.status,
    href: domain === "single" ? "/jobs" : typeof job.input?.project === 'string' ? `/animate/${encodeURIComponent(job.input.project)}` : "/animate", error: job.error, artifacts: files.map((file) => ({ label: file, url: api(`/media?job=${encodeURIComponent(job.id)}&kind=output&name=${encodeURIComponent(file)}`) })) };
}
export function presentComic(job: Job): TaskPresentation {
  const [project, run] = job.project.split(' / ');
  const href = `/comic/${encodeURIComponent(project)}${run ? '?run=' + encodeURIComponent(run) : ''}`;
  return { id: job.id, domain: 'comic', title: `${job.project}: ${job.action}`, status: taskStatus(job.status), rawStatus: job.status,
    phase: job.events.at(-1)?.phase, progress: job.progress, error: job.error,
    href, cancel: job.status === 'running' ? () => comicClient.cancel(job.id) : undefined, artifacts: [] };
}
export function presentDub(job: DubJob): TaskPresentation {
  return { id: job.id, domain: 'dub', title: `${job.project}: ${job.kind}`, status: taskStatus(job.status), rawStatus: job.status,
    phase: job.logs.at(-1), error: job.error, href: `/dub/${encodeURIComponent(job.project)}`, artifacts: [] };
}
export interface CloudTask { id: string; status: string; phase: string; error: string | null; videoUrl: string | null }
export function presentCloud(job: CloudTask): TaskPresentation {
  return { id: job.id, domain: 'cloud', title: 'Cloud generation', status: taskStatus(job.status), rawStatus: job.status,
    phase: job.phase, error: job.error ?? undefined, href: '/cloud', artifacts: job.videoUrl ? [{ label: 'Video', url: api(job.videoUrl) }] : [] };
}
