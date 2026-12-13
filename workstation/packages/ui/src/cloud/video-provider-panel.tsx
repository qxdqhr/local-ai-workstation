import { useCallback, useEffect, useId, useState } from 'react';
import { api } from '../api.ts';
import { Button, Field, Input, Select, Textarea } from '../primitives.tsx';
import { PageError } from '../shared/ui/page-feedback';

export interface VideoProvider {
  id: string;
  label: string;
  model: string;
  docs: string;
  durations: number[];
  ratios: string[];
  imageFollowsRatio: boolean;
  promptLimit: number;
  configured: boolean;
}

type VideoTask = {
  id: string;
  status: 'queued' | 'running' | 'succeeded' | 'failed';
  videoUrl?: string;
  error?: string;
};

const statusLabel: Record<VideoTask['status'], string> = {
  queued: '排队中',
  running: '生成中',
  succeeded: '已完成',
  failed: '生成失败',
};

async function readTask(response: Response): Promise<VideoTask> {
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || '无法读取云平台任务');
  return result.task;
}

export function VideoProviderPanel({ provider, active, onCheck }: {
  provider: VideoProvider;
  active: boolean;
  onCheck: () => void;
}) {
  const uid = useId();
  const { id, label, model, docs, configured } = provider;
  const storageKey = 'ws.cloud.video.' + id + '.task';
  const taskRoute = '/cloud/video-providers/' + id + '/tasks';
  const [mode, setMode] = useState<'text' | 'image'>('text');
  const [prompt, setPrompt] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [file, setFile] = useState<{ name: string; data: string }>();
  const [duration, setDuration] = useState(5);
  const [ratio, setRatio] = useState('16:9');
  const [resolution, setResolution] = useState('720P');
  const [taskId, setTaskId] = useState('');
  const [lookupId, setLookupId] = useState('');
  const [task, setTask] = useState<VideoTask>();
  const [busy, setBusy] = useState(false);
  const [imageReading, setImageReading] = useState(false);
  const [error, setError] = useState('');
  const [queryError, setQueryError] = useState('');
  const inProgress = Boolean(taskId && (!task || task.status === 'queued' || task.status === 'running'));

  const track = useCallback((next: string, initial?: VideoTask) => {
    setTaskId(next);
    setTask(initial);
    setQueryError('');
    try {
      if (next) localStorage.setItem(storageKey, next);
      else localStorage.removeItem(storageKey);
    } catch { /* Storage is optional. */ }
  }, [storageKey]);

  useEffect(() => {
    try {
      const previous = localStorage.getItem(storageKey);
      if (previous) track(previous);
    } catch { /* Storage is optional. */ }
  }, [storageKey, track]);

  useEffect(() => {
    if (!active || !configured || !taskId || !inProgress) return;
    const controller = new AbortController();
    let timer: number | undefined;
    async function poll() {
      try {
        const result = await readTask(await fetch(api(taskRoute + '/' + encodeURIComponent(taskId)), {
          signal: controller.signal, cache: 'no-store',
        }));
        if (controller.signal.aborted) return;
        setTask(result);
        setQueryError('');
        if (result.status === 'succeeded' || result.status === 'failed') return;
      } catch (reason) {
        if (controller.signal.aborted) return;
        setQueryError(reason instanceof Error ? reason.message : String(reason));
      }
      timer = window.setTimeout(() => void poll(), 15_000);
    }
    void poll();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [active, configured, inProgress, taskId, taskRoute]);

  async function selectFile(image?: File) {
    setFile(undefined);
    if (!image) return;
    if (!['image/jpeg', 'image/png'].includes(image.type) || image.size > 4 * 1024 * 1024) {
      setError('请选择不超过 4 MB 的 JPEG 或 PNG');
      return;
    }
    setImageReading(true);
    try {
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('无法读取首帧文件'));
        reader.readAsDataURL(image);
      });
      setImageUrl('');
      setFile({ name: image.name, data });
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setImageReading(false);
    }
  }

  async function submit() {
    if (busy || inProgress || !configured) return;
    setBusy(true);
    setError('');
    try {
      const result = await readTask(await fetch(api(taskRoute), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mode, prompt, duration, ratio, resolution,
          ...(mode === 'image' ? { image: file?.data || imageUrl } : {}) }),
      }));
      track(result.id, result);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid items-start gap-6" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 350px), 1fr))' }}>
      <form className="grid min-w-0 gap-4" onSubmit={event => { event.preventDefault(); void submit(); }}>
        <header className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="m-0 text-base font-semibold">{model}</h2>
          <a className="text-xs text-ws-brand underline" href={docs} target="_blank" rel="noreferrer">平台 API 文档</a>
        </header>
        {id === 'jimeng' ? <p className="m-0 text-xs text-ws-dim">官方正在下线此接口。已有权限可继续查询或提交，新接入可使用火山方舟。</p> : null}
        {!configured ? (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-ws-border p-3 text-sm">
            <span>在本机 <code>workstation/data/secrets/video-providers.json</code> 配置 {label} 凭据。</span>
            <Button type="button" onClick={onCheck}>重新检查</Button>
          </div>
        ) : null}
        <div className="flex flex-wrap items-end gap-3">
          <Field label="生成方式" htmlFor={uid + '-mode'}>
            <Select id={uid + '-mode'} value={mode} onChange={event => setMode(event.currentTarget.value === 'image' ? 'image' : 'text')}>
              <option value="text">文生视频</option>
              <option value="image">首帧图生视频</option>
            </Select>
          </Field>
          <Field label="时长（秒）" htmlFor={uid + '-duration'}>
            <Select id={uid + '-duration'} value={duration} onChange={event => setDuration(Number(event.currentTarget.value))}>
              {provider.durations.map(seconds => <option key={seconds} value={seconds}>{seconds}</option>)}
            </Select>
          </Field>
          {mode === 'text' || !provider.imageFollowsRatio ? (
            <Field label="画幅" htmlFor={uid + '-ratio'}>
              <Select id={uid + '-ratio'} value={ratio} onChange={event => setRatio(event.currentTarget.value)}>
                {provider.ratios.map(value => <option key={value}>{value}</option>)}
              </Select>
            </Field>
          ) : null}
          {id === 'wan' || id === 'ark' ? (
            <Field label="清晰度" htmlFor={uid + '-resolution'}>
              <Select id={uid + '-resolution'} value={resolution} onChange={event => setResolution(event.currentTarget.value)}>
                <option>720P</option>
                <option>1080P</option>
              </Select>
            </Field>
          ) : null}
        </div>
        {mode === 'image' ? (
          <div className="grid gap-3">
            <Field label="本地首帧" htmlFor={uid + '-file'} hint="JPEG 或 PNG，最多 4 MB。">
              <Input id={uid + '-file'} type="file" accept="image/png,image/jpeg" disabled={imageReading}
                onChange={event => void selectFile(event.currentTarget.files?.[0])} />
            </Field>
            <Field label="或填写首帧 HTTPS 地址" htmlFor={uid + '-image'}>
              <Input id={uid + '-image'} type="url" placeholder="https://" value={imageUrl}
                onChange={event => { setFile(undefined); setImageUrl(event.currentTarget.value); }} />
            </Field>
            {file ? <p className="m-0 text-xs text-ws-dim">已选择 {file.name}</p> : null}
          </div>
        ) : null}
        <Field label="视频提示词" htmlFor={uid + '-prompt'}>
          <Textarea id={uid + '-prompt'} rows={5} maxLength={provider.promptLimit}
            placeholder="描述角色动作、镜头运动与画面风格"
            value={prompt} onChange={event => setPrompt(event.currentTarget.value)} />
        </Field>
        {error ? <PageError>{error}</PageError> : null}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" tone="primary" busy={busy}
            disabled={!configured || !prompt.trim() || imageReading || (mode === 'image' && !file && !imageUrl.trim()) || inProgress}>
            提交到{label}
          </Button>
          <span className="text-xs text-ws-dim">平台可能按生成时长计费。</span>
        </div>
      </form>

      <section className="grid min-w-0 content-start gap-3 rounded-lg border border-ws-border p-4" aria-label={label + '任务'}>
        <h3 className="m-0 text-sm font-semibold">平台任务</h3>
        {taskId ? (
          <div className="grid gap-2 text-sm" role="status">
            <strong>{task ? statusLabel[task.status] : '查询中'}</strong>
            <code className="break-all text-xs text-ws-dim">{taskId}</code>
            {task?.videoUrl ? (
              <a className="text-ws-brand underline" href={task.videoUrl} target="_blank" rel="noreferrer">打开或下载视频</a>
            ) : null}
            {task?.error || queryError ? <PageError>{task?.error || queryError}</PageError> : null}
            <Button type="button" className="justify-self-start" onClick={() => track('')}>停止跟踪</Button>
          </div>
        ) : <p className="m-0 text-sm text-ws-dim">提交后在这里查看进度。</p>}
        <div className="flex flex-wrap items-end gap-2">
          <Field label="查询已知任务" htmlFor={uid + '-lookup'}>
            <Input id={uid + '-lookup'} value={lookupId} placeholder="平台任务 ID"
              onChange={event => setLookupId(event.currentTarget.value)} />
          </Field>
          <Button type="button" disabled={!configured || !/^[a-z\d_-]{1,128}$/i.test(lookupId.trim()) || busy}
            onClick={() => track(lookupId.trim())}>查询</Button>
        </div>
      </section>
    </div>
  );
}
