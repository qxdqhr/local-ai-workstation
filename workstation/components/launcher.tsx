"use client";


import { api } from '@ws/ui';
import { Fragment, useEffect, useState } from "react";

interface Item {
  id: string;
  name: string;
  script: string;
  port: number;
  url: string;
  running: boolean;
  starting?: boolean;
  error?: string | null;
}

/**
 * 本地服务的启动 / 探活 / 停止面板。
 *
 * 原来挂在根路由，现在作为独立组件被 /status 使用；
 * 行为与样式完全没动，只是不再占着根路由。
 */
export default function Launcher() {
  const [items, setItems] = useState<Item[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [starting, setStarting] = useState<Record<string, boolean>>({});
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch(api("/launcher"), { cache: "no-store" });
    const data = await res.json();
    const next = (data.items ?? []) as Item[];
    setItems(next);
    setStarting((prev) => {
      const kept: Record<string, boolean> = {};
      for (const item of next) {
        if (prev[item.id] && !item.running && !item.error && !item.starting) kept[item.id] = true;
      }
      return kept;
    });
  }

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 2000);
    return () => clearInterval(timer);
  }, []);

  function portOf(item: Item) {
    const raw = drafts[item.id];
    return raw == null ? item.port : Number(raw);
  }

  async function save(item: Item) {
    const port = portOf(item);
    const res = await fetch(api("/launcher"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, action: "save", port }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "端口保存失败");
      setDrafts((prev) => ({ ...prev, [item.id]: String(item.port) }));
      return;
    }
    setError("");
    setDrafts((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
    if (data.items) setItems(data.items);
  }

  async function act(item: Item, action: "start" | "stop") {
    setError("");
    const pending = Boolean(starting[item.id]) && !item.running;
    if (action === "start") setStarting((prev) => ({ ...prev, [item.id]: true }));
    if (action === "stop") {
      setStarting((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    }
    const res = await fetch(api("/launcher"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, action, port: portOf(item) }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStarting((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      if (!(action === "stop" && pending)) setError(data.error || "操作失败");
      return;
    }
    if (data.items) setItems(data.items);
  }

  return (
    <>
      <h1>启动器</h1>
      <p className="lead">用 scripts 里的现有脚本在后台启动，并带上这一行的端口。状态只在该端口开始监听后变为运行中。脚本报错会显示在对应行。停止会结束该端口上的进程。</p>
      {error ? <p className="error">{error}</p> : null}
      <table>
        <thead>
          <tr>
            <th>模型</th>
            <th>脚本</th>
            <th>端口</th>
            <th>状态</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const pending = Boolean(starting[item.id]) || Boolean(item.starting);
            const failed = Boolean(item.error) && !item.running && !pending;
            return (
              <Fragment key={item.id}>
                <tr>
                  <td>{item.name}</td>
                  <td className="muted">{item.script}</td>
                  <td>
                    <input
                      className="port"
                      type="number"
                      min={1}
                      max={65535}
                      disabled={item.running || pending}
                      value={drafts[item.id] ?? String(item.port)}
                      onChange={(event) => setDrafts((prev) => ({ ...prev, [item.id]: event.target.value }))}
                      onBlur={() => void save(item)}
                    />
                  </td>
                  <td>
                    <span className={item.running ? "pill on" : pending ? "pill wait" : failed ? "pill bad" : "pill off"}>
                      {item.running ? "运行中" : pending ? "启动中" : failed ? "启动失败" : "未运行"}
                    </span>
                  </td>
                  <td>
                    <div className="row">
                      <button type="button" disabled={!item.running} onClick={() => window.open(item.url, "_blank", "noopener")}>
                        打开页面
                      </button>
                      <button type="button" disabled={item.running || pending} onClick={() => act(item, "start")}>
                        {pending ? "启动中" : "启动"}
                      </button>
                      <button type="button" disabled={!item.running && !pending} onClick={() => act(item, "stop")}>停止</button>
                    </div>
                  </td>
                </tr>
                {item.error && !item.running ? (
                  <tr>
                    <td colSpan={5}>
                      <pre className="launch-error">{item.error}</pre>
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
