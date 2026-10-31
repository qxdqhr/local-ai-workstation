import { useDomainResource } from '../shared/api/use-domain-resource';
import { modelsClient, type ModelItem } from '../shared/api/models-client';
import { loraCatalogClient, type LoraCatalogItem } from '../shared/api/lora-catalog-client';
import { loraPresetsClient, type LoraPreset } from '../shared/api/lora-presets-client';
/**
 * 服务台原来右栏的作业区：快速提交 + 最近作业。
 *
 * 概览接管服务后，这两块仍在同一页的下半部分，只是不再和六个服务平铺成三张卡。
 * 所有请求都走 `api()`，插件壳与其它壳共享同一个前缀。
 */

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { api, routeMissingMessage } from '../api';
import { ImageLightbox, type LightboxImage } from '../image-lightbox';
import { Button, Card, Field, Input, Pill, Select, Textarea } from '../primitives';
import type { JobLog, JobRow, JobsPayload } from './runtime';

interface ExternalLoraItem {
  name: string;
  strengthModel: number | null;
  strengthClip: number | null;
}

interface ExternalMediaItem {
  relPath: string;
  name: string;
  size: number;
  mtime: string;
  url: string;
  positive?: string | null;
  negative?: string | null;
  seed?: number | null;
  steps?: number | null;
  cfg?: number | null;
  sampler?: string | null;
  checkpoint?: string | null;
  loras?: ExternalLoraItem[] | null;
  width?: number | null;
  height?: number | null;
}

