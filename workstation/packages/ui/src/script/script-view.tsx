"use client";

import { useEffect, useState } from "react";
import { api, routeMissingMessage } from "../api";
import { Link } from "../shell";
import { WorkspacePage } from "../shared/ui/page-layout";
import { PageError, PageLoading } from '../shared/ui/page-feedback';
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
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError(''); setState(null);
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
        if (!listRes.ok || !list.options) throw new Error('无法读取脚本角色与画风选项，请重试');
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
  }, [name, attempt]);

  if (error) {
    return (
      <div className="px-7 pt-5 pb-10">
        <div className="flex flex-wrap items-center gap-2 justify-between items-baseline">
          <h1>漫画脚本</h1>
          <span className="text-ws-dim">
            <Link href="/script">← 全部脚本</Link>
          </span>
        </div>
        <PageError task="无法读取脚本" onRetry={() => setAttempt(value => value + 1)}>{error}</PageError>
      </div>
    );
  }

  if (!state) return <div className="px-7 pt-5"><PageLoading>读取脚本…</PageLoading></div>;

  return (
    <WorkspacePage>
      {/*
        改成一列 flex：标题 flex-none，编辑器 flex-1 自己管滚动。
        原来这里是 `h-full overflow-auto`，整页滚 + 编辑器内部 sticky 页签，
        两个滚动层叠在一起，页签就被内容压住了。
      */}
      <div className="flex h-full min-h-0 flex-col px-7 pt-5 pb-4">
      <div className="flex flex-none flex-wrap items-center gap-2 justify-between items-baseline pb-2">
        <h1>{state.script.title.trim() || name}</h1>
        <span className="text-ws-dim">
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
