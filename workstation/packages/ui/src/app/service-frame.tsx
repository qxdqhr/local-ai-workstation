import { useRef, useState } from 'react';
import type { ServiceView, WorkstationRuntime } from '../hub/runtime';
import { lt as t } from '../shared/lora-locale';

export interface RuntimeTab { key: string; id: string; label: string; url: string; port: number; listening: boolean }
// serviceViews preserves SERVICES definition order, including configured URLs/ports.
export function runtimeTabs(services: ServiceView[] | null): RuntimeTab[] {
  return (services ?? []).filter((service): service is ServiceView & { url: string } => !!service.url)
    .map(service => ({ key: `service-${service.id}`, id: service.id, label: service.label, url: service.url, port: service.port, listening: service.listening }));
}
export function serviceIdFromHash(hash: string): string | null {
  const match = /^#\/service\/([^/]+)$/.exec(hash);
  if (!match) return null;
  try { return decodeURIComponent(match[1]); } catch { return match[1]; }
}
export function ServiceFrame({ tab, runtime }: { tab: RuntimeTab; runtime: WorkstationRuntime }) {
  const [error, setError] = useState('');
  const starting = runtime.pending?.id === tab.id && runtime.pending.action === 'start';
  const start = async () => {
    setError('');
    const problem = await runtime.act(tab.id, 'start');
    if (problem) setError(problem);
  };
  const frame = useRef<HTMLIFrameElement>(null);
  return <div className="flex min-h-0 flex-1 flex-col">
    <div className="flex flex-none items-center gap-3 border-b border-ws-border px-3 py-1 text-[12px]">
      <strong>{tab.label}</strong><span>{t('servicePort')} {tab.port}</span>
      <button type="button" disabled={!tab.listening} onClick={() => { if (frame.current) frame.current.src = tab.url; }}>{t('serviceRefresh')}</button>
      <a href={tab.url} target="_blank" rel="noopener noreferrer">{t('serviceOpen')}</a>
    </div>
    {tab.listening ? <iframe ref={frame} src={tab.url} title={tab.label} className="min-h-0 w-full flex-1 border-0" /> : <div className="p-6">
      <p>{t('serviceStopped')} · {t('servicePort')} {tab.port}</p>
      <button type="button" disabled={!!runtime.pending} onClick={() => void start()}>{starting ? t('serviceStarting') : error ? t('serviceRetry') : t('serviceStart')}</button>
      {starting ? <p role="status">{t('serviceStarting')}</p> : null}
      {error ? <p role="alert">{t('serviceFailed')}: {error}</p> : null}
    </div>}
  </div>;
}
