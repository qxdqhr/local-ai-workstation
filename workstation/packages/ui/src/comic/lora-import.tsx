import { lt as t } from '../shared/lora-locale';
import { useCallback, useEffect, useRef, useState } from 'react';
import { loraImportClient, type LoraImportJob } from '../shared/api/lora-import-client';
import { useDomainResource } from '../shared/api/use-domain-resource';
import { errorMessage, invalidate } from '../shared/api/request';
import { useFormDraft } from '../shared/drafts/use-form-draft';
import { Button, Input } from '../primitives';
import { PageError, PageLoading } from '../shared/ui/page-feedback';
import { Progress } from '../shared/ui/page-frame';
const JOB_KEY = 'ws-lora-import';
function remember(id: string | null) { try { if (id) sessionStorage.setItem(JOB_KEY, id); else sessionStorage.removeItem(JOB_KEY); } catch { /* optional */ } }
export function LoraImport({ requested, onBusyChange }: { requested?: { url: string; version: number } | null; onBusyChange?: (busy: boolean) => void }) {
  const draft = useFormDraft('models', 'lora-import', { url: '' });
  const [jobId, setJobId] = useState(() => { try { return sessionStorage.getItem(JOB_KEY); } catch { return null; } });
  const [job, setJob] = useState<LoraImportJob | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const submitted = useRef(draft.value);
  const load = useCallback((signal: AbortSignal) => jobId ? loraImportClient.job(jobId, signal) : Promise.resolve(null), [jobId]);
  const resource = useDomainResource(load, 'models', undefined, jobId ? 1000 : 0);
  const busy = submitting || !!jobId;
  useEffect(() => onBusyChange?.(busy), [busy, onBusyChange]);
  useEffect(() => {
    const next = resource.data;
    if (!next || next.id !== jobId) return;
    setJob(next);
    if (next.phase !== 'completed' && next.phase !== 'failed') return;
    setJobId(null); remember(null);
    if (next.phase === 'completed') {
      if (next.url.trim() === submitted.current.url.trim() && draft.accepted(submitted.current)) draft.setValue({ url: '' });
      invalidate('models');
    }
  }, [resource.data, jobId]);
  async function start(input = draft.value.url) {
    if (lock.current || jobId) return;
    const url = input.trim();
    if (!/^(?:https?:\/\/)?(?:[\w-]+\.)*civitai\.(?:com|red)(?:\/|$)/i.test(url)) { setError(t('invalidLink')); return; }
    lock.current = true; setSubmitting(true); setError(''); submitted.current = draft.value;
    try { const next = await loraImportClient.start(url); setJob(next); setJobId(next.id); remember(next.id); }
    catch (problem) { setError(errorMessage(problem)); }
    finally { lock.current = false; setSubmitting(false); }
  }
  const requestedVersion = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!requested || requested.version === requestedVersion.current) return;
    requestedVersion.current = requested.version;
    draft.setValue({ url: requested.url });
    void start(requested.url);
  }, [requested]);
  return <div className="mb-3 grid gap-2 rounded-lg border border-ws-border p-3">
    {draft.recovered ? <PageLoading>{t('recovered')}</PageLoading> : null}
    {draft.conflict ? <PageError>{t('conflict')}</PageError> : null}
    <form className="flex flex-wrap gap-2" onSubmit={event => { event.preventDefault(); void start(); }}>
      <Input aria-label={t('civitaiLink')} className="min-w-0 flex-1 basis-64" value={draft.value.url} onChange={event => draft.setValue({ url: event.target.value })} disabled={busy} placeholder="https://civitai.com/models/…" />
      <Button type="submit" tone="primary" disabled={busy || !draft.value.url.trim()}>{busy ? t('importing') : t('download')}</Button>
    </form>
    {error || resource.error ? <PageError>{error || resource.error}</PageError> : null}
    {job ? <PageLoading>{job.phase === 'failed' ? `${t('failed')}: ${job.error ?? ''}` : job.phase === 'completed' ? `${t('local')} ${job.result?.name ?? job.name ?? 'LoRA'}` : `${job.phase} · ${job.name ?? 'LoRA'}`}</PageLoading> : null}
    {jobId ? <Progress label={t('progress')} done={job?.bytes ?? 0} total={job?.totalBytes ?? 0} /> : null}
    {resource.error && jobId ? <Button onClick={() => { setJobId(null); remember(null); }}>{t('stop')}</Button> : null}
    {job?.phase === 'failed' && !busy ? <Button onClick={() => void start(job.url)}>{t('retry')}</Button> : null}
  </div>;
}
