"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { Link } from "../shell";
import { Button, Pill } from "../primitives";
import { ArtifactNode, ProductRootNode, RouteStep, ServiceAccessory, ServiceNode } from "./flow";
import { RuntimeNotice } from "./runtime-notice";
import type { WorkstationRuntime } from "./runtime";

type Load<T> = { status: "loading" } | { status: "error" } | { status: "ok"; data: T };

interface ComicStats {
  projects: number;
  generated: number;
  pages: number;
}

interface ScriptStats {
  scripts: number;
  handedOff: number;
}

interface DubStats {
  projects: number;
  speakers: number;
  refMissing: number;
}

async function load<T>(path: string, pick: (body: Record<string, unknown>) => T): Promise<Load<T>> {
  try {
    const response = await fetch(api(path), { cache: "no-store" });
    const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (!response.ok || !body) return { status: "error" };
    return { status: "ok", data: pick(body) };
  } catch {
    return { status: "error" };
  }
}

function statLine(state: Load<unknown>, text: string) {
  if (state.status === "loading") return "读取中…";
  if (state.status === "error") return "读取失败，请点上方「重新探测」；仍失败时检查服务连接";
  return text;
}

/**
 * 概览 = 一块纵向多路线板。
 *
 * 最顶端是统一根节点「主题提示词」，下面每个产物一条独立的纵向路线；路线内只有
 * 线性箭头，没有嵌套分支。单次生成不在概览里展开，只留一条路线指向独立页签。
 */
