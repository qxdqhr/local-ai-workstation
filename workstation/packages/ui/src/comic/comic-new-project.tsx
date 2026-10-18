"use client";

import { api } from '../api';
import { useShell } from '../shell';
import { useEffect, useState } from "react";

interface Option {
  characters: string[];
  styles: string[];
  negatives: string[];
}

/**
 * 新建项目。
 *
 * 放在项目列表路由上：新建是「列表级」操作，之前塞在工作台左栏里
 * 会同时承担导航和表单两个角色，是那次样式混乱的直接原因。
 */
export default function NewComicProject() {
  const { navigate } = useShell();
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<Option | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [character, setCharacter] = useState("");
  const [style, setStyle] = useState("");
  const [negative, setNegative] = useState("");
  const [panels, setPanels] = useState(8);
  const [seed, setSeed] = useState("20260214");

  useEffect(() => {
    if (!open || options) return;
    void (async () => {
      try {
        const res = await fetch(api("/comic"), { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "读不到角色/画风列表");
        const o = data.options as Option;
        setOptions(o);
        setCharacter(o.characters[0] ?? "");
        setStyle(o.styles[0] ?? "");
        setNegative(o.negatives.includes("panel") ? "panel" : (o.negatives[0] ?? ""));
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    })();
  }, [open, options]);

  async function create() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(api("/comic"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          name,
          title,
          characterTag: character,
          styleTag: style,
          negativeTag: negative,
          panelCount: panels,
          seed,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "新建失败");
      // 建好直接进新项目的工作台
      navigate(`/comic/${encodeURIComponent(data.project.name)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button className="primary" onClick={() => setOpen(true)}>
        ＋ 新建漫画项目
      </button>
    );
  }

  return (
    <div className="card create-form create-form-inline">
      <header>
        <strong>新建漫画项目</strong>
        <button onClick={() => setOpen(false)}>收起</button>
      </header>
      {error ? <p className="error">{error}</p> : null}
      <div className="two">
        <label>
          项目名（= 目录名，建好不能改）
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="my_comic" />
        </label>
        <label>
          标题
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="留空就用项目名" />
        </label>
      </div>
      {options ? (
        <>
          <div className="two">
            <label>
              角色
              <select value={character} onChange={(e) => setCharacter(e.target.value)}>
                {options.characters.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              画风
              <select value={style} onChange={(e) => setStyle(e.target.value)}>
                {options.styles.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="two">
            <label>
              负向
              <select value={negative} onChange={(e) => setNegative(e.target.value)}>
                {options.negatives.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              总格数（两格一页）
              <input
                type="number"
                min={1}
                max={64}
                value={panels}
                onChange={(e) => setPanels(Number(e.target.value))}
              />
            </label>
          </div>
        </>
      ) : (
        <p className="muted">正在读取角色/画风列表…</p>
      )}
      <label>
        种子（全篇统一）
        <input value={seed} onChange={(e) => setSeed(e.target.value)} />
      </label>
      <p className="muted">
        建好后每格是空的，写了画面描述才能出图（校验会把空格挡下来，避免拿占位文字白烧 GPU）。
      </p>
      <div className="row">
        <button className="primary" disabled={busy || !name.trim() || !options} onClick={() => void create()}>
          {busy ? "建立中…" : "建立并进入"}
        </button>
      </div>
    </div>
  );
}
