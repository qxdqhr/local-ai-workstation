"use client";

import { useEffect, useState } from "react";
import { api, routeMissingMessage } from "../api";
import { Link } from "../shell";
import Live2dCreate from "./live2d-create";

interface Live2dCard {
  name: string;
  title: string;
  preset: string;
  ready: number;
  total: number;
  exported: boolean;
  canvas: { width: number; height: number };
  thumbs: string[];
}

interface PresetCard {
  id: string;
  label: string;
  available: boolean;
  note: string;
}

/** 引擎里的缩略图地址写死了 `/api/live2d`。去掉前缀再交给 api()。 */
function asset(url: string): string {
  const path = url.startsWith("/api/") ? url.slice(4) : url;
  return api(path);
}

/**
 * Live2D 列表的客户端版。插件壳不能在服务端读盘，所以走 `/live2d`。
 */
export default function Live2dIndex() {
  const [projects, setProjects] = useState<Live2dCard[] | null>(null);
  const [presets, setPresets] = useState<PresetCard[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(api("/live2d"), { cache: "no-store" });
        const data = (await response.json()) as { projects?: Live2dCard[]; presets?: PresetCard[]; error?: string };
        if (!response.ok) throw new Error(routeMissingMessage(data) || data.error || `HTTP ${response.status}`);
        if (cancelled) return;
        setProjects(data.projects ?? []);
        setPresets(data.presets ?? []);
      } catch (problem) {
        if (!cancelled) setError(problem instanceof Error ? problem.message : String(problem));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="desk px-7 pt-5 pb-10">
      <div className="row between baseline">
        <h1>Live2D</h1>
        <span className="muted">
          <Link href="/">← 服务台</Link>
        </span>
      </div>
      <p className="lead">
        用 ComfyUI 按图层画出 Q 版全身，合成 PSD，再交给 PSD2Live 导出可播放模型。标准半身是下一期。
      </p>
      {error ? <p className="error">读不到 Live2D：{error}</p> : null}
      {projects == null && !error ? <p className="muted">读取 Live2D…</p> : null}

      {presets.length ? (
        <p className="muted">
          预设：
          {presets.map((preset) => (
            <span key={preset.id}>
              {" "}
              {preset.label}
              {preset.available ? "" : "（下一期）"}
            </span>
          ))}
        </p>
      ) : null}

      <h2>项目</h2>
      {projects?.length ? (
        <div className="grid proj-grid">
          {projects.map((project) => (
            <Link key={project.name} className="card proj-card" href={`/live2d/${encodeURIComponent(project.name)}`}>
              {project.thumbs.length ? (
                <div
                  className="layer-stage live2d-thumb"
                  style={{ aspectRatio: `${project.canvas.width} / ${project.canvas.height}` }}
                >
                  {project.thumbs.map((url) => (
                    <img key={url} src={asset(url)} alt="" />
                  ))}
                </div>
              ) : null}
              <header>
                <strong>{project.title}</strong>
                <span className={project.exported ? "pill on" : "pill off"}>
                  {project.ready}/{project.total} 层
                </span>
              </header>
              <p className="muted proj-meta">
                <code>{project.name}</code> · {project.preset}
                {project.exported ? " · 已导出" : ""}
              </p>
            </Link>
          ))}
        </div>
      ) : projects ? (
        <p className="muted">还没有 Live2D 项目。</p>
      ) : null}

      <div className="stack" style={{ marginTop: 14 }}>
        <Live2dCreate />
      </div>
    </div>
  );
}
