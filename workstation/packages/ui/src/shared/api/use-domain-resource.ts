import { useEffect, useRef, useState } from 'react';
import { useSectionActive } from '../../app/section-active';
import { errorMessage, isCancelled, onInvalidated, type Domain } from './request';
/** Retain the previous snapshot and editor while a hidden section is paused. */
export function useDomainResource<T>(load: (signal: AbortSignal) => Promise<T>, domain: Domain, project?: string, pollMs = 0) {
  const active = useSectionActive();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const serial = useRef(0);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!active) return;
    let controller: AbortController | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = async () => {
      clearTimeout(timer);
      setLoading(true);
      controller?.abort(); const requestController = new AbortController(); controller = requestController;
      const current = ++serial.current;
      try {
        const next = await load(requestController.signal);
        if (!requestController.signal.aborted && current === serial.current) { setData(next); setError(''); }
      } catch (problem) { if (!isCancelled(problem) && current === serial.current) setError(errorMessage(problem)); }
      finally { if (current === serial.current) setLoading(false); if (pollMs > 0 && !requestController.signal.aborted && current === serial.current) timer = setTimeout(() => void refresh(), pollMs); }
    };
    void refresh();
    const unsubscribe = onInvalidated(domain, () => void refresh(), project);
    return () => { ++serial.current; clearTimeout(timer); controller?.abort(); unsubscribe(); };
  }, [active, load, domain, project, pollMs, revision]);
  return { data, error, loading, refresh: () => setRevision(value => value + 1) };
}
