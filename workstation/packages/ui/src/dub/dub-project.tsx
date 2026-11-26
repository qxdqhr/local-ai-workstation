"use client";
import { usePresentedTask } from '../shared/tasks/task-center';
import { presentDub } from '../shared/tasks/task-presentation';


import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api";
import { dubActionsClient } from '../shared/api/dub-actions-client';
import { useTaskPolling } from '../shared/api/use-task-polling';
import { invalidate, isCancelled, errorMessage } from '../shared/api/request';
import { useFormDraft } from '../shared/drafts/use-form-draft';
import { Button, Card, Select, Tabs } from '../primitives';
import { PageError, PageLoading } from '../shared/ui/page-feedback';
import { DubBgm } from './dub-bgm';
import type { DubJob, DubMode, DubProjectView, DubRow, LineStatus } from "@ws/core/dub/types";


const KIND: Record<string, string> = { speech: "对白", thought: "内心", narration: "旁白" };

const STATUS: Record<LineStatus, { label: string; pill: string }> = {
  ready: { label: "可念", pill: "on" },
  silent: { label: "无对白", pill: "off" },
  unbound: { label: "未指定", pill: "wait" },
  stale: { label: "待确认", pill: "wait" },
  "missing-speaker": { label: "缺角色", pill: "bad" },
  "missing-weights": { label: "缺权重", pill: "bad" },
  "missing-image": { label: "缺图", pill: "bad" },
};

interface Shot {
  panel: string;
  imageRel: string;
  lines: DubRow[];
}

interface PageGroup {
  page: number;
  caption: string;
  shots: Shot[];
}

/**
 * 一次失败，以及它发生在哪儿。
 *
 * 为什么不能只有一个全局 error：以前失败原因只渲染在左边那张「成片」卡片里，
 * 而按钮在右边某一格某一句话上 —— 用户点完只会看到按钮闪回原样，什么也没发生。
 * 所以失败必须**落在点击的位置**（preview 带 key），并且带上「谁占着显卡」这个可操作信息。
 */
interface Failure {
  /**
   * bind = 保存说话人/语气失败。它和试听失败一样以前是**静默**的（只有一个下拉框回弹），
   * 所以也落在同一行里显示。
   */
  scope: "preview" | "export" | "bind";
  /** preview / bind 时是 `${panel}-${index}` */
  key?: string;
  message: string;
  blocker?: { id: string; label: string };
}

function groupRows(rows: DubRow[]): PageGroup[] {
  const pages: PageGroup[] = [];
  for (const row of rows) {
    let page = pages.find((item) => item.page === row.page);
    if (!page) {
      page = { page: row.page, caption: row.caption, shots: [] };
      pages.push(page);
    }
    let shot = page.shots.find((item) => item.panel === row.panel);
    if (!shot) {
      shot = { panel: row.panel, imageRel: row.imageRel, lines: [] };
      page.shots.push(shot);
    }
    shot.lines.push(row);
  }
  return pages;
}

