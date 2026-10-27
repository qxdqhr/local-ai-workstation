"use client";

import { useEffect, useState } from "react";
import { api, routeMissingMessage } from "../api";
import { Link } from "../shell";
import { ListPage } from "../shared/ui/page-layout";
import NewComicProject from "./comic-new-project";

interface ProjectCard {
  name: string;
  title: string;
  characterTag: string;
  styleTag: string;
  panelCount: number;
  generated: number;
  pageCount: number;
  composed: number;
  updatedAt: string;
}

/**
 * 漫画项目列表的客户端版。插件壳不能在服务端读盘，所以走 `/comic`。
 * Next 的列表页仍然直接读盘，两边看到的是同一批项目。
 */
export default function ComicIndex() {
  const [projects, setProjects] = useState<ProjectCard[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(api("/comic"), { cache: "no-store" });
        const data = (await response.json()) as { projects?: ProjectCard[]; error?: string };
        if (!response.ok) throw new Error(routeMissingMessage(data) || data.error || `HTTP ${response.status}`);
        if (!cancelled) setProjects(data.projects ?? []);
      } catch (problem) {
        if (!cancelled) setError(problem instanceof Error ? problem.message : String(problem));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <ListPage>
      <div className="row between baseline">
        <h1>漫画</h1>
        <span className="muted">
          <Link href="/">← 服务台</Link>
        </span>
      </div>
      <p className="lead">一部漫画 = 一个项目目录。点进去编辑分格、出图、拼页。</p>
      <div className="stack" style={{ marginBottom: 14 }}>
        <NewComicProject />
      </div>
      {error ? <p className="error">读不到项目列表：{error}</p> : null}
      {projects == null && !error ? <p className="muted">读取项目…</p> : null}
      {projects?.length ? (
        <div className="grid proj-grid">
          {projects.map((project) => (
            <Link key={project.name} className="card proj-card" href={`/comic/${encodeURIComponent(project.name)}`}>
              <header>
                <strong>{project.title}</strong>
                <span className={project.generated === project.panelCount && project.panelCount > 0 ? "pill on" : "pill off"}>
                  {project.generated}/{project.panelCount} 格
                </span>
              </header>
              <p className="muted proj-meta">
                <code>{project.name}</code>
              </p>
              <p className="muted proj-meta">
                角色 {project.characterTag} · 风格 {project.styleTag}
              </p>
              <div className="proj-bar" title={`已出图 ${project.generated}/${project.panelCount} 格`}>
                <span style={{ width: `${project.panelCount ? (project.generated / project.panelCount) * 100 : 0}%` }} />
              </div>
              <p className="muted proj-meta">
                成品 {project.composed}/{project.pageCount} 页 · 改动 {new Date(project.updatedAt).toLocaleString()}
              </p>
            </Link>
          ))}
        </div>
      ) : projects ? (
        <p className="muted">还没有漫画项目，点上面的「新建漫画项目」。</p>
      ) : null}
    </ListPage>
  );
}
