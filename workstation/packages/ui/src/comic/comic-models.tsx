"use client";
import { useDomainResource } from '../shared/api/use-domain-resource';
import { PageError, PageLoading } from '../shared/ui/page-feedback';
import { modelsClient, type ModelItem } from '../shared/api/models-client';

import { useEffect, useRef, useState } from "react";

import { Button } from "../primitives";

function samplingText(item: ModelItem): string {
  const sampling = item.sampling;
  if (!sampling) return "—";
  return `${sampling.steps ?? "?"} 步 · cfg ${sampling.cfg ?? "?"} · ${sampling.sampler_name ?? "?"}/${sampling.scheduler ?? "?"} · denoise ${sampling.denoise ?? "?"}`;
}

function FileMark({ name, ok }: { name: string; ok: boolean }) {
  return (
    <span className="inline-flex items-center gap-1">
      <code>{name}</code>
      <span className={ok ? 'text-xs text-ws-ok' : 'text-xs text-ws-bad'}>{ok ? '在' : '缺'}</span>
    </span>
  );
}

/** 底模清单。设为默认只改 promptlib 的 version，不编辑模型 JSON 的其他字段。 */
export default function ComicModels({ onCurrent }: { onCurrent?: (id: string) => void }) {
  const resource = useDomainResource(modelsClient.list, 'models');
  const models = resource.data;
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const lock = useRef(false);
  useEffect(() => { if (models) onCurrent?.(models.current ?? ''); }, [models, onCurrent]);

  async function useModel(id: string) {
    if (lock.current) return;
    lock.current = true;
    setBusy(id);
    setError("");
    try {
      await modelsClient.use(id);


    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      lock.current = false;
      setBusy("");
    }
  }

  const current = models?.current ?? "";
  const issues = models?.issues ?? [];

  return (
    <div className="flex flex-col gap-3">
      {error || resource.error ? (
        <PageError task={error ? "无法设置全局默认底模" : "无法读取底模列表"} onRetry={resource.error ? resource.refresh : undefined}>{error || resource.error}</PageError>
      ) : null}
      {issues.length ? (
        <div className="flex flex-col gap-1">
          {issues.map((issue, index) => (
            <p
              key={`${issue.level}-${issue.id}-${index}`}
              className={issue.level === 'error' ? 'm-0 text-sm text-ws-bad' : 'm-0 text-sm text-ws-warn'}
            >
              {issue.id ? `${issue.id}：` : ""}
              {issue.message}
            </p>
          ))}
        </div>
      ) : null}
      <section>
        <h2 className="m-0 mb-3 text-base font-semibold">底模</h2>
        {models == null && !error ? <PageLoading>读取底模…</PageLoading> : null}
        <div className="flex flex-col gap-2">
          {(models?.items ?? []).map((item) => {
            const active = item.id === current;
            return (
              <div
                key={item.id}
                className={
                  active
                    ? "border-b border-ws-border bg-ws-raised px-3 py-3"
                    : "border-b border-ws-border px-3 py-3"
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <strong>{item.label}</strong>
                    <span className="ml-2 text-ws-dim">{item.id}</span>
                    {active ? <span className="ml-2 text-xs text-ws-ok">当前默认</span> : null}
                  </div>
                  <Button tone="primary" busy={busy === item.id} disabled={active || !!busy} onClick={() => void useModel(item.id)}>
                    设为全局默认
                  </Button>
                </div>
                <p className="mt-2 mb-0 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <FileMark name={item.checkpoint} ok={!!item.files?.checkpoint} />
                  <FileMark name={item.clip_name} ok={!!item.files?.clip} />
                  <FileMark name={item.vae} ok={!!item.files?.vae} />
                </p>
                <p className="mt-1 mb-0 text-ws-dim">{samplingText(item)}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
