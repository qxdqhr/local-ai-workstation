import { useRef, useState } from 'react';
import { clearDraft, draftKey, readDraft, useDraftPersistence } from './draft-store';

/** Structured editor recovery with an independent server baseline and save/edit race guard. */
export function useEditorDraft<T>(domain: string, name: string, initial: T, validate: (value: unknown) => value is T) {
  const key = draftKey(domain, name);
  const [recovery] = useState(() => readDraft(key, initial, validate));
  const [value, setValue] = useState(recovery.value);
  const [base, setBase] = useState(initial);
  const [conflict, setConflict] = useState(recovery.conflict);
  const foreign = useRef(recovery.conflict);
  const latest = useRef(value); latest.current = value;
  const dirty = JSON.stringify(value) !== JSON.stringify(base);
  useDraftPersistence(key, value, dirty, base, !conflict, () => { foreign.current = true; setConflict(true); });
  function accepted(submitted: T, saved = submitted) {
    if (foreign.current) return false;
    setBase(saved);
    if (JSON.stringify(latest.current) !== JSON.stringify(submitted)) return false;
    clearDraft(key);
    setValue(saved);
    return true;
  }
  return { value, setValue, dirty, conflict, recovered: recovery.recovered, accepted };
}
