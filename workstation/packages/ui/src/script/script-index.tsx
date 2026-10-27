"use client";

import { useEffect, useState } from "react";
import { api, routeMissingMessage } from "../api";
import { Link } from "../shell";
import { PageError, PageLoading, PageEmpty } from "../shared/ui/page-feedback";
import { ListPage } from "../shared/ui/page-layout";
import ScriptCreate from "./script-create";

interface ScriptCard {
  name: string;
  title: string;
  label: string;
  pageCount: number;
  panelCount: number;
  handedOff: boolean;
  updatedAt: string;
}

/**
 * 漫画脚本列表的客户端版。
 *
 * 与 `ComicIndex` 同一套做法：插件壳不能在服务端读盘，所以走 `/script`；
 * 类名沿用 `comic-legacy.css`（由外层 `.ws-app` 提供作用域），保证两个壳视觉一致。
 */
export default function ScriptIndex() {
  const [scripts, setScripts] = useState<ScriptCard[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(api("/script"), { cache: "no-store" });
        const data = (await response.json()) as { scripts?: ScriptCard[]; error?: string };
        if (!response.ok) throw new Error(routeMissingMessage(data) || data.error || `HTTP ${response.status}`);
        if (!cancelled) setScripts(data.scripts ?? []);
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
        <h1>漫画脚本</h1>
        <span className="muted">
          <Link href="/">← 服务台</Link>
        </span>
      </div>
      <p className="lead">先确认主题、大纲、每页剧情和每格提示词，再交给漫画构建出图。这里不写对白，也不出图。</p>
      <ScriptCreate />
      {error ? <PageError>读不到脚本列表：{error}</PageError> : null}
      <h2>稿</h2>
      {scripts == null && !error ? <PageLoading>读取脚本…</PageLoading> : null}
      {scripts?.length ? (
        <div className="grid proj-grid">
          {scripts.map((script) => (
            <Link key={script.name} className="card proj-card" href={`/script/${encodeURIComponent(script.name)}`}>
              <header>
                <strong>{script.title || script.name}</strong>
                <span className={script.handedOff ? "pill on" : "pill wait"}>
                  {script.handedOff ? "已交接" : "未交接"}
                </span>
              </header>
              <p className="muted proj-meta">
                <code>{script.name}</code> · {script.pageCount} 页 · {script.panelCount} 格
              </p>
              <p className="muted">{script.label}</p>
            </Link>
          ))}
        </div>
      ) : scripts ? (
        <PageEmpty>还没有脚本。上面开一个题。</PageEmpty>
      ) : null}
    </ListPage>
  );
}
