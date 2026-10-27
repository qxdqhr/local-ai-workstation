import { useEffect, useRef, useState } from 'react';
import { clearDraft, draftKey, readDraft, useDraftPersistence } from './draft-store';

type Form = Record<string, string | number | boolean>;
/** Flat form recovery keeps its initial baseline and never clears a foreign write. */
export function useFormDraft<T extends Form>(domain: string, form: string, defaults: T) {
  const key = draftKey(domain, form);
  const [base] = useState(defaults);
  const [recovery] = useState(() => readDraft(key, base, (value): value is T => {
    if (!value || typeof value !== 'object') return false;
    return Object.entries(base).every(([field, initial]) => {
      const next = (value as Form)[field];
      return typeof next === typeof initial && (typeof next !== 'number' || Number.isFinite(next));
    });
  }));
  const [value, setValue] = useState(recovery.value);
  const [conflict, setConflict] = useState(recovery.conflict);
  const foreign = useRef(recovery.conflict);
  const latest = useRef(value); latest.current = value;
  const dirty = JSON.stringify(value) !== JSON.stringify(base);
  useDraftPersistence(key, value, dirty, base, !conflict, () => {
    foreign.current = true;
    setConflict(true);
  });
  useEffect(() => {
    if (!dirty && !foreign.current) clearDraft(key);
  }, [key, dirty]);
  function accepted(submitted: T) {
    if (foreign.current || JSON.stringify(latest.current) !== JSON.stringify(submitted)) return false;
    clearDraft(key);
    return true;
  }
  return { value, setValue, recovered: recovery.recovered, conflict, accepted };
}
