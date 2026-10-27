import { useSectionActive } from '../app/section-active';
import { isCancelled, onInvalidated } from '../shared/api/request';
import { modelsClient, type ModelsBody, type ModelItem } from '../shared/api/models-client';
"use client";

import { useCallback, useEffect, useState } from "react";
import { api, routeMissingMessage } from "../api";
import { Button, Card, Pill } from "../primitives";

function samplingText(item: ModelItem): string {
  const sampling = item.sampling;
  if (!sampling) return "—";
  return `${sampling.steps ?? "?"} 步 · cfg ${sampling.cfg ?? "?"} · ${sampling.sampler_name ?? "?"}/${sampling.scheduler ?? "?"} · denoise ${sampling.denoise ?? "?"}`;
}

function FileMark({ name, ok }: { name: string; ok: boolean }) {
  return (
    <span className="inline-flex items-center gap-1">
      <code>{name}</code>
      <Pill state={ok ? "on" : "off"}>{ok ? "在" : "缺"}</Pill>
    </span>
  );
}

/** 底模清单。设为默认只改 promptlib 的 version，不编辑模型 JSON 的其他字段。 */
export default function ComicModels({ onCurrent }: { onCurrent?: (id: string) => void }) {
  const active = useSectionActive();
  const [models, setModels] = useState<ModelsBody | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async (signal?: AbortSignal) => {
    setError("");
    try {
      const body = await modelsClient.list(signal);
      setModels(body);
      onCurrent?.(body.current ?? "");
    } catch (problem) {
      if (isCancelled(problem)) return;
      setError(problem instanceof Error ? problem.message : String(problem));
    }
  }, [onCurrent]);

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    void load(controller.signal);
    const unsubscribe = onInvalidated('models', () => void load(controller.signal));
    return () => { controller.abort(); unsubscribe(); };
  }, [active, load]);

  async function useModel(id: string) {
    setBusy(id);
    setError("");
    try {
      const body = await modelsClient.use(id);
      setModels(body);
      onCurrent?.(body.current ?? id);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy("");
    }
  }

  const current = models?.current ?? "";
  const issues = models?.issues ?? [];

  return (
    <div className="flex flex-col gap-3">
      {error ? (
        <p className="m-0 rounded-[10px] border border-ws-bad bg-ws-surface px-3 py-2 text-[12.5px]">{error}</p>
      ) : null}
      {issues.length ? (
        <div className="flex flex-col gap-1">
          {issues.map((issue, index) => (
            <p
              key={`${issue.level}-${issue.id}-${index}`}
              className={
                issue.level === "error"
                  ? "m-0 rounded-[10px] border border-ws-bad bg-ws-surface px-3 py-2 text-[12.5px]"
                  : "m-0 rounded-[10px] border border-ws-warn bg-ws-surface px-3 py-2 text-[12.5px]"
              }
            >
              {issue.id ? `${issue.id}：` : ""}
              {issue.message}
            </p>
          ))}
        </div>
      ) : null}
      <Card title="底模">
        {models == null && !error ? <p className="m-0 text-ws-dim">读取底模…</p> : null}
        <div className="flex flex-col gap-2">
          {(models?.items ?? []).map((item) => {
            const active = item.id === current;
            return (
              <div
                key={item.id}
                className={
                  active
                    ? "rounded-[10px] border border-ws-brand bg-ws-surface px-3 py-2"
                    : "rounded-[10px] border border-ws-border px-3 py-2"
                }
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <strong>{item.label}</strong>
                    <span className="ml-2 text-ws-dim">{item.id}</span>
                    {active ? (
                      <span className="ml-2">
                        <Pill state="on">当前默认</Pill>
                      </span>
                    ) : null}
                  </div>
                  <Button tone="primary" busy={busy === item.id} disabled={active} onClick={() => void useModel(item.id)}>
                    设为默认
                  </Button>
                </div>
                <p className="mt-2 mb-0 flex flex-wrap gap-x-3 gap-y-1 text-[12.5px]">
                  <FileMark name={item.checkpoint} ok={!!item.files?.checkpoint} />
                  <FileMark name={item.clip_name} ok={!!item.files?.clip} />
                  <FileMark name={item.vae} ok={!!item.files?.vae} />
                </p>
                <p className="mt-1 mb-0 text-[12px] text-ws-dim">{samplingText(item)}</p>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
