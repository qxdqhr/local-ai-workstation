"use client";

import { useEffect, useState } from "react";
import { api, routeMissingMessage } from "../api";
import { Link } from "../shell";
import { ListPage, WorkspacePage } from "../shared/ui/page-layout";
import DubProject from "./dub-project";
import type { DubProjectView } from "@ws/core/dub/types";

/**
 * 单个项目的配音工作台。拉 `/dub/<name>`，再交给原来的 `DubProject`。
 */
export default function DubView({ name }: { name: string }) {
  const [view, setView] = useState<DubProjectView | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setView(null);
    setError("");
    void (async () => {
      try {
        const response = await fetch(api(`/dub/${encodeURIComponent(name)}`), { cache: "no-store" });
        const body = (await response.json()) as DubProjectView & { error?: string };
        if (!response.ok || !body.rows) throw new Error(routeMissingMessage(body) || body.error || `HTTP ${response.status}`);
        if (!cancelled) setView(body);
      } catch (problem) {
        if (!cancelled) setError(problem instanceof Error ? problem.message : String(problem));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [name]);

  if (error) {
    return (
      <div className="desk px-7 pt-5 pb-10">
        <div className="flex flex-wrap items-center gap-2 justify-between items-baseline">
          <h1>{name}</h1>
          <span className="text-ws-dim">
            <Link href="/dub">← 有声漫画</Link>
          </span>
        </div>
        <p className="text-ws-bad">{error}</p>
      </div>
    );
  }

  if (!view) return <p className="text-ws-dim px-7 pt-5">读取配音…</p>;

  return (
    <WorkspacePage>
      <ListPage className="desk h-full overflow-auto">
      <div className="flex flex-wrap items-center gap-2 justify-between items-baseline">
        <h1>{view.title || name}</h1>
        <span className="text-ws-dim">
          <Link href="/dub">← 有声漫画</Link>
          {" · "}
          <Link href={`/comic/${encodeURIComponent(name)}`}>改台词</Link>
        </span>
      </div>
      <p className="max-w-[62ch] leading-[1.55]">
        对白是只读的。改字回到漫画项目，改完后这一句会变成待确认，需要重新选一次说话人。
      </p>
      <DubProject initial={view} />
      </ListPage>
    </WorkspacePage>
  );
}
