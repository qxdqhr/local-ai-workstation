import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../api';
import { modelsClient, type ModelItem } from '../shared/api/models-client';
import { Button, Field, Input, Select, Tabs, Textarea } from '../primitives';
import { ListPage } from '../shared/ui/page-layout';

type PlanTab = 'image' | 'lora-pull' | 'comic-research' | 'hot-comic' | 'hot-video' | 'character-lib';

const RESEARCH_SOURCE_OPTIONS = [
  { id: 'official', label: '官方' },
  { id: 'bilibili', label: 'B站' },
  { id: 'github', label: 'GitHub' },
] as const;

interface ImagePlan {
  id: string;
  kind: 'image';
  enabled: boolean;
  intervalMinutes: number;
  windowStart: string;
  windowEnd: string;
  image: { width: number; height: number; modelVersion?: string; negative?: string };
  loraCount: 2 | 3;
  runCount: number;
  retention: { days: number; deleteImages: boolean };
  lastRunAt?: string;
  lastJobId?: string;
  nextDueAt?: string;
}

interface LoraPullPlan {
  id: string;
  kind: 'lora-pull';
  enabled: boolean;
  dailyAt: string;
  maxDownloads: number;
  minMB: number;
  maxMB: number;
  autoImport: boolean;
  syncManifest: boolean;
  lastRunAt?: string;
  nextDueAt?: string;
}

interface ComicResearchPlan {
  id: string;
  kind: 'comic-research';
  enabled: boolean;
  intervalHours: number;
  sources: string[];
  lastRunAt?: string;
  nextDueAt?: string;
}

type ShotStyle = 'wide' | 'balanced' | 'closeup';

interface HotComicPlan {
  id: string;
  kind: 'hot-comic';
  enabled: boolean;
  intervalHours: number;
  pages: number;
  shotStyle?: ShotStyle;
  lastRunAt?: string;
  nextDueAt?: string;
}

interface HotVideoPlan {
  id: string;
  kind: 'hot-video';
  enabled: boolean;
  intervalHours: number;
  videoSize: 'vertical' | 'horizontal';
  pages: number;
  shotStyle?: ShotStyle;
  /** 单页分镜数上限（1~4，默认 4） */
  maxPanels?: number;
  /** 页间翻页秒数，0=不翻 */
  flipSeconds?: number;
  /** 页模式：整页同屏 */
  pageMode?: boolean;
  /**
   * 自定义一条（2026-11-23）：填了题目就跳过热点池。
   * 与热点出片走同一套管线，只是选题不从池子里抽。
   */
  custom?: {
    title: string;
    note?: string;
    cast?: string[];
    lora?: string;
  };
  lastRunAt?: string;
  nextDueAt?: string;
}

function normalizeHotPages(value: number): number {
  const rounded = Math.round(value);
  const clamped = Math.max(2, Math.min(32, rounded));
  return clamped % 2 === 0 ? clamped : clamped + (clamped < 32 ? 1 : -1);
}

function validateHotPages(pages: number): string | null {
  if (!Number.isFinite(pages) || pages < 2 || pages > 32 || pages % 2 !== 0) {
    return '页数须为 2–32 的偶数';
  }
  return null;
}

interface HotPoolSnapshot {
  pending: number;
  total: number;
  updatedAt?: string;
}

interface RunRecord {
  id: string;
  planId: string;
  kind: 'image' | 'lora-pull' | 'comic-research' | 'hot-comic' | 'hot-video';
  startedAt: string;
  finishedAt: string;
  ok: boolean;
  summary: Record<string, unknown>;
  error?: string;
}

function formatWhen(iso?: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isFinite(d.getTime()) ? d.toLocaleString('zh-CN', { hour12: false }) : iso;
}

