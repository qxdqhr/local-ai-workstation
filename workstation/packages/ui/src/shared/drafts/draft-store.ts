import { useEffect, useRef } from 'react';
import { getApiBase } from '../../api';
const writer = Math.random().toString(36).slice(2);
export const draftKey = (domain: string, project: string, view = '') => `ws:draft:v1:${getApiBase()}:${domain}:${encodeURIComponent(project)}:${encodeURIComponent(view)}`;
interface StoredDraft<T> { version: 1; writer: string; base: string; value: T; at: number }
export function readDraft<T>(key: string, server: T, validate: (value: unknown) => value is T): { value: T; recovered: boolean; conflict: boolean } {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null') as StoredDraft<T> | null;
    if (saved?.version === 1 && validate(saved.value)) {
      return { value: saved.value, recovered: true, conflict: saved.base !== JSON.stringify(server) };
    }
  } catch { /* missing, unavailable or malformed storage */ }
  return { value: server, recovered: false, conflict: false };
}
export function clearDraft(key: string) { try { localStorage.removeItem(key); } catch { /* optional storage */ } }
export function useDraftPersistence<T>(key: string, value: T, dirty: boolean, base: T, enabled: boolean, onConflict: () => void) {
  const callback = useRef(onConflict); callback.current = onConflict;
  const blocked = useRef(false);
  useEffect(() => { blocked.current = false; }, [key]);
  useEffect(() => {
    if (!enabled || !dirty || blocked.current) return;
    try {
      const prior = JSON.parse(localStorage.getItem(key) || 'null');
      const baseline = prior?.version === 1 && typeof prior.base === 'string' ? prior.base : JSON.stringify(base);
      const record: StoredDraft<T> = { version: 1, writer, base: baseline, value, at: Date.now() };
      localStorage.setItem(key, JSON.stringify(record));
    } catch { /* quota/unavailable: in-memory editing still works */ }
  }, [key, value, dirty, base, enabled]);
  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.key !== key) return;
      try {
        const next = event.newValue ? JSON.parse(event.newValue) : null;
        if (next?.writer === writer) return;
      } catch { return; }
      blocked.current = true;
      callback.current();
    };
    window.addEventListener('storage', changed);
    return () => window.removeEventListener('storage', changed);
  }, [key]);
}
