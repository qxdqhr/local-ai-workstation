"use client";


import { api } from '@ws/ui';
import { useEffect, useState } from "react";
import type { Job, JobStatus, SliceManifest } from "@/lib/types";

const STATUS: Record<JobStatus, string> = {
  queued: "排队",
  running: "进行中",
  awaiting_review: "待试听",
  succeeded: "完成",
  failed: "失败",
  cancelled: "已取消",
};

export function useTrackedJob() {
  const [jobId, setJobId] = useState<string | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [log, setLog] = useState("");

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("job");
    if (id) setJobId(id);
  }, []);

  useEffect(() => {
    if (!jobId) return;
    let stop = false;
    async function pull() {
      const res = await fetch(api(`/jobs/${jobId}`), { cache: "no-store" });
      if (!res.ok || stop) return;
      const data = await res.json();
      setJob(data.job);
      setLog(data.log ?? "");
    }
    void pull();
    const timer = setInterval(() => void pull(), 2000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [jobId]);

  function track(id: string) {
    setJobId(id);
    const url = new URL(window.location.href);
    url.searchParams.set("job", id);
    window.history.replaceState(null, "", url);
  }

  return { job, log, track };
}

export function JobCard({ job, log }: { job: Job | null; log: string }) {
  if (!job) return null;
  const files = (job.output?.files as string[] | undefined) ?? [];
  return (
    <article className="card">
      <header>
        <strong>{job.title}</strong>
        <span className={job.status === "failed" ? "pill bad" : job.status === "succeeded" ? "pill on" : "pill wait"}>
          {STATUS[job.status]}
        </span>
      </header>
      {job.waitReason ? <p className="muted">{job.waitReason}</p> : null}
      {job.error ? <p className="error">{job.error}</p> : null}
      {job.output?.short ? <p className="muted">这次干声不足 5 分钟，已按实验用量继续。</p> : null}
      <div className="stack">
        {files.map((name) => (
          <FileLink key={name} jobId={job.id} name={name} />
        ))}
      </div>
      {(job.status === "queued" || job.status === "running" || job.status === "awaiting_review") && (
        <div className="row" style={{ marginTop: 8 }}>
          <button
            onClick={() => fetch(api(`/jobs/${job.id}/cancel`), { method: "POST" })}
          >
            {job.status === "running" ? "停止" : "取消"}
          </button>
        </div>
      )}
      {log ? <pre className="log">{log}</pre> : null}
    </article>
  );
}

function FileLink({ jobId, name }: { jobId: string; name: string }) {
  const href = api(`/media?job=${jobId}&kind=output&name=${encodeURIComponent(name)}`);
  if (name.endsWith(".png") || name.endsWith(".jpg") || name.endsWith(".webp")) {
    return <img className="preview" alt={name} src={href} />;
  }
  if (name.endsWith(".wav")) return <audio controls src={href} />;
  return <a href={href}>下载 {name}</a>;
}

export function ReviewBoard({ job }: { job: Job }) {
  const manifest = job.output?.manifest as SliceManifest | undefined;
  const [keep, setKeep] = useState<Record<string, boolean>>({});
  const [restore, setRestore] = useState<Record<string, boolean>>({});
  const [ref, setRef] = useState("");
  const [error, setError] = useState("");
  const [initialized, setInitialized] = useState("");

  useEffect(() => {
    if (!manifest || initialized === job.id) return;
    const initial: Record<string, boolean> = {};
    for (const clip of manifest.passed) initial[clip.name] = true;
    setKeep(initial);
    setInitialized(job.id);
  }, [job.id, manifest, initialized]);

  if (!manifest || job.status !== "awaiting_review") return null;

  const selectedSeconds =
    manifest.existingSec +
    manifest.passed.filter((clip) => keep[clip.name] !== false).reduce((sum, clip) => sum + clip.seconds, 0) +
    manifest.rejectedPitch.filter((clip) => restore[clip.name]).reduce((sum, clip) => sum + clip.seconds, 0);

  async function go() {
    setError("");
    if (selectedSeconds < 300 && !window.confirm(`干声大约 ${Math.round(selectedSeconds)} 秒，不足 5 分钟。仍然开始训练？`)) {
      return;
    }
    const res = await fetch(api(`/jobs/${job.id}/continue`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        keep: manifest!.passed.filter((clip) => keep[clip.name] !== false).map((clip) => clip.name),
        restore: manifest!.rejectedPitch.filter((clip) => restore[clip.name]).map((clip) => clip.name),
        ref: ref || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || "无法继续");
  }

  return (
    <article className="card">
      <header>
        <strong>试听切片</strong>
        <span className="muted">已有干声 {manifest.existingSec.toFixed(0)} 秒 / {manifest.existingCount} 条</span>
      </header>
      <p className="muted">取消勾选会丢掉该片段。音高不符的可以捞回来。参考音不选时：已有 ref.wav 就保留；否则在不少于 6 条的新片段里自动挑。</p>
      {error ? <p className="error">{error}</p> : null}
      <h2>通过过滤</h2>
      {manifest.passed.map((clip) => (
        <ClipRow
          key={clip.name}
          jobId={job.id}
          kind="passed"
          clip={clip}
          checked={keep[clip.name] !== false}
          onCheck={(value) => setKeep((prev) => ({ ...prev, [clip.name]: value }))}
          refName={ref}
          onRef={setRef}
        />
      ))}
      {!manifest.passed.length ? <p className="muted">没有通过过滤的片段</p> : null}
      <h2>音高不符</h2>
      {manifest.rejectedPitch.map((clip) => (
        <ClipRow
          key={clip.name}
          jobId={job.id}
          kind="rejected_pitch"
          clip={clip}
          checked={Boolean(restore[clip.name])}
          onCheck={(value) => setRestore((prev) => ({ ...prev, [clip.name]: value }))}
          refName={ref}
          onRef={setRef}
        />
      ))}
      <p className="muted">这次如果继续，干声合计约 {selectedSeconds.toFixed(0)} 秒。跳过过短 {manifest.skippedShort}，静音 {manifest.skippedSilent}。</p>
      <button className="primary" onClick={() => void go()}>继续训练</button>
    </article>
  );
}

function ClipRow({
  jobId,
  kind,
  clip,
  checked,
  onCheck,
  refName,
  onRef,
}: {
  jobId: string;
  kind: "passed" | "rejected_pitch";
  clip: { name: string; seconds: number; f0: number | null };
  checked: boolean;
  onCheck: (value: boolean) => void;
  refName: string;
  onRef: (name: string) => void;
}) {
  const src = api(`/media?job=${jobId}&kind=${kind}&name=${encodeURIComponent(clip.name)}`);
  return (
    <div className="clip">
      <input type="checkbox" checked={checked} onChange={(event) => onCheck(event.target.checked)} />
      <div>
        <div className="row">
          <span>{clip.name}</span>
          <span className="muted">{clip.seconds.toFixed(1)}s{clip.f0 != null ? ` · ${Math.round(clip.f0)} Hz` : ""}</span>
          <label className="row">
            <input type="radio" name="ref" checked={refName === clip.name} onChange={() => onRef(clip.name)} />
            参考音
          </label>
        </div>
        <audio controls preload="none" src={src} />
      </div>
    </div>
  );
}
