import { Progress } from '../ui/page-frame';
import { ListTodo } from 'lucide-react';
﻿import { useEffect, useState, useSyncExternalStore } from 'react';
import type { JobsPayload } from '../../hub/runtime';
import type { TaskPresentation, CloudTask } from './task-presentation';
import type { Job } from '../../comic/comic-contracts';
import type { DubJob } from '@ws/core/dub/types';
import { presentJob, presentComic, presentCloud, presentDub } from './task-presentation';
import { request } from '../api/request';
import { Button } from '../../primitives';
import { Link } from '../../shell';
const published = new Map<string, TaskPresentation>();
let snapshot: TaskPresentation[] = [];
const listeners = new Set<() => void>();
export function usePresentedTask(task: TaskPresentation | null) {
  const serialized = JSON.stringify(task);
  useEffect(() => {
    if (!task) return;
    published.set(`${task.domain}:${task.id}`, task);
    snapshot = [...published.values()].slice(-100);
    for (const listener of listeners) listener();
  }, [serialized]);
}
export function TaskCenter({ jobs, onPoll, sidebar = false, collapsed = false }: { jobs: JobsPayload | null; onPoll?: () => Promise<void>; sidebar?: boolean; collapsed?: boolean }) {
  const [open, setOpen] = useState(false);
  const [remote, setRemote] = useState<TaskPresentation[]>([]);
  const [unavailable, setUnavailable] = useState('');
  const local = useSyncExternalStore((fn) => { listeners.add(fn); return () => { listeners.delete(fn); }; }, () => snapshot, () => snapshot);
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const pull = async () => {
      const results = await Promise.allSettled([
        request<{ jobs: Job[] }>('/comic/jobs', { signal: controller.signal }),
        request<{ jobs: (CloudTask | null)[] }>('/cloud/jobs', { signal: controller.signal }),
        request<JobsPayload>('/jobs?limit=100', { signal: controller.signal }),
      ]);
      if (controller.signal.aborted) return;
      const tasks: TaskPresentation[] = [];
      if (results[0].status === 'fulfilled') tasks.push(...results[0].value.jobs.map(presentComic));
      if (results[1].status === 'fulfilled') tasks.push(...results[1].value.jobs.filter((j): j is CloudTask => Boolean(j)).map(presentCloud));
      if (results[2].status === 'fulfilled') tasks.push(...results[2].value.jobs.map(presentJob));
      // Project observers pause in hidden sections. Keep known dubbing jobs fresh here.
      const dubResults = await Promise.allSettled([...published.values()]
        .filter(task => task.domain === 'dub' && ['queued','running','cancelling','unknown'].includes(task.status))
        .map(async task => {
          const body = await request<{ job?: DubJob }>(`/dub/jobs/${encodeURIComponent(task.id)}`, { signal: controller.signal });
          if (!body.job) throw new Error('配音任务状态不可读');
          return presentDub(body.job);
        }));
      if (controller.signal.aborted) return;
      for (const result of dubResults) if (result.status === 'fulfilled') {
        const task = result.value;
        published.set(`${task.domain}:${task.id}`, task);
        tasks.push(task);
      }
      if (dubResults.some(result => result.status === 'fulfilled')) {
        snapshot = [...published.values()].slice(-100);
        for (const listener of listeners) listener();
      }
      // Preserve last known remote values when one source fails; mark the read as incomplete.
      setRemote(previous => [...new Map([...previous, ...tasks].map(task => [`${task.domain}:${task.id}`, task])).values()]);
      setUnavailable([...results, ...dubResults].some((r) => r.status === 'rejected') ? '部分任务来源读取失败，正在自动重试；请回原页面检查。' : '');
      timer = setTimeout(() => { void onPoll?.(); void pull(); }, 3000);
    };
    void pull();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [onPoll]);
  const all = [...new Map([...(jobs?.jobs ?? []).map(presentJob), ...remote, ...local].map((task) => [`${task.domain}:${task.id}`, task])).values()];
  const visible = all.filter(t => ['queued','running','cancelling','unknown'].includes(t.status));
  const running = visible.filter(t => t.status !== 'unknown').length;
  const unknown = visible.length - running;
  const domains = {single:'单次生成',comic:'漫画',dub:'配音',animate:'动画',cloud:'云端'};
  const label = `运行中 ${running}${unknown ? ` · 待核实 ${unknown}` : ''}`;
  return <div className={sidebar ? 'relative flex-none border-t border-ws-border p-2 text-xs' : 'border-b border-ws-border px-4 py-1 text-xs'} onKeyDown={event => { if (event.key === 'Escape') setOpen(false); }}>
    {sidebar ? <button type="button" aria-label={label} title={label} aria-expanded={open} onClick={() => setOpen(!open)} className={`flex min-h-10 w-full items-center rounded text-sm hover:bg-ws-raised focus-visible:outline-2 focus-visible:outline-ws-brand ${collapsed ? 'justify-center' : 'gap-3 px-2 text-left'}`}><ListTodo size={18} className="shrink-0" aria-hidden="true" />{!collapsed ? <span>{label}</span> : null}</button> : <Button aria-expanded={open} onClick={() => setOpen(!open)}>{label}</Button>}
    {open ? <div role={sidebar ? 'region' : undefined} aria-label={sidebar ? '运行中任务' : undefined} className={sidebar ? 'absolute bottom-0 left-full z-40 ml-2 max-h-[70vh] w-[360px] overflow-auto rounded border border-ws-border bg-ws-surface p-4' : 'max-h-64 overflow-auto py-2'}>
      {unavailable ? <p role="status">{unavailable}</p> : null}
<p>全局观察：排队、运行、取消中；未知状态单列待核实。仅含服务可读任务与本次访问的项目任务，不是全量历史。操作请回原页。</p>
      {visible.length ? visible.map((task) => <div key={`${task.domain}:${task.id}`} className="flex flex-wrap items-center gap-2 border-b border-ws-border py-2">
        <span>{domains[task.domain]}</span><strong>{task.title}</strong><span>{task.status === 'unknown' ? task.rawStatus : task.status}</span>
        {task.phase ? <span>{task.phase}</span> : null}
        {task.progress && task.progress.total > 0 ? <Progress done={task.progress.done} total={task.progress.total} label={task.title} /> : null}
        {task.error ? <span className="text-ws-bad">{task.error}</span> : null}
        {task.href ? <Link href={task.href}>回到原页面</Link> : null}
      </div>) : <p>当前没有观察到进行中的任务。</p>}
    </div> : null}
  </div>;
}
