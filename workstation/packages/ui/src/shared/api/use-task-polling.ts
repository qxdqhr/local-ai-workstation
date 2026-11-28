import { useEffect, useRef } from 'react';
import { useSectionActive } from '../../app/section-active';
import { ApiError, isCancelled } from './request';

/** One observer per editor. Hiding pauses reads; disposal cancels observation, never the server job. */
export function useTaskPolling() {
  const active = useSectionActive();
  const state = useRef({ active, serial: 0, disposed: false, controller: null as AbortController | null, wake: new Set<() => void>() });
  useEffect(() => {
    const current = state.current;
    current.active = active;
    if (!active) current.controller?.abort();
    for (const wake of current.wake) wake();
  }, [active]);
  useEffect(() => {
    const current = state.current;
    current.disposed = false;
    return () => {
      current.disposed = true;
      current.controller?.abort();
      for (const wake of current.wake) wake();
    };
  }, []);
  return async function poll<T>(read: (signal: AbortSignal) => Promise<T>, receive: (value: T) => void, done: (value: T) => boolean, interval = 1000, onError?: (error: unknown) => void): Promise<T> {
    const current = state.current;
    const serial = ++current.serial;
    current.controller?.abort();
    for (const wake of current.wake) wake();
    const pause = (delay?: number) => new Promise<void>(resolve => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const wake = () => { clearTimeout(timer); current.wake.delete(wake); resolve(); };
      current.wake.add(wake);
      if (delay !== undefined) timer = setTimeout(wake, delay);
    });
    for (;;) {
      if (current.disposed || serial !== current.serial) throw new DOMException('Observer disposed', 'AbortError');
      if (!current.active) { await pause(); continue; }
      const controller = new AbortController();
      current.controller = controller;
      try {
        const value = await read(controller.signal);
        if (controller.signal.aborted || current.disposed || serial !== current.serial) continue;
        receive(value);
        if (done(value)) return value;
      } catch (error) {
        if (controller.signal.aborted || current.disposed || serial !== current.serial) continue;
        if (!isCancelled(error)) {
          if (!onError || error instanceof ApiError && error.status >= 400 && error.status < 500) throw error;
          onError(error);
        }
      }
      if (current.active && !current.disposed) await pause(interval);
    }
  };
}
