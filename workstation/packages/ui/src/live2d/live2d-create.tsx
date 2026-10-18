"use client";

import { api } from "../api";
import { useShell } from "../shell";
import { useEffect, useState } from "react";

interface PresetOption {
  id: string;
  label: string;
  available: boolean;
  note: string;
}

export default function Live2dCreate() {
  const { navigate } = useShell();
  const [open, setOpen] = useState(false);
  const [presets, setPresets] = useState<PresetOption[]>([]);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("1girl, solo, red hair, blue eyes");
  const [seed, setSeed] = useState("20261014");
  const [preset, setPreset] = useState("chibi");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || presets.length) return;
    void (async () => {
      try {
        const res = await fetch(api("/live2d"), { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "读不到预设");
        setPresets(data.presets as PresetOption[]);
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err));
      }
    })();
  }, [open, presets.length]);

  async function create() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(api("/live2d"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", name, title, prompt, preset, seed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "新建失败");
      const project = data.project.name as string;
      if (file) {
        const form = new FormData();
        form.set("file", file);
        const uploaded = await fetch(api(`/live2d/${encodeURIComponent(project)}/reference`), {
          method: "POST",
          body: form,
        });
        const uploadedData = await uploaded.json();
        if (!uploaded.ok) throw new Error(uploadedData.error ?? "参考图没传上");
      }
      navigate(`/live2d/${encodeURIComponent(project)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button className="primary" onClick={() => setOpen(true)}>
        ＋ 新建 Live2D 项目
      </button>
    );
  }

  return (
    <div className="card create-form create-form-inline">
      <header>
        <strong>新建 Live2D 项目</strong>
        <button onClick={() => setOpen(false)}>收起</button>
      </header>
      {error ? <p className="error">{error}</p> : null}
      <div className="two">
        <label>
          项目名
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="chibi_01" />
        </label>
        <label>
          标题
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="留空就用项目名" />
        </label>
      </div>
      <label>
        角色提示词
        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3} />
      </label>
      <div className="two">
        <label>
          预设
          <select value={preset} onChange={(e) => setPreset(e.target.value)}>
            {presets.map((item) => (
              <option key={item.id} value={item.id} disabled={!item.available}>
                {item.label}
                {item.available ? "" : "（下一期）"}
              </option>
            ))}
          </select>
        </label>
        <label>
          种子
          <input value={seed} onChange={(e) => setSeed(e.target.value)} inputMode="numeric" />
        </label>
      </div>
      <p className="muted">{presets.find((item) => item.id === preset)?.note}</p>
      <label>
        可选参考图 PNG。不传就按提示词生成。
        <input
          type="file"
          accept="image/png"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </label>
      <button className="primary" disabled={busy} onClick={() => void create()}>
        {busy ? "正在建立…" : "建立项目"}
      </button>
    </div>
  );
}
