import { useSectionActive } from '../app/section-active';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
export default function ComfyGuard() {
  const active = useSectionActive();
  const [down, setDown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const check = useCallback(async () => {
    try {
      const response = await fetch(api("/services"), { cache: "no-store" });
      const body = (await response.json()) as { services?: { id?: string; listening?: boolean }[] };
      const comfy = (body.services ?? []).find((item) => item.id === "comfyui");
      setDown(!comfy?.listening);
    } catch {
      /* 读不到就当没在跑，不打扰 */
    }
  }, []);

  useEffect(() => {
    void check();
    const timer = window.setInterval(() => void check(), 15000);
    return () => window.clearInterval(timer);
  }, [active, check]);

  async function start() {
    setBusy(true);
    setNote("");
    try {
      await fetch(api("/services"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: "comfyui", action: "start" }),
      });
      setNote("正在启动，通常 20–60 秒；就绪后这条提示会自己消失");
      window.setTimeout(() => void check(), 5000);
      window.setTimeout(() => void check(), 20000);
    } catch (problem) {
      setNote(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setBusy(false);
    }
  }

  if (!down) return null;
  return (
    <div
      className="flex flex-wrap items-center gap-2 rounded-[10px] border px-3 py-2 text-[12px]"
      style={{ borderColor: "var(--warn, #b8860b)", background: "color-mix(in srgb, var(--warn, #b8860b) 10%, transparent)" }}
      role="status"
    >
      <span>ComfyUI 没在运行，出图会失败。</span>
      <button type="button" disabled={busy} onClick={() => void start()}>
        {busy ? "启动中…" : "启动 ComfyUI"}
      </button>
      {note ? <span className="text-ws-dim">{note}</span> : null}
    </div>
  );
}

