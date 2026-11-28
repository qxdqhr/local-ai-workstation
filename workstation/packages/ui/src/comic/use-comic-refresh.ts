import { useEffect, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import type { ComicSpec } from '@ws/core/comic';
import type { Detail, Job } from './comic-contracts';
import { useSectionActive } from '../app/section-active';
import { isCancelled, onInvalidated } from '../shared/api/request';
export function useComicRefresh({ project, loadDetail, jobStatus, dirtyRef, savingRef, setDraft, onConflict }: {
  project: string; loadDetail: () => Promise<Detail>; jobStatus: Job['status'] | undefined;
  dirtyRef: MutableRefObject<boolean>; savingRef: MutableRefObject<boolean>;
  setDraft: Dispatch<SetStateAction<ComicSpec | null>>; onConflict: () => void;
}) {
  const active = useSectionActive();
  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let inFlight = false;
    const interval = jobStatus === "running" || jobStatus === "cancelling" ? 15000 : 5000;
    let timer: ReturnType<typeof setTimeout>;
    const pull = async () => {
      if (inFlight || stopped) return;
      inFlight = true;
      const clean = !dirtyRef.current && !savingRef.current;
      try {
        const next = await loadDetail();
        if (!stopped && clean && !dirtyRef.current && !savingRef.current) {
          setDraft((prev) => JSON.stringify(prev) === JSON.stringify(next.spec) ? prev : structuredClone(next.spec));
        }
      } catch (error) { if (!isCancelled(error)) { /* retry on the next tick */ } }
      finally { inFlight = false; if (!stopped) timer = setTimeout(pull, interval); }
    };
    const unsubscribe = onInvalidated('comic', () => {
      if (dirtyRef.current) onConflict();
      else { clearTimeout(timer); void pull(); }
    }, project);
    const offModels = onInvalidated('models', () => { clearTimeout(timer); void pull(); });
    timer = setTimeout(pull, interval);
    return () => { stopped = true; clearTimeout(timer); unsubscribe(); offModels(); };
  }, [active, project, loadDetail, jobStatus, dirtyRef, savingRef, setDraft]);
}
