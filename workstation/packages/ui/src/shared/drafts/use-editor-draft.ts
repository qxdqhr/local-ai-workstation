import { useEffect, useRef, useState } from 'react';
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
  const server = useRef(JSON.stringify(initial));
  useEffect(() => {
    const next = JSON.stringify(initial);
    if (server.current === next) return;
    server.current = next;
    if (next === JSON.stringify(base)) return;
    if (dirty || foreign.current) { foreign.current = true; setConflict(true); return; }
    setBase(initial); setValue(initial);
  }, [initial, base, dirty]);
  useDraftPersistence(key, value, dirty, base, !conflict, () => { foreign.current = true; setConflict(true); });
  useEffect(() => {
    if (!dirty && !foreign.current) clearDraft(key);
  }, [key, dirty]);
  function accepted(submitted: T, saved = submitted) {
    if (foreign.current) return false;
    // Accepted saves rebase newer local edits too; their next recovery write uses the saved baseline.
    clearDraft(key);
    setBase(saved);
    if (JSON.stringify(latest.current) !== JSON.stringify(submitted)) return false;
    setValue(saved);
    return true;
  }
  return { value, setValue, dirty, conflict, recovered: recovery.recovered, accepted };
}
