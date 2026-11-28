"use client";
import { Link } from "../shell";

import { useState } from "react";
import { modelFilesClient, type CatalogItem } from '../shared/api/model-files-client';
import { modelsClient } from '../shared/api/models-client';
import { useDomainResource } from '../shared/api/use-domain-resource';
import { PageError, PageLoading, PageEmpty } from '../shared/ui/page-feedback';
import { Progress } from '../shared/ui/page-frame';
import { Button } from "../primitives";

function bytesText(value: number): string {
  if (!value) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let size = value;
  let index = 0;
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024;
    index++;
  }
  return `${size.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function statusClass(tone: "on" | "off" | undefined): string {
  return tone === "on" ? "text-xs text-ws-ok" : tone === "off" ? "text-xs text-ws-bad" : "text-xs text-ws-warn";
}

function stateText(item: CatalogItem): { label: string; tone: "on" | "off" | undefined } {
  if (item.download?.state === "running") return { label: "下载中", tone: undefined };
  if (item.download?.state === "queued") return { label: "排队中", tone: undefined };
  if (item.download?.state === "error") return { label: "下载失败", tone: "off" };
  if (item.status === "installed") return { label: "已安装", tone: "on" };
  if (item.status === "partial") return { label: "不完整", tone: "off" };
  return { label: "未安装", tone: "off" };
}

export default function ComicVae() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const catalogResource = useDomainResource(modelFilesClient.list, 'models');
  const modelsResource = useDomainResource(modelsClient.list, 'models');
  const vaes = catalogResource.data ? catalogResource.data.filter((item) => item.kind === "vae") : null;
  const bases = modelsResource.data?.items ?? [];
  const current = modelsResource.data?.current ?? "";
  const installed = (vaes ?? []).filter((item) => item.status === "installed").length;

  async function action(item: CatalogItem, method: "POST" | "DELETE" | "verify") {
    setBusy(item.id);
    setError("");
    try {
      await modelFilesClient.action(item.id, method);
      catalogResource.refresh();
      modelsResource.refresh();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy("");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section>
        <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="m-0 text-base font-semibold">VAE</h2>
          <div className="flex items-center gap-2 text-xs text-ws-dim">
            {vaes ? <span>{installed}/{vaes.length} 已安装</span> : null}
            <Button onClick={() => catalogResource.refresh()}>刷新</Button>
          </div>
        </header>
        {error || catalogResource.error ? <PageError>{error || catalogResource.error}</PageError> : null}
        {vaes == null ? <PageLoading>读取 VAE 目录…</PageLoading> : null}
        {vaes && !vaes.length ? <PageEmpty action={<Link href="/settings">检查工作站路径</Link>}>catalog 里还没有 VAE 条目，请核对资源配置。</PageEmpty> : null}
        <div className="divide-y divide-ws-border border-y border-ws-border">
          {(vaes ?? []).map((item) => {
            const state = stateText(item);
            const running = item.download?.state === "running" || item.download?.state === "queued";
            return (
              <article key={item.id} className="flex min-w-0 flex-col gap-2 py-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <strong className="block text-sm">{item.label}</strong>
                    <code className="mt-0.5 block truncate text-xs text-ws-dim" title={item.target}>
                      {item.target}
                    </code>
                  </div>
                  <span className={statusClass(state.tone)}>{state.label}</span>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ws-dim">
                  <span>{bytesText(item.bytes)}</span>
                  {item.license ? <span>{item.license}</span> : null}
                  {item.required ? <span>必需</span> : <span>可选</span>}
                </div>
                {running || item.status === "partial" ? (
                  <div className="flex flex-col gap-1">
                    <Progress label="VAE 下载进度" done={item.download?.bytes ?? 0} total={item.download?.total ?? 0} />
                    <span className="text-xs text-ws-dim">
                      {bytesText(item.download?.bytes ?? item.actualBytes)} / {bytesText(item.download?.total ?? item.bytes)}
                    </span>
                  </div>
                ) : null}
                {item.download?.error ? <p className="m-0 text-sm text-ws-bad">{item.download.error}</p> : null}
                {item.note ? <p className="m-0 text-sm text-ws-dim">{item.note}</p> : null}
                <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                  {running ? (
                    <Button onClick={() => void action(item, "DELETE")} busy={busy === item.id}>
                      取消
                    </Button>
                  ) : item.status === "installed" ? null : (
                    <Button
                      tone="primary"
                      disabled={!item.urls.length}
                      onClick={() => void action(item, "POST")}
                      busy={busy === item.id}
                      title={item.urls.length ? "下载并校验 SHA256" : "没有直链，请按 source 手动下载"}
                    >
                      下载
                    </Button>
                  )}
                  <Button disabled={item.status !== "installed"} onClick={() => void action(item, "verify")} busy={busy === item.id}>
                    校验
                  </Button>
                  {item.source ? (
                    <a href={item.source} target="_blank" rel="noreferrer" className="text-ws-brand hover:underline">
                      来源
                    </a>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="border-t border-ws-border pt-6">
        <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="m-0 text-base font-semibold">底模绑定</h2>
          <Button onClick={() => modelsResource.refresh()}>刷新</Button>
        </header>
        {modelsResource.error ? <PageError>{modelsResource.error}</PageError> : null}
        {modelsResource.data == null ? <PageLoading>读取底模清单…</PageLoading> : null}
        {modelsResource.data && !bases.length ? <PageEmpty action={<Link href="/settings">检查工作站路径</Link>}>还没有底模清单，请核对资源配置。</PageEmpty> : null}
        {bases.length ? (
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="text-xs text-ws-dim">
                <th className="py-1 pr-3 font-normal">底模</th>
                <th className="py-1 pr-3 font-normal">VAE 文件</th>
                <th className="py-1 font-normal">状态</th>
              </tr>
            </thead>
            <tbody>
              {bases.map((item) => (
                <tr key={item.id} className="border-t border-ws-border">
                  <td className="py-1.5 pr-3">
                    {item.label} <code className="text-xs text-ws-dim">{item.id}</code>
                    {item.id === current ? <span className="ml-2 text-xs text-ws-ok">当前默认</span> : null}
                  </td>
                  <td className="py-1.5 pr-3"><code className="text-xs">{item.vae}</code></td>
                  <td className="py-1.5">
                    <span className={item.files?.vae ? 'text-xs text-ws-ok' : 'text-xs text-ws-bad'}>{item.files?.vae ? "在" : "缺"}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </section>
    </div>
  );
}