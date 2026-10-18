"use client";

import { useEffect, useState } from "react";
import { api } from "../api";
import { Link } from "../shell";

/** 引擎里的媒体地址写死了 `/api/live2d`。去掉这个前缀再交给 api()，两个壳都对。 */
function asset(url: string): string {
  const path = url.startsWith("/api/") ? url.slice(4) : url;
  return api(path);
}

interface LayerView {
  id: string;
  name: string;
  label: string;
  denoise: number;
  ready: boolean;
  url: string | null;
  rawUrl: string | null;
  prompt: string;
  negative: string;
}

type Step = 1 | 2 | 3 | 4;

const STEPS: Array<{ id: Step; label: string }> = [
  { id: 1, label: "生成参考图" },
  { id: 2, label: "参考图分件" },
  { id: 3, label: "拼接到模型上" },
  { id: 4, label: "导出模型" },
];

const MOTIONS = [
  { key: "idle.motion3.json", label: "待机" },
  { key: "blink.motion3.json", label: "眨眼" },
  { key: "nod.motion3.json", label: "点头" },
  { key: "shake.motion3.json", label: "摇头" },
];

function openingStep(view: ProjectView): Step {
  if (!view.referenceUrl) return 1;
  if (view.layers.some((layer) => !layer.ready)) return 2;
  if (!view.project.confirmed) return 3;
  return 4;
}

interface ExportInfo {
  at: string;
  files: string[];
  preview: string | null;
  note: string;
}

export interface ProjectView {
  project: {
    name: string;
    title: string;
    preset: string;
    prompt: string;
    negative: string;
    seed: number;
    confirmed: boolean;
    updatedAt: string;
    export: ExportInfo | null;
  };
  preset: { id: string; label: string; note?: string };
  canvas: { width: number; height: number };
  referenceUrl: string | null;
  layers: LayerView[];
  exportBlocker: string | null;
  jobId: string | null;
}

interface JobEvent {
  at: string;
  message: string;
}

interface Job {
  id: string;
  status: "running" | "succeeded" | "failed" | "cancelled";
  error?: string;
  events: JobEvent[];
  progress: { done: number; total: number };
  action: string;
}

