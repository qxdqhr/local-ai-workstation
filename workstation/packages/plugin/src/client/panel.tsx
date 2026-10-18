import { Button, Card, Pill } from '@ws/ui';
import { useCallback, useEffect, useState } from 'react';

const API = '/dsh-local/ws';

/**
 * 构建戳。目的只有一个：让「页面到底跑的是哪一版」一眼可判，不靠猜样式。
 * 每次改完面板都改一个字符，就能把一个纯视觉的猜测变成一次事实核对。
 */
export const BUILD_STAMP = 'b3 · ui 0.1 · tailwind 4.3';

export interface Translate {
  (key: string): string;
}

interface PingPayload {
  ok: boolean;
  node: string;
  pid: number;
  platform: string;
  arch: string;
  uptimeSeconds: number;
}

interface DiagPayload {
  ok: boolean;
  fs: { cwd: string; isLocalAiRoot: boolean; docs: boolean };
  spawn: { ok: boolean; code?: number | null; stdout?: string; reason?: string };
}

/** 侧栏图标：只画字形，按钮、标签、选中态由外壳负责。 */
export function PanelIcon({ size }: { size: number }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="1.6" y="2.4" width="12.8" height="11.2" rx="1.8" />
      <path d="M1.6 5.6h12.8M5.2 8.6l1.9 1.6-1.9 1.6M8.8 11.8h3" />
    </svg>
  );
}

function Fact({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex min-w-0 gap-2.5 py-[3px]">
      <span className="w-[132px] flex-none text-[12px] text-ws-dim">{label}</span>
      <span className="min-w-0 truncate font-ws-mono text-[12.5px] text-ws-text" title={String(value)}>
        {value}
      </span>
    </div>
  );
}

export function Panel({ t }: { t: Translate }) {
  const [ping, setPing] = useState<PingPayload | null>(null);
  const [diag, setDiag] = useState<DiagPayload | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);

  const probe = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      const [pingRes, diagRes] = await Promise.all([
        fetch(`${API}/ping`, { cache: 'no-store' }),
        fetch(`${API}/diag`, { cache: 'no-store' }),
      ]);
      if (!pingRes.ok) throw new Error(`ping → HTTP ${pingRes.status}`);
      if (!diagRes.ok) throw new Error(`diag → HTTP ${diagRes.status}`);
      setPing((await pingRes.json()) as PingPayload);
      setDiag((await diagRes.json()) as DiagPayload);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void probe();
  }, [probe]);

  return (
    <div
      data-ws-build="b3"
      className="ws-app box-border h-full overflow-auto bg-ws-bg px-8 pt-7 pb-10 font-ws-sans text-ws-text"
    >
      <header className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="m-0 flex items-center gap-2 text-[20px] font-semibold">
            {t('panel.title')}
            <Pill state={ping?.ok ? 'on' : 'off'}>{ping?.ok ? t('state.live') : t('state.idle')}</Pill>
          </h1>
          <p className="mt-1.5 mb-0 font-ws-mono text-[11.5px] text-ws-dim">{BUILD_STAMP}</p>
          <p className="mt-1 mb-0 max-w-[620px] text-[13px] leading-relaxed text-ws-dim">{t('panel.lead')}</p>
        </div>
        <Button onClick={() => void probe()} busy={busy} className="flex-none">
          {busy ? t('panel.probing') : t('panel.refresh')}
        </Button>
      </header>

      {error ? (
        <p className="mb-4 rounded-lg border border-ws-bad px-3 py-2.5 text-[12.5px] text-ws-bad">
          {t('panel.error')}: {error}
        </p>
      ) : null}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-3.5">
        <Card title={t('panel.host')} status={Boolean(ping?.ok)}>
          <Fact label={t('fact.ping')} value={ping ? 'ok' : '—'} />
          <Fact label={t('fact.node')} value={ping ? ping.node : '—'} />
          <Fact label={t('fact.pid')} value={ping ? ping.pid : '—'} />
          <Fact label={t('fact.platform')} value={ping ? `${ping.platform}/${ping.arch}` : '—'} />
          <Fact label={t('fact.uptime')} value={ping ? `${ping.uptimeSeconds} ${t('unit.seconds')}` : '—'} />
        </Card>

        <Card title={t('panel.fs')} status={diag ? Boolean(diag.fs) : undefined}>
          <Fact label={t('fact.cwd')} value={diag ? diag.fs.cwd : '—'} />
          <Fact label="workstation/" value={diag ? String(diag.fs.isLocalAiRoot) : '—'} />
          <Fact label="docs/" value={diag ? String(diag.fs.docs) : '—'} />
        </Card>

        <Card title={t('panel.spawn')} status={diag ? Boolean(diag.spawn?.ok) : undefined}>
          <Fact label={t('state.ok')} value={diag ? String(diag.spawn.ok) : '—'} />
          <Fact label="code" value={diag ? String(diag.spawn.code ?? '—') : '—'} />
          <Fact label="stdout" value={diag ? String(diag.spawn.stdout ?? diag.spawn.reason ?? '—') : '—'} />
        </Card>
      </div>

      <p className="mt-4 mb-0 text-[11.5px] text-ws-dim">
        {t('fact.route')}: GET {API}/ping · GET {API}/diag
      </p>
    </div>
  );
}
