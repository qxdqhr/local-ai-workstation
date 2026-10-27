import { usePresentedTask } from '../shared/tasks/task-center';
import { presentDub } from '../shared/tasks/task-presentation';
"use client";


import { useMemo, useState } from "react";
import { api } from "../api";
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
  const [mode, setMode] = useState<DubMode>("bubble");
  const [failure, setFailure] = useState<Failure | null>(null);
  const [notice, setNotice] = useState("");
  const [job, setJob] = useState<DubJob | null>(null);
  usePresentedTask(job ? presentDub(job) : null);
  const [audio, setAudio] = useState("");
  const [audioKey, setAudioKey] = useState("");
  const pages = useMemo(() => groupRows(view.rows), [view.rows]);

  const busy = job?.status === "running";
  const lastLog = job?.logs.length ? job.logs[job.logs.length - 1] : "";
  const videoName = mode === "bubble" ? "video_bubble.mp4" : "video_subtitle.mp4";
  const videoStamp = mode === "bubble" ? view.videos.bubble : view.videos.subtitle;
  const otherStamp = mode === "bubble" ? view.videos.subtitle : view.videos.bubble;

  async function bind(panel: string, index: number, speaker: string, tone = "") {
    setFailure(null);
    const response = await fetch(api(`/dub/${encodeURIComponent(view.name)}`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ panel, index, speaker, tone }),
    });
    const body = (await response.json()) as DubProjectView & { error?: string };
    if (!response.ok || body.error) throw new Error(body.error || "保存失败");
    setView(body);
  }

  /** 轮询到作业结束，把最终那个作业**返回**给调用方判断成败（不再用抛异常当失败信号）。 */
  async function poll(id: string): Promise<DubJob> {
    for (;;) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const response = await fetch(api(`/dub/jobs/${encodeURIComponent(id)}`));
      const body = (await response.json()) as { job?: DubJob; error?: string };
      if (!body.job) throw new Error(body.error || "作业丢了");
      setJob(body.job);
      if (body.job.status !== "running") {
        if (body.job.status !== "failed") {
          if (body.job.audio) setAudio(body.job.audio);
          if (body.job.video) {
            const fresh = await fetch(api(`/dub/${encodeURIComponent(view.name)}`));
            const next = (await fresh.json()) as DubProjectView;
            if (fresh.ok) setView(next);
          }
        }
        return body.job;
      }
    }
  }

  async function preview(panel: string, index: number) {
    const key = `${panel}-${index}`;
    setFailure(null);
    setNotice("");
    setAudio("");
    setAudioKey(key);
    try {
      const response = await fetch(api(`/dub/${encodeURIComponent(view.name)}/preview`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ panel, index }),
      });
      const body = (await response.json()) as { job?: DubJob; error?: string };
      if (!response.ok || !body.job) throw new Error(body.error || "试听没开始");
      setJob(body.job);
      const done = await poll(body.job.id);
      if (done.status === "failed") {
        setFailure({ scope: "preview", key, message: done.error || "试听失败", blocker: done.blocker });
      }
    } catch (err) {
      setFailure({
        scope: "preview",
        key,
        message: err instanceof Error ? err.message : String(err),
      });
    }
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
    const probe = await fetch(api("/services"));
    const status = (await probe.json()) as { jobs?: { type?: string; status?: string }[] };
    const active = (status.jobs ?? []).filter((item) => item.status === "running" || item.status === "queued");
    if (active.length) {
      const names = [...new Set(active.map((item) => item.type ?? "作业"))].join("、");
      throw new Error(
        `工作站还有 ${active.length} 个作业在跑（${names}），很可能正占着 ComfyUI。等它跑完再让出显卡 —— 中途停掉会把它打断。`,
      );
    }
    const response = await fetch(api("/services"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: blocker.id, action: "stop" }),
    });
    const body = (await response.json()) as { error?: string };
    if (!response.ok || body.error) throw new Error(body.error || `停 ${blocker.label} 失败`);
    setNotice(`已停掉 ${blocker.label}，显卡空出来了。`);
  }

  async function retryPreview(panel: string, index: number, blocker: { id: string; label: string }) {
    try {
      await yieldGpu(blocker);
    } catch (err) {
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
    setFailure(null);
    setNotice("");
    setAudio("");
    setAudioKey("");
    try {
      const response = await fetch(api(`/dub/${encodeURIComponent(view.name)}/export`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const body = (await response.json()) as { job?: DubJob; error?: string };
      if (!response.ok || !body.job) throw new Error(body.error || "导出没开始");
      setJob(body.job);
      const done = await poll(body.job.id);
      if (done.status === "failed") {
        setFailure({ scope: "export", message: done.error || "导出失败", blocker: done.blocker });
      }
    } catch (err) {
      setFailure({ scope: "export", message: err instanceof Error ? err.message : String(err) });
    }
  }

  async function retryExport(blocker: { id: string; label: string }) {
    try {
      await yieldGpu(blocker);
    } catch (err) {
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
    <div className="dub-work">
      <section className="card stack dub-stage">
        <div className="row between">
          <strong>成片</strong>
          <span className="muted">1080×1920，只有人声</span>
        </div>
        <label>
          画面
          <select value={mode} onChange={(event) => setMode(event.target.value as DubMode)} disabled={busy}>
            <option value="bubble">气泡（当前句清晰，其余变淡）</option>
            <option value="subtitle">字幕（下方衬底写「角色名：台词」）</option>
          </select>
        </label>
        <button className="primary" type="button" disabled={busy || view.blockers.length > 0} onClick={exportVideo}>
          {exportLabel}
        </button>
        <div aria-live="polite">
          {view.blockers.length ? (
            <ul className="dub-blockers">
              {view.blockers.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="muted">可以导出。</p>
          )}
          {view.warnings.map((item) => (
            <p key={item} className="muted">
              {item}
            </p>
          ))}
          {otherStamp ? (
            <p className="muted">{mode === "bubble" ? "字幕成片也在。" : "气泡成片也在。"}换上面的画面就能看。</p>
          ) : null}
          {notice ? (
            <p className="muted" role="status" aria-live="polite">
              {notice}
            </p>
          ) : null}
          {failure?.scope === "export" ? (
            <div className="dub-fail" role="alert">
              <p className="error">{failure.message}</p>
              {failure.blocker ? (
                <>
                  <p className="muted">
                    混音要独占显卡（8GB 只跑得下一个服务），现在 {failure.blocker.label} 占着。
                  </p>
                  <button type="button" onClick={() => void retryExport(failure.blocker!)}>
                    停掉 {failure.blocker.label}，让出显卡再导出
                  </button>
                </>
              ) : null}
            </div>
          ) : null}
          {busy ? <p className="muted">{job?.kind === "export" ? "正在导出，这一页先留着。" : "正在试听。"}</p> : null}
        </div>
        {videoStamp ? (
          <video
            controls
            preload="metadata"
            src={api(`/dub/${encodeURIComponent(view.name)}/media?file=${videoName}&v=${videoStamp}`)}
          />
        ) : (
          <p className="muted">还没有这一版成片。</p>
        )}
        {job ? <pre className="dub-log">{job.logs.join("\n") || (busy ? "进行中…" : "")}</pre> : null}
      </section>

      <div className="stack dub-script">
        {pages.map((page) => (
          <article key={page.page} className="card dub-page">
            <header>
              <h2>
                第 {page.page} 页
                {page.caption ? <span className="muted"> {page.caption}</span> : null}
              </h2>
            </header>
            {page.shots.map((shot) => (
              <div key={shot.panel} className="dub-shot">
                <img
                  alt={shot.panel}
                  src={api(`/comic/${encodeURIComponent(view.name)}/assets?name=${encodeURIComponent(shot.imageRel)}&w=160`)}
                  width={76}
                  height={98}
                />
                <div className="stack">
                  {shot.lines.map((row) => {
                    const key = `${row.panel}-${row.index}`;
                    const state = STATUS[row.status];
                    const previewing = busy && job?.kind === "preview" && audioKey === key;
                    return (
                      <div key={key} className="dub-line">
                        <div className="row between">
                          <span className="muted">
                            {shot.panel}
                            {shot.lines.length > 1 ? ` · 第 ${row.index + 1} 句` : ""}
                            {row.kind !== "speech" && !row.silent ? ` · ${KIND[row.kind] ?? "对白"}` : ""}
                          </span>
                          <span className={`pill ${state.pill}`}>{state.label}</span>
                        </div>
                        {row.silent ? (
                          <p className="muted">{row.reason}</p>
                        ) : (                          <>
                            <p className="dub-say">{row.text}</p>
                            {row.zh ? <p className="muted dub-zh">字幕 {row.zh}</p> : null}
                            {row.lead ? <p className="muted">念之前停 {row.lead} 秒</p> : null}
                            {row.reason ? <p className="error">{row.reason}</p> : null}
                            <div className="dub-controls">
                              <label>
                                说话人
                                <select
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
                                </select>
                              </label>
                              <label>
                                语气
                                <select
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
                                </select>
                              </label>
                              <button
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
                              </button>
                            </div>
                            {/*
                              正在跑的反馈要出现在**点击的那一句**下面：
                              首次试听要拉起 GPT-SoVITS（模型加载约 1~2 分钟），
                              只靠左边卡片里那几行日志，用户会以为又什么都没发生。
                            */}
                            {previewing ? (
                              <p className="muted dub-live" role="status" aria-live="polite">
                                {lastLog || "正在准备 GPT-SoVITS（首次约 1~2 分钟）…"}
                              </p>
                            ) : null}
                            {(failure?.scope === "preview" || failure?.scope === "bind") && failure.key === key ? (
                              <div className="dub-fail" role="alert">
                                <p className="error">{failure.message}</p>
                                {failure.blocker ? (
                                  <>
                                    <p className="muted">
                                      试听要独占显卡（8GB 只跑得下一个服务），现在 {failure.blocker.label} 占着。
                                    </p>
                                    <button
                                      type="button"
                                      onClick={() => void retryPreview(row.panel, row.index, failure.blocker!)}
                                    >
                                      停掉 {failure.blocker.label}，让出显卡再试听
                                    </button>
                                  </>
                                ) : null}
                              </div>
                            ) : null}
                            {audio && audioKey === key ? (
                              <audio
                                controls
                                autoPlay
                                src={api(`/dub/${encodeURIComponent(view.name)}/media?file=${encodeURIComponent(audio)}`)}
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
