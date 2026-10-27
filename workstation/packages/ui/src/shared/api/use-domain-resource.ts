import { useEffect, useRef, useState } from 'react';
import { useSectionActive } from '../../app/section-active';
import { errorMessage, isCancelled, onInvalidated, type Domain } from './request';
/** Retain the previous snapshot and editor while a hidden section is paused. */
export function useDomainResource<T>(load: (signal: AbortSignal) => Promise<T>, domain: Domain, project?: string) {
  const active = useSectionActive();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const serial = useRef(0);
  useEffect(() => {
    if (!active) return;
    let controller: AbortController | null = null;
    const refresh = async () => {
      controller?.abort(); controller = new AbortController();
      const current = ++serial.current;
      try {
        const next = await load(controller.signal);
        if (!controller.signal.aborted && current === serial.current) { setData(next); setError(''); }
      } catch (problem) { if (!isCancelled(problem) && current === serial.current) setError(errorMessage(problem)); }
    };
    void refresh();
    const unsubscribe = onInvalidated(domain, () => void refresh(), project);
    return () => { ++serial.current; controller?.abort(); unsubscribe(); };
  }, [active, load, domain, project]);
  return { data, error };
}
