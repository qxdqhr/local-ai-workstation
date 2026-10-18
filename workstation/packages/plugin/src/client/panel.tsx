import { Button, Card, Pill } from '@ws/ui';
import { useCallback, useEffect, useState } from 'react';

const API = '/dsh-local/ws';

/**
 * 构建戳。目的只有一个：让「页面到底跑的是哪一版」一眼可判，不靠猜样式。
 */
export const BUILD_STAMP = 'b4 · services/jobs 只读';

export interface Translate {
  (key: string): string;
}

interface ServiceView {
  id: string;
  label: string;
  port: number;
  url: string | null;
  gpu: boolean;
  listening: boolean;
  owned: boolean;
  pinned: boolean;
}

interface JobRow {
  id: string;
  type: string;
  status: string;
  createdAt: string;
  error?: string;
}

interface ServicesPayload {
  ok: boolean;
  root: string;
  services: ServiceView[];
}

interface JobsPayload {
  ok: boolean;
  total: number;
  jobs: JobRow[];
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

function Row({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-3 border-b border-ws-border py-1.5 text-[12.5px] last:border-b-0">
      {children}
    </div>
  );
}

function ServiceLine({ service }: { service: ServiceView }) {
  const state = service.listening ? (service.pinned ? '占用中' : '在听') : '停止';
  return (
    <Row>
      <span className="w-[140px] flex-none truncate text-ws-text">{service.label}</span>
      <span className="w-[54px] flex-none font-ws-mono text-[11.5px] text-ws-dim">{service.port}</span>
      <Pill state={service.listening ? 'on' : 'off'}>{state}</Pill>
      {service.owned ? <span className="text-[11px] text-ws-dim">本插件启动</span> : null}
    </Row>
  );
}

function JobLine({ job }: { job: JobRow }) {
  const tone = job.status === 'failed' ? 'off' : job.status === 'running' ? 'on' : undefined;
  return (
    <Row>
      <span className="min-w-0 flex-1 truncate font-ws-mono text-[11.5px] text-ws-dim" title={job.id}>
        {job.id}
      </span>
      <span className="w-[60px] flex-none text-[11.5px] text-ws-dim">{job.type}</span>
      <Pill state={tone}>{job.status}</Pill>
    </Row>
  );
}

export function Panel({ t }: { t: Translate }) {
  const [services, setServices] = useState<ServicesPayload | null>(null);
  const [jobs, setJobs] = useState<JobsPayload | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);

  const load = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      const [servicesRes, jobsRes] = await Promise.all([
        fetch(`${API}/services`, { cache: 'no-store' }),
        fetch(`${API}/jobs?limit=10`, { cache: 'no-store' }),
      ]);
      if (!servicesRes.ok) throw new Error(`services → HTTP ${servicesRes.status}`);
      if (!jobsRes.ok) throw new Error(`jobs → HTTP ${jobsRes.status}`);
      setServices((await servicesRes.json()) as ServicesPayload);
      setJobs((await jobsRes.json()) as JobsPayload);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const running = services?.services.filter((item) => item.listening).length ?? 0;

  return (
    <div
      data-ws-build="b4"
      className="ws-app box-border h-full overflow-auto bg-ws-bg px-8 pt-7 pb-10 font-ws-sans text-ws-text"
    >
      <header className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="m-0 flex items-center gap-2 text-[20px] font-semibold">
            {t('panel.title')}
            <Pill state={running > 0 ? 'on' : 'off'}>
              {running > 0 ? `${running} 个在跑` : '全部停止'}
            </Pill>
          </h1>
          <p className="mt-1.5 mb-0 font-ws-mono text-[11.5px] text-ws-dim">{BUILD_STAMP}</p>
          <p className="mt-1 mb-0 text-[11.5px] text-ws-dim">
            引擎根目录：<span className="font-ws-mono">{services?.root ?? '—'}</span>
          </p>
        </div>
        <Button onClick={() => void load()} busy={busy} className="flex-none">
          {busy ? t('panel.probing') : t('panel.refresh')}
        </Button>
      </header>

      {error ? (
        <p className="mb-4 rounded-lg border border-ws-bad px-3 py-2.5 text-[12.5px] text-ws-bad">
          {t('panel.error')}: {error}
        </p>
      ) : null}

      <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(320px,1fr))]">
        <Card title="服务" status={running > 0}>
          {services?.services.length ? (
            services.services.map((service) => <ServiceLine key={service.id} service={service} />)
          ) : (
            <p className="m-0 text-[12.5px] text-ws-dim">{busy ? '读取中…' : '没有服务记录。'}</p>
          )}
        </Card>

        <Card title="作业">
          {jobs?.jobs.length ? (
            jobs.jobs.map((job) => <JobLine key={job.id} job={job} />)
          ) : (
            <p className="m-0 text-[12.5px] text-ws-dim">{busy ? '读取中…' : '还没有作业。'}</p>
          )}
        </Card>
      </div>

      <p className="mt-4 mb-0 text-[11.5px] text-ws-dim">
        {t('fact.route')}: GET {API}/services · GET {API}/jobs · GET {API}/jobs/&lt;id&gt;
      </p>
    </div>
  );
}
