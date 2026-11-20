"use client";

import { useCallback, useEffect, useState } from 'react';
import { Button, Checkbox, Field, Input, Select, Textarea } from '../primitives';
import { PageError, PageLoading } from '../shared/ui/page-feedback';
import { request } from '../shared/api/request';
import { api } from '../api';

interface MeishiCast {
  key: string;
  name: string;
  roman: string;
  color: string;
}

interface MeishiResearch {
  id: string;
  title: string;
  source: string;
  url: string;
  coverUrl: string | null;
}

interface MeishiHistory {
  id: string;
  createdAt: string;
  castName: string;
  sides: 'single' | 'duplex';
  card: FormState;
}

type CoverMode = 'research' | 'upload' | 'none';

interface FormState {
  customMode: boolean;
  castKey: string;
  customName: string;
  customRoman: string;
  customColor: string;
  ownerName: string;
  ownerRoman: string;
  song: string;
  message: string;
  sns: string;
  qr: boolean;
  size: 'h91x55' | 'v54x86';
  sides: 'single' | 'duplex';
  template: 'simple' | 'gradient';
  coverMode: CoverMode;
  researchId: string;
  coverPath: string;
}

const freshForm = (): FormState => ({
  customMode: false,
  castKey: 'hanami_saki',
  customName: '',
  customRoman: '',
  customColor: '#d94f4f',
  ownerName: '',
  ownerRoman: '',
  song: '',
  message: '',
  sns: '',
  qr: false,
  size: 'h91x55',
  sides: 'duplex',
  template: 'gradient',
  coverMode: 'none',
  researchId: '',
  coverPath: '',
});

function formFromCard(card: Partial<FormState> & { castKey?: string; customCast?: { name: string; roman: string; color: string }; coverMode?: CoverMode }): FormState {
  const base = freshForm();
  if (card.customCast) {
    return {
      ...base,
      customMode: true,
      customName: card.customCast.name ?? '',
      customRoman: card.customCast.roman ?? '',
      customColor: card.customCast.color ?? '#888888',
      ownerName: card.ownerName ?? '',
      ownerRoman: card.ownerRoman ?? '',
      song: card.song ?? '',
      message: card.message ?? '',
      sns: card.sns ?? '',
      qr: Boolean(card.qr),
      size: card.size ?? 'h91x55',
      sides: card.sides ?? 'duplex',
      template: card.template ?? 'gradient',
      coverMode: card.coverMode ?? 'none',
      researchId: card.researchId ?? '',
      coverPath: card.coverPath ?? '',
    };
  }
  return {
    ...base,
    customMode: false,
    castKey: card.castKey ?? base.castKey,
    ownerName: card.ownerName ?? '',
    ownerRoman: card.ownerRoman ?? '',
    song: card.song ?? '',
    message: card.message ?? '',
    sns: card.sns ?? '',
    qr: Boolean(card.qr),
    size: card.size ?? 'h91x55',
    sides: card.sides ?? 'duplex',
    template: card.template ?? 'gradient',
    coverMode: card.coverMode ?? 'none',
    researchId: card.researchId ?? '',
    coverPath: card.coverPath ?? '',
  };
}

function formatWhen(iso: string): string {
  try {
    return new Date(iso).toLocaleString('zh-CN', { hour12: false });
  } catch {
    return iso;
  }
}

