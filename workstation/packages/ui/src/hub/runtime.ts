import { createContext, useContext } from 'react';
/**
 * 工作站运行态：服务清单、服务操作、最近作业。
 *
 * 概览页把「服务」并进了流程图，但启动 / 停止 / 打开仍然是同一个后端接口。
 * 状态只在这里持有一份，流程图里的服务节点和下方作业区看到的永远是同一个快照。
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api';

export interface ServiceView {
  id: string;
  label: string;
  port: number;
  url: string | null;
  gpu: boolean;
  listening: boolean;
  ready: boolean;
  owned: boolean;
  pinned: boolean;
}

export interface GpuBlocker {
  serviceId: string;
  label: string;
  kind: 'pinned' | 'external';
  message: string;
}

export type ServiceAction = 'start' | 'stop' | 'open';

export interface ServicesPayload {
  ok: boolean;
  root: string;
  services: ServiceView[];
}

export interface JobRow {
  input?: Record<string, unknown>;
  id: string;
  type: string;
  status: string;
  createdAt: string;
  error?: string;
  output?: { files?: string[]; file?: string; seed?: number; width?: number; height?: number };
}

export interface JobsPayload {
  ok: boolean;
  total: number;
  failedCount?: number;
  jobs: JobRow[];
  next?: { createdAt: string; id: string } | null;
}

type RecentJobs = JobsPayload & { loadedOlder?: boolean };

export interface PendingAction {
  id: string;
  action: ServiceAction;
}

export interface JobLog {
  id: string;
  text: string;
}

export function useWorkstationRuntime() {
  const [services, setServices] = useState<ServicesPayload | null>(null);
  const [jobs, setJobs] = useState<RecentJobs | null>(null);
  const [error, setError] = useState('');
  const [blocker, setBlocker] = useState<GpuBlocker | null>(null);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [log, setLog] = useState<JobLog | null>(null);
  const [busy, setBusy] = useState(true);
  const [loadingOlderJobs, setLoadingOlderJobs] = useState(false);
  const [olderJobsError, setOlderJobsError] = useState('');
  const pageRequest = useRef<AbortController | null>(null);
  const removedJobs = useRef(new Set<string>());

  const load = useCallback(async (showBusy = true) => {
    if (showBusy) setBusy(true);
    setError('');
    try {
      const [servicesRes, jobsRes] = await Promise.all([
        fetch(api('/services'), { cache: 'no-store' }),
        fetch(api('/jobs?limit=50'), { cache: 'no-store' }),
      ]);
      if (!servicesRes.ok) throw new Error(`services → HTTP ${servicesRes.status}`);
      if (!jobsRes.ok) throw new Error(`jobs → HTTP ${jobsRes.status}`);
      setServices((await servicesRes.json()) as ServicesPayload);
      const page = (await jobsRes.json()) as JobsPayload;
      setJobs(current => {
        const fresh = page.jobs.filter(job => !removedJobs.current.has(job.id));
        if (!current?.loadedOlder) return { ...page, jobs: fresh };
        const freshIds = new Set(fresh.map(job => job.id));
        return {
          ...page,
          loadedOlder: true,
          next: current.next,
          jobs: [...fresh, ...current.jobs.filter(job => !freshIds.has(job.id) && !removedJobs.current.has(job.id))],
        };
      });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      if (showBusy) setBusy(false);
    }
  }, []);
  const poll = useCallback(() => load(false), [load]);

  const loadOlderJobs = useCallback(async () => {
    const cursor = jobs?.next;
    if (busy || !cursor || pageRequest.current) return;
    const request = new AbortController();
    pageRequest.current = request;
    setLoadingOlderJobs(true);
    setOlderJobsError('');
    try {
      const query = new URLSearchParams({ limit: '50', before: cursor.createdAt, beforeId: cursor.id });
      const response = await fetch(api('/jobs?' + query), { cache: 'no-store', signal: request.signal });
      if (!response.ok) throw new Error(`读取更早的作业失败（HTTP ${response.status}）`);
      const page = await response.json() as JobsPayload;
      if (request.signal.aborted) return;
      setJobs(current => {
        if (current?.next?.id !== cursor.id) return current;
        const ids = new Set(current.jobs.map(job => job.id));
        return { ...page, loadedOlder: true, jobs: [...current.jobs, ...page.jobs.filter(job => !ids.has(job.id) && !removedJobs.current.has(job.id))] };
      });
    } catch (problem) {
      if (!request.signal.aborted) setOlderJobsError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      pageRequest.current = null;
      setLoadingOlderJobs(false);
    }
  }, [busy, jobs?.next]);

  const removeRecentJobs = useCallback((ids: string[], failedCount?: number) => {
    const removed = new Set(ids);
    ids.forEach(id => removedJobs.current.add(id));
    setJobs(current => current ? { ...current, total: Math.max(0, current.total - removed.size),
      failedCount: failedCount ?? Math.max(0, (current.failedCount ?? 0) - current.jobs.filter(job => job.status === 'failed' && removed.has(job.id)).length),
      jobs: current.jobs.filter(job => !removed.has(job.id)) } : null);
    setLog(current => current && removed.has(current.id) ? null : current);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const act = useCallback(
    async (id: string, action: ServiceAction) => {
      setPending({ id, action });
      setError('');
      setBlocker(null);
      try {
        const response = await fetch(api(`/services/${encodeURIComponent(id)}/${action}`), { method: 'POST' });
        const data = (await response.json()) as {
          ok?: boolean;
          error?: string;
          code?: string;
          url?: string;
          blocker?: GpuBlocker;
          services?: ServiceView[];
        };
        if (!response.ok || data.ok === false) {
          setError(data.error || `HTTP ${response.status}`);
          if (data.code === 'gpu_busy' && data.blocker) setBlocker(data.blocker);
          return data.error || `HTTP ${response.status}`;
        }
        if (action === 'open' && data.url) window.open(data.url, '_blank', 'noopener');
        if (Array.isArray(data.services)) {
          setServices((current) => (current ? { ...current, services: data.services! } : current));
        } else {
          await load();
        }
      } catch (problem) {
        const message = problem instanceof Error ? problem.message : String(problem);
        setError(message);
        return message;
      } finally {
        setPending(null);
      }
    },
    [load],
  );

  const openLog = useCallback(async (id: string) => {
    setError('');
    try {
      const response = await fetch(api(`/jobs/${encodeURIComponent(id)}`), { cache: 'no-store' });
      const data = (await response.json()) as { error?: string; log?: string };
      if (!response.ok) {
        setError(data.error || `HTTP ${response.status}`);
        return;
      }
      setLog({ id, text: data.log?.trim() ? data.log : '（这份作业还没有日志）' });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    }
  }, []);

  const running = services?.services.filter((item) => item.listening).length ?? 0;

  return {
    services: services?.services ?? null,
    root: services?.root ?? null,
    jobs,
    error,
    blocker,
    pending,
    log,
    busy,
    running,
    load,
    poll,
    loadOlderJobs,
    loadingOlderJobs,
    olderJobsError,
    removeRecentJobs,
    act,
    openLog,
  };
}

export type WorkstationRuntime = ReturnType<typeof useWorkstationRuntime>;

export const WorkstationRuntimeContext = createContext<WorkstationRuntime | null>(null);
export function useSharedWorkstationRuntime() {
  const runtime = useContext(WorkstationRuntimeContext);
  if (!runtime) throw new Error('工作站运行状态未初始化');
  return runtime;
}
