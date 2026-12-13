'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import { api } from '../api';
import { Button, Checkbox, Dialog, Field, Input, Tabs, Textarea, Toast } from '../primitives';
import { PageError, PageLoading } from '../shared/ui/page-feedback';
import { ListPage } from '../shared/ui/page-layout';
import {
  draftPublish,
  fetchPublishOverview,
  patchPublishRecord,
  retryPublishRecord,
  savePublishSettings,
  uploadPublishRecord,
  type PublishRecord,
  type PublishSettings,
  type PublishVisibility,
} from './publish-client';

const BILI_UPLOAD_MANAGER = 'https://member.bilibili.com/platform/upload-manager/article';

function statusText(status: string): { label: string; className: string } {
  const map: Record<string, { label: string; className: string }> = {
    draft: { label: '草稿', className: 'text-ws-dim' },
    uploading: { label: '上传中', className: 'text-ws-warn' },
    submitted: { label: '已提交', className: 'text-ws-dim' },
    reviewing: { label: '审核中', className: 'text-ws-warn' },
    published: { label: '已发布', className: 'text-ws-ok' },
    rejected: { label: '未通过', className: 'text-ws-bad' },
    failed: { label: '失败', className: 'text-ws-bad' },
  };
  return map[status] ?? { label: status, className: 'text-ws-dim' };
}