function formatSummary(run: RunRecord): string {
  const summary = run.summary ?? {};
  if (run.kind === 'image') {
    const jobId = typeof summary.jobId === 'string' ? summary.jobId : '';
    if (jobId) return `作业 ${jobId}`;
    return run.ok ? '成功' : '失败';
  }
  if (run.kind === 'comic-research') {
    const parts: string[] = [];
    if (typeof summary.caught === 'number') parts.push(`抓到 ${summary.caught}`);
    if (typeof summary.added === 'number') parts.push(`新增 ${summary.added}`);
    if (typeof summary.pending === 'number') parts.push(`待用 ${summary.pending}`);
    return parts.length ? parts.join(' · ') : run.ok ? '完成' : '失败';
  }
  if (run.kind === 'hot-comic') {
    if (summary.skipped === 'comic-busy') return '跳过：漫画队列忙';
    if (summary.skipped === 'pipeline-busy') return '跳过：热点管线忙';
    const parts: string[] = [];
    if (typeof summary.name === 'string') parts.push(summary.name);
    if (typeof summary.title === 'string') parts.push(summary.title);
    if (typeof summary.panels === 'number') parts.push(`${summary.panels} 格`);
    if (typeof summary.durationSec === 'number') parts.push(`${summary.durationSec}s`);
    return parts.length ? parts.join(' · ') : run.ok ? '完成' : '失败';
  }
  if (run.kind === 'hot-video') {
    if (summary.skipped === 'comic-busy') return '跳过：漫画队列忙';
    if (summary.skipped === 'pipeline-busy') return '跳过：热点管线忙';
    const parts: string[] = [];
    if (typeof summary.name === 'string') parts.push(summary.name);
    if (typeof summary.videoPath === 'string') parts.push('有 mp4');
    if (summary.videoFailed === true) parts.push('视频失败');
    if (typeof summary.bound === 'number') parts.push(`绑定 ${summary.bound}`);
    if (typeof summary.durationSec === 'number') parts.push(`${summary.durationSec}s`);
    return parts.length ? parts.join(' · ') : run.ok ? '完成' : '失败';
  }
  const parts: string[] = [];
  if (typeof summary.scoutSuccess === 'number') parts.push(`侦察成功 ${summary.scoutSuccess}`);
  if (typeof summary.importSuccess === 'number') parts.push(`导入 ${summary.importSuccess}`);
  if (typeof summary.manifestAdded === 'number') parts.push(`对账 ${summary.manifestAdded}`);
  return parts.length ? parts.join(' · ') : run.ok ? '完成' : '失败';
}

function validateResearchPlan(plan: ComicResearchPlan): string | null {
  if (!Number.isFinite(plan.intervalHours) || plan.intervalHours < 1 || plan.intervalHours > 24) {
    return '间隔小时须在 1–24 之间';
  }
  if (!plan.sources.length) return '至少选择一个来源';
  return null;
}

function validateHotComicPlan(plan: HotComicPlan): string | null {
  if (!Number.isFinite(plan.intervalHours) || plan.intervalHours < 1 || plan.intervalHours > 24) {
    return '间隔小时须在 1–24 之间';
  }
  return validateHotPages(plan.pages);
}

function validateHotVideoPlan(plan: HotVideoPlan): string | null {
  if (!Number.isFinite(plan.intervalHours) || plan.intervalHours < 1 || plan.intervalHours > 24) {
    return '间隔小时须在 1–24 之间';
  }
  if (plan.videoSize !== 'vertical' && plan.videoSize !== 'horizontal') {
    return '画面比例须为竖版或横版';
  }
  const pagesIssue = validateHotPages(plan.pages);
  if (pagesIssue) return pagesIssue;
  // 自定义一条（2026-11-23）：填了标题就跳过热点池
  if (plan.custom) {
    const title = (plan.custom.title ?? '').trim();
    if (!title) return '自定义题目不能为空；不想自定义就点「清除」回到热点池';
    if (title.length > 120) return '自定义题目最多 120 字';
    if ((plan.custom.note ?? '').length > 2000) return '设定说明最多 2000 字';
  }
  return null;
}

function toggleResearchSource(plan: ComicResearchPlan, sourceId: string, checked: boolean): ComicResearchPlan {
  const next = new Set(plan.sources);
  if (checked) next.add(sourceId);
  else next.delete(sourceId);
  return { ...plan, sources: [...next] };
}

