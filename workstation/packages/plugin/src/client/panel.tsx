import { api, Button, Card, Field, Input, Pill, Select, Textarea } from '@ws/ui';
import { useCallback, useEffect, useState } from 'react';

const API = '/dsh-local/ws';

/**
 * 构建戳。目的只有一个：让「页面到底跑的是哪一版」一眼可判，不靠猜样式。
 */
export const BUILD_STAMP = 'b9 · Live2D 页签';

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
  output?: { files?: string[]; file?: string };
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

interface GpuBlocker {
  serviceId: string;
  label: string;
  kind: 'pinned' | 'external';
  message: string;
}

type ServiceAction = 'start' | 'stop' | 'open';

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

function occupancy(service: ServiceView): string | null {
  if (!service.listening) return null;
  if (service.pinned) return '打开原页面占用 GPU，别的服务要等它停下';
  if (!service.owned) return '外部进程在听，启动别的 GPU 服务前要先停掉它';
  return null;
}

function ServiceLine({
  service,
  pending,
  onAct,
}: {
  service: ServiceView;
  pending: boolean;
  onAct: (id: string, action: ServiceAction) => void;
}) {
  const state = service.listening ? (service.pinned ? '占用中' : '在听') : '停止';
  const hint = occupancy(service);
  return (
    <div className="border-b border-ws-border py-1.5 last:border-b-0">
      <div className="flex items-baseline gap-3 text-[12.5px]">
        <span className="w-[140px] flex-none truncate text-ws-text">{service.label}</span>
        <span className="w-[54px] flex-none font-ws-mono text-[11.5px] text-ws-dim">{service.port}</span>
        <Pill state={service.listening ? 'on' : 'off'}>{state}</Pill>
        {service.owned ? <span className="text-[11px] text-ws-dim">本插件启动</span> : null}
      </div>
      {hint ? <p className="mt-1 mb-0 text-[11.5px] text-ws-warn">{hint}</p> : null}
      <div className="mt-1.5 flex gap-2">
        <Button disabled={service.listening || pending} onClick={() => onAct(service.id, 'start')}>
          {pending ? '进行中' : '启动'}
        </Button>
        <Button disabled={!service.listening || pending} onClick={() => onAct(service.id, 'stop')}>
          停止
        </Button>
        <Button disabled={!service.url || pending} onClick={() => onAct(service.id, 'open')}>
          打开
        </Button>
      </div>
    </div>
  );
}

function mediaSrc(jobId: string, name: string): string {
  return api('/media?job=' + jobId + '&kind=output&name=' + encodeURIComponent(name));
}

function isImageName(name: string): boolean {
  return /\.(png|jpe?g|webp)$/i.test(name);
}

function OutputThumb({ jobId, name }: { jobId: string; name: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="text-[11px] text-ws-dim">{name}</span>;
  return (
    <img
      src={mediaSrc(jobId, name)}
      alt={name}
      width={40}
      height={40}
      className="h-10 w-10 rounded-sm object-cover"
      onError={() => setFailed(true)}
    />
  );
}

function OutputLink({ jobId, name }: { jobId: string; name: string }) {
  return (
    <a className="text-[11.5px] text-ws-brand" href={mediaSrc(jobId, name)} download={name}>
      {name}
    </a>
  );
}

function JobArtifacts({ job }: { job: JobRow }) {
  const files = Array.isArray(job.output?.files) ? job.output.files.filter((name) => typeof name === 'string' && name) : [];
  const single = typeof job.output?.file === 'string' ? job.output.file : '';
  const showSingle = Boolean(single) && !files.includes(single) && (isImageName(single) || /\.(wav|glb)$/i.test(single));
  if (!files.length && !showSingle) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 pb-1.5">
      {files.map((name) => (
        <OutputThumb key={name} jobId={job.id} name={name} />
      ))}
      {showSingle && single ? (
        isImageName(single) ? (
          <OutputThumb jobId={job.id} name={single} />
        ) : /\.(wav|glb)$/i.test(single) ? (
          <OutputLink jobId={job.id} name={single} />
        ) : null
      ) : null}
    </div>
  );
}

