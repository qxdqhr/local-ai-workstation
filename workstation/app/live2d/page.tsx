import type { Metadata } from "next";
import Link from "next/link";
import Live2dCreate from "@/components/live2d-create";
import { listProjects } from "@/lib/live2d";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Live2D" };

export default function Live2dListPage() {
  let error = "";
  let projects: ReturnType<typeof listProjects> = [];
  try {
    projects = listProjects();
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }

  return (
    <div className="desk">
      <div className="row between baseline">
        <h1>Live2D</h1>
        <span className="muted">
          <Link href="/">← 工作站首页</Link>
        </span>
      </div>
      <p className="lead">
        用 ComfyUI 按图层画出 Q 版全身，合成 PSD，再交给 PSD2Live 导出可播放模型。标准半身是下一期。
      </p>
      {error ? <p className="error">{error}</p> : null}
      <div className="stack" style={{ marginBottom: 14 }}>
        <Live2dCreate />
      </div>
      {projects.length ? (
        <div className="grid proj-grid">
          {projects.map((project) => (
            <Link key={project.name} className="card proj-card" href={`/live2d/${encodeURIComponent(project.name)}`}>
              {project.thumbs.length ? (
                <div
                  className="layer-stage live2d-thumb"
                  style={{ aspectRatio: `${project.canvas.width} / ${project.canvas.height}` }}
                >
                  {project.thumbs.map((url) => (
                    <img key={url} src={url} alt="" />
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
      ) : (
        <p className="muted">还没有 Live2D 项目。</p>
      )}
    </div>
  );
}
