"use client";

import { api } from "../api";
import { useShell } from "../shell";
import { useState } from "react";

export default function ScriptCreate() {
  const { navigate, refresh } = useShell();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(api("/script"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", name }),
      });
      const data = (await res.json()) as { error?: string; name?: string };
      if (!res.ok) throw new Error(data.error ?? "开题失败");
      navigate(`/script/${encodeURIComponent(data.name ?? name)}`);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  return (
    <div className="card create-form create-form-inline">
      <header>
        <strong>开题</strong>
      </header>
      <p className="muted">项目名就是目录名，建好不能改。已有稿会直接打开。已有漫画、但没有这份稿的名字不能用。</p>
      {error ? <p className="error">{error}</p> : null}
      <div className="row">
        <label>
          项目名
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="my_comic" />
        </label>
        <button className="primary" type="button" disabled={busy || !name.trim()} onClick={() => void create()}>
          {busy ? "正在建立…" : "建立脚本"}
        </button>
      </div>
    </div>
  );
}
