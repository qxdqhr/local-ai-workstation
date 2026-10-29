/**
 * 云端生成。
 *
 * 远端是一台租来的 GPU（ComfyUI），本地只负责把图传上去、把参数填进去、
 * 把 mp4 收回来。所有耗时都在远端，这里只做轮询和展示。
 */

import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.ts';
import { cloudClient, type CloudJobView } from '../shared/api/cloud-client';
import { useFormDraft } from '../shared/drafts/use-form-draft';
import { useDomainResource } from '../shared/api/use-domain-resource';
import { ListPage } from '../shared/ui/page-layout';
import { PageError, PageLoading } from '../shared/ui/page-feedback';
import { Button, Card, Field, Input, Textarea, cx } from '../primitives.tsx';


const URL_KEY = 'ws.cloud.baseUrl';
const IMAGE_KEY = 'ws.cloud.lastImage';

const DEFAULT_PROMPT =
  'anime style, a young woman with long teal-blue hair leans against a warm orange wall with her arms crossed, wearing an oversized white t-shirt and dark shorts, standing in front of a bright window with white tiles and strong warm backlight, soft rim light on her hair and shoulders, gentle confident smile looking at the camera. She slowly shifts her weight and tilts her head, her long hair sways gently, the t-shirt fabric ripples slightly, warm sunlight flickers through the window, fine dust motes drift in the air. Camera slowly pushes in with shallow depth of field, cinematic anime lighting, clean line art, high detail, smooth natural motion';

const DEFAULT_NEGATIVE =
  'blurry, low quality, distorted face, deformed hands, extra fingers, warped limbs, flicker, jitter, oversaturated, watermark, text, sudden camera cuts, morphing, melting features';


