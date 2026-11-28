"use client";

import { useState } from "react";
import { Button } from "../../primitives";
import { deleteProjectClient, type ProjectKind } from "../api/project-delete-client";
import { invalidate } from "../api/request";

interface Props {
  kind: ProjectKind;
  name: string;
  label?: string;
  domain: "comic" | "script" | "dub" | "animate";
  onDeleted?: () => void;
}

export function ProjectDeleteButton({ kind, name, label, domain, onDeleted }: Props) {
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState<string[] | null>(null);

  const run = async (cascade = false) => {
    if (busy) return;
    const scope = cascade ? '及下方列出的同项目依赖' : '';
    if (!window.confirm(`确定删除「${label ?? name}」${scope}？此操作不可恢复。`)) return;
    setBusy(true);
    setBlocked(null);
    try {
      const result = await deleteProjectClient(kind, name, cascade);
      if (!result.ok) {
        setBlocked(result.blockedBy ?? ["未知依赖"]);
        return;
      }
      invalidate(domain, name);
      if (cascade) {
        for (const affected of ['script', 'comic', 'dub', 'animate'] as const) {
          if (affected !== domain) invalidate(affected, name);
        }
      }
      onDeleted?.();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button type="button" tone="danger" busy={busy} disabled={busy} onClick={() => void run()}>
        删除
      </Button>
      {blocked ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="max-w-md rounded border border-ws-border bg-ws-bg p-4 shadow-lg">
            <p className="m-0 text-sm font-semibold text-ws-text">无法删除：仍有依赖</p>
            <ul className="m-0 mt-2 list-disc pl-5 text-xs text-ws-dim">
              {blocked.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <Button type="button" onClick={() => setBlocked(null)}>关闭</Button>
              <Button type="button" tone="danger" disabled={busy} onClick={() => void run(true)}>删除项目及依赖</Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
