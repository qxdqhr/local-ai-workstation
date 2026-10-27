"use client";

import { useEffect, useState } from "react";
import { api, routeMissingMessage } from "../api";
import { Link } from "../shell";
import { WorkspacePage } from "../shared/ui/page-layout";
import ScriptEditor from "./script-editor";
import type { ComicScript } from "@ws/core/script/logic";

interface Options {
  characters: { tag: string; text: string }[];
  styles: string[];
  negatives: string[];
}

/**
 * 单份脚本的客户端壳：拉数据 → 交给 `ScriptEditor`。
 *
 * 编辑器本身仍是原来那份（含它依赖的 legacy 类名），所以外面要包 `.ws-app`。
 */
export default function ScriptView({ name }: { name: string }) {
  const [state, setState] = useState<{ script: ComicScript; handedOff: boolean; options: Options } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [detailRes, listRes] = await Promise.all([
          fetch(api(`/script/${encodeURIComponent(name)}`), { cache: "no-store" }),
          fetch(api("/script"), { cache: "no-store" }),
        ]);
        const detail = (await detailRes.json()) as { script?: ComicScript; handedOff?: boolean; error?: string };
        const list = (await listRes.json()) as { options?: Options };
        if (!detailRes.ok || !detail.script) {
          throw new Error(routeMissingMessage(detail) || detail.error || `HTTP ${detailRes.status}`);
        }
        if (cancelled) return;
        setState({
          script: detail.script,
          handedOff: Boolean(detail.handedOff),
          options: list.options ?? { characters: [], styles: [], negatives: [] },
        });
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
      <div className="px-7 pt-5 pb-10">
        <div className="row between baseline">
          <h1>漫画脚本</h1>
          <span className="muted">
            <Link href="/script">← 全部脚本</Link>
          </span>
        </div>
        <p className="error">{error}</p>
      </div>
    );
  }

  if (!state) return <p className="muted px-7 pt-5">读取脚本…</p>;

  return (
    <WorkspacePage>
      <div className="h-full overflow-auto">
      <div className="row between baseline px-7 pt-5">
        <h1>{state.script.title.trim() || name}</h1>
        <span className="muted">
          <Link href="/script">← 全部脚本</Link>
        </span>
      </div>
      <ScriptEditor
        name={name}
        initial={state.script}
        initialHandedOff={state.handedOff}
        options={state.options}
      />
      </div>
    </WorkspacePage>
  );
}
