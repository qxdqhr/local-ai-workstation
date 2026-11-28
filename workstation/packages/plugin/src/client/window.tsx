import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { setApiBase } from "@ws/ui";
import { STYLESHEET } from "../../.build/styles";
import { BUILD_STAMP } from "./panel";
import { WorkstationRoot } from "./workstation-root";

setApiBase("/dsh-local/ws");
document.title = "Local_AI 工作站";

const style = document.createElement("style");
style.setAttribute("data-ws-window", "stylesheet");
style.textContent = STYLESHEET;
document.head.appendChild(style);

const BOUNDS_KEY = "ws.window.bounds";

function saveBounds() {
  try {
    window.localStorage.setItem(
      BOUNDS_KEY,
      JSON.stringify({
        width: window.outerWidth,
        height: window.outerHeight,
        left: window.screenX,
        top: window.screenY,
      }),
    );
  } catch {
    /* 浏览器可能禁用 localStorage */
  }
}

function WindowShell() {
  const [canReturn, setCanReturn] = useState(false);

  useEffect(() => {
    const update = () => setCanReturn(Boolean(window.opener && !window.opener.closed));
    update();
    window.addEventListener("focus", update);
    return () => window.removeEventListener("focus", update);
  }, []);

  useEffect(() => {
    const beat = () => {
      void fetch("/dsh-local/ws/window-heartbeat", { cache: "no-store" }).catch(() => {});
    };
    beat();
    const timer = window.setInterval(beat, 2000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    saveBounds();
    window.addEventListener("resize", saveBounds);
    window.addEventListener("beforeunload", saveBounds);
    return () => {
      window.removeEventListener("resize", saveBounds);
      window.removeEventListener("beforeunload", saveBounds);
    };
  }, []);

  useEffect(() => {
    let current = "";
    let stopped = false;
    const tick = async () => {
      try {
        const response = await fetch("/dsh-local/ws/window-version", { cache: "no-store" });
        if (!response.ok) return;
        const body = (await response.json()) as { version?: string };
        if (!body.version) return;
        if (!current) current = body.version;
        else if (body.version !== current && !stopped) window.location.reload();
      } catch {
        /* host 重启中；下一轮再试 */
      }
    };
    void tick();
    const timer = window.setInterval(() => void tick(), 1500);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, []);

  const returnToDsh = () => {
    if (window.opener && !window.opener.closed) {
      window.opener.focus();
      return;
    }
    setCanReturn(false);
  };

  return (
    <div className="ws-window ws-scope flex h-screen min-h-0 flex-col bg-ws-canvas font-ws-sans text-ws-text">
      <header className="flex h-9 flex-none items-center justify-between gap-3 border-b border-ws-border bg-ws-surface px-3 text-[12px]">
        <span className="flex min-w-0 items-center gap-2">
          <strong className="truncate">Local_AI 工作站</strong>
          <span className="hidden text-[11px] text-ws-dim sm:inline">独立窗口 · 服务仍在 DSH 里运行</span>
        </span>
        <span className="flex flex-none items-center gap-1.5">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-md border border-ws-border px-2 py-1 text-[11.5px] text-ws-dim hover:bg-ws-raised hover:text-ws-text"
          >
            刷新
          </button>
          {canReturn ? (
            <button
              type="button"
              onClick={returnToDsh}
              className="rounded-md border border-ws-brand px-2 py-1 text-[11.5px] text-ws-brand hover:bg-ws-raised"
            >
              返回 DSH
            </button>
          ) : null}
        </span>
      </header>
      <main className="min-h-0 flex-1 overflow-hidden">
        <WorkstationRoot buildStamp={BUILD_STAMP} standalone />
      </main>
    </div>
  );
}

createRoot(document.getElementById("ws-window-root")!).render(<WindowShell />);
