import type { Metadata } from "next";
import Link from "next/link";
import { listProjects } from "@/lib/comic";
import DubLibrary from "@/components/dub-library";
import { dubHomeSummary, loadSpeakers, scanWeights } from "@/lib/dub";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "有声漫画" };

export default function DubHomePage() {
  let error = "";
  let summary = { speakerCount: 0, weightCount: 0, refMissing: [] as string[] };
  let speakers: ReturnType<typeof loadSpeakers> = {};
  let weights = { gpt: [] as { file: string; version: string; label: string }[], sovits: [] as { file: string; version: string; label: string }[] };
  let projects: ReturnType<typeof listProjects> = [];
  try {
    summary = dubHomeSummary();
    speakers = loadSpeakers();
    weights = scanWeights();
    projects = listProjects();
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }

  return (
    <div className="desk">
      <div className="row between baseline">
        <h1>有声漫画</h1>
        <span className="muted">
          <Link href="/">← 工作站首页</Link>
        </span>
      </div>
      <p className="lead">
        选一部已经出好的漫画，给每条气泡指定说话人，再导出 1080×1920 的竖屏视频。台词仍在漫画项目里改。
      </p>
      {error ? <p className="error">{error}</p> : null}

      <h2>漫画</h2>
      {projects.length ? (
        <div className="grid proj-grid">
          {projects.map((project) => (
            <Link key={project.name} className="card proj-card" href={`/dub/${encodeURIComponent(project.name)}`}>
              <header>
                <strong>{project.title}</strong>
                <span className="pill off">
                  {project.generated}/{project.panelCount} 格
                </span>
              </header>
              <p className="muted proj-meta">
                <code>{project.name}</code> · {project.pageCount} 页
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <p className="muted">还没有漫画项目。先在漫画构建里出图。</p>
      )}

      <DubLibrary speakers={speakers} weights={weights} refMissing={summary.refMissing} />
    </div>
  );
}