export default function HubIndex({
  runtime,
  buildStamp = "",
  buildId = "",
}: {
  runtime: WorkstationRuntime;
  buildStamp?: string;
  buildId?: string;
}) {
  const [comic, setComic] = useState<Load<ComicStats>>({ status: "loading" });
  const [script, setScript] = useState<Load<ScriptStats>>({ status: "loading" });
  const [dub, setDub] = useState<Load<DubStats>>({ status: "loading" });
    const [statsBusy, setStatsBusy] = useState(true);

  const loadStats = useCallback(async () => {
    setStatsBusy(true);
    const [comicState, scriptState, dubState] = await Promise.all([
      load("/comic", (body) => {
        const projects = Array.isArray(body.projects) ? body.projects : [];
        return {
          projects: projects.length,
          generated: projects.reduce((sum, item) => sum + Number((item as { generated?: number }).generated ?? 0), 0),
          pages: projects.reduce((sum, item) => sum + Number((item as { composed?: number }).composed ?? 0), 0),
        };
      }),
      load("/script", (body) => {
        const scripts = Array.isArray(body.scripts) ? body.scripts : [];
        return {
          scripts: scripts.length,
          handedOff: scripts.filter((item) => Boolean((item as { handedOff?: boolean }).handedOff)).length,
        };
      }),
      load("/dub", (body) => {
        const summary = (body.summary ?? {}) as { speakerCount?: number; refMissing?: unknown[] };
        const projects = Array.isArray(body.projects) ? body.projects : [];
        return {
          projects: projects.length,
          speakers: Number(summary.speakerCount ?? 0),
          refMissing: Array.isArray(summary.refMissing) ? summary.refMissing.length : 0,
        };
      }),
    ]);
    setComic(comicState);
    setScript(scriptState);
    setDub(dubState);
    setStatsBusy(false);
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const reload = useCallback(() => {
    void loadStats();
    void runtime.load();
  }, [loadStats, runtime.load]);

  const byId = (id: string) => runtime.services?.find((item) => item.id === id);
  const busy = statsBusy || runtime.busy;
  const total = runtime.services?.length ?? 0;
  const servicePill =
    runtime.services == null
      ? "读取服务…"
      : runtime.running > 0
        ? `${runtime.running}/${total} 个服务在听`
        : "全部服务停止";

  const comfy = (role: string) => (
    <ServiceNode
      service={byId("comfyui")}
      fallbackLabel="ComfyUI"
      role={role}
      icon="comic"
      pending={runtime.pending}
      onAct={(id, action) => void runtime.act(id, action)}
    />
  );

  return (
    <div
      className="h-full overflow-auto bg-ws-canvas px-7 pt-5 pb-10 font-ws-sans text-ws-text"
      data-ws-build={buildId}
    >
      <header className="mb-5 flex flex-wrap items-start justify-between gap-y-3">
        <div className="min-w-0">
          <h1 className="m-0 text-[22px] font-semibold">概览</h1>
          <p className="mt-2 mb-0 max-w-[68ch] leading-relaxed text-ws-dim">
            选择制作入口开始，或继续配音与动画。技术路线和服务开关在下方。
          </p>
        </div>
        <div className="flex flex-none items-center gap-2">
          <Pill state={runtime.running > 0 ? "on" : "off"}>{servicePill}</Pill>
          <Button onClick={reload} busy={busy}>
            {busy ? "读取中…" : "重新探测"}
          </Button>
        </div>
      </header>

      <nav aria-label="开始制作" className="mb-5 grid gap-3 rounded-lg border border-ws-border bg-ws-surface p-4">
        <div className="flex flex-wrap items-center gap-4"><strong>开始制作</strong>
          <Link href="/script">脚本构建</Link><Link href="/comic">漫画构建</Link>
          <Link href="/jobs">单次生成</Link><Link href="/cloud">云端生成 · 独立首帧视频</Link>
        </div>
        <div className="flex flex-wrap items-center gap-4"><strong>继续制作 / 资源与环境</strong>
          <Link href="/dub">有声漫画</Link><Link href="/animate">动画生成</Link>
          <Link href="/models">模型管理</Link><Link href="/settings">工作站设置</Link>
        </div>
      </nav>
      <h2 className="mb-3 text-[16px] font-semibold">技术路线与服务</h2>
      <RuntimeNotice runtime={runtime} />

      <div className="min-w-0">
        <div className="grid grid-cols-1 items-start gap-[22px] min-[800px]:grid-cols-2 min-[1241px]:grid-cols-3 min-[1700px]:grid-cols-5">
          <section className="grid min-w-0 gap-1.5" aria-label="有声漫画路线">
            <ProductRootNode
              icon="dub"
              title="有声漫画"
              detail={statLine(
                dub,
                dub.status === "ok"
                  ? `${dub.data.projects} 部可配音 · ${dub.data.speakers} 个说话人 · 缺参考音 ${dub.data.refMissing}`
                  : "",
              )}
              href="/dub"
              cta="打开有声"
            />
            <div className="relative min-w-0">
              <RouteStep>
                <ArtifactNode
                  icon="script"
                  title="脚本"
                  detail={statLine(script, script.status === "ok" ? `${script.data.scripts} 份稿 · 已交接 ${script.data.handedOff}` : "")}
                  href="/script"
                  cta="打开脚本"
                />
              </RouteStep>
              <RouteStep>{comfy("逐格出图 · 拼页")}</RouteStep>
              <RouteStep>
                <ArtifactNode
                  icon="comic"
                  title="漫画"
                  detail={statLine(
                    comic,
                    comic.status === "ok" ? `${comic.data.projects} 个项目 · ${comic.data.generated} 格 / ${comic.data.pages} 页` : "",
                  )}
                  href="/comic"
                  cta="打开漫画"
                />
              </RouteStep>
              <RouteStep>
                <ServiceNode
                  service={byId("gptsovits")}
                  fallbackLabel="GPT-SoVITS"
                  role="逐句合成 · 导出时起 9880"
                  icon="audio"
                  pending={runtime.pending}
                  onAct={(id, action) => void runtime.act(id, action)}
                />
              </RouteStep>
            </div>
          </section>

          <section className="grid min-w-0 gap-1.5" aria-label="念稿 wav 路线">
            <ProductRootNode
              icon="audio"
              title="念稿 wav"
              detail="IndexTTS · 独立念稿产物，不参与有声漫画成片"
            />
            <div className="relative min-w-0">
              <RouteStep>
                <ArtifactNode icon="script" title="文稿" detail="手填或粘贴" />
              </RouteStep>
              <RouteStep>
                <ServiceNode
                  service={byId("indextts-worker")}
                  fallbackLabel="IndexTTS 念稿"
                  role="念稿 wav"
                  icon="audio"
                  pending={runtime.pending}
                  onAct={(id, action) => void runtime.act(id, action)}
                  accessory={
                    <ServiceAccessory
                      service={byId("indextts")}
                      label="手动页面"
                      pending={runtime.pending}
                      onAct={(id, action) => void runtime.act(id, action)}
                    />
                  }
                />
              </RouteStep>
            </div>
          </section>

          <section className="grid min-w-0 gap-1.5" aria-label="翻唱路线">
            <ProductRootNode icon="audio" title="翻唱" detail="人声 + 伴奏，素材可独立开始" />
            <div className="relative min-w-0">
              <RouteStep>
                <ArtifactNode icon="source" title="原曲" detail="音频素材" />
              </RouteStep>
              <RouteStep>
                <ServiceNode
                  service={byId("uvr")}
                  fallbackLabel="UVR5"
                  role="人声 / 伴奏分离"
                  icon="source"
                  pending={runtime.pending}
                  onAct={(id, action) => void runtime.act(id, action)}
                />
              </RouteStep>
              <RouteStep>
                <ServiceNode
                  service={byId("rvc")}
                  fallbackLabel="RVC"
                  role="换声"
                  icon="audio"
                  pending={runtime.pending}
                  onAct={(id, action) => void runtime.act(id, action)}
                />
              </RouteStep>
            </div>
          </section>

          <section className="grid min-w-0 gap-1.5" aria-label="单次生成路线">
            <ProductRootNode
              icon="jobs"
              title="单次生成"
              detail="最近作业 / 发起文生图、念稿"
              href="/jobs"
              cta="打开单次生成"
            />
          </section>

          <section className="grid min-w-0 gap-1.5" aria-label="有声插帧动画路线">
            <ProductRootNode
              icon="dub"
              title="有声插帧动画"
              detail="2.5D 运镜已接入 · 配音 / RIFE 待接"
              href="/animate"
              cta="打开动画"
            />
            <div className="relative min-w-0">
              <RouteStep>
                <ArtifactNode icon="script" title="提示词" detail="主题 / 分镜描述" href="/script" cta="打开脚本" />
              </RouteStep>
              <RouteStep>{comfy("分格出图")}</RouteStep>
              <RouteStep>
                <ArtifactNode
                  icon="comic"
                  title="分格图"
                  detail="896×1152 · 逐格"
                  href="/comic"
                  cta="打开漫画"
                />
              </RouteStep>
              <RouteStep>
                <ArtifactNode
                  icon="dub"
                  title="2.5D 运镜"
                  detail="Depth-Anything-V2 · CPU"
                  href="/animate"
                  cta="打开动画"
                />
              </RouteStep>
              <RouteStep>
                <ArtifactNode icon="dub" title="无声片段" detail="mp4 · 每格 2–3 秒" />
              </RouteStep>
              <RouteStep>
                <ServiceNode
                  service={byId("gptsovits")}
                  fallbackLabel="GPT-SoVITS"
                  role="配音 · 待接入成片"
                  icon="audio"
                  pending={runtime.pending}
                  onAct={(id, action) => void runtime.act(id, action)}
                />
              </RouteStep>
              <RouteStep>
                <ArtifactNode icon="dub" title="RIFE 插帧" detail="计划中 · 48/60fps" />
              </RouteStep>
            </div>
          </section>
        </div>

        <p className="mt-3.5 max-w-[72ch] leading-normal text-ws-dim">
          每条路线以产物标题为根，路线内只表达制作步骤，不再共享根节点。2.5D 运镜原型已跑通；配音与 RIFE 仍是待接步骤。
        </p>
      </div>
      <footer className="mt-5 flex flex-wrap items-baseline justify-between gap-y-1 border border-ws-border pt-3 text-ws-dim">
        <span className="min-w-0 truncate">
          引擎根目录 <code className="font-ws-mono">{runtime.root ?? "—"}</code>
        </span>
        {buildStamp ? <span className="font-ws-mono">{buildStamp}</span> : null}
      </footer>
    </div>
  );
}
