import { useDomainResource } from '../shared/api/use-domain-resource';
import { modelsClient, type ModelItem } from '../shared/api/models-client';
import { loraCatalogClient, type LoraCatalogItem } from '../shared/api/lora-catalog-client';
import { loraPresetsClient, type LoraPreset } from '../shared/api/lora-presets-client';
import {
  randomLoraClient,
  appendLoraTriggers,
  type RandomLoraPickCurrent,
  type RandomLoraPickLocks,
  type RandomLoraPickMeta,
} from '../shared/api/random-lora-client';
/**
 * 服务台原来右栏的作业区：快速提交 + 最近作业。
 *
 * 概览接管服务后，这两块仍在同一页的下半部分，只是不再和六个服务平铺成三张卡。
 * 所有请求都走 `api()`，插件壳与其它壳共享同一个前缀。
 */

import { Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, getApiBase, routeMissingMessage } from '../api';
import { ApiError } from '../shared/api/request';
import { ImageLightbox, type LightboxImage } from '../image-lightbox';
import { artifactNames, JobArtifacts, previewArtifact } from './job-artifacts';
import { Button, Dialog, Field, Input, Select, Textarea } from '../primitives';
import type { JobLog, JobRow, JobsPayload } from './runtime';
import type { LoraSpec } from '@ws/core/comic/types';

interface ExternalLoraItem {
  name: string;
  strengthModel: number | null;
  strengthClip: number | null;
}

interface ExternalMediaItem {
  category: 'project' | 'single' | 'unknown';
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

// 产物缩略图 / 下载链接 / 产物行已拆到 job-artifacts.tsx（AUDIT-004）

function randomSourceLines(input: JobRow['input']): string[] {
  const raw = input?.randomPromptSources;
  if (!raw || typeof raw !== 'object') return [];
  const out: string[] = [];
  for (const [label, key] of [
    ['角色', 'character'],
    ['场景', 'plot'],
    ['作品', 'work'],
  ] as const) {
    const item = (raw as Record<string, { name?: string }>)[key];
    if (item?.name) out.push(`${label}：${item.name}`);
  }
  return out;
}

interface RandomLoraEntry {
  name: string;
  kind?: string;
  strength_model: number;
  strength_clip: number;
  strengthSource?: 'policy' | 'hint';
}

/**
 * 作业里记下的「这一张用到的随机 LoRA」。
 *
 * 存组合靠它：这些是**当时真跑到图上的**名字与强度，比回头再抽一次更可靠。
 * 脏数据直接跳过（老作业可能有半截数组）。
 */
function randomLoraEntries(input: JobRow['input']): RandomLoraEntry[] {
  const raw = input?.randomLoraSources;
  if (!Array.isArray(raw)) return [];
  const out: RandomLoraEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const row = item as Record<string, unknown>;
    if (typeof row.name !== 'string' || !row.name) continue;
    if (!Number.isFinite(row.strength_model) || !Number.isFinite(row.strength_clip)) continue;
    out.push({
      name: row.name,
      strength_model: Number(row.strength_model),
      strength_clip: Number(row.strength_clip),
      ...(typeof row.kind === 'string' && row.kind ? { kind: row.kind } : {}),
      ...(row.strengthSource === 'policy' || row.strengthSource === 'hint'
        ? { strengthSource: row.strengthSource }
        : {}),
    });
  }
  return out;
}

/**
 * 提示词入口：**弹窗**，不在卡片里展开。
 *
 * 原来的折叠面板会把卡片撑高，而卡片在网格里是等高行 —— 点开一条，
 * 整行跟着变高、下面的卡片整体下移，视图像被「弹」了一下。
 * 弹窗之后卡片尺寸恒定，提示词再长也只滚弹窗自己。
 */
export function JobPromptPanel({ job }: { job: JobRow }) {
  const [open, setOpen] = useState(false);
  const [copyNote, setCopyNote] = useState('');
  if (job.type !== 'image') return null;
  const positive = String(job.input?.positive ?? '');
  const negative = String(job.input?.negative ?? '');
  const seed = job.output?.seed ?? job.input?.seed;
  const width = job.output?.width ?? job.input?.width;
  const height = job.output?.height ?? job.input?.height;
  const model = String(job.input?.modelVersion ?? '');
  const metaBits: string[] = [];
  if (seed != null && seed !== '') metaBits.push(`seed ${seed}`);
  if (width != null && height != null) metaBits.push(`${width}×${height}`);
  else if (width != null) metaBits.push(`宽 ${width}`);
  else if (height != null) metaBits.push(`高 ${height}`);
  if (model) metaBits.push(model);

  async function copyPositive() {
    setCopyNote('');
    try {
      await navigator.clipboard.writeText(positive);
      setCopyNote('已复制');
    } catch {
      setCopyNote('复制失败');
    }
  }

  return (
    <>
      <button type="button" className="text-ws-brand hover:underline" onClick={() => setOpen(true)}>
        提示词
      </button>
      <Dialog
        open={open}
        title="提示词"
        onClose={() => setOpen(false)}
        footer={<Button onClick={() => setOpen(false)}>关闭</Button>}
      >
        <div className="grid max-h-[60vh] gap-3 overflow-y-auto pr-1 text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <code className="font-ws-mono text-xs text-ws-dim">{job.id}</code>
            {metaBits.length ? <span className="text-xs text-ws-dim">{metaBits.join(' · ')}</span> : null}
          </div>
          <div>
            <p className="m-0 mb-1 text-xs text-ws-dim">正向</p>
            <p className="m-0 whitespace-pre-wrap break-words text-ws-text">{positive || '（空）'}</p>
            <button type="button" className="mt-1.5 text-xs text-ws-brand hover:underline" onClick={() => void copyPositive()}>
              复制正向
            </button>
            {copyNote ? <span className="ml-2 text-xs text-ws-dim">{copyNote}</span> : null}
          </div>
          <div>
            <p className="m-0 mb-1 text-xs text-ws-dim">反向</p>
            <p className="m-0 whitespace-pre-wrap break-words text-ws-text">{negative || '无'}</p>
          </div>
        </div>
      </Dialog>
    </>
  );
}