function pathFromDataTransfer(dt: DataTransfer): string | null {
  const plain = dt.getData('text')?.trim() ?? dt.getData('text/plain')?.trim();
  if (plain && /[\\/]/.test(plain) && /\.mp4$/i.test(plain)) {
    return plain;
  }
  const uri = dt.getData('text/uri-list')?.split('\n').find((line) => line.trim() && !line.startsWith('#'))?.trim();
  if (uri?.startsWith('file:///')) {
    try {
      const raw = decodeURIComponent(uri.replace(/^file:\/\//, ''));
      return raw.replace(/\//g, '\\').replace(/^\\([A-Za-z]):/, '$1:');
    } catch {
      return null;
    }
  }
  return null;
}

function pathFromFile(file: File): string | null {
  const row = file as File & { path?: string };
  return typeof row.path === 'string' && row.path.trim() ? row.path.trim() : null;
}

function biliRows(list: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(list)) return list.filter((row): row is Record<string, unknown> => row && typeof row === 'object');
  if (list && typeof list === 'object') {
    const row = list as Record<string, unknown>;
    if (Array.isArray(row.items)) return row.items.filter((v): v is Record<string, unknown> => v && typeof v === 'object');
    if (Array.isArray(row.data)) return row.data.filter((v): v is Record<string, unknown> => v && typeof v === 'object');
  }
  return [];
}

function coverUrl(record: PublishRecord): string | null {
  if (record.coverAvailable === false || !record.coverPath || !record.projectName) return null;
  // 2026-11-20：原来用 includes('pages/') 判断，Windows 反斜杠路径永远匹配不上，
  // 于是把 pages/page_01.png 拼成了 page_01.png，接口 404（控制台一直报加载失败）。
  const normalized = record.coverPath.replace(/\\/g, '/');
  const file = normalized.split('/').pop() ?? '';
  if (!file) return null;
  const inPages = /(^|\/)pages\//.test(normalized) || /^page_\d+\.(png|jpe?g|webp)$/i.test(file);
  const name = inPages ? `pages/${file}` : file;
  return api(`/comic/${encodeURIComponent(record.projectName)}/assets?name=${encodeURIComponent(name)}&w=120`);
}

function formatWhen(iso?: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isFinite(d.getTime()) ? d.toLocaleString('zh-CN', { hour12: false }) : iso;
}

interface DraftForm {
  title: string;
  tags: string[];
  desc: string;
  coverPath: string;
  visibility: PublishVisibility;
  projectName: string;
  videoPath: string;
}

function recordToForm(record: PublishRecord): DraftForm {
  return {
    title: record.title,
    tags: [...record.tags],
    desc: record.desc,
    coverPath: record.coverPath,
    visibility: record.visibility,
    projectName: record.projectName,
    videoPath: record.videoPath,
  };
}

export default function PublishPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [records, setRecords] = useState<PublishRecord[]>([]);
  const [biliList, setBiliList] = useState<unknown>(null);
  const [biliListCount, setBiliListCount] = useState<number | null>(null);
  const [settings, setSettings] = useState<PublishSettings | null>(null);
  const [todayCount, setTodayCount] = useState(0);
  const [dailyLimit, setDailyLimit] = useState(5);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState<DraftForm | null>(null);
  const [tagInput, setTagInput] = useState('');
  const [pathInput, setPathInput] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // 2026-11-20：四块平铺改成 tab 承装（上传 / 记录 / B 站稿件 / 设置）
  const [tab, setTab] = useState<'upload' | 'records' | 'bili' | 'settings'>('upload');
  const [settingsDraft, setSettingsDraft] = useState<PublishSettings | null>(null);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [toast, setToast] = useState<{ tone: 'ok' | 'warn' | 'bad'; title: string; description?: string } | null>(null);
  const [pageCoverById, setPageCoverById] = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const coverFileRef = useRef<HTMLInputElement>(null);

  const reload = useCallback(async () => {
    setError('');
    try {
      const data = await fetchPublishOverview();
      setRecords(data.records ?? []);
      setBiliList(data.biliList);
      setBiliListCount(data.biliListCount);
      setSettings(data.settings);
      setTodayCount(data.todayCount);
      setDailyLimit(data.dailyLimit);
      if (!settingsDraft) setSettingsDraft(data.settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [settingsDraft]);

  useEffect(() => {
    void reload();
    const timer = setInterval(() => void reload(), 60_000);
    return () => clearInterval(timer);
  }, [reload]);

  const selected = useMemo(() => records.find((r) => r.id === selectedId) ?? null, [records, selectedId]);

  const submittedRows = useMemo(
    () => records.filter((r) => ['submitted', 'reviewing', 'published', 'rejected', 'uploading'].includes(r.status)),
    [records],
  );
  const failedRows = useMemo(() => records.filter((r) => r.status === 'failed'), [records]);
  const biliRowsList = useMemo(() => biliRows(biliList), [biliList]);

  const selectRecord = useCallback((record: PublishRecord) => {
    setSelectedId(record.id);
    setForm(recordToForm(record));
    setPathInput(record.videoPath);
    if (record.coverPath) {
      setPageCoverById((prev) => ({ ...prev, [record.id]: record.coverPath }));
    }
  }, []);

  const createDraft = useCallback(async (videoPath: string) => {
    const trimmed = videoPath.trim();
    if (!trimmed) {
      setError('请提供成片 mp4 的完整路径');
      return;
    }
    setDrafting(true);
    setError('');
    try {
      const result = await draftPublish(trimmed, settings?.defaultVisibility ?? 'public');
      selectRecord(result.record);
      await reload();
      setToast({ tone: 'ok', title: '草稿已创建', description: result.record.title });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setDrafting(false);
    }
  }, [reload, selectRecord, settings?.defaultVisibility]);

  const onDrop = useCallback((event: DragEvent) => {
    event.preventDefault();
    setDragOver(false);
    const pathFromDt = pathFromDataTransfer(event.dataTransfer);
    const file = event.dataTransfer.files?.[0];
    const path = pathFromDt ?? (file ? pathFromFile(file) : null);
    if (path) {
      setPathInput(path);
      void createDraft(path);
      return;
    }
    if (file?.name) {
      setPathInput(file.name);
      setError('浏览器未提供完整路径，请在上方的路径框粘贴本地 mp4 绝对路径后回车');
    }
  }, [createDraft]);

  const addTag = useCallback(() => {
    const value = tagInput.trim();
    if (!value || !form) return;
    if (form.tags.length >= 10) return;
    if (form.tags.includes(value)) {
      setTagInput('');
      return;
    }
    setForm({ ...form, tags: [...form.tags, value] });
    setTagInput('');
  }, [form, tagInput]);

  const removeTag = useCallback((tag: string) => {
    if (!form) return;
    setForm({ ...form, tags: form.tags.filter((t) => t !== tag) });
  }, [form]);

  const usePageCover = useCallback(() => {
    if (!form || !selectedId) return;
    const cover = pageCoverById[selectedId];
    if (cover) setForm({ ...form, coverPath: cover });
  }, [form, pageCoverById, selectedId]);

  const doUpload = useCallback(async () => {
    if (!selected || !form) return;
    setConfirmOpen(false);
    setUploading(true);
    setError('');
    try {
      await patchPublishRecord(selected.id, {
        title: form.title.slice(0, 80),
        tags: form.tags.slice(0, 10),
        desc: form.desc.slice(0, 2000),
        coverPath: form.coverPath,
        visibility: form.visibility,
      });
      const result = await uploadPublishRecord(selected.id, { confirm: true });
      const record = (result.record as PublishRecord | undefined) ?? selected;
      const bvid = record.bvid;
      const privacy = record.visibility === 'private' ? '（私密稿）' : '';
      setToast({
        tone: 'ok',
        title: bvid ? `已提交，${bvid} ${privacy}`.trim() : `已提交${privacy}`,
        description: record.dryRun ? 'dry-run 未真实投稿' : undefined,
      });
      await reload();
      if (record.id) {
        const fresh = (await fetchPublishOverview()).records.find((r) => r.id === record.id);
        if (fresh) selectRecord(fresh);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      await reload();
    } finally {
      setUploading(false);
    }
  }, [form, reload, selectRecord, selected]);

  const doRetry = useCallback(async (id: string) => {
    setUploading(true);
    setError('');
    try {
      await retryPublishRecord(id);
      setToast({ tone: 'ok', title: '已重新排队上传' });
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setUploading(false);
    }
  }, [reload]);

  const saveSettings = useCallback(async () => {
    if (!settingsDraft) return;
    setSettingsSaving(true);
    try {
      const result = await savePublishSettings(settingsDraft);
      setSettings(result.settings);
      setSettingsDraft(result.settings);
      setToast({ tone: 'ok', title: '设置已保存' });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSettingsSaving(false);
    }
  }, [settingsDraft]);

  if (loading) return <PageLoading>加载投稿…</PageLoading>;

  const thumbSrc = selected && form ? coverUrl({
    ...selected, coverPath: form.coverPath, projectName: form.projectName,
    coverAvailable: selected.coverPath === form.coverPath && selected.projectName === form.projectName
      ? selected.coverAvailable : undefined,
  }) : null;

  return (
    <ListPage className="flex h-full min-h-0 flex-col gap-4 pb-6">
      <header className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="m-0 text-xs text-ws-dim">
          今日 {todayCount}/{dailyLimit} 条 · B 站稿件 {biliListCount ?? '—'} 条
        </p>
      </header>

      <Tabs
        label="投稿分区"
        value={tab}
        onChange={(key) => setTab(key as typeof tab)}
        items={[
          { key: 'upload', label: '上传' },
          { key: 'records', label: '记录' },
          { key: 'bili', label: 'B 站稿件' },
          { key: 'settings', label: '设置' },
        ]}
      />

      {tab === 'settings' && settingsDraft ? (
        <section className="grid gap-3 border border-ws-border p-4 md:grid-cols-2" aria-label="投稿设置">
          <Field label="每日上限" htmlFor="pub-daily-limit">
            <Input id="pub-daily-limit" type="number" min={1} max={20} value={settingsDraft.dailyLimit} onChange={(e) => setSettingsDraft({ ...settingsDraft, dailyLimit: Number(e.target.value) })} />
          </Field>
          <Field label="失败重试" htmlFor="pub-retries">
            <Input id="pub-retries" type="number" min={0} max={5} value={settingsDraft.retries} onChange={(e) => setSettingsDraft({ ...settingsDraft, retries: Number(e.target.value) })} />
          </Field>
          <Field label="默认可见性" htmlFor="pub-default-vis">
            <select id="pub-default-vis" className="box-border w-full rounded-lg border border-ws-border bg-ws-bg px-2.5 py-1.5 text-sm" value={settingsDraft.defaultVisibility} onChange={(e) => setSettingsDraft({ ...settingsDraft, defaultVisibility: e.target.value as PublishVisibility })}>
              <option value="public">直接公开</option>
              <option value="private">先私密</option>
            </select>
          </Field>
          <div className="flex items-end">
            <Checkbox label="后台轮询 B 站审核状态" checked={settingsDraft.statusPoll} onChange={(e) => setSettingsDraft({ ...settingsDraft, statusPoll: e.target.checked })} />
          </div>
          <div className="md:col-span-2 flex gap-2">
            <Button tone="primary" busy={settingsSaving} onClick={() => void saveSettings()}>保存设置</Button>
          </div>
        </section>
      ) : null}

      {toast ? (
        <div className="max-w-xl">
          <Toast tone={toast.tone} title={toast.title} description={toast.description} />
        </div>
      ) : null}
      {error ? <PageError>{error}</PageError> : null}

      {tab === 'upload' ? (
      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-2">
        {/* 待投稿拖拽 */}
        <section className="flex min-h-0 flex-col gap-2 border border-ws-border p-4" aria-label="待投稿">
          <h2 className="m-0 text-sm font-semibold">待投稿</h2>
          <Field label="视频路径（可粘贴绝对路径）" htmlFor="pub-video-path">
            <Input
              id="pub-video-path"
              value={pathInput}
              onChange={(e) => setPathInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void createDraft(pathInput);
              }}
              placeholder="D:\Local_AI\projects\comic\...\animate\*.mp4"
              className="font-ws-mono text-xs"
            />
          </Field>
          <LoginDropZone
            dragOver={dragOver}
            busy={drafting}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onPick={() => fileRef.current?.click()}
          />
          <input ref={fileRef} type="file" accept="video/mp4,.mp4" hidden onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const path = pathFromFile(file);
            if (path) {
              setPathInput(path);
              void createDraft(path);
            } else {
              setPathInput(file.name);
              setError('请确认上方路径为完整绝对路径后按 Enter');
            }
            e.target.value = '';
          }} />
        </section>

        {/* 详情表单 */}
        <section className="flex min-h-0 flex-col gap-3 overflow-y-auto border border-ws-border p-4" aria-label="投稿详情">
          <h2 className="m-0 text-sm font-semibold">详情</h2>
          {!form || !selected ? (
            <p className="m-0 text-sm text-ws-dim">拖入或选择成片后在此编辑元数据。</p>
          ) : (
            <>
              <Field label={`标题（${form.title.length}/80）`} htmlFor="pub-title">
                <Input id="pub-title" maxLength={80} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </Field>
              <div className="grid gap-1.5">
                <span className="text-ws-dim">标签（{form.tags.length}/10）</span>
                <div className="flex flex-wrap gap-1.5">
                  {form.tags.map((tag) => (
                    <button key={tag} type="button" className="inline-flex items-center gap-1 border border-ws-border px-2 py-0.5 text-xs" onClick={() => removeTag(tag)}>
                      {tag}
                      <X size={12} aria-hidden />
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input value={tagInput} placeholder="输入后回车添加" onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }} />
                  <Button onClick={addTag}>添加</Button>
                </div>
              </div>
              <Field label={`简介（${form.desc.length}/2000）`} htmlFor="pub-desc">
                <Textarea id="pub-desc" rows={5} maxLength={2000} value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} />
              </Field>
              <div className="grid gap-2">
                <span className="text-ws-dim">封面</span>
                <div className="flex flex-wrap items-start gap-3">
                  {thumbSrc ? <img src={thumbSrc} alt="" className="h-24 w-auto border border-ws-border object-contain" /> : <span className="text-xs text-ws-dim">无封面预览</span>}
                  <div className="flex flex-col gap-2">
                    <Button onClick={usePageCover} disabled={!form.projectName}>用第 1 页</Button>
                    <Button onClick={() => coverFileRef.current?.click()}>上传其它</Button>
                    <input ref={coverFileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => {
                      const file = e.target.files?.[0];
                      const path = file ? pathFromFile(file) : null;
                      if (path) setForm({ ...form, coverPath: path });
                      else if (file) setError('请手动填写封面图片的本地绝对路径');
                      e.target.value = '';
                    }} />
                    {form.coverPath ? <code className="text-xs text-ws-dim break-all">{form.coverPath}</code> : null}
                  </div>
                </div>
              </div>
              <fieldset className="m-0 border-0 p-0">
                <legend className="mb-1 text-ws-dim">可见性</legend>
                <label className="mr-4 text-sm">
                  <input type="radio" name="pub-vis" checked={form.visibility === 'public'} onChange={() => setForm({ ...form, visibility: 'public' })} /> 直接公开
                </label>
                <label className="text-sm">
                  <input type="radio" name="pub-vis" checked={form.visibility === 'private'} onChange={() => setForm({ ...form, visibility: 'private' })} /> 先私密（之后去 B 站改）
                </label>
              </fieldset>
              {form.visibility === 'private' ? (
                <p className="m-0 text-xs text-ws-dim">
                  <a href={BILI_UPLOAD_MANAGER} target="_blank" rel="noreferrer" className="text-ws-brand underline">去 B 站改可见性</a>
                </p>
              ) : null}
              <div className="mt-auto pt-2">
                <Button tone="primary" busy={uploading} disabled={selected.status !== 'draft'} onClick={() => setConfirmOpen(true)}>
                  {uploading ? '上传中…' : '上传到 B 站'}
                </Button>
              </div>
            </>
          )}
        </section>

      </div>
      ) : null}

      {tab === 'records' ? (
        <section className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto border border-ws-border p-4" aria-label="本站记录">
          <h2 className="m-0 text-sm font-semibold">已提交</h2>
          <RecordList rows={submittedRows} onSelect={selectRecord} selectedId={selectedId} />
          <h2 className="m-0 border-t border-ws-border pt-3 text-sm font-semibold">失败</h2>
          <RecordList rows={failedRows} onSelect={selectRecord} selectedId={selectedId} onRetry={(id) => void doRetry(id)} retryDisabled={uploading} />
        </section>

      ) : null}

      {tab === 'bili' ? (
        <section className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto border border-ws-border p-4" aria-label="B 站稿件">
          <h2 className="m-0 text-sm font-semibold">B 站稿件</h2>
          {biliRowsList.length ? biliRowsList.map((row, index) => {
            const bvid = String(row.bvid ?? row.BVID ?? `row-${index}`);
            const title = String(row.title ?? row.name ?? bvid);
            const state = String(row.status ?? row.state ?? '—');
            const play = row.play ?? row.view ?? row.views ?? '';
            return (
              <div key={bvid + index} className="grid gap-0.5 border-b border-ws-border py-2 text-sm">
                <a href={bvid.startsWith('BV') ? `https://www.bilibili.com/video/${bvid}` : '#'} target="_blank" rel="noreferrer" className="font-semibold text-ws-text hover:underline">{title}</a>
                <p className="m-0 text-xs text-ws-dim">{bvid} · {state}{play !== '' ? ` · 播放 ${play}` : ''}</p>
              </div>
            );
          }) : <p className="m-0 text-sm text-ws-dim">暂无稿件或 CLI 不可用。</p>}
        </section>
      ) : null}

      <Dialog
        open={confirmOpen}
        title="确认投稿"
        onClose={() => setConfirmOpen(false)}
        footer={(
          <>
            <Button onClick={() => setConfirmOpen(false)}>取消</Button>
            <Button tone="primary" busy={uploading} onClick={() => void doUpload()}>确认投稿</Button>
          </>
        )}
      >
        {form && selected ? (
          <ul className="m-0 grid list-none gap-2 p-0 text-sm">
            <li><span className="text-ws-dim">标题：</span>{form.title}</li>
            <li><span className="text-ws-dim">标签：</span>{form.tags.join('、')}</li>
            <li><span className="text-ws-dim">可见性：</span>{form.visibility === 'private' ? '先私密' : '直接公开'}</li>
            <li><span className="text-ws-dim">封面：</span>{form.coverPath ? '已设' : '自动截帧'}</li>
          </ul>
        ) : null}
      </Dialog>
    </ListPage>
  );
}

function LoginDropZone({
  dragOver,
  busy,
  onDragOver,
  onDragLeave,
  onDrop,
  onPick,
}: {
  dragOver: boolean;
  busy: boolean;
  onDragOver: (e: DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: DragEvent) => void;
  onPick: () => void;
}) {
  return (
    <button
      type="button"
      className={`flex min-h-[140px] flex-1 flex-col items-center justify-center gap-2 border border-dashed px-4 py-8 text-sm transition-colors ${dragOver ? 'border-ws-brand bg-ws-raised' : 'border-ws-border bg-ws-bg hover:border-ws-border-strong'}`}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onClick={onPick}
      disabled={busy}
    >
      {busy ? '正在创建草稿…' : '把成片 mp4 拖到这里，或点此选择文件'}
    </button>
  );
}

function RecordList({
  rows,
  onSelect,
  selectedId,
  onRetry,
  retryDisabled,
}: {
  rows: PublishRecord[];
  onSelect: (record: PublishRecord) => void;
  selectedId: string | null;
  onRetry?: (id: string) => void;
  retryDisabled?: boolean;
}) {
  if (!rows.length) return <p className="m-0 text-xs text-ws-dim">暂无记录</p>;
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {rows.map((row) => {
        const st = statusText(row.status);
        const thumb = coverUrl(row);
        const active = selectedId === row.id;
        return (
          <li key={row.id} className={`grid gap-2 border border-ws-border p-2 sm:grid-cols-[64px_1fr] ${active ? 'bg-ws-raised' : ''}`}>
            {thumb ? (
              <img
                src={thumb}
                alt=""
                className="h-16 w-16 border border-ws-border object-cover"
                /* 封面文件不在了就藏起来，别留一个碎图标（2026-11-20） */
                onError={(event) => { event.currentTarget.style.visibility = 'hidden'; }}
              />
            ) : <div className="h-16 w-16 border border-ws-border bg-ws-bg" />}
            <div className="min-w-0">
              <button type="button" className="text-left text-sm font-semibold hover:underline" onClick={() => onSelect(row)}>{row.title || row.id}</button>
              <p className={`m-0 text-xs ${st.className}`}>{st.label}{row.dryRun ? ' · dry-run' : ''}</p>
              {row.bvid ? (
                <a className="text-xs text-ws-brand underline" href={`https://www.bilibili.com/video/${row.bvid}`} target="_blank" rel="noreferrer">{row.bvid}</a>
              ) : null}
              {row.error ? <p className="m-0 mt-1 text-xs text-ws-bad">{row.error}</p> : null}
              {onRetry && row.status === 'failed' ? (
                <Button className="mt-2" busy={retryDisabled} onClick={() => onRetry(row.id)}>重试</Button>
              ) : null}
              <p className="m-0 mt-1 text-xs text-ws-dim">{formatWhen(row.updatedAt)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}