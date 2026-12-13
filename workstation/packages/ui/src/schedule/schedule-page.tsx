import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../api';
import { Link } from '../shell';
import { modelsClient, type ModelItem } from '../shared/api/models-client';
import { Button, Field, Input, Select, Tabs, Textarea } from '../primitives';
import { ListPage } from '../shared/ui/page-layout';

import { ScheduleOverview, type DailyScheduleOverview } from './schedule-overview';

type PlanTab = 'overview' | 'image' | 'lora-pull' | 'comic-research' | 'hot' | 'character-lib';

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

interface SharedWindowTiming {
  intervalMinutes: number;
  windowStart: string;
  windowEnd: string;
  offsetMinutes: number;
}

interface LoraPullPlan extends SharedWindowTiming {
  id: string;
  kind: 'lora-pull';
  enabled: boolean;
  maxDownloads: number;
  minMB: number;
  maxMB: number;
  autoImport: boolean;
  syncManifest: boolean;
  lastRunAt?: string;
  nextDueAt?: string;
}

interface ComicResearchPlan extends SharedWindowTiming {
  id: string;
  kind: 'comic-research';
  enabled: boolean;
  sources: string[];
  lastRunAt?: string;
  nextDueAt?: string;
}

type ShotStyle = 'wide' | 'balanced' | 'closeup';

interface HotComicPlan extends SharedWindowTiming {
  id: string;
  kind: 'hot-comic';
  profileName?: string;
  custom?: HotVideoPlan['custom'];
  enabled: boolean;
  pages: number;
  shotStyle?: ShotStyle;
  lastRunAt?: string;
  nextDueAt?: string;
}

