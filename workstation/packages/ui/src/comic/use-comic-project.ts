import { comicClient } from '../shared/api/domain-clients';
import { useCallback, useRef, useState } from 'react';
import { api } from '../api';
import type { Detail, Job } from './comic-contracts';
export function useComicProject(project: string, runQuery: string) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const scope = project + runQuery;
  const scopeRef = useRef(scope); scopeRef.current = scope;
  const jobRef = useRef(job); jobRef.current = job;
  const loadDetail = useCallback(async () => {
    const next = await comicClient.detail(project, new URLSearchParams(runQuery).get('run'));
    if (scopeRef.current !== scope) throw new DOMException('Superseded project read', 'AbortError');
    setDetail(next);
    // 本地正有一个在跑的作业时，别用 detail 里的旧快照盖掉它 —— 进度归 SSE 管
    if (jobRef.current?.status !== "running" && jobRef.current?.status !== "cancelling") setJob(next.runningJob ?? null);
    return next;
  }, [project, runQuery]);
  return { detail, setDetail, job, setJob, loadDetail };
}