export function MeishiPage() {
  const [casts, setCasts] = useState<MeishiCast[]>([]);
  const [research, setResearch] = useState<MeishiResearch[]>([]);
  const [history, setHistory] = useState<MeishiHistory[]>([]);
  const [form, setForm] = useState<FormState>(freshForm);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [resultId, setResultId] = useState<string | null>(null);
  const [resultSides, setResultSides] = useState<'single' | 'duplex'>('duplex');
  const [uploadPreview, setUploadPreview] = useState('');

  const patch = useCallback((part: Partial<FormState>) => setForm((prev) => ({ ...prev, ...part })), []);

  const reloadMeta = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [castRes, researchRes, historyRes] = await Promise.all([
        request<{ items: MeishiCast[] }>('/meishi/casts'),
        request<{ items: MeishiResearch[] }>('/meishi/research'),
        request<{ items: MeishiHistory[] }>('/meishi'),
      ]);
      setCasts(castRes.items);
      setResearch(researchRes.items);
      setHistory(historyRes.items);
      setForm((prev) => (prev.researchId || !researchRes.items[0] ? prev : { ...prev, researchId: researchRes.items[0].id }));
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void reloadMeta(); }, [reloadMeta]);

  const buildPayload = (coverPath = form.coverPath) => {
    const base = {
      ownerName: form.ownerName,
      ownerRoman: form.ownerRoman,
      song: form.song,
      message: form.message,
      sns: form.sns,
      qr: form.qr,
      size: form.size,
      sides: form.sides,
      template: form.template,
      coverMode: form.coverMode,
      researchId: form.coverMode === 'research' ? form.researchId : undefined,
      coverPath: form.coverMode === 'upload' ? coverPath : undefined,
    };
    if (form.customMode) {
      return {
        ...base,
        customCast: { name: form.customName, roman: form.customRoman, color: form.customColor },
      };
    }
    return { ...base, castKey: form.castKey };
  };

  const onUpload = async (file: File | null) => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.onerror = () => reject(reader.error ?? new Error('读取失败'));
        reader.readAsDataURL(file);
      });
      setUploadPreview(dataUrl);
      const upload = await request<{ path: string }>('/meishi/upload', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      patch({ coverMode: 'upload', coverPath: upload.path });
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  };

  const onRender = async () => {
    setBusy(true);
    setError('');
    try {
      const payload = buildPayload();
      const result = await request<{ id: string; sides: 'single' | 'duplex' }>('/meishi/render', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      setResultId(result.id);
      setResultSides(form.sides);
      const historyRes = await request<{ items: MeishiHistory[] }>('/meishi');
      setHistory(historyRes.items);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  };

  const onDelete = async (id: string) => {
    setBusy(true);
    setError('');
    try {
      await request(`/meishi?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      setHistory((items) => items.filter((item) => item.id !== id));
      if (resultId === id) setResultId(null);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  };

  const imgUrl = (id: string, name: string) => api(`/meishi/file?id=${encodeURIComponent(id)}&name=${name}`);

  if (loading) return <PageLoading>加载名片制作…</PageLoading>;

  return (
    <div className="flex h-full min-h-0 flex-col px-4 py-5 sm:px-7">
      {error ? <PageError task="名片操作" onRetry={reloadMeta}>{error}</PageError> : null}

      <div className="mt-4 grid min-h-0 flex-1 gap-6 lg:grid-cols-[minmax(280px,360px)_1fr]">
        <section className="flex flex-col gap-4 overflow-y-auto pr-1">
          <Field label="推し">
            <div className="flex flex-col gap-2">
              <Checkbox label="手填推し" checked={form.customMode} onChange={(event) => patch({ customMode: event.target.checked })} />
              {form.customMode ? (
                <div className="grid gap-2">
                  <Input value={form.customName} placeholder="中文名" onChange={(event) => patch({ customName: event.target.value })} />
                  <Input value={form.customRoman} placeholder="罗马音" onChange={(event) => patch({ customRoman: event.target.value })} />
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-ws-dim">代表色</span>
                    <input type="color" value={form.customColor} onChange={(event) => patch({ customColor: event.target.value })} className="h-9 w-14 cursor-pointer rounded border border-ws-border bg-ws-bg" />
                  </div>
                </div>
              ) : (
                <Select value={form.castKey} onChange={(event) => patch({ castKey: event.target.value })}>
                  {casts.map((cast) => (
                    <option key={cast.key} value={cast.key}>{cast.name}</option>
                  ))}
                </Select>
              )}
            </div>
          </Field>

          <Field label="名字"><Input value={form.ownerName} onChange={(event) => patch({ ownerName: event.target.value })} /></Field>
          <Field label="罗马音"><Input value={form.ownerRoman} onChange={(event) => patch({ ownerRoman: event.target.value })} /></Field>
          <Field label="喜欢的曲"><Input value={form.song} onChange={(event) => patch({ song: event.target.value })} /></Field>
          <Field label="一句话"><Textarea rows={2} value={form.message} onChange={(event) => patch({ message: event.target.value })} /></Field>
          <Field label="SNS">
            <div className="flex flex-col gap-2">
              <Input value={form.sns} onChange={(event) => patch({ sns: event.target.value })} />
              <Checkbox label="生成二维码" checked={form.qr} onChange={(event) => patch({ qr: event.target.checked })} />
            </div>
          </Field>

          <Field label="尺寸">
            <div className="flex flex-col gap-1 text-sm">
              <label className="flex items-center gap-2"><input type="radio" checked={form.size === 'h91x55'} onChange={() => patch({ size: 'h91x55' })} />91×55 横版</label>
              <label className="flex items-center gap-2"><input type="radio" checked={form.size === 'v54x86'} onChange={() => patch({ size: 'v54x86' })} />54×86 竖版</label>
            </div>
          </Field>

          <Field label="面数">
            <div className="flex flex-col gap-1 text-sm">
              <label className="flex items-center gap-2"><input type="radio" checked={form.sides === 'single'} onChange={() => patch({ sides: 'single' })} />单面</label>
              <label className="flex items-center gap-2"><input type="radio" checked={form.sides === 'duplex'} onChange={() => patch({ sides: 'duplex' })} />双面</label>
            </div>
          </Field>

          <Field label="模板">
            <div className="flex flex-col gap-1 text-sm">
              <label className="flex items-center gap-2"><input type="radio" checked={form.template === 'simple'} onChange={() => patch({ template: 'simple' })} />简约</label>
              <label className="flex items-center gap-2"><input type="radio" checked={form.template === 'gradient'} onChange={() => patch({ template: 'gradient' })} />推し色渐变</label>
            </div>
          </Field>

          <Field label="封面">
            <div className="flex flex-col gap-2 text-sm">
              <label className="flex items-center gap-2"><input type="radio" checked={form.coverMode === 'research'} onChange={() => patch({ coverMode: 'research' })} />外部选题库</label>
              {form.coverMode === 'research' ? (
                <Select value={form.researchId} onChange={(event) => patch({ researchId: event.target.value })}>
                  {research.map((item) => (
                    <option key={item.id} value={item.id}>{item.title}</option>
                  ))}
                </Select>
              ) : null}
              <label className="flex items-center gap-2"><input type="radio" checked={form.coverMode === 'upload'} onChange={() => patch({ coverMode: 'upload' })} />本地上传</label>
              {form.coverMode === 'upload' ? (
                <input type="file" accept="image/*" onChange={(event) => void onUpload(event.target.files?.[0] ?? null)} className="text-sm" />
              ) : null}
              {uploadPreview ? <img src={uploadPreview} alt="上传预览" className="max-h-24 object-contain" /> : null}
              <label className="flex items-center gap-2"><input type="radio" checked={form.coverMode === 'none'} onChange={() => patch({ coverMode: 'none' })} />不用图</label>
            </div>
          </Field>

          <Button tone="primary" busy={busy} disabled={busy} onClick={() => void onRender()}>生成名片</Button>
        </section>

        <section className="flex min-h-0 flex-col gap-3 border-t border-ws-border pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <h2 className="m-0 text-sm font-semibold">预览</h2>
          {resultId ? (
            <div className="flex min-h-0 flex-1 flex-wrap items-start gap-4 overflow-y-auto">
              <img src={imgUrl(resultId, 'preview')} alt="名片预览" className="max-h-[420px] border border-ws-border object-contain" />
              {resultSides === 'duplex' ? (
                <>
                  <img src={imgUrl(resultId, 'front')} alt="正面" className="max-h-[320px] border border-ws-border object-contain" />
                  <img src={imgUrl(resultId, 'back')} alt="反面" className="max-h-[320px] border border-ws-border object-contain" />
                </>
              ) : (
                <img src={imgUrl(resultId, 'card')} alt="单面" className="max-h-[320px] border border-ws-border object-contain" />
              )}
            </div>
          ) : (
            <p className="m-0 text-sm text-ws-dim">填写左侧表单后点「生成名片」。</p>
          )}
        </section>
      </div>

      <section className="mt-6 border-t border-ws-border pt-4">
        <h2 className="m-0 mb-3 text-sm font-semibold">历史（最近 20 条）</h2>
        {history.length ? (
          <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {history.map((item) => (
              <li key={item.id} className="flex items-center gap-3 border-t border-ws-border pt-2 first:border-t-0 first:pt-0">
                <button type="button" className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => { setForm(formFromCard(item.card)); setResultId(item.id); setResultSides(item.sides); }}>
                  <img src={imgUrl(item.id, 'preview')} alt="" className="h-14 w-24 shrink-0 border border-ws-border object-cover" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{item.castName}</span>
                    <span className="block text-xs text-ws-dim">{formatWhen(item.createdAt)}</span>
                  </span>
                </button>
                <Button tone="danger" busy={busy} onClick={() => void onDelete(item.id)}>删除</Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="m-0 text-sm text-ws-dim">还没有历史记录。</p>
        )}
      </section>
    </div>
  );
}