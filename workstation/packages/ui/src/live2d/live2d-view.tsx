"use client";

import { useEffect, useState } from "react";
import { api, routeMissingMessage } from "../api";
import { Link } from "../shell";
import Live2dProject, { type ProjectView } from "./live2d-project";

/**
 * 单个 Live2D 项目的客户端壳。拉 `/live2d/<name>`，再交给原来的工作台。
 */
export default function Live2dView({ name }: { name: string }) {
  const [view, setView] = useState<ProjectView | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setView(null);
    setError("");
    void (async () => {
      try {
        const response = await fetch(api(`/live2d/${encodeURIComponent(name)}`), { cache: "no-store" });
        const body = (await response.json()) as ProjectView & { error?: string };
        if (!response.ok || !body.project) throw new Error(routeMissingMessage(body) || body.error || `HTTP ${response.status}`);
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
        <div className="row between baseline">
          <h1>{name}</h1>
          <span className="muted">
            <Link href="/live2d">← Live2D</Link>
          </span>
        </div>
        <p className="error">{error}</p>
      </div>
    );
  }

  if (!view) return <p className="muted px-7 pt-5">读取 Live2D…</p>;

  return (
    <div className="h-full overflow-auto">
      <Live2dProject initial={view} />
    </div>
  );
}
