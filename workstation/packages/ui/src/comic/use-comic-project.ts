import { useCallback, useRef, useState } from 'react';
import { api } from '../api';
import type { Detail, Job } from './comic-contracts';
export function useComicProject(project: string, runQuery: string) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const jobRef = useRef(job); jobRef.current = job;
  const loadDetail = useCallback(async () => {
    const res = await fetch(api(`/comic/${encodeURIComponent(project)}/detail${runQuery}`), {
      cache: "no-store",
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "读取项目失败");
    const next = data as Detail;
    setDetail(next);
    // 本地正有一个在跑的作业时，别用 detail 里的旧快照盖掉它 —— 进度归 SSE 管
    if (jobRef.current?.status !== "running") setJob(next.runningJob ?? null);
    return next;
  }, [project, runQuery]);
  return { detail, setDetail, job, setJob, loadDetail };
}