export default function Live2dProject({ initial }: { initial: ProjectView }) {
  const [view, setView] = useState(initial);
  const [prompt, setPrompt] = useState(initial.project.prompt);
  const [negative, setNegative] = useState(initial.project.negative);
  const [seed, setSeed] = useState(String(initial.project.seed));
  const [title, setTitle] = useState(initial.project.title);
  const [denoise, setDenoise] = useState<Record<string, string>>(() =>
    Object.fromEntries(initial.layers.map((layer) => [layer.id, String(layer.denoise)])),
  );
  const [selected, setSelected] = useState(
    () => initial.layers.find((layer) => !layer.ready)?.id ?? initial.layers[0]?.id ?? "",
  );
  const [step, setStep] = useState<Step>(() => openingStep(initial));
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const name = view.project.name;
  const running = job?.status === "running";

  useEffect(() => {
    if (!view.jobId || job) return;
    void poll(view.jobId);
    // 只在进入页面时接上已经在跑的作业
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.jobId]);

  useEffect(() => {
    if (!job || job.status !== "running") return;
    const timer = setInterval(() => void poll(job.id), 1500);
    return () => clearInterval(timer);
  }, [job]);

  async function refresh() {
    const res = await fetch(api(`/live2d/${encodeURIComponent(name)}`), { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "读不到项目");
    const next = data as ProjectView;
    setView(next);
    setDenoise((prev) => {
      const merged = { ...prev };
      for (const layer of next.layers) {
        if (!(layer.id in merged)) merged[layer.id] = String(layer.denoise);
      }
      return merged;
    });
    return next;
  }

  async function poll(id: string) {
    const res = await fetch(api(`/live2d/jobs/${id}`), { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) return;
    const next = data.job as Job;
    setJob(next);
    try {
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function post(body: unknown) {
    setError("");
    const res = await fetch(api(`/live2d/${encodeURIComponent(name)}`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "操作失败");
    return data;
  }

  async function save(extra?: { confirmed?: boolean }): Promise<boolean> {
    setBusy(true);
    try {
      const numbers: Record<string, number> = {};
      for (const [id, value] of Object.entries(denoise)) numbers[id] = Number(value);
      const data = await post({
        action: "update",
        title,
        prompt,
        negative,
        seed,
        confirmed: extra?.confirmed ?? view.project.confirmed,
        denoise: numbers,
      });
      setView(data as ProjectView);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function start(action: "generate" | "export", only?: string[], forceRun = false) {
    setBusy(true);
    setError("");
    try {
      if (action === "generate") {
        const saved = await save();
        if (!saved) return;
      }
      const data = await post({ action, only: only ?? [], force: forceRun });
      setJob(data.job as Job);
      if (data.view) setView(data.view as ProjectView);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function upload(url: string, file: File, fields?: Record<string, string>) {
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.set("file", file);
      for (const [key, value] of Object.entries(fields ?? {})) form.set(key, value);
      const res = await fetch(url, { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "上传失败");
      setView(data as ProjectView);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  const ready = view.layers.filter((layer) => layer.ready).length;
  const current = view.layers.find((layer) => layer.id === selected) ?? view.layers[0] ?? null;
  const preview = view.project.export?.preview
    ? api(`/live2d/${encodeURIComponent(name)}/media?file=${encodeURIComponent(view.project.export.preview)}`)
    : null;
  const files = view.project.export?.files ?? [];
  const motions = MOTIONS.map((item) => ({
    ...item,
    file: files.find((file) => file.endsWith(item.key)) ?? null,
  }));
  const otherFiles = files.filter((file) => !MOTIONS.some((item) => file.endsWith(item.key)));
  const jobName = job?.action === "export" ? "导出" : job?.action === "generate" ? "生成" : "作业";
  const jobState =
    job?.status === "running" ? "进行中" : job?.status === "succeeded" ? "完成" : job?.status === "failed" ? "失败" : job?.status === "cancelled" ? "已取消" : "";
  const ratio = `${view.canvas.width} / ${view.canvas.height}`;

  return (
    <div className="desk">
      <div className="row between baseline">
        <h1>{view.project.title}</h1>
        <span className="muted">
          <Link href="/live2d">← Live2D</Link>
        </span>
      </div>
      <p className="lead">
        {view.preset.label}
        <span className="live2d-meta">
          {" "}
          · {view.canvas.width}×{view.canvas.height} · 部件 {ready}/{view.layers.length}
        </span>
      </p>
      {view.preset.note ? <p className="muted live2d-note">{view.preset.note}</p> : null}
      <div className="tabs live2d-steps" role="tablist" aria-label="Live2D 步骤">
        {STEPS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={step === item.id}
            className={step === item.id ? "active" : ""}
            onClick={() => setStep(item.id)}
          >
            {item.id} {item.label}
          </button>
        ))}
      </div>
      {error ? <p className="error">{error}</p> : null}
      {job?.status === "failed" && job.error ? <p className="error">{job.error}</p> : null}
      {job ? (
        <div className="live2d-status">
          <strong>
            {jobName}
            {jobState}
          </strong>
          {job.progress.total > 0 ? (
            <span className="muted">
              {job.progress.done}/{job.progress.total}
            </span>
          ) : null}
          {running ? (
            <button
              type="button"
              onClick={() => {
                void fetch(api(`/live2d/jobs/${job.id}/cancel`), { method: "POST" }).then(() => poll(job.id));
              }}
            >
              取消
            </button>
          ) : null}
          {job.events.length ? <pre className="log">{job.events.map((event) => event.message).join("\n")}</pre> : null}
        </div>
      ) : null}

      <div className="live2d-layout">
        {step === 1 ? (
          <>
            <div className="card live2d-stage">
              <header>
                <strong>参考图</strong>
              </header>
              <div className="stage-frame">
                <div className="layer-stage" style={{ aspectRatio: ratio }}>
                  {view.referenceUrl ? (
                    <img src={asset(view.referenceUrl)} alt="参考立绘" />
                  ) : (
                    <p className="stage-empty">生成后，正立全身会显示在这里。</p>
                  )}
                </div>
              </div>
              <p className="muted">这张图只用来锁姿势和画风。下一步从它上面把头发、脸、衣服切开。</p>
            </div>
            <div className="card live2d-prompt">
              <div className="two">
                <label>
                  标题
                  <input value={title} onChange={(e) => setTitle(e.target.value)} />
                </label>
                <label>
                  种子
                  <input value={seed} onChange={(e) => setSeed(e.target.value)} inputMode="numeric" />
                </label>
              </div>
              <label>
                角色提示词
                <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4} />
              </label>
              <label>
                额外负向
                <input value={negative} onChange={(e) => setNegative(e.target.value)} />
              </label>
              <label>
                换成自己的参考图 PNG
                <input
                  type="file"
                  accept="image/png"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void upload(api(`/live2d/${encodeURIComponent(name)}/reference`), file);
                  }}
                />
              </label>
              <div className="row">
                <button className="primary" disabled={busy || running} onClick={() => void start("generate", ["reference"], true)}>
                  {running && job?.action === "generate" ? "正在生成…" : view.referenceUrl ? "重新生成参考图" : "生成参考图"}
                </button>
                <button disabled={busy || running} onClick={() => void save()}>
                  保存提示词
                </button>
                <button disabled={!view.referenceUrl} onClick={() => setStep(2)}>
                  下一步
                </button>
              </div>
            </div>
          </>
        ) : null}

        {step === 2 ? (
          <>
            <div className="card live2d-stage">
              <header>
                <strong>{current ? current.label : "部件"}</strong>
                {current ? <code>{current.name}</code> : null}
              </header>
              {view.referenceUrl ? (
                <div className="part-compare">
                  <figure>
                    <div className="layer-stage" style={{ aspectRatio: ratio }}>
                      {current?.rawUrl ? <img src={asset(current.rawUrl)} alt={`${current.label}这一层`} /> : <p className="stage-empty">切开后，这里只显示这一层。</p>}
                    </div>
                    <figcaption>这一层，绿底</figcaption>
                  </figure>
                  <figure>
                    <div className="layer-stage" style={{ aspectRatio: ratio }}>
                      {current?.url ? <img src={asset(current.url)} alt={`${current.label}透明件`} /> : <p className="stage-empty">切开的透明件会显示在这里。</p>}
                    </div>
                    <figcaption>这一层，透明</figcaption>
                  </figure>
                </div>
              ) : (
                <p className="muted">先在第 1 步生成参考图，再拆部件。</p>
              )}
              <p className="muted">从参考图上把像素切开，不再重画。点右边的部位查看这一层。</p>
            </div>
            <div className="card live2d-layers">
              <header>
                <strong>部件</strong>
                <span className={ready === view.layers.length ? "pill on" : "pill off"}>
                  {ready}/{view.layers.length}
                </span>
              </header>
              <div className="layer-index">
                {view.layers.map((layer) => (
                  <button
                    key={layer.id}
                    type="button"
                    className="layer-pick"
                    aria-pressed={current?.id === layer.id}
                    onClick={() => setSelected(layer.id)}
                  >
                    {layer.url ? <img className="part-thumb" alt="" src={asset(layer.url)} /> : <span className="part-thumb" />}
                    <span>
                      <strong>{layer.label}</strong>
                      <code>{layer.name}</code>
                    </span>
                    <span className={layer.ready ? "pill on" : "pill off"}>{layer.ready ? "已有" : "未生成"}</span>
                  </button>
                ))}
              </div>
              <div className="layer-edit" id="layer-panel">
                <p className="muted">一次切开全部部位。某一层不对时，可以换成自己的 PNG。</p>
                {current ? (
                  <label>
                    换成 {current.label} 的 PNG
                    <input
                      type="file"
                      accept="image/png"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (file) void upload(api(`/live2d/${encodeURIComponent(name)}/layer`), file, { layer: current.id });
                      }}
                    />
                  </label>
                ) : null}
                <div className="row">
                  <button
                    className="primary"
                    disabled={busy || running || !view.referenceUrl || ready === view.layers.length}
                    onClick={() => void start("generate", view.layers.map((layer) => layer.id), false)}
                  >
                    从参考图切开
                  </button>
                  <button
                    disabled={busy || running || !view.referenceUrl}
                    onClick={() => void start("generate", view.layers.map((layer) => layer.id), true)}
                  >
                    重新切开
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : null}

        {step === 3 ? (
          <div className="card live2d-stage">
            <header>
              <strong>拼接</strong>
              <span className={ready === view.layers.length ? "pill on" : "pill off"}>
                {ready}/{view.layers.length}
              </span>
            </header>
            <div className="stage-frame">
              <div className="layer-stage" style={{ aspectRatio: ratio }}>
                {view.layers.map((layer) =>
                  layer.url ? <img key={layer.id} src={asset(layer.url)} alt="" /> : null,
                )}
                {ready === 0 ? <p className="stage-empty">部件齐了之后，会按从底到顶叠在这里。</p> : null}
              </div>
            </div>
            <p className="muted">透明件按 PSD2Live 的图层顺序叠成一张 PSD。位置对不上时，回到第 2 步重新切开，或换成自己的 PNG。</p>
            <label className="row tight">
              <input
                type="checkbox"
                checked={view.project.confirmed}
                onChange={(e) => void save({ confirmed: e.target.checked })}
              />
              叠图已确认
            </label>
            <button className="primary" disabled={ready !== view.layers.length || !view.project.confirmed} onClick={() => setStep(4)}>
              下一步
            </button>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="card live2d-stage">
            <header>
              <strong>导出</strong>
            </header>
            <p className="muted">导出会带上默认动作：待机、眨眼、点头、摇头。工作站里不播放模型，动作文件在模型包里。</p>
            <button
              className="primary live2d-export"
              disabled={busy || running || Boolean(view.exportBlocker)}
              onClick={() => void start("export")}
            >
              {running && job?.action === "export" ? "正在导出…" : "导出模型"}
            </button>
            {view.exportBlocker ? <p className="muted">{view.exportBlocker}</p> : null}
            <ul className="motion-list">
              {motions.map((item) => (
                <li key={item.key}>
                  <span>{item.label}</span>
                  {item.file ? (
                    <a href={api(`/live2d/${encodeURIComponent(name)}/media?file=${encodeURIComponent(item.file)}&download=1`)}>
                      {item.file.replace(/^output\//, "")}
                    </a>
                  ) : (
                    <span className="muted">导出后出现</span>
                  )}
                </li>
              ))}
            </ul>
            {view.project.export ? (
              <>
                <p>{view.project.export.note}</p>
                {preview ? (
                  preview.endsWith(".gif") || view.project.export.preview?.endsWith(".gif") ? (
                    <img src={preview} alt="待机预览" />
                  ) : (
                    <video src={preview} controls loop playsInline />
                  )
                ) : null}
                {otherFiles.length ? (
                  <ul className="live2d-files">
                    {otherFiles.map((file) => (
                      <li key={file}>
                        <a href={api(`/live2d/${encodeURIComponent(name)}/media?file=${encodeURIComponent(file)}&download=1`)}>
                          {file.replace(/^output\//, "")}
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
