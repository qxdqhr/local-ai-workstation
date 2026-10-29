"use client";
import { Link } from "../shell";

import { useEffect, useState } from "react";
import { modelFilesClient, type CatalogItem } from '../shared/api/model-files-client';
import { useDomainResource } from '../shared/api/use-domain-resource';
import { PageError, PageLoading, PageEmpty } from '../shared/ui/page-feedback';
import { Progress } from '../shared/ui/page-frame';
import { Button, Card, Pill } from "../primitives";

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

function stateText(item: CatalogItem): { label: string; tone: "on" | "off" | undefined } {
  if (item.download?.state === "running") return { label: "下载中", tone: undefined };
  if (item.download?.state === "queued") return { label: "排队中", tone: undefined };
  if (item.download?.state === "error") return { label: "下载失败", tone: "off" };
  if (item.status === "installed") return { label: "已安装", tone: "on" };
  if (item.status === "partial") return { label: "不完整", tone: "off" };
  return { label: "未安装", tone: "off" };
}

const KIND_HINT: Record<string, string> = {
  checkpoint: "底模：整幅出图的主权重，决定画风底盘",
  clip: "文本/视觉编码器：把你的提示词翻译成模型能懂的条件",
  vae: "解码器：把潜空间还原成像素，影响色彩和细节",
  lora: "微调：在底模上叠加风格或角色",
  upscaler: "放大模型：出图后再放大细节",
  controlnet: "控制网：用线稿/深度等约束构图",
};

function kindHint(kind: string): string {
  return KIND_HINT[kind] ?? "";
}

export default function ModelFiles() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [polling, setPolling] = useState(false);
  const resource = useDomainResource(modelFilesClient.list, 'models', undefined, polling ? 1000 : 0);
  /*
   * VAE 与 LoRA 各自有独立的页（「VAE」/「LoRA」）。
   * 这里只留「出图时要按文件名找到的其余权重」：底模、文本编码器、运镜深度。
   * 不然同一件东西在两页各有一个下载按钮，谁装没装看得人眼花。
   */
  const items = resource.data ? resource.data.filter((item) => item.kind !== "lora" && item.kind !== "vae") : null;
  const running = !!resource.data?.some(item => item.download?.state === 'running' || item.download?.state === 'queued');
  useEffect(() => setPolling(running), [running]);
  const load = () => resource.refresh();

  async function action(item: CatalogItem, method: "POST" | "DELETE" | "verify") {
    setBusy(item.id);
    setError("");
    try {
      await modelFilesClient.action(item.id, method);
      await load();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy("");
    }
  }

  return (
    <Card
      title="权重文件"
      actions={
        <span className="flex items-center gap-2 normal-case tracking-normal">
          {items ? `${items.filter((item) => item.status === "installed").length}/${items.length} 已安装` : null}
          <Button onClick={() => void load()} busy={busy === "__reload"}>
            刷新
          </Button>
        </span>
      }
    >
      {error || resource.error ? <PageError>{error || resource.error}</PageError> : null}
      {items == null ? <PageLoading>读取模型目录…</PageLoading> : null}
      {items && !items.length ? <PageEmpty action={<Link href="/settings">检查工作站路径</Link>}>还没有模型目录。请核对根目录与模型目录配置。</PageEmpty> : null}
      <p className="m-0 leading-relaxed text-ws-dim">
        这里只留出图要按文件名找到的其余权重：底模、文本编码器、运镜深度。LoRA 在「LoRA」页登记与下载，VAE 在「VAE」页管理。已安装的条目只提供校验，不再给下载按钮。
      </p>
      <div className="grid gap-3 grid-cols-1 xl:grid-cols-2">
        {(items ?? []).map((item) => {
          const state = stateText(item);
          const running = item.download?.state === "running" || item.download?.state === "queued";
          return (
            <article key={item.id} className="flex min-w-0 flex-col gap-2 rounded-[10px] border border-ws-border bg-ws-surface p-3 shadow-ws-soft">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <strong className="block text-[12.5px]">{item.label}</strong>
                  <code className="mt-0.5 block truncate text-ws-dim" title={item.target}>
                    {item.target}
                  </code>
                </div>
                <Pill state={state.tone}>{state.label}</Pill>
              </div>

              <div className="flex flex-wrap gap-y-1 text-ws-dim">
                <span title={kindHint(item.kind)}>{item.kind}</span>
                {kindHint(item.kind) ? <span className="text-ws-dim">{kindHint(item.kind)}</span> : null}
                <span>{bytesText(item.bytes)}</span>
                {item.license ? <span>{item.license}</span> : null}
                {item.required ? <span>必需</span> : <span>可选</span>}
              </div>

              {running || item.status === "partial" ? (
                <div className="flex flex-col gap-1">
                  <Progress label="模型下载进度" done={item.download?.bytes ?? 0} total={item.download?.total ?? 0} />
                  <span className="text-ws-dim">
                    {bytesText(item.download?.bytes ?? item.actualBytes)} / {bytesText(item.download?.total ?? item.bytes)}
                  </span>
                </div>
              ) : null}

              {item.download?.error ? <p className="m-0 text-ws-bad">{item.download.error}</p> : null}
              {item.note ? <p className="m-0 leading-relaxed text-ws-dim">{item.note}</p> : null}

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
                  <a
                    href={item.source}
                    target="_blank"
                    rel="noreferrer"
                    className="text-ws-brand hover:underline"
                  >
                    来源
                  </a>
                ) : null}
                {!item.urls.length ? <span className="text-ws-dim">需手动下载</span> : null}
              </div>
            </article>
          );
        })}
      </div>
    </Card>
  );
}