interface HotVideoPlan extends SharedWindowTiming {
  id: string;
  kind: 'hot-video';
  profileName?: string;
  enabled: boolean;
  videoSize: 'vertical' | 'horizontal';
  pages: number;
  shotStyle?: ShotStyle;
  /** 镜头表由导演 LLM 决定 */
  director?: boolean;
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
  bgm?: { mode?: 'auto' | 'file'; file?: string; volume?: number; duck?: boolean; loop?: boolean };
  subtitle?: { scaleRatio?: number; bottomMarginRatio?: number; showSpeaker?: boolean };
  words?: {
    on?: boolean;
    position?: 'auto' | 'tl' | 'tr' | 'bl' | 'br' | 'center';
    scaleRatio?: number;
    color?: string;
    outline?: string;
    outlineWidth?: number;
    rotate?: number;
    holdSeconds?: number;
    enter?: 'fade' | 'pop' | 'none';
  };
  sfx?: { on?: boolean };
  genChecks?: { flat?: boolean; drift?: boolean; maxRetry?: number };
  dub?: { gapSeconds?: number };
  fps?: number;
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
  kind: 'image' | 'lora-pull' | 'comic-research' | 'hot-comic' | 'hot-video' | 'character-lib';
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
  if (run.kind === 'character-lib' && typeof summary.emitted === 'number') {
    return `提取 ${summary.emitted} 条 · 更新 ${summary.updated ?? 0} 条 · 新增 ${summary.created ?? 0} 条`;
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
    if (typeof summary.title === 'string') parts.push(summary.title);
    if (typeof summary.resolution === 'string') parts.push(summary.resolution);
    if (typeof summary.mediaSeconds === 'number') parts.push(`片长 ${summary.mediaSeconds.toFixed(1)} 秒`);
    if (typeof summary.videoPath === 'string' && !summary.resolution) parts.push('有 mp4');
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
  if (!Number.isInteger(plan.intervalMinutes) || plan.intervalMinutes < 5 || plan.intervalMinutes > 1440) {
    return '间隔须为 5–1440 分钟的整数';
  }
  if (!plan.sources.length) return '至少选择一个来源';
  return null;
}

function validateHotComicPlan(plan: HotComicPlan): string | null {
  if (!Number.isInteger(plan.intervalMinutes) || plan.intervalMinutes < 5 || plan.intervalMinutes > 1440) {
    return '间隔须为 5–1440 分钟的整数';
  }
  return validateHotPages(plan.pages);
}

function validateHotVideoPlan(plan: HotVideoPlan): string | null {
  if (!Number.isInteger(plan.intervalMinutes) || plan.intervalMinutes < 5 || plan.intervalMinutes > 1440) {
    return '间隔须为 5–1440 分钟的整数';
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
      {runs.map((run) => {
        const notes = Array.isArray(run.summary.review) ? run.summary.review.filter(note => typeof note === 'string')
          : run.summary.dubFailed ? ['配音失败，请检查字幕并重新配音'] : [];
        const project = (run.kind === 'hot-video' || run.kind === 'hot-comic') && typeof run.summary.name === 'string'
          ? encodeURIComponent(run.summary.name) : '';
        return (
        <li key={run.id} className="border-b border-ws-border pb-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span className="tabular-nums">{formatWhen(run.finishedAt)}</span>
            <span className={!run.ok ? 'text-xs text-ws-bad' : notes.length ? 'text-xs text-amber-600' : 'text-xs text-ws-ok'}>
              {!run.ok ? '失败' : notes.length ? '待复核' : '成功'}
            </span>
          </div>
          <p className="m-0 mt-0.5 text-xs text-ws-dim">{formatSummary(run)}</p>
          {notes.map(note => <p key={note} className="m-0 mt-1 break-words text-xs text-amber-600">{note}</p>)}
          {project && <div className="mt-1 flex flex-wrap gap-3 text-xs">
            <Link href={`/comic/${project}`}>查看分格与拼页</Link>
            <Link href={`/dub/${project}`}>检查配音</Link>
            <Link href={`/animate/${project}`}>预览与导出</Link>
          </div>}
          {run.error ? <p className="m-0 mt-0.5 text-xs text-ws-bad">{run.error}</p> : null}
          {run.kind === 'hot-video' && typeof run.summary.videoPath === 'string' ? (
            <p className="m-0 mt-0.5 break-all font-ws-mono text-xs text-ws-dim">
              {run.summary.videoPath}
            </p>
          ) : null}
        </li>
        );
      })}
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

type HotProfile = HotComicPlan | HotVideoPlan;

function hotProfileLabel(profile: HotProfile) {
  return profile.profileName || (profile.kind === 'hot-comic' ? '漫画' : '有声视频');
}

export default function SchedulePage() {
  const [tab, setTab] = useState<PlanTab>('overview');
  const [imagePlan, setImagePlan] = useState<ImagePlan | null>(null);
  const [loraPlan, setLoraPlan] = useState<LoraPullPlan | null>(null);
  const [researchPlan, setResearchPlan] = useState<ComicResearchPlan | null>(null);
  const [hotComicPlan, setHotComicPlan] = useState<HotComicPlan | null>(null);
  const [hotVideoPlan, setHotVideoPlan] = useState<HotVideoPlan | null>(null);
  const [hotProfiles, setHotProfiles] = useState<HotProfile[]>([]);
  const [hotOutput, setHotOutput] = useState<HotProfile['kind']>('hot-comic');
  const [newProfileName, setNewProfileName] = useState('');
  const selectedProfile = hotOutput === 'hot-comic' ? hotComicPlan : hotVideoPlan;
  /** 分步配置（2026-11-24）：1=选题排期 … 5=演出成片 */
  const [hotStep, setHotStep] = useState(1);
  const [characterPlan, setCharacterPlan] = useState<(SharedWindowTiming & {
    id: string;
    kind: 'character-lib';
    enabled: boolean;
    lastRunAt?: string;
    nextDueAt?: string;
  }) | null>(null);
  const [hotPool, setHotPool] = useState<HotPoolSnapshot | null>(null);
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [running, setRunning] = useState<Set<string>>(() => new Set());
  const [models, setModels] = useState<ModelItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [reloading, setReloading] = useState(false);
  const [overview, setOverview] = useState<DailyScheduleOverview | null>(null);
  const [windowDraft, setWindowDraft] = useState<{ windowStart: string; windowEnd: string } | null>(null);
  const sharedWindow = windowDraft ?? overview;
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
      setOverview(body.overview ?? null);
      const plans = Array.isArray(body.plans) ? body.plans : body.plan ? [body.plan] : [];
      const image = plans.find((p: { kind?: string }) => p.kind === 'image');
      const lora = plans.find((p: { kind?: string }) => p.kind === 'lora-pull');
      const research = plans.find((p: { kind?: string }) => p.kind === 'comic-research');
      const profiles = (plans as HotProfile[]).filter(p => p.kind === 'hot-comic' || p.kind === 'hot-video');
      const comics = profiles.filter(p => p.kind === 'hot-comic');
      const videos = profiles.filter(p => p.kind === 'hot-video');
      setHotProfiles(profiles);
      setHotComicPlan(current => comics.find(p => p.id === current?.id) ?? comics[0] ?? null);
      setHotVideoPlan(current => videos.find(p => p.id === current?.id) ?? videos[0] ?? null);
      const character = plans.find((p: { kind?: string }) => p.kind === 'character-lib');
      if (image) setImagePlan(image);
      if (lora) setLoraPlan(lora);
      if (research) setResearchPlan(research);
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

  function selectHotProfile(profile: HotProfile) {
    setHotOutput(profile.kind);
    setHotStep(1);
    if (profile.kind === 'hot-comic') setHotComicPlan(profile);
    else setHotVideoPlan(profile);
  }

  async function addHotProfile() {
    if (!selectedProfile || !newProfileName.trim()) return;
    setBusy(true);
    setNote('');
    try {
      const response = await fetch(api('/schedule/profiles'), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sourceId: selectedProfile.id, profileName: newProfileName }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '添加配置失败');
      const profile: HotProfile = result.profile;
      setHotProfiles(current => [...current, profile]);
      selectHotProfile(profile);
      setNewProfileName('');
      setNote('已添加配置，启用并保存后加入排程');
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  async function reloadSchedule() {
    setReloading(true);
    setNote('');
    try {
      const response = await fetch(api('/schedule/reload'), { method: 'POST' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '重新计算排程失败');
      setOverview(result.overview);
      await load();
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
    } finally {
      setReloading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (tab !== 'overview') {
      const timer = window.setInterval(() => void load(), 15_000);
      return () => window.clearInterval(timer);
    }
    let active = true;
    let pending = false;
    async function refreshOverview() {
      if (pending || document.visibilityState === 'hidden') return;
      pending = true;
      try {
        const response = await fetch(api('/schedule/overview'), { cache: 'no-store' });
        if (response.ok) {
          const latest: DailyScheduleOverview = await response.json();
          if (active) setOverview(latest);
        }
      } catch {
        // Keep the most recent schedule visible while the local server reconnects.
      } finally {
        pending = false;
      }
    }
    void refreshOverview();
    const timer = window.setInterval(() => void refreshOverview(), 5_000);
    document.addEventListener('visibilitychange', refreshOverview);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshOverview);
    };
  }, [load, tab]);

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
      const profiles = (plans as HotProfile[]).filter(p => p.kind === 'hot-comic' || p.kind === 'hot-video');
      const comics = profiles.filter(p => p.kind === 'hot-comic');
      const videos = profiles.filter(p => p.kind === 'hot-video');
      setHotProfiles(profiles);
      setHotComicPlan(current => comics.find(p => p.id === current?.id) ?? comics[0] ?? null);
      setHotVideoPlan(current => videos.find(p => p.id === current?.id) ?? videos[0] ?? null);
      const character = plans.find((p: { kind?: string }) => p.kind === 'character-lib');
      if (image) setImagePlan(image);
      if (lora) setLoraPlan(lora);
      if (research) setResearchPlan(research);
      if (character) setCharacterPlan(character);
      if (body.overview) setOverview(body.overview);
      setNote('已保存');
      return true;
    } catch (error) {
      setNote(error instanceof Error ? error.message : String(error));
      return false;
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
            { key: 'overview', label: '全部定时' },
            { key: 'image', label: '生图定时' },
            { key: 'lora-pull', label: '拉取模型' },
            { key: 'comic-research', label: '素材搜集' },
            { key: 'hot', label: '热点制作' },
            { key: 'character-lib', label: '角色库' },
          ]}
        />

        {tab === 'overview' && overview && sharedWindow ? (
          <div className="grid gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <FieldSlot label="窗口开始" width="w-[140px]">
                <Input type="time" value={sharedWindow.windowStart}
                  onChange={(event) => setWindowDraft({ windowStart: event.currentTarget.value, windowEnd: sharedWindow.windowEnd })} />
              </FieldSlot>
              <FieldSlot label="窗口结束" width="w-[140px]">
                <Input type="time" value={sharedWindow.windowEnd}
                  onChange={(event) => setWindowDraft({ windowStart: sharedWindow.windowStart, windowEnd: event.currentTarget.value })} />
              </FieldSlot>
              <Button disabled={busy || !windowDraft?.windowStart || !windowDraft.windowEnd}
                onClick={async () => {
                  if (windowDraft && await save(imagePlan.id, windowDraft)) setWindowDraft(null);
                }}>
                保存全部定时窗口
              </Button>
            </div>
            <ScheduleOverview overview={overview} busy={reloading} onReload={() => void reloadSchedule()} />
          </div>
        ) : null}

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
                      readOnly
                    />
                  </FieldSlot>
                  <FieldSlot label="窗口结束" width="w-[104px]">
                    <Input
                      value={imagePlan.windowEnd}
                      readOnly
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
                <p className="text-xs text-ws-dim">正向词来自 Dynamic Prompts · Jumbo 本地快照，随机组合职业、发色、情绪、场景、季节和时间，不读取个人提示词库。</p>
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
                  <SharedScheduleFields timing={loraPlan} onChange={(patch) => setLoraPlan({ ...loraPlan, ...patch })} />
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
                <SharedScheduleFields timing={researchPlan} onChange={(patch) => setResearchPlan({ ...researchPlan, ...patch })} />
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

        {tab === 'hot' && selectedProfile ? (
          <section className="flex flex-wrap items-end gap-3 border-b border-ws-border pb-4" aria-label="热点制作配置">
            <FieldSlot label="制作配置" width="w-[208px]">
              <Select aria-label="制作配置" value={selectedProfile.id} onChange={(event) => {
                const profile = hotProfiles.find(item => item.id === event.currentTarget.value);
                if (profile) selectHotProfile(profile);
              }}>
                {hotProfiles.map(profile => (
                  <option key={profile.id} value={profile.id}>
                    {hotProfileLabel(profile)}{profile.enabled ? '' : '（未启用）'}
                  </option>
                ))}
              </Select>
            </FieldSlot>
            <FieldSlot label="新配置名称" width="w-[176px]">
              <Input aria-label="新配置名称" maxLength={40} value={newProfileName}
                onChange={(event) => setNewProfileName(event.currentTarget.value)} />
            </FieldSlot>
            <Button type="button" disabled={busy || !newProfileName.trim()} onClick={() => void addHotProfile()}>
              复制当前配置
            </Button>
          </section>
        ) : null}

        {tab === 'hot' && hotOutput === 'hot-video' ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-4">
              {/*
                分步配置（2026-11-24）：①选题排期 ②写稿分镜 ③出图 ④配音 ⑤演出成片。
                点「下一步」自动保存这一步 —— 字段多，靠一次统一点保存必然有人漏存。
              */}
              <section className="flex flex-col gap-3 border-b border-ws-border pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    [1, '选题排期'],
                    [2, '写稿分镜'],
                    [3, '出图'],
                    [4, '配音'],
                    [5, '演出成片'],
                  ].map(([step, label]) => (
                    <button
                      key={step}
                      type="button"
                      aria-current={hotStep === step ? 'step' : undefined}
                      className={`rounded border px-2 py-1 text-xs ${
                        hotStep === step ? 'border-ws-brand bg-ws-raised text-ws-text' : 'border-ws-border text-ws-dim'
                      }`}
                      onClick={() => setHotStep(step as number)}
                    >
                      {step}. {label}
                    </button>
                  ))}
                </div>