function RunHistory({ runs }: { runs: RunRecord[] }) {
  if (!runs.length) return <p className="m-0 text-xs text-ws-dim">还没有运行记录</p>;
  return (
    <ul className="m-0 grid list-none gap-2 p-0">
      {runs.map((run) => (
        <li key={run.id} className="border-b border-ws-border pb-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span className="tabular-nums">{formatWhen(run.finishedAt)}</span>
            <span className={run.ok ? 'text-xs text-ws-ok' : 'text-xs text-ws-bad'}>
              {run.ok ? '成功' : '失败'}
            </span>
          </div>
          <p className="m-0 mt-0.5 text-xs text-ws-dim">{formatSummary(run)}</p>
          {run.error ? <p className="m-0 mt-0.5 text-xs text-ws-bad">{run.error}</p> : null}
          {run.kind === 'hot-video' && typeof run.summary.videoPath === 'string' ? (
            <p className="m-0 mt-0.5 break-all font-ws-mono text-xs text-ws-dim">
              {run.summary.videoPath}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function PlanStatus({
  plan,
  lastRun,
}: {
  plan: { nextDueAt?: string; lastRunAt?: string; lastJobId?: string };
  lastRun?: RunRecord;
}) {
  return (
    <section className="flex flex-col gap-1 border-b border-ws-border pb-4">
      <h2 className="m-0 text-base font-semibold">运行状态</h2>
      <p className="m-0 text-xs text-ws-dim">下次预计：{formatWhen(plan.nextDueAt)}</p>
      <p className="m-0 text-xs text-ws-dim">上次运行：{formatWhen(plan.lastRunAt)}</p>
      {plan.lastJobId ? (
        <p className="m-0 text-xs text-ws-dim">
          上次作业 <code className="font-ws-mono">{plan.lastJobId}</code>
        </p>
      ) : null}
      {lastRun ? (
        <p className="m-0 text-xs text-ws-dim">
          上次结果：
          <span className={lastRun.ok ? 'text-ws-ok' : 'text-ws-bad'}>{lastRun.ok ? '成功' : '失败'}</span>
          {' · '}
          {formatSummary(lastRun)}
        </p>
      ) : null}
    </section>
  );
}

export default function SchedulePage() {
  const [tab, setTab] = useState<PlanTab>('image');
  const [imagePlan, setImagePlan] = useState<ImagePlan | null>(null);
  const [loraPlan, setLoraPlan] = useState<LoraPullPlan | null>(null);
  const [researchPlan, setResearchPlan] = useState<ComicResearchPlan | null>(null);
  const [hotComicPlan, setHotComicPlan] = useState<HotComicPlan | null>(null);
  const [hotVideoPlan, setHotVideoPlan] = useState<HotVideoPlan | null>(null);
  const [characterPlan, setCharacterPlan] = useState<{
    id: string;
    kind: 'character-lib';
    enabled: boolean;
    weeklyDay: number;
    weeklyTime: string;
    lastRunAt?: string;
    nextDueAt?: string;
  } | null>(null);
  const [hotPool, setHotPool] = useState<HotPoolSnapshot | null>(null);
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [running, setRunning] = useState<Set<string>>(() => new Set());
  const [models, setModels] = useState<ModelItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [runNote, setRunNote] = useState('');

  const load = useCallback(async () => {
    setBusy(true);
    setNote('');
    try {
      const [scheduleRes, modelRes, hotPoolRes] = await Promise.all([
        fetch(api('/schedule')),
        modelsClient.list(),
        fetch(api('/comic/hot-pool')),
      ]);
      const body = await scheduleRes.json();
      if (!scheduleRes.ok) throw new Error(body.error || '读取失败');
      const plans = Array.isArray(body.plans) ? body.plans : body.plan ? [body.plan] : [];
      const image = plans.find((p: { kind?: string }) => p.kind === 'image');
      const lora = plans.find((p: { kind?: string }) => p.kind === 'lora-pull');
      const research = plans.find((p: { kind?: string }) => p.kind === 'comic-research');
      const hotComic = plans.find((p: { kind?: string }) => p.kind === 'hot-comic');
      const hotVideo = plans.find((p: { kind?: string }) => p.kind === 'hot-video');
      const character = plans.find((p: { kind?: string }) => p.kind === 'character-lib');
      if (image) setImagePlan(image);
      if (lora) setLoraPlan(lora);
      if (research) setResearchPlan(research);
      if (hotComic) setHotComicPlan(hotComic);
      if (hotVideo) setHotVideoPlan(hotVideo);
      if (character) setCharacterPlan(character);
      const hotBody = await hotPoolRes.json().catch(() => ({}));
      if (hotPoolRes.ok) {
        setHotPool({
          pending: Number(hotBody.pending ?? 0),
          total: Number(hotBody.total ?? 0),
          updatedAt: typeof hotBody.updatedAt === 'string' ? hotBody.updatedAt : undefined,
        });
      }
      setRuns(Array.isArray(body.runs) ? body.runs : []);
      setRunning(new Set(Array.isArray(body.running) ? body.running.filter((id: unknown) => typeof id === 'string') : []));
      setModels(modelRes.items ?? (Array.isArray(modelRes) ? modelRes : []));
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 15_000);
    return () => window.clearInterval(timer);
  }, [load]);

  const imageRuns = useMemo(
    () => runs.filter((run) => run.planId === (imagePlan?.id ?? 'image-main')).slice(0, 20),
    [runs, imagePlan?.id],
  );
  const loraRuns = useMemo(
    () => runs.filter((run) => run.planId === (loraPlan?.id ?? 'lora-pull')).slice(0, 20),
    [runs, loraPlan?.id],
  );
  const researchRuns = useMemo(
    () => runs.filter((run) => run.planId === (researchPlan?.id ?? 'comic-research')).slice(0, 20),
    [runs, researchPlan?.id],
  );
  const hotComicRuns = useMemo(
    () => runs.filter((run) => run.planId === (hotComicPlan?.id ?? 'hot-comic')).slice(0, 20),
    [runs, hotComicPlan?.id],
  );
  const hotVideoRuns = useMemo(
    () => runs.filter((run) => run.planId === (hotVideoPlan?.id ?? 'hot-video')).slice(0, 20),
    [runs, hotVideoPlan?.id],
  );
  const characterRuns = useMemo(
    () => runs.filter((run) => run.planId === (characterPlan?.id ?? 'character-lib')).slice(0, 20),
    [runs, characterPlan?.id],
  );

  const imageBusy = imagePlan ? running.has(imagePlan.id) : false;
  const loraBusy = loraPlan ? running.has(loraPlan.id) : false;
  const researchBusy = researchPlan ? running.has(researchPlan.id) : false;
  const hotComicBusy = hotComicPlan ? running.has(hotComicPlan.id) : false;
  const hotVideoBusy = hotVideoPlan ? running.has(hotVideoPlan.id) : false;
  const characterBusy = characterPlan ? running.has(characterPlan.id) : false;

  async function save(planId: string, patch: Record<string, unknown>) {
    setBusy(true);
    setNote('');
    try {
      const response = await fetch(api('/schedule'), {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: planId, ...patch }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || '保存失败');
      const plans = Array.isArray(body.plans) ? body.plans : [];
      const image = plans.find((p: { kind?: string }) => p.kind === 'image');
      const lora = plans.find((p: { kind?: string }) => p.kind === 'lora-pull');
      const research = plans.find((p: { kind?: string }) => p.kind === 'comic-research');
      const hotComic = plans.find((p: { kind?: string }) => p.kind === 'hot-comic');
      const hotVideo = plans.find((p: { kind?: string }) => p.kind === 'hot-video');
      const character = plans.find((p: { kind?: string }) => p.kind === 'character-lib');
      if (image) setImagePlan(image);
      if (lora) setLoraPlan(lora);
      if (research) setResearchPlan(research);
      if (hotComic) setHotComicPlan(hotComic);
      if (hotVideo) setHotVideoPlan(hotVideo);
      if (character) setCharacterPlan(character);
      setNote('已保存');
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  async function runNow(planId: string) {
    setRunNote('');
    setBusy(true);
    try {
      const response = await fetch(api('/schedule/run-now'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ planId }),
      });
      const body = await response.json();
      if (body.skipped) {
        setRunNote(body.reason || '已跳过');
        await load();
        return;
      }
      if (!body.ok) throw new Error(body.reason || body.error || '执行失败');
      setRunNote(body.jobId ? `已提交作业 ${body.jobId}` : '已开始执行');
      await load();
    } catch (error) {
      setRunNote(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  if (!imagePlan || !loraPlan || !researchPlan || !hotComicPlan || !hotVideoPlan) {
    return (
      <ListPage>
        <p className="text-sm text-ws-dim">{busy ? '读取计划…' : note || '无法加载定时计划'}</p>
      </ListPage>
    );
  }

  return (
    <ListPage>
      <div className="flex h-full min-h-0 flex-col gap-4 text-sm">
        <header className="flex flex-wrap items-center justify-end gap-2">
          <Button busy={busy} onClick={() => void load()}>
            刷新
          </Button>
        </header>

        <Tabs
          label="定时任务子页"
          value={tab}
          onChange={(key) => setTab(key as PlanTab)}
          items={[
            { key: 'image', label: '生图定时' },
            { key: 'lora-pull', label: '拉取模型' },
            { key: 'comic-research', label: '素材搜集' },
            { key: 'hot-comic', label: '热点出漫画' },
            { key: 'hot-video', label: '有声成片' },
            { key: 'character-lib', label: '角色库' },
          ]}
        />

        {tab === 'image' ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-4">
              <section className="flex flex-col gap-3 border-b border-ws-border pb-4">
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={imagePlan.enabled}
                    onChange={(e) => setImagePlan({ ...imagePlan, enabled: e.target.checked })}
                  />
                  启用生图定时
                </label>
                <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
                  <FieldSlot label="间隔（分钟）" width="w-[112px]">
                    <Input
                      type="number"
                      min={5}
                      value={imagePlan.intervalMinutes}
                      onChange={(e) => setImagePlan({ ...imagePlan, intervalMinutes: Number(e.target.value) })}
                    />
                  </FieldSlot>
                  <FieldSlot label="窗口开始" width="w-[104px]">
                    <Input
                      value={imagePlan.windowStart}
                      onChange={(e) => setImagePlan({ ...imagePlan, windowStart: e.target.value })}
                    />
                  </FieldSlot>
                  <FieldSlot label="窗口结束" width="w-[104px]">
                    <Input
                      value={imagePlan.windowEnd}
                      onChange={(e) => setImagePlan({ ...imagePlan, windowEnd: e.target.value })}
                    />
                  </FieldSlot>
                  <FieldSlot label="宽度" width="w-[80px]">
                    <Input
                      type="number"
                      value={imagePlan.image.width}
                      onChange={(e) =>
                        setImagePlan({ ...imagePlan, image: { ...imagePlan.image, width: Number(e.target.value) } })
                      }
                    />
                  </FieldSlot>
                  <FieldSlot label="高度" width="w-[80px]">
                    <Input
                      type="number"
                      value={imagePlan.image.height}
                      onChange={(e) =>
                        setImagePlan({ ...imagePlan, image: { ...imagePlan.image, height: Number(e.target.value) } })
                      }
                    />
                  </FieldSlot>
                </div>
                <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
                  <FieldSlot label="底模" width="w-[220px]">
                    <Select
                      value={imagePlan.image.modelVersion ?? ''}
                      onChange={(e) =>
                        setImagePlan({ ...imagePlan, image: { ...imagePlan.image, modelVersion: e.target.value } })
                      }
                    >
                      <option value="">默认（当前首选）</option>
                      {models.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label || m.id}
                        </option>
                      ))}
                    </Select>
                  </FieldSlot>
                  <FieldSlot label="LoRA 数量" width="w-[104px]">
                    <Select
                      value={String(imagePlan.loraCount)}
                      onChange={(e) => setImagePlan({ ...imagePlan, loraCount: Number(e.target.value) as 2 | 3 })}
                    >
                      <option value="2">2</option>
                      <option value="3">3</option>
                    </Select>
                  </FieldSlot>
                </div>
                <Field label="负向提示词">
                  <Textarea
                    rows={2}
                    value={imagePlan.image.negative ?? ''}
                    onChange={(e) =>
                      setImagePlan({ ...imagePlan, image: { ...imagePlan.image, negative: e.target.value } })
                    }
                  />
                </Field>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    busy={busy || imageBusy}
                    disabled={imageBusy}
                    onClick={() => void save(imagePlan.id, { ...imagePlan })}
                  >
                    {imageBusy ? '运行中…' : '保存'}
                  </Button>
                  <Button
                    busy={busy || imageBusy}
                    disabled={imageBusy}
                    onClick={() => void runNow(imagePlan.id)}
                  >
                    {imageBusy ? '运行中…' : '立即运行'}
                  </Button>
                </div>
              </section>
              <PlanStatus plan={imagePlan} lastRun={imageRuns[0]} />
            </div>
            <section className="flex flex-col gap-2">
              <h2 className="m-0 text-base font-semibold">最近 20 次运行</h2>
              <RunHistory runs={imageRuns} />
            </section>
          </div>
        ) : null}

        {tab === 'lora-pull' ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-4">
              <section className="flex flex-col gap-3 border-b border-ws-border pb-4">
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={loraPlan.enabled}
                    onChange={(e) => setLoraPlan({ ...loraPlan, enabled: e.target.checked })}
                  />
                  启用拉取模型
                </label>
                <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
                  <FieldSlot label="每天运行时刻" width="w-[112px]">
                    <Input
                      value={loraPlan.dailyAt}
                      onChange={(e) => setLoraPlan({ ...loraPlan, dailyAt: e.target.value })}
                    />
                  </FieldSlot>
                  <FieldSlot label="每轮最多下载" width="w-[112px]">
                    <Input
                      type="number"
                      min={1}
                      max={20}
                      value={loraPlan.maxDownloads}
                      onChange={(e) => setLoraPlan({ ...loraPlan, maxDownloads: Number(e.target.value) })}
                    />
                  </FieldSlot>
                  <FieldSlot label="大小下限 MB" width="w-[104px]">
                    <Input
                      type="number"
                      min={0}
                      value={loraPlan.minMB}
                      onChange={(e) => setLoraPlan({ ...loraPlan, minMB: Number(e.target.value) })}
                    />
                  </FieldSlot>
                  <FieldSlot label="大小上限 MB" width="w-[104px]">
                    <Input
                      type="number"
                      min={1}
                      value={loraPlan.maxMB}
                      onChange={(e) => setLoraPlan({ ...loraPlan, maxMB: Number(e.target.value) })}
                    />
                  </FieldSlot>
                </div>
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={loraPlan.autoImport}
                    onChange={(e) => setLoraPlan({ ...loraPlan, autoImport: e.target.checked })}
                  />
                  自动导入
                </label>
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={loraPlan.syncManifest}
                    onChange={(e) => setLoraPlan({ ...loraPlan, syncManifest: e.target.checked })}
                  />
                  对账清单
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <Button busy={busy || loraBusy} disabled={loraBusy} onClick={() => void save(loraPlan.id, { ...loraPlan })}>
                    {loraBusy ? '运行中…' : '保存'}
                  </Button>
                  <Button busy={busy || loraBusy} disabled={loraBusy} onClick={() => void runNow(loraPlan.id)}>
                    {loraBusy ? '运行中…' : '立即运行'}
                  </Button>
                </div>
              </section>
              <PlanStatus plan={loraPlan} lastRun={loraRuns[0]} />
            </div>
            <section className="flex flex-col gap-2">
              <h2 className="m-0 text-base font-semibold">最近 20 次运行</h2>
              <RunHistory runs={loraRuns} />
            </section>
          </div>
        ) : null}

        {tab === 'comic-research' ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-4">
              <section className="flex flex-col gap-3 border-b border-ws-border pb-4">
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={researchPlan.enabled}
                    onChange={(e) => setResearchPlan({ ...researchPlan, enabled: e.target.checked })}
                  />
                  启用素材搜集
                </label>
                <FieldSlot label="间隔（小时）" width="w-[112px]">
                  <Input
                    type="number"
                    min={1}
                    max={24}
                    value={researchPlan.intervalHours}
                    onChange={(e) =>
                      setResearchPlan({ ...researchPlan, intervalHours: Math.round(Number(e.target.value)) })
                    }
                  />
                </FieldSlot>
                <div className="flex flex-col gap-2">
                  <span className="text-xs text-ws-dim">数据来源</span>
                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                    {RESEARCH_SOURCE_OPTIONS.map((source) => (
                      <label key={source.id} className="inline-flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={researchPlan.sources.includes(source.id)}
                          onChange={(e) =>
                            setResearchPlan(toggleResearchSource(researchPlan, source.id, e.target.checked))
                          }
                        />
                        {source.label}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    busy={busy || researchBusy}
                    disabled={researchBusy}
                    onClick={() => {
                      const issue = validateResearchPlan(researchPlan);
                      if (issue) {
                        setNote(issue);
                        return;
                      }
                      void save(researchPlan.id, { ...researchPlan });
                    }}
                  >
                    {researchBusy ? '运行中…' : '保存'}
                  </Button>
                  <Button
                    busy={busy || researchBusy}
                    disabled={researchBusy}
                    onClick={() => void runNow(researchPlan.id)}
                  >
                    {researchBusy ? '运行中…' : '立即运行'}
                  </Button>
                </div>
              </section>
              <PlanStatus plan={researchPlan} lastRun={researchRuns[0]} />
            </div>
            <section className="flex flex-col gap-2">
              <h2 className="m-0 text-base font-semibold">最近 20 次运行</h2>
              <RunHistory runs={researchRuns} />
            </section>
          </div>
        ) : null}

        {tab === 'hot-video' ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-4">
              <section className="flex flex-col gap-3 border-b border-ws-border pb-4">
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={hotVideoPlan.enabled}
                    onChange={(e) => setHotVideoPlan({ ...hotVideoPlan, enabled: e.target.checked })}
                  />
                  启用热点有声成片
                </label>
                <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
                  <FieldSlot label="间隔（小时）" width="w-[112px]">
                    <Input
                      type="number"
                      min={1}
                      max={24}
                      value={hotVideoPlan.intervalHours}
                      onChange={(e) =>
                        setHotVideoPlan({ ...hotVideoPlan, intervalHours: Math.round(Number(e.target.value)) })
                      }
                    />
                  </FieldSlot>
                  <FieldSlot label="画面比例" width="w-[140px]">
                    <Select
                      value={hotVideoPlan.videoSize}
                      onChange={(e) =>
                        setHotVideoPlan({
                          ...hotVideoPlan,
                          videoSize: e.target.value === 'horizontal' ? 'horizontal' : 'vertical',
                        })
                      }
                    >
                      <option value="vertical">竖版 1080×1440</option>
                      <option value="horizontal">横版 1920×1080</option>
                    </Select>
                  </FieldSlot>
                  <FieldSlot label="页数" width="w-[104px]">
                    <Input
                      type="number"
                      min={2}
                      max={32}
                      step={2}
                      value={hotVideoPlan.pages}
                      onChange={(e) =>
                        setHotVideoPlan({ ...hotVideoPlan, pages: normalizeHotPages(Number(e.target.value)) })
                      }
                    />
                  </FieldSlot>
                  <FieldSlot label="镜头风格" width="w-[140px]">
                    <Select
                      value={hotVideoPlan.shotStyle ?? 'balanced'}
                      onChange={(e) =>
                        setHotVideoPlan({
                          ...hotVideoPlan,
                          shotStyle: e.target.value === 'wide' || e.target.value === 'closeup' ? e.target.value : 'balanced',
                        })
                      }
                    >
                      <option value="balanced">均衡（≤2 特写）</option>
                      <option value="wide">远景为主（≤1 特写）</option>
                      <option value="closeup">特写多（现状）</option>
                    </Select>
                  </FieldSlot>
                  <span className="self-end pb-2 text-xs text-ws-dim">
                    = {hotVideoPlan.pages} 页 / {hotVideoPlan.pages * 2} 格
                  </span>
                </div>
                <div className="flex flex-col gap-1 text-xs text-ws-dim">
                  <span>
                    热点池：待用 {hotPool?.pending ?? 0} 条
                    {hotPool?.total ? ` · 共 ${hotPool.total} 条` : ''}
                  </span>
                  <span>流水线：选题 → 出图 → 拼页 → 配音 → 2.5D 成片</span>
                </div>
                {/*
                  自定义一条（2026-11-23）：一键流程一直能指定题目/设定/角色/LoRA，
                  但界面上只能从热点池抽题。这一段补的就是那个缺口，跑的还是同一个 plan。
                */}
                <details className="rounded border border-ws-border p-3">
                  <summary className="cursor-pointer text-sm">
                    {hotVideoPlan.custom?.title
                      ? `自定义一条：${hotVideoPlan.custom.title.slice(0, 24)}`
                      : '自定义一条（填了就不从热点池抽题）'}
                  </summary>
                  <div className="mt-3 grid gap-3">
                    <FieldSlot label="题目" width="w-full">
                      <Input
                        value={hotVideoPlan.custom?.title ?? ''}
                        placeholder="例：一年二班 · UNO 大逃杀"
                        onChange={(e) =>
                          setHotVideoPlan({
                            ...hotVideoPlan,
                            custom: { ...(hotVideoPlan.custom ?? { title: '' }), title: e.target.value },
                          })
                        }
                      />
                    </FieldSlot>
                    <FieldSlot label="设定补充（可选）" width="w-full">
                      <textarea
                        className="min-h-[96px] w-full rounded border border-ws-border bg-ws-panel p-2 text-sm"
                        value={hotVideoPlan.custom?.note ?? ''}
                        placeholder="人物、场景、笑点、结局要求……会拼进选题摘要给写稿模型"
                        onChange={(e) =>
                          setHotVideoPlan({
                            ...hotVideoPlan,
                            custom: { ...(hotVideoPlan.custom ?? { title: '' }), note: e.target.value },
                          })
                        }
                      />
                    </FieldSlot>
                    <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
                      <FieldSlot label="角色 key（逗号分隔，留空=抽签）" width="w-[320px]">
                        <Input
                          value={(hotVideoPlan.custom?.cast ?? []).join(',')}
                          placeholder="shinosawa_hiro,kuramoto_china,hanami_ume"
                          onChange={(e) =>
                            setHotVideoPlan({
                              ...hotVideoPlan,
                              custom: {
                                ...(hotVideoPlan.custom ?? { title: '' }),
                                cast: e.target.value
                                  .split(/[,，\s]+/)
                                  .map((item) => item.trim())
                                  .filter(Boolean),
                              },
                            })
                          }
                        />
                      </FieldSlot>
                      <FieldSlot label="LoRA 策略" width="w-[180px]">
                        <Select
                          value={hotVideoPlan.custom?.lora ?? 'random'}
                          onChange={(e) =>
                            setHotVideoPlan({
                              ...hotVideoPlan,
                              custom: { ...(hotVideoPlan.custom ?? { title: '' }), lora: e.target.value },
                            })
                          }
                        >
                          <option value="random">随机组合</option>
                          <option value="none">不挂 LoRA</option>
                        </Select>
                      </FieldSlot>
                      <Button
                        type="button"
                        onClick={() => {
                          const next = { ...hotVideoPlan };
                          delete next.custom;
                          setHotVideoPlan(next);
                        }}
                      >
                        清除自定义
                      </Button>
                    </div>
                    <p className="text-xs text-ws-dim">
                      填了题目就跳过热点池，其余配置（页数/镜头风格/分镜/翻页/页模式）照用。「立即生成一条」会用这份自定义跑完整片流程。
                    </p>
                  </div>
                </details>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    busy={busy || hotVideoBusy}
                    disabled={hotVideoBusy}
                    onClick={() => {
                      const issue = validateHotVideoPlan(hotVideoPlan);
                      if (issue) {
                        setNote(issue);
                        return;
                      }
                      void save(hotVideoPlan.id, { ...hotVideoPlan });
                    }}
                  >
                    {hotVideoBusy ? '运行中…' : '保存'}
                  </Button>
                  <Button
                    busy={busy || hotVideoBusy}
                    disabled={hotVideoBusy}
                    onClick={() => void runNow(hotVideoPlan.id)}
                  >
                    {hotVideoBusy ? '运行中…' : '立即生成一条'}
                  </Button>
                </div>
              </section>
              <PlanStatus plan={hotVideoPlan} lastRun={hotVideoRuns[0]} />
            </div>
            <section className="flex flex-col gap-2">
              <h2 className="m-0 text-base font-semibold">最近 20 次运行</h2>
              <RunHistory runs={hotVideoRuns} />
            </section>
          </div>
        ) : null}

        {tab === 'hot-comic' ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-4">
              <section className="flex flex-col gap-3 border-b border-ws-border pb-4">
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={hotComicPlan.enabled}
                    onChange={(e) => setHotComicPlan({ ...hotComicPlan, enabled: e.target.checked })}
                  />
                  启用热点出漫画
                </label>
                <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
                  <FieldSlot label="间隔（小时）" width="w-[112px]">
                    <Input
                      type="number"
                      min={1}
                      max={24}
                      value={hotComicPlan.intervalHours}
                      onChange={(e) =>
                        setHotComicPlan({ ...hotComicPlan, intervalHours: Math.round(Number(e.target.value)) })
                      }
                    />
                  </FieldSlot>
                  <FieldSlot label="页数" width="w-[104px]">
                    <Input
                      type="number"
                      min={2}
                      max={32}
                      step={2}
                      value={hotComicPlan.pages}
                      onChange={(e) =>
                        setHotComicPlan({ ...hotComicPlan, pages: normalizeHotPages(Number(e.target.value)) })
                      }
                    />
                  </FieldSlot>
                  <FieldSlot label="镜头风格" width="w-[140px]">
                    <Select
                      value={hotComicPlan.shotStyle ?? 'balanced'}
                      onChange={(e) =>
                        setHotComicPlan({
                          ...hotComicPlan,
                          shotStyle: e.target.value === 'wide' || e.target.value === 'closeup' ? e.target.value : 'balanced',
                        })
                      }
                    >
                      <option value="balanced">均衡（≤2 特写）</option>
                      <option value="wide">远景为主（≤1 特写）</option>
                      <option value="closeup">特写多（现状）</option>
                    </Select>
                  </FieldSlot>
                  <span className="self-end pb-2 text-xs text-ws-dim">
                    = {hotComicPlan.pages} 页 / {hotComicPlan.pages * 2} 格
                  </span>
                </div>
                <div className="flex flex-col gap-1 text-xs text-ws-dim">
                  <span>
                    热点池：待用 {hotPool?.pending ?? 0} 条
                    {hotPool?.total ? ` · 共 ${hotPool.total} 条` : ''}
                  </span>
                  <span>最近同步：{formatWhen(hotPool?.updatedAt)}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    busy={busy || hotComicBusy}
                    disabled={hotComicBusy}
                    onClick={() => {
                      const issue = validateHotComicPlan(hotComicPlan);
                      if (issue) {
                        setNote(issue);
                        return;
                      }
                      void save(hotComicPlan.id, { ...hotComicPlan });
                    }}
                  >
                    {hotComicBusy ? '运行中…' : '保存'}
                  </Button>
                  <Button
                    busy={busy || hotComicBusy}
                    disabled={hotComicBusy}
                    onClick={() => void runNow(hotComicPlan.id)}
                  >
                    {hotComicBusy ? '运行中…' : '立即生成一部'}
                  </Button>
                </div>
              </section>
              <PlanStatus plan={hotComicPlan} lastRun={hotComicRuns[0]} />
            </div>
            <section className="flex flex-col gap-2">
              <h2 className="m-0 text-base font-semibold">最近 20 次运行</h2>
              <RunHistory runs={hotComicRuns} />
            </section>
          </div>
        ) : null}

        {tab === 'character-lib' && characterPlan ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-4">
              <section className="flex flex-col gap-3 border-b border-ws-border pb-4">
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={characterPlan.enabled}
                    onChange={(e) => setCharacterPlan({ ...characterPlan, enabled: e.target.checked })}
                  />
                  启用角色库每周更新
                </label>
                <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
                  <FieldSlot label="星期" width="w-[128px]">
                    <Select
                      value={String(characterPlan.weeklyDay)}
                      onChange={(e) =>
                        setCharacterPlan({ ...characterPlan, weeklyDay: Number(e.target.value) })
                      }
                    >
                      {['周一', '周二', '周三', '周四', '周五', '周六', '周日'].map((label, index) => (
                        <option key={label} value={String(index + 1)}>
                          {label}
                        </option>
                      ))}
                    </Select>
                  </FieldSlot>
                  <FieldSlot label="时间" width="w-[112px]">
                    <Input
                      value={characterPlan.weeklyTime}
                      onChange={(e) =>
                        setCharacterPlan({ ...characterPlan, weeklyTime: e.target.value })
                      }
                      placeholder="04:00"
                    />
                  </FieldSlot>
                </div>
                <div className="flex flex-col gap-1 text-xs text-ws-dim">
                  <span>更新方式：safebooru 词频推导外观串 → 写回 promptlib.character（写前备份）</span>
                  <span>覆盖范围：学园偶像大师 14 名 + 浅利老师 + 明日方舟 12 名</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    busy={busy || characterBusy}
                    disabled={characterBusy}
                    onClick={() => void save(characterPlan.id, { ...characterPlan })}
                  >
                    {characterBusy ? '运行中…' : '保存'}
                  </Button>
                  <Button
                    busy={busy || characterBusy}
                    disabled={characterBusy}
                    onClick={() => void runNow(characterPlan.id)}
                  >
                    {characterBusy ? '运行中…' : '立即更新一次'}
                  </Button>
                </div>
              </section>
              <PlanStatus plan={characterPlan} lastRun={characterRuns[0]} />
            </div>
            <section className="flex flex-col gap-2">
              <h2 className="m-0 text-base font-semibold">最近 20 次运行</h2>
              <RunHistory runs={characterRuns} />
            </section>
          </div>
        ) : null}

        {note ? <p className="m-0 text-xs text-ws-dim">{note}</p> : null}
        {runNote ? <p className="m-0 text-xs text-ws-warn">{runNote}</p> : null}
      </div>
    </ListPage>
  );
}

function FieldSlot({
  label,
  width,
  children,
}: {
  label: string;
  width: string;
  children: ReactNode;
}) {
  return (
    <div className={width}>
      <Field label={label}>{children}</Field>
    </div>
  );
}