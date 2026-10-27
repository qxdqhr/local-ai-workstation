"use client";

import { useEffect, useState } from "react";
import { api, routeMissingMessage } from "../api";
import { Link } from "../shell";
import { PageError, PageLoading, PageEmpty } from "../shared/ui/page-feedback";
import { ListPage } from "../shared/ui/page-layout";
import DubLibrary from "./dub-library";
import type { Speaker, WeightChoice } from "@ws/core/dub/types";

interface DubHome {
  summary: { speakerCount: number; weightCount: number; refMissing: string[] };
  speakers: Record<string, Speaker>;
  weights: { gpt: WeightChoice[]; sovits: WeightChoice[] };
  projects: { name: string; title: string; panelCount: number; pageCount: number; generated: number }[];
}

/**
 * 有声漫画列表的客户端版。
 *
 * 与 `ComicIndex` / `ScriptIndex` 同一套做法：插件壳不能在服务端读盘，所以走 `/dub`。
 * 类名沿用 `comic-legacy.css`（由外层 `.ws-app` 提供作用域）。
 */
export default function DubIndex() {
  const [data, setData] = useState<DubHome | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(api("/dub"), { cache: "no-store" });
        const body = (await response.json()) as DubHome & { error?: string };
        if (!response.ok) throw new Error(routeMissingMessage(body) || body.error || `HTTP ${response.status}`);
        if (!cancelled) setData(body);
      } catch (problem) {
        if (!cancelled) setError(problem instanceof Error ? problem.message : String(problem));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <ListPage className="desk">
      <div className="row between baseline">
        <h1>有声漫画</h1>
        <span className="muted">
          <Link href="/">← 服务台</Link>
        </span>
      </div>
      <p className="lead">
        选一部已经出好的漫画，给每条气泡指定说话人，再导出 1080×1920 的竖屏视频。台词仍在漫画项目里改。
      </p>
      {error ? <PageError>读不到有声漫画：{error}</PageError> : null}
      {data == null && !error ? <PageLoading>读取有声漫画…</PageLoading> : null}

      <h2>漫画</h2>
      {data?.projects.length ? (
        <div className="grid proj-grid">
          {data.projects.map((project) => (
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
      ) : data ? (
        <PageEmpty>还没有漫画项目。先在漫画构建里出图。</PageEmpty>
      ) : null}

      {data ? (
        <DubLibrary speakers={data.speakers} weights={data.weights} refMissing={data.summary.refMissing} />
      ) : null}
    </ListPage>
  );
}