export default function DubProject({ initial }: { initial: DubProjectView }) {
  const [view, setView] = useState(initial);
  const modeDraft = useFormDraft('dub', initial.name, { mode: 'bubble' as string });
  const runQuery = "&run=" + encodeURIComponent(view.run ?? "");
  const mode: DubMode = modeDraft.value.mode === 'subtitle' ? 'subtitle' : 'bubble';
  const setMode = (mode: DubMode) => modeDraft.setValue({ mode });
  const observe = useTaskPolling();
  const submitLock = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => setView(initial), [initial]);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [notice, setNotice] = useState("");
  const [job, setJob] = useState<DubJob | null>(null);
  usePresentedTask(job ? presentDub(job) : null);
  const [audio, setAudio] = useState("");
  const [audioKey, setAudioKey] = useState("");
  const [pageIndex, setPageIndex] = useState(0);
  const pages = useMemo(() => groupRows(view.rows), [view.rows]);

  const busy = submitting || job?.status === "running";
  const lastLog = job?.logs.length ? job.logs[job.logs.length - 1] : "";
  const videoName = mode === "bubble" ? "video_bubble.mp4" : "video_subtitle.mp4";
  const videoStamp = mode === "bubble" ? view.videos.bubble : view.videos.subtitle;
  const otherStamp = mode === "bubble" ? view.videos.subtitle : view.videos.bubble;

  async function bind(panel: string, index: number, speaker: string, tone = "") {
    setFailure(null);
    const body = await dubActionsClient.bind(view.name, panel, index, speaker, tone, view.run ?? null);
    setView(body);
  }

  async function poll(id: string): Promise<DubJob> {
    const result = await observe(async signal => {
      const body = await dubActionsClient.job(id, signal);
      if (!body.job) throw new Error('作业丢了');
      const detail = body.job.status !== 'running' && body.job.video ? await dubActionsClient.detail(view.name, signal, view.run ?? null) : null;
      return { job: body.job, detail };
    }, body => { setJob(body.job); if (body.job.audio) setAudio(body.job.audio); if (body.detail) setView(body.detail); }, body => body.job.status !== 'running', 1000, error => setNotice('进度连接中断，正在重连。' + errorMessage(error)));
    invalidate('dub', view.name);
    return result.job;
  }

  async function preview(panel: string, index: number) {
    if (submitLock.current) return;
    submitLock.current = true; setSubmitting(true);
    const key = `${panel}-${index}`;
    setFailure(null);
    setNotice("");
    setAudio("");
    setAudioKey(key);
    try {
      const body = await dubActionsClient.preview(view.name, panel, index, view.run ?? null);
      if (!body.job) throw new Error('试听没开始');
      setJob(body.job);
      const done = await poll(body.job.id);
      if (done.status === "failed") {
        setFailure({ scope: "preview", key, message: done.error || "试听失败", blocker: done.blocker });
      }
    } catch (err) {
      if (isCancelled(err)) return;
      setFailure({
        scope: "preview",
        key,
        message: err instanceof Error ? err.message : String(err),
      });
    } finally { submitLock.current = false; setSubmitting(false); }
  }

  /**
   * 让出显卡：把占着它的那个服务停掉。
   *
   * 有两点是刻意的：
   *   1. 由**用户点按钮**触发，不自动干 —— 那是他自己的服务，可能正开着别的东西；
   *   2. 工作站自己还有作业在跑时**不许停** —— 那多半就是在用 ComfyUI 出图，
   *      中途把它停掉会把跑了几分钟的作业打断，比听不了这一句严重得多。
   */
  async function yieldGpu(blocker: { id: string; label: string }) {
    const status = await dubActionsClient.services();
    const active = (status.jobs ?? []).filter((item) => item.status === "running" || item.status === "queued");
    if (active.length) {
      const names = [...new Set(active.map((item) => item.type ?? "作业"))].join("、");
      throw new Error(
        `工作站还有 ${active.length} 个作业在跑（${names}），很可能正占着 ComfyUI。等它跑完再让出显卡 —— 中途停掉会把它打断。`,
      );
    }
    await dubActionsClient.stopService(blocker.id);
    setNotice(`已停掉 ${blocker.label}，显卡空出来了。`);
  }

  async function retryPreview(panel: string, index: number, blocker: { id: string; label: string }) {
    try {
      await yieldGpu(blocker);
    } catch (err) {
      if (isCancelled(err)) return;
      setFailure({
        scope: "preview",
        key: `${panel}-${index}`,
        message: err instanceof Error ? err.message : String(err),
      });
      return;
    }
    await preview(panel, index);
  }

  async function exportVideo() {
    if (submitLock.current) return;
    submitLock.current = true; setSubmitting(true);
    setFailure(null);
    setNotice("");
    setAudio("");
    setAudioKey("");
    try {
      const body = await dubActionsClient.export(view.name, mode, view.run ?? null);
      if (!body.job) throw new Error('导出没开始');
      setJob(body.job);
      const done = await poll(body.job.id);
      if (done.status === "failed") {
        setFailure({ scope: "export", message: done.error || "导出失败", blocker: done.blocker });
      }
    } catch (err) {
      if (isCancelled(err)) return;
      setFailure({ scope: "export", message: err instanceof Error ? err.message : String(err) });
    } finally { submitLock.current = false; setSubmitting(false); }
  }

  async function retryExport(blocker: { id: string; label: string }) {
    try {
      await yieldGpu(blocker);
    } catch (err) {
      if (isCancelled(err)) return;
      setFailure({ scope: "export", message: err instanceof Error ? err.message : String(err) });
      return;
    }
    await exportVideo();
  }

  const exportLabel =
    busy && job?.kind === "export"
      ? "正在导出…"
      : mode === "bubble"
        ? "导出气泡成片"
        : "导出字幕成片";

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_300px] items-start gap-4 max-[860px]:grid-cols-1">
      <Card className="sticky top-4 grid min-w-0 gap-4 col-start-2 row-start-1 rounded-none border-0 border-l border-ws-border bg-transparent p-0 pl-4 shadow-none">
        <div className="flex flex-wrap items-center gap-2 justify-between">
          <strong>成片</strong>
          <span className="text-ws-dim">1080×1920，只有人声</span>
        </div>
        {modeDraft.recovered ? <PageLoading>已恢复画面模式。</PageLoading> : null}
        {modeDraft.conflict ? <PageError>画面模式草稿在另一窗口发生变化，已暂停自动写入。</PageError> : null}
        <label className="grid min-w-0 gap-1.5 text-ws-dim">
          画面
          <Select value={mode} onChange={(event) => setMode(event.target.value as DubMode)} disabled={busy}>
            <option value="bubble">气泡（当前句清晰，其余变淡）</option>
            <option value="subtitle">字幕（下方衬底写「角色名：台词」）</option>
          </Select>
        </label>
        <span>素材组：{view.run ?? "基准"}</span>
        <DubBgm project={initial.name} disabled={busy} />
        <Button tone="primary" className="enabled:bg-ws-brand enabled:text-ws-bg" type="button" disabled={busy || view.blockers.length > 0} onClick={exportVideo}>
          {exportLabel}
        </Button>
        <div aria-live="polite">
          {view.blockers.length ? (
            <ul className="m-0 pl-[18px] text-ws-bad">
              {view.blockers.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-ws-dim">可以导出。</p>
          )}
          {view.warnings.map((item) => (
            <p key={item} className="text-ws-dim">
              {item}
            </p>
          ))}
          {otherStamp ? (
            <p className="text-ws-dim">{mode === "bubble" ? "字幕成片也在。" : "气泡成片也在。"}换上面的画面就能看。</p>
          ) : null}
          {notice ? (
            <p className="text-ws-dim" role="status" aria-live="polite">
              {notice}
            </p>
          ) : null}
          {failure?.scope === "export" ? (
            <div className="grid justify-items-start gap-1.5 rounded-r-lg border-l-[3px] border-ws-bad bg-[rgb(180_85_85_/_10%)] px-2.5 py-2" role="alert">
              <PageError>{failure.message}</PageError>
              {failure.blocker ? (
                <>
                  <p className="text-ws-dim">
                    混音要独占显卡（8GB 只跑得下一个服务），现在 {failure.blocker.label} 占着。
                  </p>
                  <Button type="button" onClick={() => void retryExport(failure.blocker!)}>
                    停掉 {failure.blocker.label}，让出显卡再导出
                  </Button>
                </>
              ) : null}
            </div>
          ) : null}
          {busy ? <p className="text-ws-dim">{job?.kind === "export" ? "正在导出，这一页先留着。" : "正在试听。"}</p> : null}
        </div>
        {videoStamp ? (
          <video className="mx-auto block max-h-[46vh] max-w-full object-contain"
            controls
            preload="metadata"
            src={api(`/dub/${encodeURIComponent(view.name)}/media?file=${videoName}&v=${videoStamp}${runQuery}`)}
          />
        ) : (
          <p className="text-ws-dim">还没有这一版成片。</p>
        )}
        {job ? <pre className="m-0 max-h-[180px] overflow-auto whitespace-pre-wrap rounded-lg bg-ws-surface px-2.5 py-2 font-ws-mono text-xs">{job.logs.join("\n") || (busy ? "进行中…" : "")}</pre> : null}
      </Card>

      <div className="grid gap-2 col-start-1 row-start-1 min-w-0 max-[860px]:col-start-1 max-[860px]:row-start-2">
        <Tabs label="配音页码" value={String(Math.min(pageIndex, Math.max(0, pages.length - 1)))} onChange={key => setPageIndex(Number(key))} items={pages.map((page,index) => ({key:String(index),label:'第 ' + page.page + ' 页'}))} />
        <div className="flex items-center gap-3">
          <Button disabled={pageIndex <= 0} onClick={() => setPageIndex(index => Math.max(0,index - 1))}>上一页</Button>
          <span>{Math.min(pageIndex + 1,pages.length)} / {pages.length}</span>
          <Button disabled={pageIndex >= pages.length - 1} onClick={() => setPageIndex(index => Math.min(pages.length - 1,index + 1))}>下一页</Button>
        </div>
        {pages.map((page,index) => (
          <article hidden={index !== Math.min(pageIndex, pages.length - 1)} key={page.page} className="grid gap-3 pt-3">
            <header>
              <h2>
                第 {page.page} 页
                {page.caption && page.caption.replace(/\s/g, '') !== `第${page.page}页` ? <span className="text-ws-dim"> {page.caption}</span> : null}
              </h2>
            </header>
            {page.shots.map((shot) => (
              <div key={shot.panel} className="mt-3 grid grid-cols-[92px_minmax(0,1fr)] gap-3.5 border-t border-ws-border pt-3">
                <img className="h-auto w-[92px] rounded-md border border-ws-border bg-[#10130d]"
                  alt={shot.panel}
                  src={api(`/comic/${encodeURIComponent(view.name)}/assets?name=${encodeURIComponent(shot.imageRel)}&w=160${runQuery}`)}
                  width={76}
                  height={98}
                />
                <div className="grid gap-2">
                  {shot.lines.map((row) => {
                    const key = `${row.panel}-${row.index}`;
                    const state = STATUS[row.status];
                    const previewing = busy && job?.kind === "preview" && audioKey === key;
                    return (
                      <div key={key} className="grid gap-1.5">
                        <div className="flex flex-wrap items-center gap-2 justify-between">
                          <span className="text-ws-dim">
                            {shot.panel}
                            {shot.lines.length > 1 ? ` · 第 ${row.index + 1} 句` : ""}
                            {row.kind !== "speech" && !row.silent ? ` · ${KIND[row.kind] ?? "对白"}` : ""}
                          </span>
                          <span className={state.pill === "on" ? "text-xs text-ws-ok" : state.pill === "bad" ? "text-xs text-ws-bad" : state.pill === "off" ? "text-xs text-ws-dim" : "text-xs text-ws-warn"}>{state.label}</span>
                        </div>
                        {row.silent ? (
                          <p className="text-ws-dim">{row.reason}</p>
                        ) : (                          <>
                            <p className="m-0 text-base leading-[1.5]">{row.text}</p>
                            {row.zh ? <p className="text-ws-dim m-0">字幕 {row.zh}</p> : null}
                            {row.lead ? <p className="text-ws-dim">念之前停 {row.lead} 秒</p> : null}
                            {row.reason ? <PageError>{row.reason}</PageError> : null}
                            <div className="flex flex-wrap items-end gap-2">
                              <label className="grid min-w-0 gap-1.5 text-ws-dim">
                                说话人
                                <Select
                                  value={row.status === "stale" ? "" : row.speaker}
                                  disabled={busy || !view.speakers.length}
                                  onChange={(event) => {
                                    const speaker = event.target.value;
                                    void bind(row.panel, row.index, speaker, "").catch((err) =>
                                      setFailure({
                                        scope: "bind",
                                        key,
                                        message: err instanceof Error ? err.message : String(err),
                                      }),
                                    );
                                  }}
                                >
                                  <option value="">未指定</option>
                                  {view.speakers.map((speaker) => (
                                    <option key={speaker.id} value={speaker.id}>
                                      {speaker.name}
                                      {speaker.ready ? "" : "（权重不见了）"}
                                    </option>
                                  ))}
                                </Select>
                              </label>
                              <label className="grid min-w-0 gap-1.5 text-ws-dim">
                                语气
                                <Select
                                  value={row.tone}
                                  disabled={busy || !row.speaker}
                                  onChange={(event) => {
                                    void bind(row.panel, row.index, row.speaker, event.target.value).catch((err) =>
                                      setFailure({
                                        scope: "bind",
                                        key,
                                        message: err instanceof Error ? err.message : String(err),
                                      }),
                                    );
                                  }}
                                >
                                  <option value="">默认</option>
                                  {(view.speakers.find((speaker) => speaker.id === row.speaker)?.tones ?? []).map((tone) => (
                                    <option key={tone} value={tone}>
                                      {tone}
                                    </option>
                                  ))}
                                </Select>
                              </label>
                              <Button
                                type="button"
                                disabled={busy || row.status !== "ready"}
                                title={
                                  row.status !== "ready"
                                    ? `这条还不能试听：${row.reason || state.label}`
                                    : "合成这一句并播放（要独占显卡）"
                                }
                                onClick={() => preview(row.panel, row.index)}
                              >
                                {previewing ? "正在试听…" : "试听这句"}
                              </Button>
                            </div>
                            {/*
                              正在跑的反馈要出现在**点击的那一句**下面：
                              首次试听要拉起 GPT-SoVITS（模型加载约 1~2 分钟），
                              只靠左边卡片里那几行日志，用户会以为又什么都没发生。
                            */}
                            {previewing ? (
                              <p className="text-ws-dim text-ws-brand" role="status" aria-live="polite">
                                {lastLog || "正在准备 GPT-SoVITS（首次约 1~2 分钟）…"}
                              </p>
                            ) : null}
                            {(failure?.scope === "preview" || failure?.scope === "bind") && failure.key === key ? (
                              <div className="grid justify-items-start gap-1.5 rounded-r-lg border-l-[3px] border-ws-bad bg-[rgb(180_85_85_/_10%)] px-2.5 py-2" role="alert">
                                <PageError>{failure.message}</PageError>
                                {failure.blocker ? (
                                  <>
                                    <p className="text-ws-dim">
                                      试听要独占显卡（8GB 只跑得下一个服务），现在 {failure.blocker.label} 占着。
                                    </p>
                                    <Button
                                      type="button"
                                      onClick={() => void retryPreview(row.panel, row.index, failure.blocker!)}
                                    >
                                      停掉 {failure.blocker.label}，让出显卡再试听
                                    </Button>
                                  </>
                                ) : null}
                              </div>
                            ) : null}
                            {audio && audioKey === key ? (
                              <audio
                                controls
                                autoPlay
                                src={api(`/dub/${encodeURIComponent(view.name)}/media?file=${encodeURIComponent(audio)}${runQuery}`)}
                              />
                            ) : null}
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </article>
        ))}
      </div>
    </div>
  );
}
