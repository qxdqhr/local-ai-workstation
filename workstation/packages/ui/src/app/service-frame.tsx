import { useRef, useState } from 'react';
import type { ServiceView, WorkstationRuntime } from '../hub/runtime';
import { useEffect } from 'react';
import { Button } from '../primitives';
import { lt as t } from '../shared/lora-locale';

export interface RuntimeTab { key: string; id: string; label: string; url: string; port: number; listening: boolean; ready: boolean }
// serviceViews preserves SERVICES definition order, including configured URLs/ports.
export function runtimeTabs(services: ServiceView[] | null): RuntimeTab[] {
  return (services ?? []).filter((service): service is ServiceView & { url: string } => !!service.url)
    .map(service => ({ key: `service-${service.id}`, id: service.id, label: service.label, url: service.url, port: service.port, listening: service.listening, ready: service.ready }));
}
export function serviceIdFromHash(hash: string): string | null {
  const match = /^#\/service\/([^/]+)$/.exec(hash);
  if (!match) return null;
  try { return decodeURIComponent(match[1]); } catch { return match[1]; }
}

const POLL_MS = 2000;
const POLL_TIMEOUT_MS = 90_000;

export function ServiceFrame({ tab, runtime }: { tab: RuntimeTab; runtime: WorkstationRuntime }) {
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pollTimedOut, setPollTimedOut] = useState(false);
  const pollStartRef = useRef(0);
  useEffect(() => { setLoading(true); setError(''); }, [tab.url, tab.listening, tab.ready]);
  const starting = runtime.pending?.id === tab.id && runtime.pending.action === 'start';
  const shouldPoll = (tab.listening && !tab.ready) || starting;
  useEffect(() => {
    if (!shouldPoll) {
      pollStartRef.current = 0;
      setPollTimedOut(false);
      return;
    }
    if (!pollStartRef.current) pollStartRef.current = Date.now();
    const tick = () => {
      if (Date.now() - pollStartRef.current > POLL_TIMEOUT_MS) {
        setPollTimedOut(true);
        return;
      }
      void runtime.load();
    };
    const interval = setInterval(tick, POLL_MS);
    return () => clearInterval(interval);
  }, [shouldPoll, runtime]);
  useEffect(() => {
    if (tab.ready) {
      pollStartRef.current = 0;
      setPollTimedOut(false);
    }
  }, [tab.ready]);
  const start = async () => {
    setError('');
    pollStartRef.current = Date.now();
    setPollTimedOut(false);
    const problem = await runtime.act(tab.id, 'start');
    if (problem) setError(problem);
  };
  const showFrame = tab.listening && tab.ready;
  const waitingReady = tab.listening && !tab.ready;
  return <div className="flex h-full min-h-0 flex-1 flex-col">
    <div className="flex flex-none items-center gap-3 border-b border-ws-border px-4 py-2 text-xs">
      <strong className="text-sm">{tab.label}</strong><span className="min-w-0 truncate font-ws-mono text-ws-dim" title={tab.url}>{tab.url}</span>
      {showFrame && loading ? <span role="status" className="text-ws-dim">{t('serviceOpening')}</span> : null}
      {waitingReady && !pollTimedOut ? <span role="status" className="text-ws-dim">{t('serviceWarming')}</span> : null}
      <Button className="ml-auto" disabled={!tab.listening} onClick={() => { setLoading(true); setError(''); setReload(n=>n+1); void runtime.load(); }}>{t('serviceRefresh')}</Button>
      <a href={tab.url} target="_blank" rel="noopener noreferrer">{t('serviceOpen')}</a>
    </div>
    {showFrame ? <div className="relative min-h-0 flex-1">
      <iframe key={`${tab.url}:${reload}:${tab.ready}`} src={tab.url} title={tab.label} onLoad={()=>setLoading(false)} onError={()=>{setLoading(false);setError('页面加载失败，请确认服务地址，或在新窗口打开。');}} className="absolute inset-0 block h-full w-full border-0" />
      {error ? <div role="alert" className="absolute bottom-3 left-3 right-3 border border-ws-border bg-ws-surface p-3 text-xs text-ws-bad">{error}</div> : null}
    </div> : waitingReady ? <div className="grid justify-items-start gap-3 p-6 text-sm">
      <p role="status">{t('serviceWarming')}（{t('servicePort')} {tab.port} 已打开，等待页面就绪）</p>
      {pollTimedOut ? <p role="status" className="text-ws-warn">{t('serviceReadyTimeout')}</p> : null}
    </div> : <div className="grid justify-items-start gap-3 p-6">
      <p className="text-sm">{t('serviceStopped')} · {t('servicePort')} {tab.port}</p>
      <Button tone="primary" disabled={!!runtime.pending} onClick={() => void start()}>{starting ? t('serviceStarting') : error ? t('serviceRetry') : t('serviceStart')}</Button>
      {starting ? <p role="status" className="text-sm">{t('serviceStarting')}</p> : null}
      {error ? <p role="alert" className="text-sm">{t('serviceFailed')}: {error}</p> : null}
    </div>}
  </div>;
}