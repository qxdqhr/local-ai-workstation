"use client";
import { usePresentedTask } from '../shared/tasks/task-center';
import { presentJob } from '../shared/tasks/task-presentation';

import { useEffect, useMemo, useState, useRef} from "react";
import { api } from "../api";
import { animateActionsClient, type AnimateJob as JobRow } from '../shared/api/animate-actions-client';
import { bgmClient } from '../shared/api/bgm-client';
import { useDomainResource } from '../shared/api/use-domain-resource';
import { useTaskPolling } from '../shared/api/use-task-polling';
import { invalidate, isCancelled, errorMessage } from '../shared/api/request';
import { useEditorDraft } from '../shared/drafts/use-editor-draft';
import { isAnimateConfig } from './animate-draft';
import { AnimateCards, AnimateEffects } from './animate-finish';
import type { AnimateFinishConfig } from '@ws/core/schedule/hot-compose';
import { Button, Input, Select, Tabs, cx } from '../primitives';
import { PageError, PageLoading } from '../shared/ui/page-feedback';
import { Progress } from '../shared/ui/page-frame';
import { Link } from '../shell';

export type AnimateAudioMode = "reuse" | "tts" | "none";
export type AnimateAudioOverflow = "trim" | "extend" | "speed";
export type AnimateSubtitleMode = "dub" | "none";
export type AnimateMotion =
  | "push"
  | "left"
  | "right"
  | "tilt-up"
  | "tilt-down"
  | "breathe"
  | "still";
export type AnimateEase = "smooth" | "linear" | "out" | "in";
export type AnimateInterpMode = "none" | "blend" | "mci";

export interface AnimatePanelOverride {
  seconds?: number;
  strength?: number;
  zoom?: number;
  motion?: AnimateMotion;
  ease?: AnimateEase;
  dof?: number;
  handheld?: number;
}

export interface AnimateAudioConfig {
  mode: AnimateAudioMode;
  gapSeconds: number;
  speed?: number;
  overflow: AnimateAudioOverflow;
  voiceOverrides?: Record<string, string>;
}

export interface AnimateSubtitleConfig {
  mode: AnimateSubtitleMode;
  showSpeaker: boolean;
  fontScale: number;
  bottomMargin: number;
  maxWidth: number;
}

export interface AnimateInterpConfig {
  mode: AnimateInterpMode;
  fps: number;
}

export interface AnimateConfig {
  finish?: AnimateFinishConfig;
  canvas?: { width: number; height: number; band?: number } | null;
  seconds: number;
  fps: number;
  strength: number;
  zoom: number;
  transition: number;
  motion: AnimateMotion;
  ease: AnimateEase;
  dof: number;
  handheld: number;
  panels: Record<string, AnimatePanelOverride>;
  audio: AnimateAudioConfig;
  subtitle: AnimateSubtitleConfig;
  interp: AnimateInterpConfig;
  bgm: AnimateBgmConfig;
  /**
   * 演出层（2026-11-23）：和「一键热点 → 动画」共用同一套 staging。
   * 以前这些能力只有一键脚本有，UI 得手填每格参数，出片效果不一致。
   */
  staging?: AnimateStagingConfig;
}

export interface AnimateStagingConfig {
  /** 导演 LLM 出镜头表（关掉只用启发式） */
  director: boolean;
  /** 用表情差分图替代表情格 */
  expressions: boolean;
  /** 页模式：整页同屏 */
  pageMode: boolean;
  /** 页间翻页秒数，0 = 不翻 */
  flipSeconds: number;
}

export type AnimateBgmMode = "none" | "file";

export interface AnimateBgmConfig {
  mode: AnimateBgmMode;
  file: string;
  volume: number;
  loop: boolean;
  fadeIn: number;
  fadeOut: number;
  duck: boolean;
}

export interface PanelAudioInfo {
  lineCount: number;
  hasWav: boolean;
  durationSec: number;
  status: string;
  detail: string;
  mayTrim?: boolean;
}

export interface AnimatePanelRow {
  id: string;
  title: string;
  ready: boolean;
  imageRel: string | null;
  override: AnimatePanelOverride | null;
  audio?: PanelAudioInfo;
}

export interface AnimateRunOption {
  id: string;
  title: string;
  panelCount: number;
  generated: number;
  createdAt: string;
}

export interface AnimateProjectView {
  project: string;
  run: string | null;
  title: string;
  dir: string;
  config: AnimateConfig;
  panels: AnimatePanelRow[];
  pages?: { number: number; panels: string[]; imageRel: string | null }[];
  /** 基准项目的真实计数（不随 run 变），分组下拉用 */
  base?: { title: string; panelCount: number; generated: number };
  /** 这个项目的全部变体组，动画页可以直接换组 */
  runs?: AnimateRunOption[];
  video: { file: string; mtimeMs: number } | null;
}


function mediaSrc(jobId: string, name: string): string {
  return api("/media?job=" + encodeURIComponent(jobId) + "&kind=output&name=" + encodeURIComponent(name));
}

function numInput(value: number, onChange: (n: number) => void, step = 0.1, min?: number, max?: number) {
  return (
    <Input
      type="number"
      step={step}
      min={min}
      max={max}
      value={Number.isFinite(value) ? value : ""}
      onChange={(event) => {
        const next = Number(event.target.value);
        if (Number.isFinite(next)) onChange(next);
      }}
    />
  );
}