function truncateText(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}…`;
}

function formatExternalMeta(item: ExternalMediaItem): string {
  if (!item.positive && !item.negative && item.seed == null) {
    return '无提示词信息';
  }
  const lines: string[] = [];
  if (item.positive) lines.push(`正向：${truncateText(item.positive, 300)}`);
  if (item.negative) lines.push(`反向：${truncateText(item.negative, 200)}`);
  const bits: string[] = [];
  if (item.seed != null) bits.push(`seed ${item.seed}`);
  if (item.width != null && item.height != null) bits.push(`${item.width}×${item.height}`);
  else if (item.width != null) bits.push(`w ${item.width}`);
  else if (item.height != null) bits.push(`h ${item.height}`);
  if (item.steps != null) bits.push(`steps ${item.steps}`);
  if (item.cfg != null) bits.push(`cfg ${item.cfg}`);
  if (item.sampler) bits.push(item.sampler);
  if (bits.length) lines.push(bits.join(' · '));
  if (item.checkpoint) lines.push(`ckpt ${item.checkpoint}`);
  if (item.loras?.length) {
    lines.push(
      `LoRA：${item.loras
        .map((lora) => {
          const strength =
            lora.strengthModel != null ? String(lora.strengthModel) : lora.strengthClip != null ? String(lora.strengthClip) : '?';
          return `${lora.name}×${strength}`;
        })
        .join(', ')}`,
    );
  }
  return lines.join('\n') || '无提示词信息';
}

async function restartHost(): Promise<void> {
  if (!window.confirm('会关掉当前窗口再重新打开，确定重启？')) return;
  try {
    await fetch(api('/restart'), { method: 'POST' });
  } catch {
    // 窗口马上就会关，请求结果拿不到也正常
  }
}

function mediaSrc(jobId: string, name: string): string {
  return api('/media?job=' + encodeURIComponent(jobId) + '&kind=output&name=' + encodeURIComponent(name));
}

function isImageName(name: string): boolean {
  return /\.(png|jpe?g|webp)$/i.test(name);
}

function OutputThumb({ jobId, name, size = 40 }: { jobId: string; name: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="text-ws-dim">{name}</span>;
  return (
    <img
      src={mediaSrc(jobId, name)}
      alt={name}
      width={size}
      height={size}
      className="rounded-sm object-cover"
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
    />
  );
}

function OutputLink({ jobId, name }: { jobId: string; name: string }) {
  return (
    <a className="text-ws-brand" href={mediaSrc(jobId, name)} download={name}>
      {name}
    </a>
  );
}

function JobArtifacts({
  job,
  size = 40,
  fallback = null,
}: {
  job: JobRow;
  size?: number;
  fallback?: ReactNode;
}) {
  const files = Array.isArray(job.output?.files) ? job.output.files.filter((name) => typeof name === 'string' && name) : [];
  const single = typeof job.output?.file === 'string' ? job.output.file : '';
  const showSingle = Boolean(single) && !files.includes(single) && (isImageName(single) || /\.(wav|glb)$/i.test(single));
  if (!files.length && !showSingle) return <>{fallback}</>;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {files.slice(0, 6).map((name) => (
        <OutputThumb key={name} jobId={job.id} name={name} size={size} />
      ))}
      {files.length > 6 ? <span className="text-[11.5px] text-ws-dim">+{files.length - 6}</span> : null}
      {showSingle && single ? (
        isImageName(single) ? (
          <OutputThumb jobId={job.id} name={single} size={size} />
        ) : /\.(wav|glb)$/i.test(single) ? (
          <OutputLink jobId={job.id} name={single} />
        ) : null
      ) : null}
    </div>
  );
}

/**
 * 一条作业 = 一张卡。原来是一条压扁的表格式行（id / 类型 / 状态 / 三个链接挤在
 * 一行里），名字一长就截断，缩略图也没地方放。改成卡片后：
 * id 与类型在上、产物缩略图在中间、操作在下，卡片之间用统一的 gap 排版。
 */
function JobCard({ job, onLog }: { job: JobRow; onLog: (id: string) => void }) {
  const tone = job.status === 'failed' ? 'off' : job.status === 'running' ? 'on' : undefined;
  const [note, setNote] = useState('');
  const [removed, setRemoved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  async function deleteRecord() {
    setDeleting(true); setNote('');
    try {
      const response = await fetch(api('/jobs/' + encodeURIComponent(job.id)), {method:'DELETE'});
      const body = await response.json();
      if (!response.ok) throw new Error(routeMissingMessage(body) || body.error || '删除失败');
      setRemoved(true);
    } catch (error) { setNote(error instanceof Error ? error.message : String(error)); }
    finally { setDeleting(false); }
  }

  async function act(kind: 'reveal' | 'open') {
    setNote('');
    try {
      const response = await fetch(api(`/jobs/${encodeURIComponent(job.id)}/${kind}`), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || data.ok === false) throw new Error(data.error || `HTTP ${response.status}`);
    } catch (problem) {
      setNote(problem instanceof Error ? problem.message : String(problem));
    }
  }

  const single = typeof job.output?.file === 'string' ? job.output.file : '';
  const listed = Array.isArray(job.output?.files)
    ? job.output.files.filter((name) => typeof name === 'string' && name)
    : [];
  const hasFile = Boolean(single) || listed.length > 0;

  return (
    <article style={{ display: removed ? "none" : undefined }} className="flex min-w-0 flex-col gap-2 rounded-[10px] border border-ws-border bg-ws-surface p-3 shadow-ws-soft">
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <code className="block truncate font-ws-mono text-[12px] text-ws-text" title={job.id}>
            {job.id}
          </code>
          <span className="text-[11.5px] text-ws-dim">{job.type}</span>
        </div>
        <Pill state={tone}>{job.status}</Pill>
      </header>

      <JobArtifacts
        job={job}
        size={56}
        fallback={<span className="text-[11.5px] text-ws-dim">还没有产物</span>}
      />

      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[12px]">
        <button type="button" className="text-ws-brand hover:underline" onClick={() => void act('reveal')}>
          目录
        </button>
        <button
          type="button"
          className="text-ws-brand hover:underline disabled:text-ws-dim disabled:no-underline"
          disabled={!hasFile}
          onClick={() => void act('open')}
        >
          查看
        </button>
        <button type="button" className="text-ws-brand hover:underline" onClick={() => onLog(job.id)}>
          日志
        </button>
        <Button tone="danger" busy={deleting} disabled={!['succeeded','failed','cancelled'].includes(job.status)} title="删除作业记录，保留生成文件" onClick={() => void deleteRecord()}>删除记录</Button>
      </div>
      {note ? <p className="m-0 text-[11.5px] text-ws-bad">{note}</p> : null}
    </article>
  );
}

export function JobsPanel({
  jobs,
  busy,
  log,
  onOpenLog,
}: {
  jobs: JobsPayload | null;
  busy: boolean;
  log: JobLog | null;
  onOpenLog: (id: string) => void;
}) {
  return (
    <Card
      className="flex h-full min-h-0 flex-col"
      title="最近作业"
      actions={
        <div className="flex items-center gap-3">
          <span className="font-ws-mono text-ws-dim">
            {jobs ? `${jobs.jobs.length}/${Math.max(jobs.total, jobs.jobs.length)}` : '—'}
          </span>
          <button
            type="button"
            className="text-ws-dim hover:text-ws-brand"
            title="宿主代码改动后需要重启才生效；会关掉当前窗口再打开"
            onClick={() => void restartHost()}
          >
            重启 DSH
          </button>
        </div>
      }
    >
      {/*
        列表自己在卡片里滚：作业多了不该把整页顶长、也不该把标题和日志挤出去。
        外层是 h-full 的 flex 列，所以这里 min-h-0 + flex-1 就能拿到「剩下的高度」。
      */}
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden pr-1">
        {jobs?.jobs.length ? (
          <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            {jobs.jobs.map((job) => (
              <JobCard key={job.id} job={job} onLog={onOpenLog} />
            ))}
          </div>
        ) : (
          <p className="m-0 max-w-[52ch] leading-relaxed text-ws-dim">
            {busy ? '读取中…' : '还没有作业。切到「快速提交」发一条文生图或念稿，进度和产物会出现在这里。'}
          </p>
        )}
      </div>
      {log ? (
        <pre className="mt-2 mb-0 max-h-40 flex-none overflow-auto whitespace-pre-wrap font-ws-mono text-ws-dim">
          {log.id}
          {'\n'}
          {log.text}
        </pre>
      ) : null}
    </Card>
  );
}

/** ComfyUI output 目录只读浏览（不进作业库）。 */
export function ComfyExternalPanel() {
  const [open, setOpen] = useState(true);
  const [items, setItems] = useState<ExternalMediaItem[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [lightbox, setLightbox] = useState<LightboxImage | null>(null);

  const load = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(api('/media/external'), { cache: 'no-store' });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        items?: ExternalMediaItem[];
        error?: string;
      };
      if (!response.ok || data.ok === false) throw new Error(data.error || `HTTP ${response.status}`);
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (problem) {
      setItems([]);
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void load();
  }, [open, load]);

  return (
    <Card
      title="ComfyUI 直出"
      actions={
        <div className="flex items-center gap-3">
          <button type="button" className="text-ws-brand" onClick={() => setOpen((value) => !value)}>
            {open ? '收起' : '展开'}
          </button>
          {open ? (
            <button type="button" className="text-ws-dim hover:text-ws-brand" disabled={busy} onClick={() => void load()}>
              {busy ? '读取中…' : '刷新'}
            </button>
          ) : null}
        </div>
      }
    >
      {!open ? (
        <p className="m-0 max-w-[52ch] leading-relaxed text-ws-dim">
          ComfyUI 自己保存的图（含 agent/ 等子目录），点展开查看，不进作业库。
        </p>
      ) : error ? (
        <p className="m-0 text-ws-bad">{error}</p>
      ) : busy && !items ? (
        <p className="m-0 text-ws-dim">读取中…</p>
      ) : !items?.length ? (
        <p className="m-0 max-w-[52ch] leading-relaxed text-ws-dim">
          输出目录里还没有图片。去 ComfyUI 出图后点刷新。
        </p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2">
          {items.map((item) => {
            const src = api(item.url.startsWith('/') ? item.url : `/${item.url}`);
            const meta = formatExternalMeta(item);
            return (
              <button
                key={item.relPath}
                type="button"
                className="group flex flex-col gap-1 border border-ws-border bg-transparent p-1 text-left"
                title={`${item.relPath}\n${item.mtime}\n\n${meta}`}
                onClick={() => setLightbox({ src, alt: item.name, caption: meta })}
              >
                <img src={src} alt={item.name} className="aspect-[3/4] w-full object-cover" loading="lazy" />
                <span className="truncate font-ws-mono text-[10px] text-ws-dim group-hover:text-ws-brand">{item.name}</span>
              </button>
            );
          })}
        </div>
      )}
      {lightbox ? <ImageLightbox image={lightbox} onClose={() => setLightbox(null)} /> : null}
    </Card>
  );
}

export function SubmitJobCard({ onCreated, kind = 'image' }: { onCreated: () => Promise<void> | void; kind?: 'image' | 'tts' }) {
 const modelResource=useDomainResource(modelsClient.list,'models');
 const catalogResource=useDomainResource(loraCatalogClient.list,'models');
 const presetsResource=useDomainResource(loraPresetsClient.list,'models');
 const models=modelResource.data?.items??[];
 const catalog=catalogResource.data??[];
 const presets=presetsResource.data??[];
 const [modelVersion,setModelVersion]=useState('');
 const [selection,setSelection]=useState('');
 const loadError=modelResource.error||catalogResource.error||presetsResource.error;
 useEffect(()=>{if(!modelVersion&&modelResource.data)setModelVersion(modelResource.data.current??modelResource.data.items?.[0]?.id??'')},[modelResource.data,modelVersion]);
 const compatible=(l:LoraCatalogItem)=>l.present&&(l.baseModels.includes('*')||l.baseModels.includes(modelVersion));
 const loras=selection.startsWith('preset:')?presets.find(p=>p.id===selection.slice(7))?.loras??[]:catalog.filter(l=>'lora:'+l.name===selection).map(l=>({name:l.name,strength_model:l.strengthHint?.model??1,strength_clip:l.strengthHint?.clip??1,trigger:l.trigger}));
  const [positive, setPositive] = useState('');
  const [negative, setNegative] = useState('');
  const [seed, setSeed] = useState('');
  const [width, setWidth] = useState('896');
  const [height, setHeight] = useState('1152');
  /** 生成方式：与漫画分镜共用同一套枚举，两种流程出图走同一条图 */
  const [mode, setMode] = useState<'t2i' | 'img2img' | 'inpaint' | 'edit'>('t2i');
  const [denoise, setDenoise] = useState('0.55');
  const [reference, setReference] = useState<File | null>(null);
  const [maskFile, setMaskFile] = useState<File | null>(null);
  const [voices, setVoices] = useState<string[]>([]);
  const [character, setCharacter] = useState('');
  const [text, setText] = useState('');
  const [lang, setLang] = useState('ZH');
  const [error, setError] = useState('');
  const [jobId, setJobId] = useState('');
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch(api('/voices'), { cache: 'no-store' })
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
    const needImage = kind === 'image' && mode !== 't2i';
    if (needImage && !reference) {
      setError('这个生成方式需要参考图，先选一张');
      setPending(false);
      return;
    }
    if (kind === 'image' && mode === 'inpaint' && !maskFile) {
      setError('局部重画需要遮罩图（白色=重画，黑色=保留）');
      setPending(false);
      return;
    }
    const jsonBody =
      kind === 'image'
        ? { type: 'image', modelVersion, loras, mode, denoise, positive, negative, seed, width: Number(width), height: Number(height) }
        : { type: 'tts', character, text, lang };
    try {
      /* 带参考图/遮罩时走 multipart：前端拿不到本机路径，只能把字节传上去。 */
      let response: Response;
      if (kind === 'image' && (reference || maskFile)) {
        const form = new FormData();
        form.append('type', 'image'); form.append('modelVersion',modelVersion); form.append('loras',JSON.stringify(loras));
        form.append('positive', positive);
        form.append('negative', negative);
        form.append('seed', seed);
        form.append('width', width);
        form.append('height', height);
        form.append('mode', mode);
        form.append('denoise', denoise);
        if (reference) form.append('reference', reference);
        if (maskFile) form.append('mask', maskFile);
        response = await fetch(api('/jobs'), { method: 'POST', body: form });
      } else {
        response = await fetch(api('/jobs'), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(jsonBody),
        });
      }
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
  }, [character, height, kind, lang, negative, onCreated, positive, seed, text, width, modelVersion, loras, mode, denoise, reference, maskFile]);

  return (
    <Card title={kind === 'image' ? '文生图' : '念稿'}>
      {kind === 'image' ? (
        <div className="flex flex-col gap-2.5">
<Field label="模型" htmlFor="ws-job-model"><Select id="ws-job-model" value={modelVersion} onChange={e=>{setModelVersion(e.target.value);setSelection('')}}><option value="" disabled>选择模型</option>{models.map(m=><option key={m.id} value={m.id}>{m.label||m.id}</option>)}</Select></Field>
<Field label="LoRA / LoRA 组合" htmlFor="ws-job-lora"><Select id="ws-job-lora" value={selection} onChange={e=>setSelection(e.target.value)}><option value="">不使用 LoRA</option><optgroup label="单个 LoRA">{catalog.map(l=><option key={l.name} value={'lora:'+l.name} disabled={!compatible(l)}>{l.label||l.name}{!compatible(l)?'（缺失或不兼容）':''}</option>)}</optgroup><optgroup label="LoRA 组合">{presets.map(p=><option key={p.id} value={'preset:'+p.id} disabled={p.modelVersion!==modelVersion||p.loras.some(l=>l.enabled!==false&&!catalog.some(c=>c.name===l.name&&compatible(c)))}>{p.name} · {p.modelVersion}</option>)}</optgroup></Select></Field>
{loadError?<p role="alert" className="text-ws-bad">{loadError}</p>:null}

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
          <Field label="生成方式" htmlFor="ws-job-mode" hint="文生图不需要参考图；图生图会继承构图，局部重画只改遮罩内">
            <Select
              id="ws-job-mode"
              value={mode}
              onChange={(event) => setMode(event.target.value as typeof mode)}
            >
              <option value="t2i">文生图</option>
              <option value="img2img">图生图（保构图）</option>
              <option value="inpaint">局部重画（遮罩内）</option>
              <option value="edit">参考编辑（保人物/画风）</option>
            </Select>
          </Field>
          {mode !== 't2i' ? (
            <Field label="参考图" htmlFor="ws-job-ref" hint="必填。图生图 / 局部重画的底图，参考编辑的造型来源">
              <input
                id="ws-job-ref"
                type="file"
                accept="image/*"
                className="text-[12.5px]"
                onChange={(event) => setReference(event.target.files?.[0] ?? null)}
              />
            </Field>
          ) : null}
          {mode === 'inpaint' ? (
            <Field label="遮罩图" htmlFor="ws-job-mask" hint="白色=重画，黑色=保留。尺寸要和参考图一致">
              <input
                id="ws-job-mask"
                type="file"
                accept="image/*"
                className="text-[12.5px]"
                onChange={(event) => setMaskFile(event.target.files?.[0] ?? null)}
              />
            </Field>
          ) : null}
          {mode === 'img2img' || mode === 'inpaint' ? (
            <Field label="改动幅度 denoise" htmlFor="ws-job-denoise" hint="低=保守，高=接近重画；局部重画建议 0.85 以上">
              <Input
                id="ws-job-denoise"
                type="number"
                step="0.05"
                min="0"
                max="1"
                value={denoise}
                onChange={(event) => setDenoise(event.target.value)}
              />
            </Field>
          ) : null}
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
      {jobId ? <p className="mt-2 mb-0 font-ws-mono text-ws-dim">作业 {jobId}</p> : null}
      {error ? <p className="mt-2 mb-0 text-ws-bad">{error}</p> : null}
    </Card>
  );
}