export function CloudIndex() {
  const [fieldErrors, setFieldErrors] = useState<{baseUrl?: string; positive?: string}>({});
  const draft = useFormDraft('cloud', 'wan', { baseUrl: '', positive: DEFAULT_PROMPT, negative: DEFAULT_NEGATIVE, showAdvanced: false as boolean, width: 832, height: 480, length: 33, steps: 4, cfg: 1, shift: 5 });
  const baseUrl = draft.value.baseUrl;
  const setBaseUrl = (next: string) => draft.setValue(current => ({ ...current, baseUrl: next }));
  const positive = draft.value.positive;
  const setPositive = (next: string) => draft.setValue(current => ({ ...current, positive: next }));
  const negative = draft.value.negative;
  const setNegative = (next: string) => draft.setValue(current => ({ ...current, negative: next }));
  const showAdvanced = draft.value.showAdvanced;
  const setShowAdvanced = (next: boolean | ((previous: boolean) => boolean)) => draft.setValue(current => ({ ...current, showAdvanced: typeof next === 'function' ? next(current.showAdvanced) : next }));
  const width = draft.value.width;
  const setWidth = (next: number) => draft.setValue(current => ({ ...current, width: next }));
  const height = draft.value.height;
  const setHeight = (next: number) => draft.setValue(current => ({ ...current, height: next }));
  const length = draft.value.length;
  const setLength = (next: number) => draft.setValue(current => ({ ...current, length: next }));
  const steps = draft.value.steps;
  const setSteps = (next: number) => draft.setValue(current => ({ ...current, steps: next }));
  const cfg = draft.value.cfg;
  const setCfg = (next: number) => draft.setValue(current => ({ ...current, cfg: next }));
  const shift = draft.value.shift;
  const setShift = (next: number) => draft.setValue(current => ({ ...current, shift: next }));













  const [image, setImage] = useState<{ name: string; dataUrl: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [job, setJob] = useState<CloudJobView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [healthUrl, setHealthUrl] = useState('');
  const loadHealth = useCallback((signal: AbortSignal) => healthUrl ? cloudClient.health(healthUrl, signal) : Promise.resolve(null), [healthUrl]);
  const healthResource = useDomainResource(loadHealth, 'cloud');
  const health = healthResource.data;
  const checking = healthResource.loading;
  const [jobId, setJobId] = useState(() => { try { return sessionStorage.getItem('ws:cloud:job') || ''; } catch { return ''; } });
  const loadJob = useCallback((signal: AbortSignal) => jobId ? cloudClient.job(jobId, signal) : Promise.resolve(null), [jobId]);
  const jobResource = useDomainResource(loadJob, 'cloud', undefined, jobId && (!job || job.status === 'running') ? 3000 : 0);
  useEffect(() => { if (jobResource.data) setJob(jobResource.data); }, [jobResource.data]);

  useEffect(() => {
    const savedUrl = localStorage.getItem(URL_KEY);
    if (savedUrl && !draft.recovered) setBaseUrl(savedUrl);
    const savedImage = localStorage.getItem(IMAGE_KEY);
    if (savedImage) {
      try {
        setImage(JSON.parse(savedImage) as { name: string; dataUrl: string });
      } catch {
        /* 坏数据丢掉 */
      }
    }
  }, []);

  const check = () => {
    if (!baseUrl.trim()) { setFieldErrors(current => ({...current, baseUrl: '先填远端地址'})); setError('先填远端地址'); return; }
    setFieldErrors(current => ({...current, baseUrl: undefined}));
    setHealthUrl(baseUrl.trim());
    healthResource.refresh();
  };

  const submit = useCallback(async () => {
    const url = baseUrl.trim();
    if (!url) {
      setFieldErrors(current => ({...current, baseUrl: '先填远端地址'}));
      setError('先填远端地址');
      return;
    }
    if (!image) {
      setError('先选一张首帧图');
      return;
    }
    if (!positive.trim()) {
      setFieldErrors(current => ({...current, positive: '提示词不能为空'}));
      setError('提示词不能为空');
      return;
    }
    localStorage.setItem(URL_KEY, url);
    setBusy(true);
    setError(null);
    try {
      const submitted = draft.value;
      const nextJob = await cloudClient.submit({
          url,
          imageBase64: image.dataUrl,
          filename: image.name.replace(/\.[^.]+$/, '') + '.png',
          positive,
          negative,
          width,
          height,
          length,
          steps,
          cfg,
          shift,
      });
      setJob(nextJob);
      setJobId(nextJob.id);
      try { sessionStorage.setItem('ws:cloud:job', nextJob.id); } catch { /* optional */ }
      draft.accepted(submitted);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(false);
    }
  }, [baseUrl, image, positive, negative, width, height, length, steps, cfg, shift, draft.value]);

  const onPick = useCallback((file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      const next = { name: file.name, dataUrl };
      setImage(next);
      try {
        localStorage.setItem(IMAGE_KEY, JSON.stringify(next));
      } catch {
        /* 图太大存不下不影响本次提交 */
      }
    };
    reader.readAsDataURL(file);
  }, []);

  const running = job?.status === 'running';

  return (
    <ListPage className="text-ws-text">
      {draft.recovered ? <PageLoading>已恢复云端表单草稿。</PageLoading> : null}
      {draft.conflict ? <PageError>另一窗口修改了草稿，已暂停自动写入。请先保留当前内容。</PageError> : null}
      {healthResource.error || jobResource.error ? <PageError task="无法读取云端状态" recovery="核对远端地址与服务状态后重试；已有任务不会重新提交。" onRetry={() => { healthResource.refresh(); jobResource.refresh(); }}>{healthResource.error || jobResource.error}</PageError> : null}
      <header className="mb-5 flex flex-wrap items-start justify-between gap-y-3">
        <div className="min-w-0">
          <h1 className="m-0 text-[22px] font-semibold">云端生成</h1>
          <p className="mt-2 mb-0 max-w-[68ch] leading-relaxed text-ws-dim">
            把首帧和提示词送到远端那台 48G 显卡上，用 Wan2.2 出图生视频，完成后把 mp4 拉回来。
          </p>
        </div>
        {job ? <StatusPill job={job} /> : null}
      </header>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(360px,460px)]">
        <section className="grid content-start gap-4">
          <Card title="远端">
            <div className="flex flex-wrap items-end gap-2">
              <Field label="ComfyUI 地址" error={fieldErrors.baseUrl || healthResource.error || undefined} hint="公网可访问的那个地址，带 http:// 或 https://">
                <Input
                  value={baseUrl}
                    onChange={(event) => { setBaseUrl(event.target.value); setFieldErrors(current => ({...current, baseUrl: undefined})); }}
                  placeholder="https://8188-cpod-xxxx-s3.pod.compshare.cn"
                  spellCheck={false}
                />
              </Field>
              <Button onClick={() => void check()} busy={checking}>
                测连接
              </Button>
            </div>
            {health ? (
              <p className={cx('m-0 text-[12.5px]', health.ok ? 'text-ws-ok' : 'text-ws-bad')}>
                {health.ok ? '已连上：' : '连不上：'}
                {health.detail}
              </p>
            ) : null}
          </Card>

          <Card title="首帧与提示词">
            <label className="grid gap-2">
              <span className="text-[12.5px] text-ws-dim">首帧图片（也就是动画的第 1 帧）</span>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => onPick(event.target.files?.[0] ?? null)}
                className="text-[12.5px]"
              />
            </label>
            {image ? (
              <img src={image.dataUrl} alt="首帧预览" className="max-h-[240px] w-auto rounded-lg border border-ws-border" />
            ) : null}

            <Field label="提示词" error={fieldErrors.positive} hint="画面 + 动作 + 运镜，英文更稳">
              <Textarea rows={6} value={positive} onChange={(event) => { setPositive(event.target.value); setFieldErrors(current => ({...current, positive: undefined})); }} />
            </Field>

            <Button
              type="button"
              className="justify-self-start text-[12.5px] text-ws-dim hover:text-ws-text"
              onClick={() => setShowAdvanced((prev) => !prev)}
            >
              {showAdvanced ? '收起高级参数' : '展开高级参数'}
            </Button>

            {showAdvanced ? (
              <div className="grid gap-3">
                <Field label="负向提示词">
                  <Textarea rows={3} value={negative} onChange={(event) => setNegative(event.target.value)} />
                </Field>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <Field label="宽">
                    <Input type="number" value={width} onChange={(event) => setWidth(Number(event.target.value) || 832)} />
                  </Field>
                  <Field label="高">
                    <Input type="number" value={height} onChange={(event) => setHeight(Number(event.target.value) || 480)} />
                  </Field>
                  <Field label="帧数">
                    <Input type="number" value={length} onChange={(event) => setLength(Number(event.target.value) || 33)} />
                  </Field>
                  <Field label="步数">
                    <Input type="number" value={steps} onChange={(event) => setSteps(Number(event.target.value) || 4)} />
                  </Field>
                  <Field label="cfg">
                    <Input type="number" step="0.1" value={cfg} onChange={(event) => setCfg(Number(event.target.value) || 1)} />
                  </Field>
                  <Field label="shift">
                    <Input type="number" step="0.5" value={shift} onChange={(event) => setShift(Number(event.target.value) || 5)} />
                  </Field>
                </div>
              </div>
            ) : null}

            {error ? <PageError task="云端生成未完成" recovery="检查首帧图、远端地址和提示词；按错误详情修正后，再点生成。">{error}</PageError> : null}

            <div className="flex flex-wrap items-center gap-2">
              <Button tone="primary" onClick={() => void submit()} busy={busy} disabled={running}>
                {running ? '远端生成中…' : '提交生成'}
              </Button>
              <span className="text-[12px] text-ws-dim">
                832×480 / 33 帧 大约 1 分钟；720p 会慢三四倍。
              </span>
            </div>
          </Card>
        </section>

        <section className="grid content-start gap-4">
          <Card title="产物">
            {job?.videoUrl ? (
              <video
                src={api(job.videoUrl)}
                controls
                playsInline
                className="w-full rounded-lg border border-ws-border bg-black"
                poster={job.posterUrl ? api(job.posterUrl) : undefined}
              />
            ) : (
              <p className="m-0 text-[13px] text-ws-dim">
                {job ? '还在跑，完成后这里会出现成片。' : '还没有产物。提交一次就有了。'}
              </p>
            )}
            {job ? (
              <div className="grid gap-1 text-[12.5px] text-ws-dim">
                <span>
                  {job.phase} · {job.message}
                </span>
                {job.error ? <span className="text-ws-bad">{job.error}</span> : null}
                {job.videoUrl ? (
                  <a href={api(job.videoUrl)} download className="text-ws-brand hover:underline">
                    下载 mp4
                  </a>
                ) : null}
              </div>
            ) : null}
          </Card>
        </section>
      </div>
    </ListPage>
  );
}

function StatusPill({ job }: { job: CloudJobView }) {
  const tone = job.status === 'succeeded' ? 'ok' : job.status === 'failed' ? 'bad' : 'warn';
  const label = job.status === 'succeeded' ? '已完成' : job.status === 'failed' ? '失败' : '进行中';
  return (
    <span
      className={cx(
        'inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2.5 py-1 text-[12px]',
        tone === 'ok' && 'text-ws-ok',
        tone === 'bad' && 'text-ws-bad',
        tone === 'warn' && 'text-ws-warn',
      )}
    >
      {label}
    </span>
  );
}
