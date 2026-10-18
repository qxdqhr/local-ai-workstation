"use client";

import { useEffect, useState } from "react";
import { api } from "../api";
import { Card, Pill } from "../primitives";
import { Link } from "../shell";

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
  speakers: number;
  refMissing: number;
}

interface LiveStats {
  projects: number;
  exported: number;
}

interface ServiceStats {
  listening: number;
  total: number;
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
  if (state.status === "error") return "读取失败";
  return text;
}

/**
 * 面板概览。五张卡各自拉接口，一张失败不影响其余。
 * 不用 legacy 类，也不套 `.ws-app`。
 */
export default function HubIndex() {
  const [comic, setComic] = useState<Load<ComicStats>>({ status: "loading" });
  const [script, setScript] = useState<Load<ScriptStats>>({ status: "loading" });
  const [dub, setDub] = useState<Load<DubStats>>({ status: "loading" });
  const [live, setLive] = useState<Load<LiveStats>>({ status: "loading" });
  const [services, setServices] = useState<Load<ServiceStats>>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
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
        return {
          speakers: Number(summary.speakerCount ?? 0),
          refMissing: Array.isArray(summary.refMissing) ? summary.refMissing.length : 0,
        };
      }),
      load("/live2d", (body) => {
        const projects = Array.isArray(body.projects) ? body.projects : [];
        return {
          projects: projects.length,
          exported: projects.filter((item) => Boolean((item as { exported?: boolean }).exported)).length,
        };
      }),
      load("/services", (body) => {
        const list = Array.isArray(body.services) ? body.services : [];
        return {
          total: list.length,
          listening: list.filter((item) => Boolean((item as { listening?: boolean }).listening)).length,
        };
      }),
    ]).then(([comicState, scriptState, dubState, liveState, serviceState]) => {
      if (cancelled) return;
      setComic(comicState);
      setScript(scriptState);
      setDub(dubState);
      setLive(liveState);
      setServices(serviceState);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const listening = services.status === "ok" ? services.data.listening : 0;

  return (
    <div className="h-full overflow-auto bg-ws-bg px-7 pt-5 pb-10 font-ws-sans text-ws-text">
      <h1 className="m-0 text-[22px] font-semibold">概览</h1>
      <p className="mt-2 mb-5 text-[13px] text-ws-dim">本机这几块工具现在的数量。点进一张卡继续做。</p>
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
        <Link href="/comic" className="block text-ws-text no-underline">
          <Card title="漫画" actions={<Pill>出图</Pill>}>
            <p className="m-0 text-[12.5px] text-ws-dim">
              {statLine(
                comic,
                comic.status === "ok"
                  ? `${comic.data.projects} 个项目 · 已出图 ${comic.data.generated} 格 · 成品 ${comic.data.pages} 页`
                  : "",
              )}
            </p>
          </Card>
        </Link>
        <Link href="/script" className="block text-ws-text no-underline">
          <Card title="脚本" actions={<Pill>写稿</Pill>}>
            <p className="m-0 text-[12.5px] text-ws-dim">
              {statLine(
                script,
                script.status === "ok" ? `${script.data.scripts} 份稿 · 已交接 ${script.data.handedOff}` : "",
              )}
            </p>
          </Card>
        </Link>
        <Link href="/dub" className="block text-ws-text no-underline">
          <Card title="有声" actions={<Pill>配音</Pill>}>
            <p className="m-0 text-[12.5px] text-ws-dim">
              {statLine(
                dub,
                dub.status === "ok"
                  ? `${dub.data.speakers} 个说话人 · 缺参考音 ${dub.data.refMissing}`
                  : "",
              )}
            </p>
          </Card>
        </Link>
        <Link href="/live2d" className="block text-ws-text no-underline">
          <Card title="Live2D" actions={<Pill>模型</Pill>}>
            <p className="m-0 text-[12.5px] text-ws-dim">
              {statLine(
                live,
                live.status === "ok" ? `${live.data.projects} 个项目 · 已导出 ${live.data.exported}` : "",
              )}
            </p>
          </Card>
        </Link>
        <Link href="/services" className="block text-ws-text no-underline">
          <Card
            title="服务"
            actions={<Pill state={listening > 0 ? "on" : "off"}>{listening > 0 ? `${listening} 个在听` : "服务"}</Pill>}
          >
            <p className="m-0 text-[12.5px] text-ws-dim">
              {statLine(services, services.status === "ok" ? `${services.data.listening} 个在听` : "")}
            </p>
          </Card>
        </Link>
      </div>
    </div>
  );
}
