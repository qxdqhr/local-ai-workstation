import { useSectionActive } from '../app/section-active';
import { useEffect, type Dispatch, type SetStateAction } from 'react';
import { api } from '../api';
import type { Job } from './comic-contracts';
export function useComicSubscription(job: Job | null, setJob: Dispatch<SetStateAction<Job | null>>, loadDetail: () => Promise<unknown>) {
  const active = useSectionActive();
  const jobId = job?.id;
  const jobStatus = job?.status;
  useEffect(() => {
    if (!active || !jobId || (jobStatus !== "running" && jobStatus !== "cancelling")) return;
    let stop = false;
    const source = new EventSource(api(`/comic/jobs/${jobId}/stream`));
    source.addEventListener("job", (event) => {
      const next = JSON.parse((event as MessageEvent).data) as Job;
      if (!stop) setJob(next);
    });
    source.addEventListener("end", () => {
      source.close();
      if (!stop) void loadDetail().catch(() => {});
    });
    source.onerror = () => {
      source.close();
      if (stop) return;
      void (async () => {
        const res = await fetch(api(`/comic/jobs/${jobId}`), { cache: "no-store" });
        if (res.ok) setJob((await res.json()).job as Job);
      })().catch(() => {});
    };
    return () => {
      stop = true;
      source.close();
    };
  }, [active, jobId, jobStatus, loadDetail]);
}