/** 组合默认名用**本地时间**：给用户看的名字不该是 UTC。 */
function presetDefaultName(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `随机组合 ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * 随机 LoRA 入口：卡片里只留一个短链，点开是弹窗（列表 + 存为组合）。
 *
 * 原来把「名（类型 强度 来源）· …」整段铺在卡片里，两三个 LoRA 就占四五行，
 * 把三行角色/场景/作品挤得没地方；弹窗里每条一行，反而看得清。
 */
export function RandomLoraPanel({ job }: { job: JobRow }) {
  const entries = randomLoraEntries(job.input);
  const modelVersion = String(job.input?.modelVersion ?? '');
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(presetDefaultName);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<{ text: string; tone: 'ok' | 'bad' } | null>(null);
  if (job.type !== 'image' || !entries.length) return null;

  /**
   * 把这一张用到的随机 LoRA 原样存成组合。
   *
   * 为什么值得做：抽到一组顺眼的 LoRA 组合要碰运气，重抽不一定回得来。
   * 作业记录里存的是**真跑到图上的**名字与强度，从这里另存比回到表单重新拼靠谱。
   * 底模取作业自己的 modelVersion；组合管理页那边会按底模校验兼容性。
   */
  async function saveAsPreset() {
    const presetName = name.trim();
    if (!presetName) return;
    if (!modelVersion) {
      setNote({ text: '这条作业没记底模，存不了组合', tone: 'bad' });
      return;
    }
    const loras = entries.map((item) => ({
      name: item.name,
      strength_model: item.strength_model,
      strength_clip: item.strength_clip,
      enabled: true,
    }));
    setSaving(true);
    setNote(null);
    try {
      await loraPresetsClient.save({ name: presetName, modelVersion, loras });
      setNote({ text: `已存为组合「${presetName}」`, tone: 'ok' });
    } catch (problem) {
      if (problem instanceof ApiError && problem.status === 409) {
        if (!window.confirm(`已有同名组合「${presetName}」。覆盖保存？`)) {
          setSaving(false);
          return;
        }
        try {
          await loraPresetsClient.save({ name: presetName, modelVersion, loras, overwrite: true });
          setNote({ text: `已覆盖组合「${presetName}」`, tone: 'ok' });
        } catch (retry) {
          setNote({ text: retry instanceof Error ? retry.message : String(retry), tone: 'bad' });
        }
      } else {
        setNote({ text: problem instanceof Error ? problem.message : String(problem), tone: 'bad' });
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="text-ws-brand hover:underline"
        title="查看这一张用到的随机 LoRA（可存为组合）"
        onClick={() => setOpen(true)}
      >
        LoRA×{entries.length}
      </button>
      <Dialog
        open={open}
        title="随机 LoRA"
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button onClick={() => setOpen(false)}>关闭</Button>
            <Button tone="primary" busy={saving} disabled={!name.trim() || !modelVersion} onClick={() => void saveAsPreset()}>
              存为组合
            </Button>
          </>
        }
      >
        <div className="grid max-h-[60vh] gap-3 overflow-y-auto pr-1">
          <div className="flex flex-wrap items-center gap-3 text-xs text-ws-dim">
            <code className="font-ws-mono">{job.id}</code>
            <span>底模：{modelVersion || '（未记录）'}</span>
          </div>
          <ul className="m-0 grid list-none gap-2 p-0">
            {entries.map((item, index) => (
              <li key={item.name} className="grid gap-0.5 rounded-lg border border-ws-border px-2.5 py-2">
                <code className="break-all font-ws-mono text-xs text-ws-text">
                  {index + 1}. {item.name}
                </code>
                <span className="text-xs text-ws-dim">
                  {item.kind ?? '未知类型'} · 强度 {item.strength_model} / {item.strength_clip}
                  {item.strengthSource === 'policy' ? ' · 策略' : item.strengthSource === 'hint' ? ' · hint' : ''}
                </span>
              </li>
            ))}
          </ul>
          <Field label="组合名称" hint="保存后可在文生图的「LoRA 组合」里直接选">
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="给这组 LoRA 起个名字" />
          </Field>
          {note ? (
            <p className={`m-0 text-xs ${note.tone === 'ok' ? 'text-ws-ok' : 'text-ws-bad'}`}>{note.text}</p>
          ) : null}
          {!modelVersion ? <p className="m-0 text-xs text-ws-bad">作业里没有底模信息，无法保存组合。</p> : null}
        </div>
      </Dialog>
    </>
  );
}

function canDeleteJob(job: JobRow) {
  return ['succeeded', 'failed', 'cancelled'].includes(job.status);
}

export type PromptList = 'favorites' | 'blocked';
export const promptListLabels = { favorites: '提示词收藏夹', blocked: '提示词黑名单' };
type PromptLists = Record<PromptList, { id: string; input: Record<string, unknown>; snapshot?: JobRow; images?: string[] }[]>;

function JobCard({ job, onLog, onDelete, onSelect, onReuseImage, onSavePrompt, onPreview, selected, deleting }: {
  job: JobRow;
  onLog: (id: string) => void;
  onDelete: () => void;
  onSelect: (checked: boolean) => void;
  onReuseImage: (job: JobRow) => void;
  onPreview: (media: LightboxImage) => void;
  onSavePrompt: (list: PromptList, id: string) => void;
  selected: boolean;
  deleting: boolean;
}) {
  const [note, setNote] = useState('');
  // 卡片里的缩略图点开直接看图（2026-11-19），不再走「打开文件」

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
  const firstPreview = artifactNames(job.output).map(name => previewArtifact(job.id, name)).find(Boolean);

  return (
    <article
      className={`flex min-w-0 flex-col gap-2 rounded-[10px] border bg-ws-surface px-3.5 py-3 ${selected ? 'border-ws-brand ring-1 ring-inset ring-ws-brand' : 'border-ws-border'}`}
      onDoubleClick={event => {
        if (deleting || !canDeleteJob(job) || !(event.target instanceof Element) ||
          !event.currentTarget.contains(event.target) ||
          event.target.closest('button, a, input, label, select, textarea, [role="button"]')) return;
        onSelect(!selected);
      }}
    >
      <header className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <code className="block truncate font-ws-mono text-xs text-ws-text" title={job.id}>
            {job.id}
          </code>
          <span className="text-xs text-ws-dim">
            {job.type === 'image' && job.input?.scheduled === true ? 'image·定时' : job.type}
          </span>
        </div>
        {/*
          删除放右上角：它和「打开/查看」不是一类操作，挤在操作行里会把
          五个链接挤到换行。图标按钮不占正文宽度，和状态并排也一眼能看见。
        */}
        <div className="flex flex-none items-center gap-2">
          <input type="checkbox" aria-label={`选择作业 ${job.id}`} checked={selected}
            disabled={deleting || !canDeleteJob(job)} onChange={event => onSelect(event.target.checked)} />
          <span className={job.status === 'succeeded' ? 'text-xs text-ws-ok' : job.status === 'failed' ? 'text-xs text-ws-bad' : job.status === 'running' ? 'text-xs text-ws-warn' : 'text-xs text-ws-dim'}>{job.status}</span>
          <button
            type="button"
            aria-label="删除记录和原图"
            title="删除作业记录，并删掉这次生成的原图与产物（不可恢复）"
            className="inline-flex size-6 items-center justify-center rounded text-ws-dim transition-colors hover:bg-ws-raised hover:text-ws-bad disabled:cursor-default disabled:opacity-40"
            disabled={deleting || !canDeleteJob(job)}
            onClick={onDelete}
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      </header>

      <JobArtifacts
        job={job}
        size={56}
        fallback={<span className="text-xs text-ws-dim">还没有产物</span>}
        onView={onPreview}
      />

      {/*
        卡片正文只留这三行：角色 / 场景 / 作品，各占一行。
        原来挤成「角色：… · 场景：… · 作品：…」一句，名字一长就全糊在一起。
      */}
      {randomSourceLines(job.input).map((line) => (
        <p key={line} className="m-0 text-xs text-ws-dim">
          {line}
        </p>
      ))}

      {/*
        操作区：五个轻动作一行排开；删除在卡片右上角（见 header），不占这里。
        随机 LoRA 只留一个短链，点开才是列表 + 存为组合。
      */}
      <div className="mt-auto flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-ws-border pt-2 text-xs">
        <button type="button" className="text-ws-brand hover:underline" onClick={() => void act('reveal')}>
          目录
        </button>
        <button
          type="button"
          className="text-ws-brand hover:underline disabled:text-ws-dim disabled:no-underline"
          disabled={!hasFile}
          onClick={() => firstPreview ? onPreview(firstPreview) : void act('open')}
        >
          查看
        </button>
        <button type="button" className="text-ws-brand hover:underline" onClick={() => onLog(job.id)}>
          日志
        </button>
        {job.type === 'image' ? <>
          <JobPromptPanel job={job} />
          <button type="button" className="text-ws-brand hover:underline" onClick={() => onReuseImage(job)}>
            用此配置
          </button>
          {String(job.input?.positive ?? '').trim() ? <>
            <button type="button" className="text-ws-brand hover:underline" onClick={() => onSavePrompt('favorites', job.id)}>收藏提示词</button>
            <button type="button" className="text-ws-brand hover:underline" onClick={() => onSavePrompt('blocked', job.id)}>加入黑名单</button>
          </> : null}
        </> : null}
        <RandomLoraPanel job={job} />
      </div>
      {note ? <p className="m-0 text-xs text-ws-bad">{note}</p> : null}
    </article>
  );
}

type JobSourceFilter = 'all' | 'scheduled' | 'manual';
const JOB_TYPE_FILTERS = [
  { key: 'all', label: '全部类型' },
  { key: 'image', label: '图片作业' },
  { key: 'animate', label: '视频作业' },
] as const;

function isScheduledJob(job: JobRow): boolean {
  return job.input?.scheduled === true;
}

const JOB_SOURCE_FILTERS: { key: JobSourceFilter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'scheduled', label: '定时' },
  { key: 'manual', label: '手动' },
];

export function JobsPanel({
  jobs,
  busy,
  log,
  onOpenLog,
  onDeleted,
  loadOlderJobs,
  loadingOlderJobs,
  olderJobsError,
  onReuseImage,
  promptList,
}: {
  jobs: JobsPayload | null;
  busy: boolean;
  log: JobLog | null;
  onOpenLog: (id: string) => void;
  onDeleted: (ids: string[], failedCount?: number) => void;
  loadOlderJobs: () => Promise<void>;
  loadingOlderJobs: boolean;
  olderJobsError: string;
  promptList?: PromptList;
  onReuseImage: (job: JobRow) => void;
}) {
  const [sourceFilter, setSourceFilter] = useState<JobSourceFilter>('all');
  const [typeFilter, setTypeFilter] = useState<(typeof JOB_TYPE_FILTERS)[number]['key']>('all');
  const [preview, setPreview] = useState<{ jobId: string; media: LightboxImage } | null>(null);
  const [confirmPreviewDelete, setConfirmPreviewDelete] = useState<string | null>(null);
  const [promptLists, setPromptLists] = useState<PromptLists>({ favorites: [], blocked: [] });
  const [promptFeedback, setPromptFeedback] = useState<{ jobId?: string; text: string } | null>(null);
  const [promptBusy, setPromptBusy] = useState(false);

  async function loadPromptLists(change?: { list: PromptList; id: string; remove?: boolean }) {
    if (promptBusy) return;
    setPromptBusy(true);
    setPromptFeedback(null);
    try {
      const response = await fetch(api('/job-prompt-lists'), change ? {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(change),
      } : { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '读取提示词列表失败');
      setPromptLists(result);
      if (change) setPromptFeedback({
        jobId: change.id,
        text: change.remove ? '已移除' : `已加入${promptListLabels[change.list]}`,
      });
    } catch (error) {
      setPromptFeedback({ jobId: change?.id, text: error instanceof Error ? error.message : String(error) });
    } finally {
      setPromptBusy(false);
    }
  }
  const [selected, setSelected] = useState<string[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [deleteResult, setDeleteResult] = useState<{ count: number; failures: string[] } | null>(null);
  const [deleteComfy, setDeleteComfy] = useState(false);
  const [deleteWarnings, setDeleteWarnings] = useState<string[]>([]);
  const comfyQuery = deleteComfy ? '&comfy=1' : '';
  const deleteComfyOption = <label className="inline-flex items-center gap-1 text-xs">
    <input type="checkbox" checked={deleteComfy} disabled={deleting} onChange={event => setDeleteComfy(event.target.checked)} />
    同时删除 ComfyUI 原图
  </label>;
  const failedCount = jobs?.failedCount ?? 0;

  async function deleteFailedJobs() {
    if (deleting || !failedCount || !window.confirm(`删除全部 ${failedCount} 条失败作业及其产物？文件删除后无法恢复。`)) return;
    setDeleting(true);
    setDeleteResult(null);
    setDeleteWarnings([]);
    try {
      const response = await fetch(api('/jobs/delete-failed?files=1' + comfyQuery), { method: 'POST' });
      const result = await response.json() as { deleted: string[]; failures: string[]; warnings?: string[]; failedCount: number; error?: string };
      if (!response.ok) throw new Error(result.error || '删除失败作业失败');
      const removedIds = new Set(result.deleted);
      setRemoved(current => [...current, ...result.deleted]);
      setSelected(current => current.filter(id => !removedIds.has(id)));
      setDeleteResult({ count: result.deleted.length, failures: result.failures });
      setDeleteWarnings(result.warnings ?? []);
      onDeleted(result.deleted, result.failedCount);
    } catch (error) {
      setDeleteResult({ count: 0, failures: [error instanceof Error ? error.message : String(error)] });
    } finally {
      setDeleting(false);
    }
  }
  const allJobs = (jobs?.jobs ?? []).filter(job => !removed.includes(job.id));
  const filteredJobs = allJobs.filter(job =>
    (sourceFilter === 'all' || isScheduledJob(job) === (sourceFilter === 'scheduled')) &&
    (typeFilter === 'all' || job.type === typeFilter));
  const deletable = filteredJobs.filter(canDeleteJob);
  const selectedIds = deletable.filter(job => selected.includes(job.id)).map(job => job.id);
  const allSelected = deletable.length > 0 && selectedIds.length === deletable.length;
  const total = jobs ? Math.max(jobs.total - jobs.jobs.filter(job => removed.includes(job.id)).length, allJobs.length) : 0;

  async function deleteJobs(ids: string[], afterDelete?: () => void) {
    if (deleting || !ids.length || (!afterDelete && !window.confirm(
      `删除选中的 ${ids.length} 条作业记录及其产物文件${deleteComfy ? '（含已核验的 ComfyUI 原图）' : ''}？文件删除后无法恢复。`,
    ))) return;
    setDeleting(true);
    setDeleteResult(null);
    setDeleteWarnings([]);
    const warnings: string[] = [];
    const failures: string[] = [];
    const deleted: string[] = [];
    try {
      for (const id of ids) {
        try {
          const response = await fetch(api('/jobs/' + encodeURIComponent(id) + '?files=1' + comfyQuery), { method: 'DELETE' });
          const body = await response.json();
          if (!response.ok && !(response.status === 404 && body.ok === true)) {
            throw new Error(routeMissingMessage(body) || body.error || '删除失败');
          }
          deleted.push(id);
          if (Array.isArray(body.warnings)) warnings.push(...body.warnings.map((warning: string) => `${id}：${warning}`));
        } catch (error) {
          failures.push(`${id}：${error instanceof Error ? error.message : String(error)}`);
        }
      }
      setRemoved(current => [...current, ...deleted]);
      if (deleted.length) afterDelete?.();
      setSelected(current => current.filter(id => !deleted.includes(id)));
      setDeleteResult({ count: deleted.length, failures });
      setDeleteWarnings(warnings);
      if (deleted.length) onDeleted(deleted);
    } finally {
      setDeleting(false);
    }
  }

  useEffect(() => {
    if (promptList) void loadPromptLists();
  }, [promptList]);

  useEffect(() => setConfirmPreviewDelete(null), [preview?.jobId]);

  if (promptList) return (
          <div className="grid max-h-full gap-3 overflow-y-auto text-sm" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
            {promptFeedback ? <p role="status" className="m-0">{promptFeedback.text}</p> : null}
            {promptBusy ? <p className="m-0">读取中…</p> : null}
            {!promptBusy && !promptLists[promptList].length ? <p className="m-0">列表为空。</p> : null}
            {promptLists[promptList].map(entry => (
              <div key={entry.id} className="min-w-0 rounded-lg border border-ws-border bg-ws-surface px-3 py-2">
                <div className="flex min-w-0 items-start gap-3">
                {entry.images?.length ? <div className="flex gap-1 overflow-x-auto" style={{ maxWidth: 'min(160px, 40%)' }}>
                  {entry.images.map(name => {
                    const src = api(`/media?job=${encodeURIComponent(entry.id)}&kind=favorite&name=${encodeURIComponent(name)}`);
                    return <button key={name} type="button" className="shrink-0 border-0 bg-transparent p-0" onClick={() => setPreview({ jobId: entry.id, media: { src, alt: name } })}>
                      <img src={src} alt={name} loading="lazy" className="rounded object-cover" style={{ width: 48, height: 48 }} />
                    </button>;
                  })}
                </div> : null}
                <details className="min-w-0 flex-1 break-words text-xs" style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                <summary className="cursor-pointer">
                  <span className="inline-block truncate align-middle" style={{ maxWidth: '90%' }}>{String(entry.input.positive ?? '')}</span>
                </summary>
                <p className="m-0 whitespace-pre-wrap break-words">{String(entry.input.positive ?? '')}</p>
                {entry.input.negative ? <p className="m-0 break-words text-ws-dim">负向 · {String(entry.input.negative)}</p> : null}
                <p className="m-0 break-words text-ws-dim">LoRA · {reusableLoras({ ...entry, type: 'image', status: '', createdAt: '' })
                  .filter(lora => lora.enabled !== false).map(lora => `${lora.name} (${lora.strength_model} / ${lora.strength_clip})`).join('、') || '无'}</p>
                </details>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {promptList === 'favorites' ? <Button onClick={() => onReuseImage(entry.snapshot ?? { ...entry, type: 'image', status: 'succeeded', createdAt: '' })}>用此配置</Button> : null}
                  <Button disabled={promptBusy} onClick={() => void loadPromptLists({ list: promptList, id: entry.id, remove: true })}>移除</Button>
                </div>
              </div>
            ))}
            {preview ? <ImageLightbox image={preview.media} onClose={() => setPreview(null)} /> : null}
          </div>
  );

  const previewCards = filteredJobs.flatMap(job => {
    const media = artifactNames(job.output).map(name => previewArtifact(job.id, name)).find(Boolean);
    return media ? [{ jobId: job.id, media }] : [];
  });
  const previewIndex = previewCards.findIndex(card => card.jobId === preview?.jobId);
  const previewJob = filteredJobs.find(job => job.id === preview?.jobId);
  const previewPositive = String(previewJob?.input?.positive ?? '');
  const previewNegative = String(previewJob?.input?.negative ?? '');
  const showPreviewPrompt = previewJob?.type === 'image' && Boolean(previewPositive.trim() || previewNegative.trim());
  const previous = previewCards[previewIndex - 1];
  const next = previewIndex >= 0 ? previewCards[previewIndex + 1] : undefined;

  return (
    <section className="flex h-full min-h-0 flex-col">
      {/*
        标题已交给页签本身（「最近作业」），这里只留计数与服务重启 ——
        同一句话重复两遍，还会把本来就不高的内容区再压掉一行。
      */}
      <header className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-ws-mono text-ws-dim tabular-nums">
            {jobs ? `${filteredJobs.length}/${total}` : '—'}
          </span>
          <div className="flex items-center gap-2 text-sm">
            {JOB_SOURCE_FILTERS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                className={
                  sourceFilter === key
                    ? 'text-ws-text'
                    : 'text-ws-dim hover:text-ws-brand'
                }
                disabled={deleting}
                aria-pressed={sourceFilter === key}
                onClick={() => { setSourceFilter(key); setSelected([]); }}
              >
                {label}
              </button>
            ))}
          </div>
          <div role="group" aria-label="作业类型筛选" className="flex flex-wrap items-center gap-2 border-l border-ws-border pl-3 text-sm">
            {JOB_TYPE_FILTERS.map(({ key, label }) => (
              <button key={key} type="button" aria-pressed={typeFilter === key} disabled={deleting}
                className={typeFilter === key ? 'font-semibold text-ws-text' : 'text-ws-dim hover:text-ws-brand'}
                onClick={() => { setTypeFilter(key); setSelected([]); }}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {deleteComfyOption}
          <Button tone="danger" disabled={deleting || !failedCount} onClick={() => void deleteFailedJobs()}>
            删除失败作业
          </Button>
          <Button disabled={deleting || !deletable.length}
            onClick={() => setSelected(allSelected ? [] : deletable.map(job => job.id))}>
            {allSelected ? '取消全选' : '全选当前列表'}
          </Button>
          <Button tone="danger" disabled={deleting || !selectedIds.length}
            onClick={() => void deleteJobs(selectedIds)}>
            {deleting ? '正在删除…' : `删除所选（${selectedIds.length}）`}
          </Button>
        </div>
        {getApiBase() !== '/api' ? (
          <button
            type="button"
            className="text-ws-dim hover:text-ws-brand"
            title="宿主代码改动后需要重启才生效；会关掉当前窗口再打开"
            onClick={() => void restartHost()}
          >
            重启工作站服务
          </button>
        ) : null}
      </header>
      {!preview && promptFeedback && (!promptFeedback.jobId || !removed.includes(promptFeedback.jobId)) ? (
        <p role="status" className="m-0 text-sm">{promptFeedback.text}</p>
      ) : null}
      {/*
        网状视图：一行铺满，列宽随视口自适应（窄屏 1 列，宽屏 4–5 列）。
        原来一行一条压扁的列表，右边整片空着，缩略图也只有指甲盖大。
      */}
      {deleteResult ? (
        <div role="status" className="mb-2 text-sm">
          已删除 {deleteResult.count} 条{deleteResult.failures.length ? `，失败 ${deleteResult.failures.length} 条` : ''}
          {deleteResult.failures.map(failure => <div key={failure} className="text-ws-bad">{failure}</div>)}
        </div>
      ) : null}
      {deleteResult && deleteWarnings.length ? (
        <Dialog open title="删除结果" onClose={() => setDeleteWarnings([])}
          footer={<Button onClick={() => setDeleteWarnings([])}>知道了</Button>}>
          <div className="grid gap-3 text-sm">
            <p className="m-0">最近作业已删除 <strong>{deleteResult.count}</strong> 条，作业目录中的产物也已清理。</p>
            {deleteResult.failures.length ? <p className="m-0 text-ws-bad">另有 {deleteResult.failures.length} 条作业删除失败。</p> : null}
            <p className="m-0 font-semibold">以下 ComfyUI 原图未随作业删除</p>
            <ul className="m-0 max-h-48 overflow-auto pl-5 text-ws-dim">
              {[...new Set(deleteWarnings)].map(warning => <li key={warning} className="break-words">{warning}</li>)}
            </ul>
          </div>
        </Dialog>
      ) : null}
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden pr-1">
        {filteredJobs.length ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] items-stretch gap-3 pb-3">
            {filteredJobs.map((job) => (
              <JobCard key={job.id} job={job} onLog={onOpenLog} deleting={deleting} onReuseImage={onReuseImage}
                onPreview={media => setPreview({ jobId: job.id, media })}
                onSavePrompt={(list, id) => void loadPromptLists({ list, id })}
                selected={selected.includes(job.id)} onDelete={() => void deleteJobs([job.id])}
                onSelect={checked => setSelected(current => checked ? [...current, job.id] : current.filter(id => id !== job.id))} />
            ))}
          </div>
        ) : (
          <p className="m-0 text-sm text-ws-dim">
            {busy || loadingOlderJobs ? '读取中…' : jobs?.next ? '当前已加载的作业没有符合筛选的条目。' : jobs?.jobs.length ? '没有符合筛选的作业。' : '还没有作业。'}
          </p>
        )}
        {jobs?.next ? <div className="flex flex-wrap items-center justify-center gap-2 py-3">
          <Button type="button"
            disabled={busy || deleting || loadingOlderJobs} onClick={() => void loadOlderJobs()}>
            {loadingOlderJobs ? '正在加载…' : olderJobsError ? '重试加载' : '加载更多（50 条）'}
          </Button>
          {olderJobsError ? <span role="alert" className="text-sm text-ws-bad">{olderJobsError}</span> : null}
        </div> : null}
      </div>
      {preview && previewIndex >= 0 ? <ImageLightbox key={preview.media.src} image={preview.media}
        onClose={() => setPreview(null)}
        previous={previous ? () => setPreview(previous) : undefined}
        next={next ? () => setPreview(next) : undefined}
        position={`${previewIndex + 1} / ${previewCards.length}`}
        footer={previewJob ? (
          <div className="mx-auto grid w-full max-w-4xl gap-2 rounded-lg border border-white/20 p-2 text-xs"
            style={{ maxWidth: 896, background: '#242424', color: '#fff' }}>
            {showPreviewPrompt ? <div className="grid max-h-[16vh] gap-1 overflow-auto whitespace-pre-wrap break-words">
              {previewPositive ? <p className="m-0"><strong>正向 · </strong>{previewPositive}</p> : null}
              {previewNegative ? <p className="m-0 text-white/75"><strong>负向 · </strong>{previewNegative}</p> : null}
            </div> : null}
            <div className="flex flex-wrap items-center gap-2">
              {deleteComfyOption}
              {showPreviewPrompt ? <>
              <Button style={{ color: '#fff', background: '#404040' }} disabled={promptBusy || !previewPositive.trim()} onClick={() => void loadPromptLists({ list: 'favorites', id: previewJob.id })}>收藏提示词</Button>
              <Button style={{ color: '#fff', background: '#404040' }} disabled={promptBusy || !previewPositive.trim()} onClick={() => void loadPromptLists({ list: 'blocked', id: previewJob.id })}>加入黑名单</Button>
              <Button style={{ color: '#fff', background: '#404040' }} onClick={() => onReuseImage(previewJob)}>用此配置</Button>
              {promptFeedback?.jobId === previewJob.id ? <span role="status">{promptFeedback.text}</span> : null}
              </> : null}
              <span className="inline-flex items-center gap-2">
                <Button tone="danger" style={{ width: 100, color: '#fff', background: '#8b2525' }}
                  title="同时删除作业记录及其产物文件，无法恢复"
                  disabled={deleting || !canDeleteJob(previewJob)}
                  onClick={() => {
                    if (confirmPreviewDelete !== previewJob.id) {
                      setConfirmPreviewDelete(previewJob.id);
                      return;
                    }
                    setConfirmPreviewDelete(null);
                    void deleteJobs([previewJob.id], () => {
                      setPreview(current => current?.jobId === previewJob.id ? next ?? previous ?? null : current);
                    });
                  }}>
                  {deleting ? '正在删除…' : confirmPreviewDelete === previewJob.id ? '确认删除' : '删除作业'}
                </Button>
                <Button style={{ visibility: confirmPreviewDelete === previewJob.id ? 'visible' : 'hidden', color: '#fff', background: '#404040' }}
                  onClick={() => setConfirmPreviewDelete(null)}>取消</Button>
              </span>
              {deleteResult?.failures.filter(failure => failure.startsWith(`${previewJob.id}：`))
                .map(failure => <span key={failure} role="alert">{failure}</span>)}
            </div>
          </div>
        ) : null} /> : null}
      {log && !removed.includes(log.id) ? (
        <pre className="mt-2 mb-0 max-h-40 flex-none overflow-auto whitespace-pre-wrap font-ws-mono text-ws-dim">
          {log.id}
          {'\n'}
          {log.text}
        </pre>
      ) : null}
    </section>
  );
}

/** 浏览和管理 ComfyUI 输出目录中的图片。 */
export function ComfyExternalPanel() {
  const categories = { all: '全部', project: '项目图片', single: '单次生成', unknown: '来源未确认' } as const;
  const [category, setCategory] = useState<keyof typeof categories>('all');
  const [items, setItems] = useState<ExternalMediaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [next, setNext] = useState<{ before: string; key: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const index = items.findIndex(item => item.url === selected);
  const current = items[index];

  const load = useCallback(async (cursor?: { before: string; key: string }) => {
    setBusy(true);
    setError('');
    try {
      const query = new URLSearchParams(cursor);
      if (category !== 'all') query.set('category', category);
      const response = await fetch(api('/media/external?' + query), { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok || data.ok === false) throw new Error(data.error || `HTTP ${response.status}`);
      const batch: ExternalMediaItem[] = data.items;
      setItems(previous => cursor ? [...new Map([...previous, ...batch].map(item => [item.url, item])).values()] : batch);
      setTotal(data.total);
      setNext(data.next);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  }, [category]);

  useEffect(() => { void load(); }, [load]);

  function select(item?: ExternalMediaItem) {
    setSelected(item?.url ?? null);
    setConfirm(null);
  }

  async function remove(item: ExternalMediaItem) {
    if (busy) return;
    setBusy(true);
    setError('');
    setConfirm(null);
    try {
      const response = await fetch(api(item.url), { method: 'DELETE' });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || '删除图片失败');
      }
      const deletedIndex = items.findIndex(entry => entry.url === item.url);
      const adjacent = items[deletedIndex + 1] ?? items[deletedIndex - 1];
      setSelected(previous => previous === item.url ? adjacent?.url ?? null : previous);
      setItems(previous => previous.filter(entry => entry.url !== item.url));
      setTotal(previous => Math.max(0, previous - 1));
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="border-t border-ws-border pt-4">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="直出图片来源" className="flex flex-wrap gap-2">
          {(Object.keys(categories) as (keyof typeof categories)[]).map(key => (
            <Button key={key} disabled={busy} aria-pressed={category === key}
              tone={category === key ? 'primary' : undefined} onClick={() => {
                if (key === category) return;
                select();
                setItems([]);
                setTotal(0);
                setNext(null);
                setCategory(key);
              }}>{categories[key]}</Button>
          ))}
        </div>
        <span>已显示 {items.length} / {total} 张</span>
        <Button disabled={busy} onClick={() => void load()}>刷新</Button>
      </header>
      {error && !current ? <p role="alert" className="text-ws-bad">{error}</p> : null}
      {!items.length && !busy && !error ? <p className="text-ws-dim">输出目录里没有图片。</p> : null}
      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(140px,1fr))' }}>
        {items.map(item => (
          <article key={item.url} className="grid min-w-0 gap-2 rounded-lg border border-ws-border p-2">
            <button type="button" className="min-w-0 text-left" onClick={() => select(item)}>
              <img src={api(item.url)} alt={item.name} className="aspect-[3/4] w-full object-cover" loading="lazy" />
              <span className="block truncate text-xs">{item.name}</span>
              <span className="block text-xs text-ws-dim">{categories[item.category] ?? categories.unknown}</span>
            </button>
            <Button tone="danger" disabled={busy} onClick={() => {
              if (window.confirm(`从磁盘删除「${item.name}」？此操作无法恢复。`)) void remove(item);
            }}>删除图片</Button>
          </article>
        ))}
      </div>
      {next ? <div className="flex justify-center py-3">
        <Button disabled={busy} onClick={() => void load(next)}>{busy ? '处理中…' : '加载更多（50 张）'}</Button>
      </div> : null}
      {current ? <ImageLightbox key={current.url}
        image={{ src: api(current.url), alt: current.name, caption: formatExternalMeta(current) }}
        onClose={() => select()}
        previous={index > 0 ? () => select(items[index - 1]) : undefined}
        next={index + 1 < items.length ? () => select(items[index + 1]) : undefined}
        position={`${index + 1} / ${items.length}`}
        footer={<div className="flex flex-wrap items-center justify-center gap-2" style={{ color: '#fff' }}>
          <Button tone="danger" disabled={busy} title="从磁盘删除这张图，无法恢复"
            style={{ width: 100, color: '#fff', background: '#8b2525' }}
            onClick={() => confirm === current.url ? void remove(current) : setConfirm(current.url)}>
            {confirm === current.url ? '确认删除' : '删除图片'}
          </Button>
          <Button style={{ visibility: confirm === current.url ? 'visible' : 'hidden' }} onClick={() => setConfirm(null)}>取消</Button>
          {error ? <span role="alert">{error}</span> : null}
        </div>} /> : null}
    </section>
  );
}



const RANDOM_LS = 'ws.single-image.random';
const RANDOM_LOCKS_LS = 'ws.single-image.random-locks';
const RANDOM_LORA_LS = 'ws.single-image.random-lora';
const RANDOM_LORA_COUNT_LS = 'ws.single-image.random-lora-count';
const RANDOM_LORA_LOCKS_LS = 'ws.single-image.random-lora-locks';
const RANDOM_LORA_EXCLUDE_CHARACTER_LS = 'ws.single-image.random-lora-exclude-character';

const LORA_KIND_LABELS: Record<string, string> = {
  style: 'style',
  character: 'character',
  action: 'action',
  scene: 'scene',
  clothing: 'clothing',
  quality: 'quality',
  slider: 'slider',
};

const LORA_LOCK_KEYS = Object.keys(LORA_KIND_LABELS) as (keyof typeof LORA_KIND_LABELS)[];
const LORA_LOCK_ZH: Record<string, string> = {
  style: '画风',
  character: '角色',
  action: '动作',
  scene: '情境',
  clothing: '服装',
  quality: '画质',
  slider: '滑块',
};

type PromptPickMeta = { id: string; revision: number; name: string };
type RandomPickLocks = { character?: boolean; plot?: boolean; work?: boolean };
type RandomPickCurrent = Partial<Record<'character' | 'plot' | 'work', PromptPickMeta>>;

function readRandomPrefs(): { enabled: boolean; locks: RandomPickLocks } {
  try {
    const enabled = localStorage.getItem(RANDOM_LS) === '1';
    const locks = JSON.parse(localStorage.getItem(RANDOM_LOCKS_LS) ?? '{}') as RandomPickLocks;
    return { enabled, locks: { character: !!locks.character, plot: !!locks.plot, work: !!locks.work } };
  } catch {
    return { enabled: false, locks: {} };
  }
}

function readRandomLoraPrefs(): { enabled: boolean; count: 2 | 3; locks: RandomLoraPickLocks; excludeCharacter: boolean } {
  try {
    const enabled = localStorage.getItem(RANDOM_LORA_LS) === '1';
    const count = localStorage.getItem(RANDOM_LORA_COUNT_LS) === '3' ? 3 : 2;
    const locks = JSON.parse(localStorage.getItem(RANDOM_LORA_LOCKS_LS) ?? '{}') as RandomLoraPickLocks;
    const excludeCharacter = localStorage.getItem(RANDOM_LORA_EXCLUDE_CHARACTER_LS) === '1';
    return { enabled, count, locks, excludeCharacter };
  } catch {
    return { enabled: false, count: 2, locks: {}, excludeCharacter: false };
  }
}

type RandomLoraPickResponse = Awaited<ReturnType<typeof randomLoraClient.pick>>;

function CharacterLoraConflictDialog({
  open,
  loraLabel,
  onContinue,
  onReroll,
  onExclude,
}: {
  open: boolean;
  loraLabel: string;
  onContinue: () => void;
  onReroll: () => void;
  onExclude: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!open) return;
    const dialog = ref.current;
    if (!dialog) return;
    const previous = document.activeElement as HTMLElement | null;
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>('[data-action="continue"]')?.focus();
    return () => {
      dialog.close();
      previous?.focus();
    };
  }, [open]);
  if (!open) return null;
  return (
    <dialog
      ref={ref}
      aria-labelledby="ws-lora-character-conflict-title"
      className="box-border max-w-md border border-ws-border bg-ws-surface p-4 text-ws-text backdrop:bg-ws-bg/70"
      onCancel={(event) => {
        event.preventDefault();
        onContinue();
      }}
    >
      <h2 id="ws-lora-character-conflict-title" className="m-0 mb-2 text-base font-semibold">
        角色可能撞车
      </h2>
      <p className="m-0 mb-4 text-sm text-ws-dim">
        随机提示词里可能已有角色描述，又抽到角色 LoRA「{loraLabel}」，两套角色设定可能互相打架。
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" tone="primary" data-action="continue" onClick={onContinue}>
          继续
        </Button>
        <Button type="button" onClick={onReroll}>
          重抽
        </Button>
        <Button type="button" onClick={onExclude}>
          关掉角色类
        </Button>
      </div>
    </dialog>
  );
}

function pickSummary(picks: RandomPickCurrent): string {
  const bits: string[] = [];
  if (picks.character?.name) bits.push(`角色：${picks.character.name}`);
  if (picks.plot?.name) bits.push(`场景：${picks.plot.name}`);
  if (picks.work?.name) bits.push(`作品：${picks.work.name}`);
  return bits.join(' · ');
}

function loraPickSummary(picks: RandomLoraPickMeta[], catalog: { name: string; label?: string }[]): string {
  return picks
    .map((item) => {
      const label = catalog.find((l) => l.name === item.name)?.label || item.name;
      const source = item.strengthSource === 'policy' ? '策略' : 'hint';
      return `${label} (${item.kind} ${item.strength_model} ${source})`;
    })
    .join(' · ');
}

function reusableLoras(job: JobRow): LoraSpec[] {
  const raw = job.input?.loras;
  if (!Array.isArray(raw)) return randomLoraEntries(job.input);
  return raw.flatMap(item => {
    if (!item || typeof item !== 'object') return [];
    const { name, strength_model, strength_clip, trigger, enabled } = item as Partial<LoraSpec>;
    if (!name || typeof name !== 'string' || typeof strength_model !== 'number' || !Number.isFinite(strength_model)
      || typeof strength_clip !== 'number' || !Number.isFinite(strength_clip)) return [];
    return [{ name, strength_model, strength_clip, trigger: typeof trigger === 'string' ? trigger : undefined, enabled: enabled !== false }];
  });
}

export function SubmitJobCard({ onCreated, kind = 'image', reuse }: {
  onCreated: () => Promise<void> | void;
  kind?: 'image' | 'tts';
  reuse?: JobRow;
}) {
 const modelResource=useDomainResource(modelsClient.list,'models');
 const catalogResource=useDomainResource(loraCatalogClient.list,'models');
 const presetsResource=useDomainResource(loraPresetsClient.list,'models');
 const models=modelResource.data?.items??[];
 const catalog=catalogResource.data??[];
 const presets=presetsResource.data??[];
 const [modelVersion,setModelVersion]=useState(() => String(reuse?.input?.modelVersion ?? ''));
 const [selection,setSelection]=useState(reuse ? 'copied' : '');
 const [copiedLoras, setCopiedLoras] = useState(() => reuse ? reusableLoras(reuse) : []);
 const loadError=modelResource.error||catalogResource.error||presetsResource.error;
 useEffect(()=>{if(!modelVersion&&modelResource.data)setModelVersion(modelResource.data.current??modelResource.data.items?.[0]?.id??'')},[modelResource.data,modelVersion]);
 const compatible=(l:LoraCatalogItem)=>l.present&&(l.baseModels.includes('*')||l.baseModels.includes(modelVersion));
 const manualLoras=selection === 'copied' ? copiedLoras : selection.startsWith('preset:')?presets.find(p=>p.id===selection.slice(7))?.loras??[]:catalog.filter(l=>'lora:'+l.name===selection).map(l=>({name:l.name,strength_model:l.strengthHint?.model??1,strength_clip:l.strengthHint?.clip??1,trigger:l.trigger,enabled:true}));
  const loraPrefs = readRandomLoraPrefs();
  const [randomLoraEnabled, setRandomLoraEnabled] = useState(() => !reuse && loraPrefs.enabled);
  const [randomLoraCount, setRandomLoraCount] = useState<2 | 3>(() => loraPrefs.count);
  const [randomLoraLocks, setRandomLoraLocks] = useState<RandomLoraPickLocks>(() => loraPrefs.locks);
  const [randomLoraPicks, setRandomLoraPicks] = useState<RandomLoraPickMeta[]>([]);
  const [randomLoraCurrent, setRandomLoraCurrent] = useState<RandomLoraPickCurrent>({});
  const [randomLoraNote, setRandomLoraNote] = useState('');
  const [randomLoraBusy, setRandomLoraBusy] = useState(false);
  const [randomLoraExcludeCharacter, setRandomLoraExcludeCharacter] = useState(() => loraPrefs.excludeCharacter);
  const [characterConflictOpen, setCharacterConflictOpen] = useState(false);
  const [pendingCharacterPick, setPendingCharacterPick] = useState<RandomLoraPickResponse | null>(null);
  const [savePresetBusy, setSavePresetBusy] = useState(false);
  const loras=randomLoraEnabled&&randomLoraPicks.length?randomLoraPicks.map(l=>({name:l.name,strength_model:l.strength_model,strength_clip:l.strength_clip,trigger:l.trigger,enabled:true})):manualLoras;
  const [positive, setPositive] = useState(() => String(reuse?.input?.positive ?? ''));
  const [positiveTouched, setPositiveTouched] = useState(Boolean(reuse));
  const [randomEnabled, setRandomEnabled] = useState(() => !reuse && readRandomPrefs().enabled);
  const [randomLocks, setRandomLocks] = useState<RandomPickLocks>(() => readRandomPrefs().locks);
  const [randomPicks, setRandomPicks] = useState<RandomPickCurrent>({});
  const [randomNote, setRandomNote] = useState('');
  const [randomBusy, setRandomBusy] = useState(false);
  const [negative, setNegative] = useState(() => String(reuse?.input?.negative ?? ''));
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

  const fetchRandom = useCallback(async (opts?: { onlyIfEmpty?: boolean }) => {
    if (kind !== 'image') return;
    if (opts?.onlyIfEmpty && positive.trim()) return;
  setRandomBusy(true);
    setRandomNote('');
    try {
      const response = await fetch(api('/prompts/random-pick'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ locks: randomLocks, current: randomPicks }),
      });
      const data = (await response.json()) as {
        positive?: string;
        picks?: RandomPickCurrent;
        empty?: boolean;
        error?: string;
      };
      if (!response.ok) throw new Error(data.error || `HTTP ${response.status}`);
      if (data.empty || !data.positive?.trim()) {
        setRandomPicks({});
        setRandomNote('词库没有可用组合，请导入或补全分类后再试');
        return;
      }
      setRandomPicks(data.picks ?? {});
      if (!positiveTouched && (!positive.trim() || !opts?.onlyIfEmpty)) {
        setPositive(data.positive ?? '');
      }
    } catch (problem) {
      setRandomNote(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setRandomBusy(false);
    }
  }, [kind, positive, positiveTouched, randomLocks, randomPicks]);

  const applyRandomLoraPick = useCallback((data: RandomLoraPickResponse) => {
    setRandomLoraPicks(data.loras);
    setRandomLoraCurrent(data.picks ?? {});
    if (data.triggers.length) {
      setPositive((prev) => appendLoraTriggers(prev, data.triggers));
    }
  }, []);

  const fetchRandomLora = useCallback(
    async (opts?: { skipCharacterCheck?: boolean; excludeKinds?: string[]; resetCurrent?: boolean }) => {
      if (kind !== 'image' || !modelVersion) return;
      setRandomLoraBusy(true);
      setRandomLoraNote('');
      const excludeKinds = [
        ...(randomLoraExcludeCharacter ? (['character'] as const) : []),
        ...(opts?.excludeKinds ?? []),
      ];
      const uniqueExclude = [...new Set(excludeKinds)];
      try {
        const data = await randomLoraClient.pick({
          modelVersion,
          count: randomLoraCount,
          locks: randomLoraLocks,
          current: opts?.resetCurrent ? {} : randomLoraCurrent,
          ...(uniqueExclude.length ? { excludeKinds: uniqueExclude } : {}),
        });
        if (data.empty || !data.loras.length) {
          setRandomLoraPicks([]);
          setRandomLoraCurrent({});
          setRandomLoraNote(
            uniqueExclude.includes('character')
              ? '没有兼容的 LoRA 可抽（已排除角色类）'
              : '没有兼容的 LoRA 可抽，请检查清单或底模',
          );
          return;
        }
        const hasCharacter = data.loras.some((l) => l.kind === 'character');
        if (!opts?.skipCharacterCheck && randomEnabled && hasCharacter) {
          setPendingCharacterPick(data);
          setCharacterConflictOpen(true);
          return;
        }
        applyRandomLoraPick(data);
      } catch (problem) {
        setRandomLoraNote(problem instanceof Error ? problem.message : String(problem));
      } finally {
        setRandomLoraBusy(false);
      }
    },
    [
      kind,
      modelVersion,
      randomEnabled,
      randomLoraCount,
      randomLoraLocks,
      randomLoraCurrent,
      randomLoraExcludeCharacter,
      applyRandomLoraPick,
    ],
  );

  const resolveCharacterConflict = useCallback(
    (action: 'continue' | 'reroll' | 'exclude') => {
      setCharacterConflictOpen(false);
      if (action === 'continue' && pendingCharacterPick) {
        applyRandomLoraPick(pendingCharacterPick);
        setPendingCharacterPick(null);
        return;
      }
      setPendingCharacterPick(null);
      if (action === 'exclude') {
        setRandomLoraExcludeCharacter(true);
      }
      void fetchRandomLora({
        skipCharacterCheck: true,
        excludeKinds: ['character'],
        resetCurrent: true,
      });
    },
    [applyRandomLoraPick, fetchRandomLora, pendingCharacterPick],
  );

  async function saveLoraAsPreset() {
    if (!randomLoraPicks.length || !modelVersion) return;
    let name = window.prompt('组合名称', presetDefaultName())?.trim();
    if (!name) return;
    setSavePresetBusy(true);
    try {
      await loraPresetsClient.save({
        name,
        modelVersion,
        loras: randomLoraPicks.map((l) => ({
          name: l.name,
          strength_model: l.strength_model,
          strength_clip: l.strength_clip,
          trigger: l.trigger,
          enabled: true,
        })),
      });
      void presetsResource.refresh();
    } catch (problem) {
      const message = problem instanceof Error ? problem.message : String(problem);
      if (problem instanceof ApiError && problem.status === 409) {
        const overwrite = window.confirm(`已有同名组合「${name}」。覆盖保存？选「取消」可改名重试。`);
        if (!overwrite) {
          const renamed = window.prompt('换个名称', `${name} 2`)?.trim() ?? '';
          if (!renamed) return;
          name = renamed;
        }
        await loraPresetsClient.save({
          name,
          modelVersion,
          overwrite: overwrite || undefined,
          loras: randomLoraPicks.map((l) => ({
            name: l.name,
            strength_model: l.strength_model,
            strength_clip: l.strength_clip,
            trigger: l.trigger,
            enabled: true,
          })),
        });
        void presetsResource.refresh();
      } else {
        setRandomLoraNote(message);
      }
    } finally {
      setSavePresetBusy(false);
    }
  }

  useEffect(() => {
    if (!reuse) localStorage.setItem(RANDOM_LS, randomEnabled ? '1' : '0');
  }, [randomEnabled, reuse]);

  useEffect(() => {
    localStorage.setItem(RANDOM_LOCKS_LS, JSON.stringify(randomLocks));
  }, [randomLocks]);

  useEffect(() => {
    if (!reuse) localStorage.setItem(RANDOM_LORA_LS, randomLoraEnabled ? '1' : '0');
  }, [randomLoraEnabled, reuse]);

  useEffect(() => {
    localStorage.setItem(RANDOM_LORA_COUNT_LS, String(randomLoraCount));
  }, [randomLoraCount]);

  useEffect(() => {
    localStorage.setItem(RANDOM_LORA_LOCKS_LS, JSON.stringify(randomLoraLocks));
  }, [randomLoraLocks]);

  useEffect(() => {
    localStorage.setItem(RANDOM_LORA_EXCLUDE_CHARACTER_LS, randomLoraExcludeCharacter ? '1' : '0');
  }, [randomLoraExcludeCharacter]);

  useEffect(() => {
    if (kind !== 'image' || !randomEnabled) return;
    void fetchRandom({ onlyIfEmpty: true });
  }, [kind, randomEnabled]); // eslint-disable-line react-hooks/exhaustive-deps -- 勾选只触发一次填空

  useEffect(() => {
    if (kind !== 'image' || !randomLoraEnabled || !modelVersion) return;
    if (randomLoraPicks.length) return;
    void fetchRandomLora();
  }, [kind, randomLoraEnabled, modelVersion]); // eslint-disable-line react-hooks/exhaustive-deps -- 勾选只触发一次抽取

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
    const randomPromptSources =
      kind === 'image' && randomEnabled && Object.keys(randomPicks).length ? randomPicks : undefined;
    const randomLoraSources =
      kind === 'image' && randomLoraEnabled && randomLoraPicks.length
        ? randomLoraPicks.map((l) => ({
            name: l.name,
            kind: l.kind,
            strength_model: l.strength_model,
            strength_clip: l.strength_clip,
            strengthSource: l.strengthSource,
          }))
        : undefined;
    const jsonBody =
      kind === 'image'
        ? {
            type: 'image',
            modelVersion,
            loras,
            mode,
            denoise,
            positive,
            negative,
            seed,
            width: Number(width),
            height: Number(height),
            ...(randomPromptSources ? { randomPromptSources } : {}),
            ...(randomLoraSources ? { randomLoraSources } : {}),
          }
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
        if (randomPromptSources) form.append('randomPromptSources', JSON.stringify(randomPromptSources));
        if (randomLoraSources) form.append('randomLoraSources', JSON.stringify(randomLoraSources));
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
        if (!reuse && !randomEnabled) {
          setPositive('');
          setPositiveTouched(false);
        }
        if (!reuse) setNegative('');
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
  }, [character, height, kind, lang, negative, onCreated, positive, reuse, randomEnabled, randomLoraEnabled, randomLoraPicks, randomPicks, seed, text, width, modelVersion, loras, mode, denoise, reference, maskFile]);

  return (
    <section className="grid max-w-[620px] gap-3 border-t border-ws-border pt-4">
      <h2 className="m-0 text-base font-semibold">{kind === 'image' ? '文生图' : '念稿'}</h2>
      {kind === 'image' ? (
        <div className="flex flex-col gap-2.5">
<Field label="模型" htmlFor="ws-job-model"><Select id="ws-job-model" value={modelVersion} onChange={e=>{setModelVersion(e.target.value);setSelection('')}}><option value="" disabled>选择模型</option>{modelVersion && !models.some(model => model.id === modelVersion) ? <option value={modelVersion}>{modelVersion}</option> : null}{models.map(m=><option key={m.id} value={m.id}>{m.label||m.id}</option>)}</Select></Field>
<Field label="LoRA / LoRA 组合" htmlFor="ws-job-lora"><Select id="ws-job-lora" value={selection} onChange={e=>setSelection(e.target.value)}><option value="">不使用 LoRA</option>{reuse ? <option value="copied">此作业的 LoRA（{copiedLoras.length} 个）</option> : null}<optgroup label="单个 LoRA">{catalog.map(l=><option key={l.name} value={'lora:'+l.name} disabled={!compatible(l)}>{l.label||l.name}{!compatible(l)?'（缺失或不兼容）':''}</option>)}</optgroup><optgroup label="LoRA 组合">{presets.map(p=><option key={p.id} value={'preset:'+p.id} disabled={p.modelVersion!==modelVersion||p.loras.some(l=>l.enabled!==false&&!catalog.some(c=>c.name===l.name&&compatible(c)))}>{p.name} · {p.modelVersion}</option>)}</optgroup></Select></Field>
{!randomLoraEnabled && selection === 'copied' ? copiedLoras.map((item, index) => (
  <fieldset key={index} className="grid gap-2 rounded border border-ws-border p-2">
    <legend className="break-all text-xs">{item.name}</legend>
    <div className="flex flex-wrap items-end gap-2">
      {(['strength_model', 'strength_clip'] as const).map((key) => (
        <label key={key} className="grid gap-1 text-xs">
          {key === 'strength_model' ? '模型强度' : 'CLIP 强度'}
          <Input type="number" min={-4} max={4} step="any" value={item[key]} onChange={event => {
            const value = event.target.valueAsNumber;
            if (Number.isFinite(value)) setCopiedLoras(current => current.map((lora, i) => i === index ? { ...lora, [key]: value } : lora));
          }} />
        </label>
      ))}
      <label className="flex items-center gap-1 text-xs">
        <input type="checkbox" checked={item.enabled !== false} onChange={event => {
          const enabled = event.target.checked;
          setCopiedLoras(current => current.map((lora, i) => i === index ? { ...lora, enabled } : lora));
        }} />
        启用
      </label>
      <Button onClick={() => setCopiedLoras(current => current.filter((_, i) => i !== index))}>移除</Button>
    </div>
  </fieldset>
)) : null}
{loadError?<p role="alert" className="text-ws-bad">{loadError}</p>:null}

          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <label className="flex items-center gap-1.5 text-sm text-ws-text">
                <input
                  type="checkbox"
                  checked={randomEnabled}
                  onChange={(event) => setRandomEnabled(event.target.checked)}
                />
                随机组合提示词
              </label>
              {randomEnabled ? (
                <button
                  type="button"
                  className="text-sm text-ws-brand hover:underline disabled:text-ws-dim disabled:no-underline"
                  disabled={randomBusy}
                  onClick={() => void fetchRandom()}
                >
                  {randomBusy ? '抽取中…' : '换一组'}
                </button>
              ) : null}
            </div>
            {randomEnabled ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ws-dim">
                {([
                  ['角色', 'character'],
                  ['场景', 'plot'],
                  ['作品', 'work'],
                ] as const).map(([label, key]) => (
                  <label key={key} className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={!!randomLocks[key]}
                      onChange={(event) =>
                        setRandomLocks((prev) => ({ ...prev, [key]: event.target.checked }))
                      }
                    />
                    锁定{label}
                  </label>
                ))}
              </div>
            ) : null}
            {randomEnabled && (pickSummary(randomPicks) || randomNote) ? (
              <p className="m-0 text-xs text-ws-dim">{randomNote || pickSummary(randomPicks)}</p>
            ) : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <label className="flex items-center gap-1.5 text-sm text-ws-text">
                <input
                  type="checkbox"
                  checked={randomLoraEnabled}
                  onChange={(event) => setRandomLoraEnabled(event.target.checked)}
                />
                随机 LoRA
              </label>
              {randomLoraEnabled ? (
                <>
                  <Select
                    aria-label="随机 LoRA 数量"
                    className="w-auto text-sm"
                    value={String(randomLoraCount)}
                    onChange={(event) => setRandomLoraCount(event.target.value === '3' ? 3 : 2)}
                  >
                    <option value="2">2 个</option>
                    <option value="3">3 个</option>
                  </Select>
                  <button
                    type="button"
                    aria-label="随机 LoRA 换一组"
                    className="text-sm text-ws-brand hover:underline disabled:text-ws-dim disabled:no-underline"
                    disabled={randomLoraBusy || !modelVersion}
                    onClick={() => void fetchRandomLora()}
                  >
                    {randomLoraBusy ? '抽取中…' : '换一组'}
                  </button>
                  {randomLoraPicks.length ? (
                    <button
                      type="button"
                      className="text-sm text-ws-brand hover:underline disabled:text-ws-dim"
                      disabled={savePresetBusy}
                      onClick={() => void saveLoraAsPreset()}
                    >
                      {savePresetBusy ? '保存中…' : '存为组合'}
                    </button>
                  ) : null}
                </>
              ) : null}
            </div>
            {randomLoraEnabled ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ws-dim">
                {LORA_LOCK_KEYS.map((key) => (
                  <label key={key} className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={!!randomLoraLocks[key]}
                      onChange={(event) =>
                        setRandomLoraLocks((prev) => ({ ...prev, [key]: event.target.checked }))
                      }
                    />
                    锁定{LORA_LOCK_ZH[key]}
                  </label>
                ))}
              </div>
            ) : null}
            {randomLoraEnabled && (loraPickSummary(randomLoraPicks, catalog) || randomLoraNote) ? (
              <p className="m-0 text-xs text-ws-dim">{randomLoraNote || loraPickSummary(randomLoraPicks, catalog)}</p>
            ) : null}
          </div>
          <Field label="正向提示词" htmlFor="ws-job-positive">
            <Textarea
              id="ws-job-positive"
              rows={3}
              value={positive}
              onChange={(event) => {
                setPositiveTouched(true);
                setPositive(event.target.value);
              }}
            />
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
                className="text-sm"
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
                className="text-sm"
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
      {randomLoraExcludeCharacter ? (
        <p className="m-0 text-xs text-ws-dim">已关掉随机角色 LoRA，换一组时不会抽到角色类。</p>
      ) : null}
      <CharacterLoraConflictDialog
        open={characterConflictOpen}
        loraLabel={
          pendingCharacterPick?.loras.find((l) => l.kind === 'character')
            ? catalog.find((c) => c.name === pendingCharacterPick!.loras.find((l) => l.kind === 'character')!.name)?.label ||
              pendingCharacterPick!.loras.find((l) => l.kind === 'character')!.name
            : ''
        }
        onContinue={() => resolveCharacterConflict('continue')}
        onReroll={() => resolveCharacterConflict('reroll')}
        onExclude={() => resolveCharacterConflict('exclude')}
      />
    </section>
  );
}