function SubmitJobCard({ onCreated }: { onCreated: () => Promise<void> }) {
  const [kind, setKind] = useState<'image' | 'tts'>('image');
  const [positive, setPositive] = useState('');
  const [negative, setNegative] = useState('');
  const [seed, setSeed] = useState('');
  const [width, setWidth] = useState('896');
  const [height, setHeight] = useState('1152');
  const [voices, setVoices] = useState<string[]>([]);
  const [character, setCharacter] = useState('');
  const [text, setText] = useState('');
  const [lang, setLang] = useState('ZH');
  const [error, setError] = useState('');
  const [jobId, setJobId] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch(`${API}/voices`, { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) return;
        const data = (await response.json()) as { voices?: { name?: string }[] };
        if (cancelled) return;
        const names = (data.voices ?? []).map((item) => item.name).filter((name): name is string => Boolean(name));
        setVoices(names);
        setCharacter((current) => current || names[0] || '');
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const canSubmit = kind === 'image' ? positive.trim().length > 0 : text.trim().length > 0 && character.length > 0;

  const submit = useCallback(async () => {
    setPending(true);
    setError('');
    const body = kind === 'image'
      ? { type: 'image', positive, negative, seed, width: Number(width), height: Number(height) }
      : { type: 'tts', character, text, lang };
    try {
      const response = await fetch(`${API}/jobs`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string; job?: { id?: string } };
      if (!response.ok || data.ok === false) {
        setError(data.error || `HTTP ${response.status}`);
        return;
      }
      setJobId(data.job?.id ?? '');
      if (kind === 'image') {
        setPositive('');
        setNegative('');
        setSeed('');
        setWidth('896');
        setHeight('1152');
      } else {
        setText('');
        setLang('ZH');
      }
      await onCreated();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setPending(false);
    }
  }, [character, height, kind, lang, negative, onCreated, positive, seed, text, width]);

  return (
    <Card title="提交作业">
      <div className="mb-3 flex gap-2">
        <Button tone={kind === 'image' ? 'primary' : 'default'} onClick={() => setKind('image')}>
          文生图
        </Button>
        <Button tone={kind === 'tts' ? 'primary' : 'default'} onClick={() => setKind('tts')}>
          念稿
        </Button>
      </div>
      {kind === 'image' ? (
        <div className="flex flex-col gap-2.5">
          <Field label="正向提示词" htmlFor="ws-job-positive">
            <Textarea id="ws-job-positive" rows={3} value={positive} onChange={(event) => setPositive(event.target.value)} />
          </Field>
          <Field label="反向提示词" htmlFor="ws-job-negative">
            <Input id="ws-job-negative" value={negative} onChange={(event) => setNegative(event.target.value)} />
          </Field>
          <Field label="种子" htmlFor="ws-job-seed" hint="留空则随机">
            <Input id="ws-job-seed" value={seed} onChange={(event) => setSeed(event.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="宽" htmlFor="ws-job-width">
              <Input id="ws-job-width" type="number" value={width} onChange={(event) => setWidth(event.target.value)} />
            </Field>
            <Field label="高" htmlFor="ws-job-height">
              <Input id="ws-job-height" type="number" value={height} onChange={(event) => setHeight(event.target.value)} />
            </Field>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          <Field label="角色" htmlFor="ws-job-character">
            <Select id="ws-job-character" value={character} onChange={(event) => setCharacter(event.target.value)}>
              {voices.length ? null : <option value="">没有角色</option>}
              {voices.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="文稿" htmlFor="ws-job-text">
            <Textarea id="ws-job-text" rows={3} value={text} onChange={(event) => setText(event.target.value)} />
          </Field>
          <Field label="语言" htmlFor="ws-job-lang">
            <Select id="ws-job-lang" value={lang} onChange={(event) => setLang(event.target.value)}>
              <option value="ZH">ZH</option>
              <option value="JA">JA</option>
            </Select>
          </Field>
        </div>
      )}
      <div className="mt-3">
        <Button tone="primary" disabled={!canSubmit} busy={pending} onClick={() => void submit()}>
          {pending ? '提交中' : '提交'}
        </Button>
      </div>
      {jobId ? <p className="mt-2 mb-0 font-ws-mono text-[11.5px] text-ws-dim">作业 {jobId}</p> : null}
      {error ? <p className="mt-2 mb-0 text-[12.5px] text-ws-bad">{error}</p> : null}
    </Card>
  );
}

function JobLine({ job, onLog }: { job: JobRow; onLog: (id: string) => void }) {
  const tone = job.status === 'failed' ? 'off' : job.status === 'running' ? 'on' : undefined;
  return (
    <>
      <Row>
        <span className="min-w-0 flex-1 truncate font-ws-mono text-[11.5px] text-ws-dim" title={job.id}>
          {job.id}
        </span>
        <span className="w-[60px] flex-none text-[11.5px] text-ws-dim">{job.type}</span>
        <Pill state={tone}>{job.status}</Pill>
        <button type="button" className="flex-none text-[11.5px] text-ws-brand" onClick={() => onLog(job.id)}>
          日志
        </button>
      </Row>
      <JobArtifacts job={job} />
    </>
  );
}

export function Panel({ t }: { t: Translate }) {
  const [services, setServices] = useState<ServicesPayload | null>(null);
  const [jobs, setJobs] = useState<JobsPayload | null>(null);
  const [error, setError] = useState('');
  const [blocker, setBlocker] = useState<GpuBlocker | null>(null);
  const [pendingId, setPendingId] = useState('');
  const [log, setLog] = useState<{ id: string; text: string } | null>(null);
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

  const act = useCallback(async (id: string, action: ServiceAction) => {
    setPendingId(id);
    setError('');
    setBlocker(null);
    try {
      const response = await fetch(`${API}/services/${encodeURIComponent(id)}/${action}`, { method: 'POST' });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        code?: string;
        url?: string;
        blocker?: GpuBlocker;
        services?: ServiceView[];
      };
      if (!response.ok || data.ok === false) {
        setError(data.error || `HTTP ${response.status}`);
        if (data.code === 'gpu_busy' && data.blocker) setBlocker(data.blocker);
        return;
      }
      if (action === 'open' && data.url) window.open(data.url, '_blank', 'noopener');
      if (data.services && services) setServices({ ...services, services: data.services });
      else await load();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setPendingId('');
    }
  }, [load, services]);

  const openLog = useCallback(async (id: string) => {
    setError('');
    try {
      const response = await fetch(`${API}/jobs/${encodeURIComponent(id)}`, { cache: 'no-store' });
      const data = (await response.json()) as { error?: string; log?: string };
      if (!response.ok) {
        setError(data.error || `HTTP ${response.status}`);
        return;
      }
      setLog({ id, text: data.log?.trim() ? data.log : '（这份作业还没有日志）' });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    }
  }, []);

  const running = services?.services.filter((item) => item.listening).length ?? 0;

  return (
    <div
      data-ws-build="b9"
      className="ws-scope box-border h-full overflow-auto bg-ws-bg px-8 pt-7 pb-10 font-ws-sans text-ws-text"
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
        <div className="mb-4 rounded-lg border border-ws-bad px-3 py-2.5 text-[12.5px] text-ws-bad">
          {t('panel.error')}: {error}
          {blocker ? (
            <Button className="mt-2" onClick={() => void act(blocker.serviceId, 'stop')}>
              停掉 {blocker.label}
            </Button>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fit,minmax(320px,1fr))]">
        <Card title="服务" status={running > 0}>
          {services?.services.length ? (
            services.services.map((service) => (
              <ServiceLine
                key={service.id}
                service={service}
                pending={pendingId === service.id}
                onAct={(id, action) => void act(id, action)}
              />
            ))
          ) : (
            <p className="m-0 text-[12.5px] text-ws-dim">{busy ? '读取中…' : '没有服务记录。'}</p>
          )}
        </Card>

        <SubmitJobCard onCreated={load} />

        <Card title="作业">
          {jobs?.jobs.length ? (
            jobs.jobs.map((job) => <JobLine key={job.id} job={job} onLog={(id) => void openLog(id)} />)
          ) : (
            <p className="m-0 text-[12.5px] text-ws-dim">{busy ? '读取中…' : '还没有作业。'}</p>
          )}
          {log ? (
            <pre className="mt-2 mb-0 max-h-48 overflow-auto whitespace-pre-wrap font-ws-mono text-[11px] text-ws-dim">
              {log.id}
              {'\n'}
              {log.text}
            </pre>
          ) : null}
        </Card>
      </div>

      <p className="mt-4 mb-0 text-[11.5px] text-ws-dim">
        {t('fact.route')}: POST {API}/services/&lt;id&gt;/start|stop|open · POST {API}/jobs · POST {API}/jobs/&lt;id&gt;/cancel
      </p>
    </div>
  );
}
