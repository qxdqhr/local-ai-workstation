import { Progress } from '../ui/page-frame';
﻿import { useEffect, useState, useSyncExternalStore } from 'react';
import type { JobsPayload } from '../../hub/runtime';
import type { TaskPresentation, CloudTask } from './task-presentation';
import type { Job } from '../../comic/comic-contracts';
import { presentJob, presentComic, presentCloud } from './task-presentation';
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
export function TaskCenter({ jobs }: { jobs: JobsPayload | null }) {
  const [open, setOpen] = useState(false);
  const [remote, setRemote] = useState<TaskPresentation[]>([]);
  const [unavailable, setUnavailable] = useState('');
  const [actionError, setActionError] = useState('');
  const local = useSyncExternalStore((fn) => { listeners.add(fn); return () => { listeners.delete(fn); }; }, () => snapshot, () => snapshot);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const pull = async () => {
      const results = await Promise.allSettled([
        request<{ jobs: Job[] }>('/comic/jobs', { signal: controller.signal }),
        request<{ jobs: (CloudTask | null)[] }>('/cloud/jobs', { signal: controller.signal }),
      ]);
      if (controller.signal.aborted) return;
      const tasks: TaskPresentation[] = [];
      if (results[0].status === 'fulfilled') tasks.push(...results[0].value.jobs.map(presentComic));
      if (results[1].status === 'fulfilled') tasks.push(...results[1].value.jobs.filter((j): j is CloudTask => Boolean(j)).map(presentCloud));
      setRemote(tasks); setUnavailable(results.some((r) => r.status === 'rejected') ? 'Some task sources are unavailable.' : '');
      timer = setTimeout(pull, 3000);
    };
    void pull();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [open]);
  const all = [...new Map([...local, ...remote, ...(jobs?.jobs ?? []).map(presentJob)].map((task) => [`${task.domain}:${task.id}`, task])).values()];
  return <div className="border-b border-ws-border px-4 py-1 text-[12px]">
    <Button aria-expanded={open} onClick={() => setOpen(!open)}>{'\u4efb\u52a1'} ({all.length})</Button>
    {open ? <div className="max-h-64 overflow-auto py-2">
      <p className="text-ws-dim">{'\u4efb\u52a1\u5c55\u793a\u4e0d\u6539\u53d8\u5404\u9886\u57df\u7684\u961f\u5217\u4e0e\u8c03\u5ea6\u3002'}</p>
      {unavailable ? <p role="status">{unavailable}</p> : null}
      {actionError ? <p role="alert" className="text-ws-bad">{actionError}</p> : null}
      {all.length ? all.map((task) => <div key={`${task.domain}:${task.id}`} className="flex flex-wrap items-center gap-2 border-b border-ws-border py-2">
        <span>{task.domain}</span><strong>{task.title}</strong><span>{task.status === 'unknown' ? task.rawStatus : task.status}</span>
        {task.phase ? <span>{task.phase}</span> : null}
        {task.progress && task.progress.total > 0 ? <Progress done={task.progress.done} total={task.progress.total} label={task.title} /> : null}
        {task.error ? <span className="text-ws-bad">{task.error}</span> : null}
        {task.href ? <Link href={task.href}>{'\u6253\u5f00'}</Link> : null}
        {task.cancel ? <Button onClick={() => { setActionError(''); void task.cancel!().catch((e) => setActionError(String(e))); }}>{'\u53d6\u6d88'}</Button> : null}
        {task.artifacts.map((file) => <a key={file.url} href={file.url} target="_blank" rel="noreferrer">{file.label}</a>)}
      </div>) : <p>{'\u6682\u65e0\u4efb\u52a1'}</p>}
    </div> : null}
  </div>;
}