                {hotStep === 1 ? (
                  <div className="grid gap-3">
                    <label className="inline-flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={hotVideoPlan.enabled}
                        onChange={(e) => setHotVideoPlan({ ...hotVideoPlan, enabled: e.target.checked })}
                      />
                      启用有声视频配置
                    </label>
                    <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
                      <SharedScheduleFields timing={hotVideoPlan} onChange={(patch) => setHotVideoPlan({ ...hotVideoPlan, ...patch })} />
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
                          <option value="vertical">竖版 1080×1920</option>
                          <option value="horizontal">横版 1920×1080</option>
                        </Select>
                      </FieldSlot>
                    </div>
                    <details open={Boolean(hotVideoPlan.custom?.title)} className="rounded border border-ws-border p-3">
                      <summary className="cursor-pointer text-sm">
                        {hotVideoPlan.custom?.title
                          ? `自定义题目：${hotVideoPlan.custom.title.slice(0, 24)}`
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
                      </div>
                    </details>
                    <div className="flex flex-col gap-1 text-xs text-ws-dim">
                      <span>
                        热点池：待用 {hotPool?.pending ?? 0} 条{hotPool?.total ? ` · 共 ${hotPool.total} 条` : ''}
                      </span>
                      <span>{hotVideoPlan.custom?.title ? '本条会用自定义题目，不读热点池' : '流水线：选题 → 写稿 → 出图 → 拼页 → 配音 → 2.5D 成片'}</span>
                    </div>
                  </div>
                ) : null}

                {hotStep === 2 ? (
                  <div className="grid gap-3">
                    <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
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
                      <FieldSlot label="镜头风格" width="w-[150px]">
                        <Select
                          value={hotVideoPlan.shotStyle ?? 'balanced'}
                          onChange={(e) =>
                            setHotVideoPlan({
                              ...hotVideoPlan,
                              shotStyle:
                                e.target.value === 'wide' || e.target.value === 'closeup' ? e.target.value : 'balanced',
                            })
                          }
                        >
                          <option value="balanced">均衡（≤2 特写）</option>
                          <option value="wide">远景为主（≤1 特写）</option>
                          <option value="closeup">特写多</option>
                        </Select>
                      </FieldSlot>
                      <FieldSlot label="单页格数上限" width="w-[140px]">
                        <Select
                          value={String(hotVideoPlan.maxPanels ?? 4)}
                          onChange={(e) => setHotVideoPlan({ ...hotVideoPlan, maxPanels: Number(e.target.value) })}
                        >
                          <option value="2">2 格（左右/上下）</option>
                          <option value="3">3 格</option>
                          <option value="4">4 格（最多）</option>
                        </Select>
                      </FieldSlot>
                    </div>
                    <label className="inline-flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={hotVideoPlan.director !== false}
                        onChange={(e) => setHotVideoPlan({ ...hotVideoPlan, director: e.target.checked })}
                      />
                      镜头表由导演 LLM 决定（关掉只用启发式）
                    </label>
                    <p className="m-0 text-xs text-ws-dim">
                      每页格数由写稿模型按节奏决定（1~上限），版面按格数自动套模板；
                      想改已排好的版面，去「漫画构建 → 排版」。
                      预计最多 {hotVideoPlan.pages * (hotVideoPlan.maxPanels ?? 4)} 格（实际通常更少）。
                    </p>
                  </div>
                ) : null}

                {hotStep === 3 ? (
                  <div className="grid gap-3">
                    <label className="inline-flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={hotVideoPlan.genChecks?.flat !== false}
                        onChange={(e) =>
                          setHotVideoPlan({
                            ...hotVideoPlan,
                            genChecks: { ...(hotVideoPlan.genChecks ?? {}), flat: e.target.checked },
                          })
                        }
                      />
                      纯色背景自检：超阈值换种子重跑
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={hotVideoPlan.genChecks?.drift === true}
                        onChange={(e) =>
                          setHotVideoPlan({
                            ...hotVideoPlan,
                            genChecks: { ...(hotVideoPlan.genChecks ?? {}), drift: e.target.checked },
                          })
                        }
                      />
                      发色漂移自检：离群格换种子重跑
                    </label>
                    <FieldSlot label="自检最多重出几格（防拖长）" width="w-[220px]">
                      <Select
                        value={String(hotVideoPlan.genChecks?.maxRetry ?? 3)}
                        onChange={(e) =>
                          setHotVideoPlan({
                            ...hotVideoPlan,
                            genChecks: { ...(hotVideoPlan.genChecks ?? {}), maxRetry: Number(e.target.value) },
                          })
                        }
                      >
                        <option value="0">不重出</option>
                        <option value="3">最多 3 格</option>
                        <option value="6">最多 6 格</option>
                        <option value="12">最多 12 格</option>
                      </Select>
                    </FieldSlot>
                    <p className="m-0 text-xs text-ws-dim">自检只在整批跑完后做，每格约 1 分钟；超出上限的留到下次。</p>
                  </div>
                ) : null}

                {hotStep === 4 ? (
                  <div className="grid gap-3">
                    <FieldSlot label="句间间隔（秒）" width="w-[160px]">
                      <Input
                        type="number"
                        min={0}
                        max={3}
                        step={0.05}
                        value={hotVideoPlan.dub?.gapSeconds ?? 0.4}
                        onChange={(e) =>
                          setHotVideoPlan({ ...hotVideoPlan, dub: { gapSeconds: Number(e.target.value) } })
                        }
                      />
                    </FieldSlot>
                    <p className="m-0 text-xs text-ws-dim">
                      语速倍率本轮没做——改了会和字幕对齐打架。声线由「漫画配音」里绑定的角色决定。
                    </p>
                  </div>
                ) : null}

                {hotStep === 5 ? (
                  <div className="grid gap-3">
                    <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
                      <FieldSlot label="帧率" width="w-[120px]">
                        <Select
                          value={String(hotVideoPlan.fps ?? 24)}
                          onChange={(e) => setHotVideoPlan({ ...hotVideoPlan, fps: Number(e.target.value) })}
                        >
                          <option value="24">24</option>
                          <option value="30">30</option>
                        </Select>
                      </FieldSlot>
                      <FieldSlot label="页间翻页（秒，0=不翻）" width="w-[190px]">
                        <Input
                          type="number"
                          min={0}
                          max={1.5}
                          step={0.05}
                          value={hotVideoPlan.flipSeconds ?? 0.35}
                          onChange={(e) => setHotVideoPlan({ ...hotVideoPlan, flipSeconds: Number(e.target.value) })}
                        />
                      </FieldSlot>
                      <label className="inline-flex items-center gap-2 pb-2 text-sm">
                        <input
                          type="checkbox"
                          checked={hotVideoPlan.pageMode !== false}
                          onChange={(e) => setHotVideoPlan({ ...hotVideoPlan, pageMode: e.target.checked })}
                        />
                        页模式（一页几格同屏）
                      </label>
                    </div>

                    <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
                      <FieldSlot label="BGM" width="w-[200px]">
                        <Select
                          value={`${hotVideoPlan.bgm?.mode ?? 'auto'}|${hotVideoPlan.bgm?.file ?? ''}`}
                          onChange={(e) => {
                            const [mode, file] = e.target.value.split('|');
                            setHotVideoPlan({ ...hotVideoPlan, bgm: { ...(hotVideoPlan.bgm ?? {}), mode: mode as 'auto' | 'file', file } });
                          }}
                        >
                          <option value="auto|">自动（按主题挑）</option>
                          <option value={`file|${hotVideoPlan.bgm?.file ?? ''}`}>
                            {hotVideoPlan.bgm?.file ? `锁定：${hotVideoPlan.bgm.file}` : '锁定某首（先在项目里选）'}
                          </option>
                        </Select>
                      </FieldSlot>
                      <FieldSlot label="BGM 音量" width="w-[130px]">
                        <Input
                          type="number"
                          min={0}
                          max={1}
                          step={0.05}
                          value={hotVideoPlan.bgm?.volume ?? 0.25}
                          onChange={(e) =>
                            setHotVideoPlan({ ...hotVideoPlan, bgm: { ...(hotVideoPlan.bgm ?? {}), volume: Number(e.target.value) } })
                          }
                        />
                      </FieldSlot>
                      <label className="inline-flex items-center gap-2 pb-2 text-sm">
                        <input
                          type="checkbox"
                          checked={hotVideoPlan.bgm?.duck !== false}
                          onChange={(e) =>
                            setHotVideoPlan({ ...hotVideoPlan, bgm: { ...(hotVideoPlan.bgm ?? {}), duck: e.target.checked } })
                          }
                        />
                        有人声时压低
                      </label>
                      <label className="inline-flex items-center gap-2 pb-2 text-sm">
                        <input
                          type="checkbox"
                          checked={hotVideoPlan.sfx?.on !== false}
                          onChange={(e) => setHotVideoPlan({ ...hotVideoPlan, sfx: { on: e.target.checked } })}
                        />
                        音效
                      </label>
                    </div>

                    <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
                      <FieldSlot label="字幕字号（×画布高比例）" width="w-[180px]">
                        <Input
                          type="number"
                          min={0.4}
                          max={2}
                          step={0.05}
                          value={hotVideoPlan.subtitle?.scaleRatio ?? 1}
                          onChange={(e) =>
                            setHotVideoPlan({
                              ...hotVideoPlan,
                              subtitle: { ...(hotVideoPlan.subtitle ?? {}), scaleRatio: Number(e.target.value) },
                            })
                          }
                        />
                      </FieldSlot>
                      <FieldSlot label="字幕底边距（比例）" width="w-[180px]">
                        <Input
                          type="number"
                          min={0}
                          max={0.3}
                          step={0.01}
                          value={hotVideoPlan.subtitle?.bottomMarginRatio ?? 0.12}
                          onChange={(e) =>
                            setHotVideoPlan({
                              ...hotVideoPlan,
                              subtitle: { ...(hotVideoPlan.subtitle ?? {}), bottomMarginRatio: Number(e.target.value) },
                            })
                          }
                        />
                      </FieldSlot>
                      <label className="inline-flex items-center gap-2 pb-2 text-sm">
                        <input
                          type="checkbox"
                          checked={hotVideoPlan.subtitle?.showSpeaker !== false}
                          onChange={(e) =>
                            setHotVideoPlan({
                              ...hotVideoPlan,
                              subtitle: { ...(hotVideoPlan.subtitle ?? {}), showSpeaker: e.target.checked },
                            })
                          }
                        />
                        字幕带说话人
                      </label>
                    </div>

                    <div className="flex flex-wrap items-end gap-x-3 gap-y-3 border-t border-ws-border pt-3">
                      <label className="inline-flex items-center gap-2 pb-2 text-sm">
                        <input
                          type="checkbox"
                          checked={hotVideoPlan.words?.on !== false}
                          onChange={(e) =>
                            setHotVideoPlan({ ...hotVideoPlan, words: { ...(hotVideoPlan.words ?? {}), on: e.target.checked } })
                          }
                        />
                        画面内拟声字
                      </label>
                      <FieldSlot label="位置" width="w-[150px]">
                        <Select
                          value={hotVideoPlan.words?.position ?? 'auto'}
                          onChange={(e) =>
                            setHotVideoPlan({ ...hotVideoPlan, words: { ...(hotVideoPlan.words ?? {}), position: e.target.value as 'auto' } })
                          }
                        >
                          <option value="auto">自动错开四角</option>
                          <option value="tl">左上</option>
                          <option value="tr">右上</option>
                          <option value="bl">左下</option>
                          <option value="br">右下</option>
                          <option value="center">居中</option>
                        </Select>
                      </FieldSlot>
                      <FieldSlot label="字号（×画布宽）" width="w-[150px]">
                        <Input
                          type="number"
                          min={0.05}
                          max={0.4}
                          step={0.01}
                          value={hotVideoPlan.words?.scaleRatio ?? 0.19}
                          onChange={(e) =>
                            setHotVideoPlan({ ...hotVideoPlan, words: { ...(hotVideoPlan.words ?? {}), scaleRatio: Number(e.target.value) } })
                          }
                        />
                      </FieldSlot>
                      <FieldSlot label="字色" width="w-[120px]">
                        <Input
                          value={hotVideoPlan.words?.color ?? '#ffffff'}
                          onChange={(e) =>
                            setHotVideoPlan({ ...hotVideoPlan, words: { ...(hotVideoPlan.words ?? {}), color: e.target.value } })
                          }
                        />
                      </FieldSlot>
                      <FieldSlot label="描边色" width="w-[120px]">
                        <Input
                          value={hotVideoPlan.words?.outline ?? '#111111'}
                          onChange={(e) =>
                            setHotVideoPlan({ ...hotVideoPlan, words: { ...(hotVideoPlan.words ?? {}), outline: e.target.value } })
                          }
                        />
                      </FieldSlot>
                      <FieldSlot label="描边粗细（×字号）" width="w-[160px]">
                        <Input
                          type="number"
                          min={0}
                          max={0.3}
                          step={0.01}
                          value={hotVideoPlan.words?.outlineWidth ?? 0.09}
                          onChange={(e) =>
                            setHotVideoPlan({ ...hotVideoPlan, words: { ...(hotVideoPlan.words ?? {}), outlineWidth: Number(e.target.value) } })
                          }
                        />
                      </FieldSlot>
                      <FieldSlot label="旋转（度）" width="w-[120px]">
                        <Input
                          type="number"
                          min={-45}
                          max={45}
                          step={1}
                          value={hotVideoPlan.words?.rotate ?? 0}
                          onChange={(e) =>
                            setHotVideoPlan({ ...hotVideoPlan, words: { ...(hotVideoPlan.words ?? {}), rotate: Number(e.target.value) } })
                          }
                        />
                      </FieldSlot>
                      <FieldSlot label="停留（秒）" width="w-[120px]">
                        <Input
                          type="number"
                          min={0.2}
                          max={3}
                          step={0.1}
                          value={hotVideoPlan.words?.holdSeconds ?? 1.2}
                          onChange={(e) =>
                            setHotVideoPlan({ ...hotVideoPlan, words: { ...(hotVideoPlan.words ?? {}), holdSeconds: Number(e.target.value) } })
                          }
                        />
                      </FieldSlot>
                      <FieldSlot label="弹入" width="w-[130px]">
                        <Select
                          value={hotVideoPlan.words?.enter ?? 'fade'}
                          onChange={(e) =>
                            setHotVideoPlan({ ...hotVideoPlan, words: { ...(hotVideoPlan.words ?? {}), enter: e.target.value as 'fade' } })
                          }
                        >
                          <option value="fade">淡入</option>
                          <option value="pop">弹出（快淡入）</option>
                          <option value="none">直接出现</option>
                        </Select>
                      </FieldSlot>
                    </div>
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-2 border-t border-ws-border pt-3">
                  <Button type="button" disabled={busy || hotVideoBusy || hotStep === 1} onClick={() => setHotStep(hotStep - 1)}>
                    上一步
                  </Button>
                  <Button
                    type="button"
                    busy={busy || hotVideoBusy}
                    disabled={hotVideoBusy}
                    onClick={async () => {
                      const issue = validateHotVideoPlan(hotVideoPlan);
                      if (issue) {
                        setNote(issue);
                        return;
                      }
                      // 每步自动保存：字段太多，靠一次统一点保存必然有人漏存
                      await save(hotVideoPlan.id, { ...hotVideoPlan, custom: hotVideoPlan.custom ?? null });
                      if (hotStep < 5) setHotStep(hotStep + 1);
                    }}
                  >
                    {hotStep < 5 ? '保存并下一步' : '保存'}
                  </Button>
                  <Button busy={busy || hotVideoBusy} disabled={hotVideoBusy} onClick={() => void runNow(hotVideoPlan.id)}>
                    {hotVideoBusy ? '运行中…' : '立即生成一条'}
                  </Button>
                  <span className="text-xs text-ws-dim">第 {hotStep}/5 步</span>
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

        {tab === 'hot' && hotOutput === 'hot-comic' ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-4">
              <section className="flex flex-col gap-3 border-b border-ws-border pb-4">
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={hotComicPlan.enabled}
                    onChange={(e) => setHotComicPlan({ ...hotComicPlan, enabled: e.target.checked })}
                  />
                  启用漫画配置
                </label>
                <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
                  <FieldSlot label="自定义题目（可选）" width="w-[208px]">
                    <Input aria-label="自定义漫画题目" maxLength={120} value={hotComicPlan.custom?.title ?? ''}
                      onChange={(event) => setHotComicPlan({
                        ...hotComicPlan,
                        custom: { ...hotComicPlan.custom, title: event.currentTarget.value },
                      })} />
                  </FieldSlot>
                  <SharedScheduleFields timing={hotComicPlan} onChange={(patch) => setHotComicPlan({ ...hotComicPlan, ...patch })} />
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
                      void save(hotComicPlan.id, { ...hotComicPlan, custom: hotComicPlan.custom?.title.trim() ? hotComicPlan.custom : null });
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
                  启用角色库更新
                </label>
                <div className="flex flex-wrap items-end gap-x-3 gap-y-3">
                  <SharedScheduleFields timing={characterPlan} onChange={(patch) => setCharacterPlan({ ...characterPlan, ...patch })} />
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

function SharedScheduleFields({ timing, onChange }: {
  timing: SharedWindowTiming;
  onChange: (patch: Partial<SharedWindowTiming>) => void;
}) {
  return (
    <div className="flex flex-wrap items-end gap-3" role="group" aria-label="定时窗口跟随全部定时">
      <FieldSlot label="间隔（分钟）" width="w-[112px]">
        <Input type="number" min={5} max={1440} value={timing.intervalMinutes}
          onChange={(event) => onChange({ intervalMinutes: event.currentTarget.valueAsNumber })} />
      </FieldSlot>
      <FieldSlot label="窗口开始" width="w-[104px]">
        <Input aria-label="窗口开始，跟随全部定时" readOnly value={timing.windowStart} />
      </FieldSlot>
      <FieldSlot label="窗口结束" width="w-[104px]">
        <Input aria-label="窗口结束，跟随全部定时" readOnly value={timing.windowEnd} />
      </FieldSlot>
      <FieldSlot label="起跑偏移（分钟）" width="w-[136px]">
        <Input type="number" min={0} max={1439} value={timing.offsetMinutes}
          onChange={(event) => onChange({ offsetMinutes: event.currentTarget.valueAsNumber })} />
      </FieldSlot>
    </div>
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