/**
 * 从作业日志里估进度：运镜逐格推进占大头，后面按阶段跳。
 * 没有日志时用作业状态兜底，避免进度条一直停在 0。
 */
function progressPercent(log: string, status?: string): number {
  if (status === "succeeded") return 100;
  if (!log) return status === "running" || status === "queued" ? 3 : 0;
  const text = log;
  const done = /补帧完成|已写出 animate\.mp4|混入背景音乐/.test(text);
  if (done) return 98;
  const panels = [...text.matchAll(/第\s*(\d+)\/(\d+)\s*格/g)];
  let percent = 3;
  if (panels.length) {
    const last = panels[panels.length - 1];
    const i = Number(last[1]);
    const total = Number(last[2]) || 1;
    percent = 5 + Math.round((Math.min(i, total) / total) * 55);
  }
  if (/拼接画面/.test(text)) percent = Math.max(percent, 65);
  if (/准备音轨|合入 AAC 音轨/.test(text)) percent = Math.max(percent, 72);
  if (/烧录字幕/.test(text)) percent = Math.max(percent, 80);
  if (/补帧：/.test(text)) percent = Math.max(percent, 88);
  if (/混入背景音乐/.test(text)) percent = Math.max(percent, 95);
  return Math.min(percent, 99);
}

export default function AnimateProject({ initial }: { initial: AnimateProjectView }) {
  const [tab, setTab] = useState('分格');
  const [view, setView] = useState(initial);
  const draft = useEditorDraft<AnimateConfig>('animate', initial.project + ":" + (initial.run ?? ""), {
    ...initial.config,
    motion: initial.config.motion ?? "push",
    ease: initial.config.ease ?? "smooth",
    dof: initial.config.dof ?? 0.5,
    handheld: initial.config.handheld ?? 0,
    audio: initial.config.audio ?? { mode: "reuse", gapSeconds: 0.15, overflow: "trim" },
    subtitle: initial.config.subtitle ?? {
      mode: "dub",
      showSpeaker: true,
      fontScale: 1,
      bottomMargin: 24,
      maxWidth: 0.9,
    },
    interp: initial.config.interp ?? { mode: "none", fps: 60 },
    // 演出默认全开：和一键流程一致
    staging: initial.config.staging ?? { director: true, expressions: true, pageMode: true, flipSeconds: 0.35 },
    bgm: initial.config.bgm ?? {
      mode: "none",
      file: "",
      volume: 0.25,
      loop: true,
      fadeIn: 1,
      fadeOut: 2,
      duck: true,
    },
  }, isAnimateConfig);
  const config = draft.value;
  const setConfig = draft.setValue;
  const observe = useTaskPolling();
  useEffect(() => setView(initial), [initial]);
  const [selected, setSelected] = useState<string[]>(() =>
    initial.panels.filter((panel) => panel.ready).map((panel) => panel.id),
  );
  const [focus, setFocus] = useState<string | null>(null);
  const [job, setJob] = useState<JobRow | null>(null);
  const animateHref =
    '/animate/' + encodeURIComponent(view.project) + (view.run ? `?run=${encodeURIComponent(view.run)}` : '');
  usePresentedTask(job ? {...presentJob({...job,type:"animate",createdAt:""}), domain: 'animate', title: view.project + ': 动画生成', href: animateHref} : null);
  const [log, setLog] = useState("");
  const [showLog, setShowLog] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState(false);
  const actionLock = useRef(false);
  const saveLock = useRef(false);
  const [cancelling, setCancelling] = useState(false);
  const [bgmFiles, setBgmFiles] = useState<{ name: string; bytes: number }[]>([]);
  const [autoPicking, setAutoPicking] = useState(false);
  const [bgmError, setBgmError] = useState("");

  const busy = job?.status === "queued" || job?.status === "running";
  const readyPanels = useMemo(() => view.panels.filter((panel) => panel.ready), [view.panels]);
  const focusOverride = focus ? config.panels[focus] ?? {} : null;
  /** 图 / 视频 / 导出的 URL 都必须带同一个 run，否则会静默取到基准目录的那一份 */
  const runSuffix = view.run ? `&run=${encodeURIComponent(view.run)}` : "";
  const pages = view.pages ?? [];

  const videoSrc = useMemo(() => {
    if (job?.status === "succeeded") return mediaSrc(job.id, "animate.mp4");
    if (view.video) {
      return api(
        `/comic/${encodeURIComponent(view.project)}/assets?name=${encodeURIComponent(view.video.file)}&v=${view.video.mtimeMs}${view.run ? `&run=${encodeURIComponent(view.run)}` : ''}`,
      );
    }
    return "";
  }, [job, view.project, view.video, view.run]);


  function toggle(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function selectAll() {
    setSelected(readyPanels.map((panel) => panel.id));
  }

  function clearSelection() {
    setSelected([]);
  }

  async function saveConfig(next: AnimateConfig = config) {
    if (saveLock.current) return false;
    saveLock.current = true;
    setSaving(true);
    setError("");
    try {
      const body = await animateActionsClient.save(view.project, view.run, next);
      if (!draft.accepted(next, body.config ?? next)) {
        setNotice('参数已保存，但期间发生了编辑或外窗更新。请核对后再次保存。');
        return false;
      }
      setNotice("参数已保存到 animate.json");
      return true;
    } catch (problem) {
      if (isCancelled(problem)) return;
      setError(problem instanceof Error ? problem.message : String(problem));
      return false;
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  function setGlobal<K extends keyof AnimateConfig>(key: K, value: AnimateConfig[K]) {
    setConfig((current) => ({ ...current, [key]: value }));
  }

  function setAudio<K extends keyof AnimateAudioConfig>(key: K, value: AnimateAudioConfig[K]) {
    setConfig((current) => ({
      ...current,
      audio: { ...(current.audio ?? { mode: "reuse", gapSeconds: 0.15, overflow: "trim" }), [key]: value },
    }));
  }

  function setSubtitle<K extends keyof AnimateSubtitleConfig>(key: K, value: AnimateSubtitleConfig[K]) {
    setConfig((current) => ({
      ...current,
      subtitle: {
        ...(current.subtitle ?? {
          mode: "dub",
          showSpeaker: true,
          fontScale: 1,
          bottomMargin: 24,
          maxWidth: 0.9,
        }),
        [key]: value,
      },
    }));
  }

  function setInterp<K extends keyof AnimateInterpConfig>(key: K, value: AnimateInterpConfig[K]) {
    setConfig((current) => ({
      ...current,
      interp: {
        ...(current.interp ?? { mode: "none", fps: 60 }),
        [key]: value,
      },
    }));
  }

  function setStaging<K extends keyof AnimateStagingConfig>(key: K, value: AnimateStagingConfig[K]) {
    setConfig((current) => ({
      ...current,
      staging: {
        ...(current.staging ?? { director: true, expressions: true, pageMode: true, flipSeconds: 0.35 }),
        [key]: value,
      },
    }));
  }

  function setBgm<K extends keyof AnimateBgmConfig>(key: K, value: AnimateBgmConfig[K]) {
    setConfig((current) => ({
      ...current,
      bgm: {
        ...(current.bgm ?? {
          mode: "none",
          file: "",
          volume: 0.25,
          loop: true,
          fadeIn: 1,
          fadeOut: 2,
          duck: true,
        }),
        [key]: value,
      },
    }));
  }

  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function uploadBgm(files: FileList | null) {
    const project = view.project ?? "";
    if (!files || !files.length || !project) return;
    setUploading(true);
    setBgmError("");
    try {
      for (const file of Array.from(files)) {
        await bgmClient.upload(project, file);
      }
      loadBgm();
      const first = files[0]?.name ?? "";
      if (first) {
        setBgm("file", first);
        setBgm("mode", "file");
      }
    } catch (problem) {
      setBgmError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  /** 按主题自动挑一首（与一键热点流程同一套挑法：主题词→情绪标签→避开最近 5 部）。 */
  async function autoPickBgm() {
    setAutoPicking(true);
    setError("");
    try {
      const result = await bgmClient.autoPick(view.project);
      if (!result.file) throw new Error('没挑到曲子');
      setBgm('file', result.file);
      setBgm('mode', 'file');
      await loadBgm();
      setNotice(`已挑中 ${result.file}`);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setAutoPicking(false);
    }
  }

  async function revealBgm() {
    const project = view.project ?? "";
    if (!project) return;
    try {
      await bgmClient.reveal(project);
    } catch (problem) {
      setBgmError(problem instanceof Error ? problem.message : String(problem));
    }
  }

  const readBgm = useMemo(() => (signal: AbortSignal) => bgmClient.list(view.project, signal), [view.project]);
  const bgmResource = useDomainResource(readBgm, 'animate', view.project);
  const loadBgm = bgmResource.refresh;
  useEffect(() => { if (bgmResource.data) setBgmFiles(bgmResource.data.files ?? []); }, [bgmResource.data]);

  function setPanelOverride(id: string, patch: AnimatePanelOverride) {
    setConfig((current) => {
      const prev = current.panels[id] ?? {};
      const merged = { ...prev, ...patch };
      const cleaned: AnimatePanelOverride = {};
      if (merged.seconds != null) cleaned.seconds = merged.seconds;
      if (merged.strength != null) cleaned.strength = merged.strength;
      if (merged.zoom != null) cleaned.zoom = merged.zoom;
      if (merged.motion != null) cleaned.motion = merged.motion;
      if (merged.ease != null) cleaned.ease = merged.ease;
      if (merged.dof != null) cleaned.dof = merged.dof;
      if (merged.handheld != null) cleaned.handheld = merged.handheld;
      const panels = { ...current.panels };
      if (Object.keys(cleaned).length) panels[id] = cleaned;
      else delete panels[id];
      return { ...current, panels };
    });
  }

  function clearPanelOverride(id: string) {
    setConfig((current) => {
      const panels = { ...current.panels };
      delete panels[id];
      return { ...current, panels };
    });
  }

  async function poll(id: string): Promise<JobRow> {
    const result = await observe(async signal => {
      const body = await animateActionsClient.job(id, signal);
      if (!body.job) throw new Error('作业丢了');
      return body;
    }, body => { setJob(body.job!); if (typeof body.log === 'string') setLog(body.log); }, body => body.job!.status !== 'queued' && body.job!.status !== 'running', 1000, error => setError('进度连接中断，正在重连。' + errorMessage(error)));
    invalidate('animate', view.project);
    return result.job!;
  }

  async function generate() {
    if (actionLock.current) return;
    if (!selected.length) {
      setError("先勾选至少一格");
      return;
    }
    actionLock.current = true;
    setPending(true);
    setError("");
    setNotice("");
    try {
      if (!await saveConfig(config)) return;
      const body = await animateActionsClient.submit({
          type: "animate",
          project: view.project,
          run: view.run,
          panels: selected,
          seconds: config.seconds,
          fps: config.fps,
          strength: config.strength,
          zoom: config.zoom,
          transition: config.transition,
          motion: config.motion ?? "push",
          ease: config.ease ?? "smooth",
          dof: config.dof ?? 0.5,
          handheld: config.handheld ?? 0,
          panelOverrides: config.panels,
          audio: config.audio ?? { mode: "reuse" },
          gap: config.audio?.gapSeconds ?? 0.15,
          overflow: config.audio?.overflow ?? "trim",
          subtitle: config.subtitle ?? {
            mode: "dub",
            showSpeaker: true,
            fontScale: 1,
            bottomMargin: 24,
            maxWidth: 0.9,
          },
          showSpeaker: config.subtitle?.showSpeaker ?? true,
          interp: config.interp?.mode ?? "none",
          interpFps: config.interp?.fps ?? 60,
          bgm: config.bgm ?? { mode: "none" },
          finish: config.finish,
          canvas: config.canvas ?? null,
          // 演出：镜头表 / 表情差分 / 页模式 / 翻页（core 统一算，和一键流程相同）
          staging: config.staging ?? { director: true, expressions: true, pageMode: true, flipSeconds: 0.35 },
      });
      if (!body.job) throw new Error('提交失败');
      setJob(body.job);
      const done = await poll(body.job.id);
      if (done.status !== "succeeded") {
        if (done.status === 'cancelled') setNotice('已取消生成');
        else setError(done.error || '生成未完成');
        return;
      }
      setNotice(
        done.output?.seconds != null
          ? `已生成约 ${done.output.seconds.toFixed(1)} 秒成片`
          : "已生成成片",
      );
    } catch (problem) {
      if (isCancelled(problem)) return;
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      actionLock.current = false;
      setPending(false);
    }
  }

  async function cancelGeneration() {
    if (!job || cancelling) return;
    setCancelling(true);
    try { await animateActionsClient.cancel(job.id, view.project); setNotice('已请求取消生成'); }
    catch (problem) { setError(errorMessage(problem)); }
    finally { setCancelling(false); }
  }

  async function reveal() {
    if (!job?.id) return;
    setError("");
    try {
      const body = await animateActionsClient.reveal(job.id);
      setNotice(`已打开 ${body.dir}`);
    } catch (problem) {
      if (isCancelled(problem)) return;
      setError(problem instanceof Error ? problem.message : String(problem));
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-[1680px] items-start gap-4">
      <div className="col-span-full">
        {draft.recovered ? <PageLoading>已恢复动画配置草稿。</PageLoading> : null}
        {draft.conflict ? <PageError>配置或草稿已被另一窗口修改，已暂停自动写入。</PageError> : null}
        {bgmResource.error ? <PageError>{bgmResource.error}</PageError> : null}
      </div>      <section aria-label="漫画分页" className="grid gap-2 border-b border-ws-border pb-3">
        <div className="flex flex-wrap items-center gap-3">
          <strong>漫画分页 · {pages.length} 页</strong>
          <Link href={`/comic/${encodeURIComponent(view.project)}?run=${encodeURIComponent(view.run ?? "")}`}>去漫画修改分页</Link>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {pages.map(page => {
            const ready = page.panels.filter(id => readyPanels.some(panel => panel.id === id));
            const checked = ready.length > 0 && ready.every(id => selected.includes(id));
            return <Button key={page.number} type="button" aria-pressed={checked} disabled={busy || !ready.length}
              onClick={() => setSelected(current => checked ? current.filter(id => !ready.includes(id)) : [...new Set([...current, ...ready])])}>
              {page.imageRel ? <img
                className="h-12 w-9 shrink-0 rounded object-contain"
                alt=""
                src={api(`/comic/${encodeURIComponent(view.project)}/assets?name=${encodeURIComponent(page.imageRel)}&w=96${runSuffix}`)}
              /> : null}
              <span className="whitespace-nowrap">第 {page.number} 页 · {ready.length}/{page.panels.length} 格{page.imageRel ? "" : " · 待拼页"}</span>
            </Button>;
          })}
        </div>
      </section>
      <Tabs label="动画生成分区" value={tab} onChange={setTab} items={['分格','运镜参数','演出','声音','字幕','补帧','背景音乐','片头片尾','音效与拟声字','完成'].map(key => ({key,label:key}))} />
      <div hidden={tab !== '分格'} className="grid gap-2 border-t border-ws-border pt-4">
        <header className="flex flex-wrap items-center gap-2 justify-between">
          <h2 className="m-0 text-base font-semibold">分格</h2>
          <span className="text-ws-dim">
            <Button type="button" className="border-0 p-0 text-ws-brand" onClick={selectAll}>
              全选已出图
            </Button>
            {" · "}
            <Button type="button" className="linkish" onClick={clearSelection}>
              清空
            </Button>
          </span>
        </header>
        <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))" }}>
          {view.panels.map((panel) => {
            const on = selected.includes(panel.id);
            const hasOver = Boolean(config.panels[panel.id]);
            return (
              <Button
                key={panel.id}
                type="button"
                disabled={!panel.ready || busy}
                aria-pressed={on}
                className={cx('flex-col items-start gap-1 p-1.5 text-left disabled:opacity-45', on && 'border-ws-brand ring-1 ring-inset ring-ws-brand', focus === panel.id && 'outline outline-1 outline-dashed outline-ws-brand')}
                onClick={() => {
                  if (!panel.ready) return;
                  toggle(panel.id);
                  setFocus(panel.id);
                }}
                title={panel.ready ? panel.title : "还没出图"}
              >
                {panel.imageRel ? (
                  <img
                    className="block h-auto w-full rounded"
                    alt={panel.id}
                    src={api(
                      `/comic/${encodeURIComponent(view.project)}/assets?name=${encodeURIComponent(panel.imageRel)}&w=160${runSuffix}`,
                    )}
                    width={96}
                    height={124}
                  />
                ) : (
                  <span className="text-ws-dim">{panel.id}</span>
                )}
                <span className="text-xs text-ws-dim">
                  {panel.id}
                  {hasOver ? " · 覆盖" : ""}
                </span>
                {panel.audio ? (
                  <span className="text-xs leading-tight text-ws-dim" title={panel.audio.detail}>
                    {panel.audio.status === "silent"
                      ? "无对白"
                      : panel.audio.hasWav
                        ? `${panel.audio.durationSec.toFixed(1)}s${panel.audio.mayTrim ? " · 将截断" : ""}`
                        : "缺配音"}
                  </span>
                ) : null}
              </Button>
            );
          })}
        </div>
        {!readyPanels.length ? (
          <p className="text-ws-dim">
            {view.run ? "这一组还没有分格图，先去漫画里给这一组出图。" : "这部还没有分格图，先去漫画页出图。"}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4">
        <div hidden={tab !== "运镜参数"}><div className="grid max-w-[1000px] grid-cols-2 items-start gap-x-6 gap-y-4 [&>h2]:col-span-full [&>p]:col-span-full [&>div]:col-span-full">
        <h2 className="m-0">运镜参数</h2>
        <label className="grid gap-1.5 text-ws-dim">
          每格时长（秒）
          {numInput(config.seconds, (n) => setGlobal("seconds", n), 0.1, 0.5, 30)}
        </label>
        <label className="grid gap-1.5 text-ws-dim">
          帧率 fps
          {numInput(config.fps, (n) => setGlobal("fps", Math.round(n)), 1, 1, 60)}
        </label>
        <label className="grid gap-1.5 text-ws-dim">
          视差强度
          {numInput(config.strength, (n) => setGlobal("strength", n), 1, 0, 80)}
        </label>
        <label className="grid gap-1.5 text-ws-dim">
          推镜
          {numInput(config.zoom, (n) => setGlobal("zoom", n), 0.005, 1, 1.3)}
        </label>
        <label className="grid gap-1.5 text-ws-dim">
          转场时长（秒，0=硬切）
          {numInput(config.transition, (n) => setGlobal("transition", n), 0.1, 0, 3)}
        </label>
        <label className="grid gap-1.5 text-ws-dim">
          运镜预设
          <Select
            value={config.motion ?? "push"}
            onChange={(event) => setGlobal("motion", event.target.value as AnimateMotion)}
            disabled={busy}
          >
            <option value="push">推镜（默认：缓推 + 轻横移）</option>
            <option value="left">向左平推</option>
            <option value="right">向右平推</option>
            <option value="tilt-up">向上摇</option>
            <option value="tilt-down">向下摇</option>
            <option value="breathe">呼吸（推近再拉回，可循环）</option>
            <option value="still">几乎静止</option>
          </Select>
        </label>
        <label className="grid gap-1.5 text-ws-dim">
          缓动
          <Select
            value={config.ease ?? "smooth"}
            onChange={(event) => setGlobal("ease", event.target.value as AnimateEase)}
            disabled={busy}
          >
            <option value="smooth">smooth（默认 smoothstep）</option>
            <option value="linear">linear 匀速</option>
            <option value="out">out 前快后慢</option>
            <option value="in">in 前慢后快</option>
          </Select>
        </label>
        <label className="grid gap-1.5 text-ws-dim">
          景深虚化（0=全清晰）
          {numInput(config.dof ?? 0.5, (n) => setGlobal("dof", Math.max(0, Math.min(1, n))), 0.05, 0, 1)}
        </label>
        <label className="grid gap-1.5 text-ws-dim">
          手持微抖（0=无）
          {numInput(config.handheld ?? 0, (n) => setGlobal("handheld", Math.max(0, Math.min(1, n))), 0.05, 0, 1)}
        </label>

        {focus && focusOverride ? (
          <div className="grid gap-2 border-t border-ws-border pt-2.5">
            <div className="flex flex-wrap items-center gap-2 justify-between">
              <strong>覆盖 {focus}</strong>
              <Button type="button" className="linkish" onClick={() => clearPanelOverride(focus)}>
                清除覆盖
              </Button>
            </div>
            <label className="grid gap-1.5 text-ws-dim">
              时长
              {numInput(focusOverride.seconds ?? config.seconds, (n) => setPanelOverride(focus, { seconds: n }), 0.1, 0.5, 30)}
            </label>
            <label className="grid gap-1.5 text-ws-dim">
              视差强度
              {numInput(
                focusOverride.strength ?? config.strength,
                (n) => setPanelOverride(focus, { strength: n }),
                1,
                0,
                80,
              )}
            </label>
            <label className="grid gap-1.5 text-ws-dim">
              运镜
              <Select
                value={focusOverride.motion ?? config.motion ?? "push"}
                onChange={(event) => setPanelOverride(focus, { motion: event.target.value as AnimateMotion })}
                disabled={busy}
              >
                <option value="push">推镜</option>
                <option value="left">向左</option>
                <option value="right">向右</option>
                <option value="tilt-up">向上摇</option>
                <option value="tilt-down">向下摇</option>
                <option value="breathe">呼吸</option>
                <option value="still">静止</option>
              </Select>
            </label>
            <label className="grid gap-1.5 text-ws-dim">
              缓动
              <Select
                value={focusOverride.ease ?? config.ease ?? "smooth"}
                onChange={(event) => setPanelOverride(focus, { ease: event.target.value as AnimateEase })}
                disabled={busy}
              >
                <option value="smooth">smooth</option>
                <option value="linear">linear</option>
                <option value="out">out</option>
                <option value="in">in</option>
              </Select>
            </label>
            <label className="grid gap-1.5 text-ws-dim">
              景深
              {numInput(
                focusOverride.dof ?? config.dof ?? 0.5,
                (n) => setPanelOverride(focus, { dof: Math.max(0, Math.min(1, n)) }),
                0.05,
                0,
                1,
              )}
            </label>
            <label className="grid gap-1.5 text-ws-dim">
              手持
              {numInput(
                focusOverride.handheld ?? config.handheld ?? 0,
                (n) => setPanelOverride(focus, { handheld: Math.max(0, Math.min(1, n)) }),
                0.05,
                0,
                1,
              )}
            </label>
          </div>
        ) : (
          <p className="text-ws-dim">点左侧一格可单独改时长 / 强度 / 运镜。</p>
        )}

        </div></div>
        <div hidden={tab !== '演出'}><div className="grid max-w-[1000px] grid-cols-2 items-start gap-x-6 gap-y-4 [&>h2]:col-span-full [&>p]:col-span-full [&>div]:col-span-full">
          <h2 className="m-0">演出</h2>
          <p className="text-ws-dim col-span-full">
            和一键热点流程共用同一套演出逻辑：镜头表、表情差分、翻页、页模式都由 core 统一算，两条路不会再出现「效果不一样」。
          </p>
          <label className="flex flex-wrap items-center gap-2">
            <input
              className="size-3.5 accent-[var(--color-ws-brand)]"
              type="checkbox"
              checked={config.staging?.director ?? true}
              onChange={(event) => setStaging('director', event.target.checked)}
              disabled={busy}
            />
            镜头表由导演 LLM 决定（关掉只用启发式）
          </label>
          <label className="flex flex-wrap items-center gap-2">
            <input
              className="size-3.5 accent-[var(--color-ws-brand)]"
              type="checkbox"
              checked={config.staging?.expressions ?? true}
              onChange={(event) => setStaging('expressions', event.target.checked)}
              disabled={busy}
            />
            用表情差分图（按台词语气挑同 seed 的变体）
          </label>
          <label className="flex flex-wrap items-center gap-2">
            <input
              className="size-3.5 accent-[var(--color-ws-brand)]"
              type="checkbox"
              checked={config.staging?.pageMode ?? true}
              onChange={(event) => setStaging('pageMode', event.target.checked)}
              disabled={busy}
            />
            页模式（一页的几格同屏播放，而不是拆成多个镜头）
          </label>
          <label className="grid gap-1.5 text-ws-dim">
            页间翻页时长（秒，0 = 不翻）
            {numInput(
              config.staging?.flipSeconds ?? 0.35,
              (n) => setStaging('flipSeconds', Math.max(0, n)),
              0.05,
              0,
              1.5,
            )}
          </label>
        </div>

        </div>
        <div hidden={tab !== '声音'}>
          <label className="grid max-w-[300px] gap-2">
            配音语速倍率
            {numInput(config.audio?.speed ?? 1, speed => setAudio("speed", speed), 0.05, 0.5, 2)}
          </label>
          <div className="grid max-w-[1000px] grid-cols-2 items-start gap-x-6 gap-y-4 [&>h2]:col-span-full [&>p]:col-span-full [&>div]:col-span-full">
          <h2 className="m-0">声音</h2>
          <label className="grid gap-1.5 text-ws-dim">
            音轨来源
            <Select
              value={config.audio?.mode ?? "reuse"}
              onChange={(event) => setAudio("mode", event.target.value as AnimateAudioMode)}
              disabled={busy}
            >
              <option value="none">无配音（画面 only）</option>
              <option value="reuse">用已有配音（dub/lines）</option>
              <option value="tts">缺则现场生成（有声漫画同款）</option>
            </Select>
          </label>
          <label className="grid gap-1.5 text-ws-dim">
            格内句间隔（秒）
            {numInput(config.audio?.gapSeconds ?? 0.15, (n) => setAudio("gapSeconds", n), 0.05, 0, 2)}
          </label>
          <label className="grid gap-1.5 text-ws-dim">
            音频比镜头长时
            <Select
              value={config.audio?.overflow ?? "trim"}
              onChange={(event) => setAudio("overflow", event.target.value as AnimateAudioOverflow)}
              disabled={busy || config.audio?.mode === "none"}
            >
              <option value="trim">截断（trim）</option>
              <option value="extend">延长画面（extend）</option>
              <option value="speed">轻微加速 ≤1.15×（speed）</option>
            </Select>
          </label>
          <p className="text-ws-dim">
            配音文件在工程的 <code>dub/lines/</code>。优先复用有声页已导出的 wav，不另起一套 TTS。
          </p>
          {focus && view.panels.find((p) => p.id === focus)?.audio ? (
            <p className="text-ws-dim">
              {focus}：{view.panels.find((p) => p.id === focus)!.audio!.detail}
            </p>
          ) : null}
        </div>

        </div>
        <div hidden={tab !== '字幕'}><div className="grid max-w-[1000px] grid-cols-2 items-start gap-x-6 gap-y-4 [&>h2]:col-span-full [&>p]:col-span-full [&>div]:col-span-full">
          <h2 className="m-0">字幕</h2>
          <label className="flex flex-wrap items-center gap-2" style={{ gap: 8, alignItems: "center" }}>
            <input className="size-3.5 accent-[var(--color-ws-brand)]" type="checkbox"
              checked={(config.subtitle?.mode ?? "dub") === "dub"}
              disabled={busy}
              onChange={(event) => setSubtitle("mode", event.target.checked ? "dub" : "none")}
            />
            烧录字幕（有声漫画同款字体排版）
          </label>
          <label className="flex flex-wrap items-center gap-2" style={{ gap: 8, alignItems: "center" }}>
            <input className="size-3.5 accent-[var(--color-ws-brand)]" type="checkbox"
              checked={config.subtitle?.showSpeaker ?? true}
              disabled={busy || config.subtitle?.mode === "none"}
              onChange={(event) => setSubtitle("showSpeaker", event.target.checked)}
            />
            显示说话人（「角色：台词」）
          </label>
          <label className="grid gap-1.5 text-ws-dim">
            字号比例
            {numInput(
              config.subtitle?.fontScale ?? 1,
              (n) => setSubtitle("fontScale", n),
              0.05,
              0.5,
              2,
            )}
          </label>
          <label className="grid gap-1.5 text-ws-dim">
            底边距（px）
            {numInput(
              config.subtitle?.bottomMargin ?? 24,
              (n) => setSubtitle("bottomMargin", Math.round(n)),
              1,
              0,
              120,
            )}
          </label>
        </div>

        </div>
        <div hidden={tab !== '补帧'}><div className="grid max-w-[1000px] grid-cols-2 items-start gap-x-6 gap-y-4 [&>h2]:col-span-full [&>p]:col-span-full [&>div]:col-span-full">
          <h2 className="m-0">补帧</h2>
          <label className="grid gap-1.5 text-ws-dim">
            补帧方式
            <Select
              value={config.interp?.mode ?? "none"}
              onChange={(event) => setInterp("mode", event.target.value as AnimateInterpMode)}
              disabled={busy}
            >
              <option value="none">不补（源帧率）</option>
              <option value="blend">混合（快，运动处有重影）</option>
              <option value="mci">运动补偿（慢，明显更顺）</option>
            </Select>
          </label>
          <label className="grid gap-1.5 text-ws-dim">
            目标帧率
            <Select
              value={config.interp?.fps ?? 60}
              onChange={(event) => setInterp("fps", Number(event.target.value))}
              disabled={busy}
            >
              <option value={48}>48</option>
              <option value={60}>60</option>
            </Select>
          </label>
          <p className="text-ws-dim">补帧在字幕烧录之后做，音频原样保留；运动补偿最慢，长片要等一会儿。</p>
        </div>

        </div>
        <div hidden={tab !== '背景音乐'}><div className="grid max-w-[1000px] grid-cols-2 items-start gap-x-6 gap-y-4 [&>h2]:col-span-full [&>p]:col-span-full [&>div]:col-span-full">
          <h2 className="m-0">背景音乐</h2>
          <label className="flex flex-wrap items-center gap-2" style={{ gap: 8, alignItems: "center" }}>
            <input className="size-3.5 accent-[var(--color-ws-brand)]" type="checkbox"
              checked={(config.bgm?.mode ?? "none") === "file"}
              disabled={busy}
              onChange={(event) => setBgm("mode", event.target.checked ? "file" : "none")}
            />
            启用背景音乐
          </label>
          <label className="grid gap-1.5 text-ws-dim">
            曲目（media\bgm）
            <Select
              value={config.bgm?.file ?? ""}
              disabled={busy}
              onChange={(event) => {
                setBgm("file", event.target.value);
                if (event.target.value) setBgm("mode", "file");
              }}
            >
              <option value="">— 选一首 —</option>
              {bgmFiles.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name}
                </option>
              ))}
            </Select>
          </label>
          <div className="flex flex-wrap items-center gap-2" style={{ gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <Button type="button" disabled={busy || autoPicking} onClick={() => void autoPickBgm()}>
              {autoPicking ? "挑选中…" : "按主题自动挑"}
            </Button>
            <Button type="button" disabled={busy || uploading} onClick={() => fileInputRef.current?.click()}>
              {uploading ? "导入中…" : "导入音乐"}
            </Button>
            <Button type="button" disabled={busy} onClick={() => void revealBgm()}>
              打开文件夹
            </Button>
            <Button type="button" disabled={busy} onClick={() => void loadBgm()}>
              刷新曲目
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.mp3,.wav,.m4a,.flac,.ogg,.aac"
              multiple
              hidden
              onChange={(event) => void uploadBgm(event.target.files)}
            />
            {bgmError ? <span className="text-ws-dim">{bgmError}</span> : null}
          </div>
          <label className="grid gap-1.5 text-ws-dim">
            音量 {Math.round((config.bgm?.volume ?? 0.25) * 100)}%
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={config.bgm?.volume ?? 0.25}
              disabled={busy}
              onChange={(event) => setBgm("volume", Number(event.target.value))}
            />
          </label>
          <label className="grid gap-1.5 text-ws-dim">
            淡入（秒）{numInput(config.bgm?.fadeIn ?? 1, (n) => setBgm("fadeIn", n), 0.5, 0, 10)}
          </label>
          <label className="grid gap-1.5 text-ws-dim">
            淡出（秒）{numInput(config.bgm?.fadeOut ?? 2, (n) => setBgm("fadeOut", n), 0.5, 0, 10)}
          </label>
          <label className="flex flex-wrap items-center gap-2" style={{ gap: 8, alignItems: "center" }}>
            <input className="size-3.5 accent-[var(--color-ws-brand)]" type="checkbox"
              checked={config.bgm?.loop ?? true}
              disabled={busy}
              onChange={(event) => setBgm("loop", event.target.checked)}
            />
            循环播放
          </label>
          <label className="flex flex-wrap items-center gap-2" style={{ gap: 8, alignItems: "center" }}>
            <input className="size-3.5 accent-[var(--color-ws-brand)]" type="checkbox"
              checked={config.bgm?.duck ?? true}
              disabled={busy}
              onChange={(event) => setBgm("duck", event.target.checked)}
            />
            有人声时压低音乐
          </label>
          <p className="text-ws-dim">只重编音频，视频不二次压缩；duck 失败会自动降级成固定音量。</p>
        </div>

        </div>
        <div hidden={tab !== '片头片尾'}>
          <AnimateCards value={config.finish ?? {}} onChange={finish => setGlobal('finish', finish)} />
        </div>
        <div hidden={tab !== '音效与拟声字'}>
          <AnimateEffects value={config.finish ?? {}} onChange={finish => setGlobal('finish', finish)} />
        </div>
        <div hidden={tab !== '完成'}>
          <label className="grid max-w-[420px] gap-2">
            输出画布
            <Select value={config.canvas ? `${config.canvas.width}x${config.canvas.height}` : ""}
              onChange={event => {
                const [width, height] = event.target.value.split("x").map(Number);
                setGlobal("canvas", width && height ? { width, height, band: height > width ? Math.round(height * 0.1875) : 0 } : null);
              }}>
              <option value="">跟随原图</option>
              <option value="1080x1920">1080 × 1920 · 竖屏字幕留白</option>
              <option value="720x1280">720 × 1280 · 竖屏字幕留白</option>
              <option value="1920x1080">1920 × 1080 · 横屏</option>
              {config.canvas && !["1080x1920", "720x1280", "1920x1080"].includes(`${config.canvas.width}x${config.canvas.height}`)
                ? <option value={`${config.canvas.width}x${config.canvas.height}`}>{config.canvas.width} × {config.canvas.height}</option> : null}
            </Select>
          </label>
          <h2 className="m-0">完成</h2></div>
        <div className="flex flex-wrap items-center gap-2" style={{ gap: 8, flexWrap: "wrap" }}>
          <Button type="button" disabled={saving || busy} onClick={() => void saveConfig()}>
            {saving ? "保存中…" : "保存参数"}
          </Button>
          <Button type="button" className="w-full text-center" disabled={!selected.length || busy || pending} onClick={() => void generate()}>
            {busy || pending ? "生成中…" : `生成（${selected.length} 格）`}
          </Button>
          {busy ? <Button tone="danger" busy={cancelling} onClick={() => void cancelGeneration()}>取消生成</Button> : null}
        </div>

        {notice ? (
          <p className="text-ws-dim" role="status">
            {notice}
          </p>
        ) : null}
        {error ? <PageError>{error}</PageError> : null}
        {job ? (
          <p className="text-ws-dim">
            作业 <code>{job.id}</code> · {job.status}
            {job.status === "succeeded" ? (
              <>
                {" · "}
                <Button type="button" className="linkish" onClick={() => void reveal()}>
                  打开产物目录
                </Button>
              </>
            ) : null}
          </p>
        ) : null}
        <div className="grid gap-2" style={{ gap: 6 }}>
          <div className="flex flex-wrap items-center gap-2 justify-between" style={{ alignItems: "center" }}>
            <label className="flex flex-wrap items-center gap-2" style={{ gap: 6, alignItems: "center" }}>
              <input className="size-3.5 accent-[var(--color-ws-brand)]" type="checkbox" checked={showLog} onChange={(event) => setShowLog(event.target.checked)} />
              显示日志
            </label>
            <span className="text-ws-dim">{progressPercent(log, job?.status)}%</span>
          </div>
          <Progress label="动画生成进度" done={progressPercent(log, job?.status)} total={100} />
          {showLog && log ? <pre className="m-0 max-h-[180px] overflow-auto whitespace-pre-wrap rounded-lg bg-ws-surface px-2.5 py-2 font-ws-mono text-xs">{log}</pre> : null}
        </div>

        {videoSrc ? (
          <video key={videoSrc} controls preload="metadata" src={videoSrc} style={{ width: "100%", maxHeight: 420 }} />
        ) : (
          <p className="text-ws-dim">生成后会在这里预览 mp4。</p>
        )}
      </div>


    </div>
  );
}
