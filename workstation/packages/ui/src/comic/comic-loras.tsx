"use client";

import { useEffect, useState } from "react";
import { api, routeMissingMessage } from "../api";
import { Card, Pill } from "../primitives";

interface LoraItem {
  name: string;
  label?: string;
  kind?: string;
  trigger?: string;
  baseModels: string[];
  present: boolean;
  usedBy: string[];
}

/** LoRA 只读表。清单仍以 scripts/comic/loras.json 为准，这里不写文件。 */
export default function ComicLoras({ current }: { current: string }) {
  const [items, setItems] = useState<LoraItem[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(api("/loras"), { cache: "no-store" });
        const body = (await response.json()) as { items?: LoraItem[]; error?: string };
        if (!response.ok) throw new Error(routeMissingMessage(body) || body.error || `HTTP ${response.status}`);
        if (!cancelled) setItems(body.items ?? []);
      } catch (problem) {
        if (!cancelled) setError(problem instanceof Error ? problem.message : String(problem));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <Card title="LoRA">
      {error ? <p className="m-0 text-[12.5px] text-ws-bad">{error}</p> : null}
      {items == null && !error ? <p className="m-0 text-ws-dim">读取 LoRA…</p> : null}
      <div className="overflow-auto">
        <table className="w-full border-collapse text-left text-[12.5px]">
          <thead>
            <tr className="text-ws-dim">
              <th className="px-2 py-1 font-medium">名称</th>
              <th className="px-2 py-1 font-medium">类型</th>
              <th className="px-2 py-1 font-medium">触发词</th>
              <th className="px-2 py-1 font-medium">兼容底模</th>
              <th className="px-2 py-1 font-medium">文件</th>
              <th className="px-2 py-1 font-medium">被哪些项目引用</th>
            </tr>
          </thead>
          <tbody>
            {(items ?? []).map((item) => {
              const compatible = item.baseModels.includes("*") || (current !== "" && item.baseModels.includes(current));
              return (
                <tr key={item.name} className={compatible ? "border-t border-ws-border" : "border-t border-ws-border opacity-50"}>
                  <td className="px-2 py-1.5">
                    <div>{item.label || item.name}</div>
                    {item.label ? <code className="text-[11px] text-ws-dim">{item.name}</code> : null}
                  </td>
                  <td className="px-2 py-1.5">{item.kind || "—"}</td>
                  <td className="px-2 py-1.5">{item.trigger || "—"}</td>
                  <td className="px-2 py-1.5">
                    <span className="flex flex-wrap gap-1">
                      {item.baseModels.length ? (
                        item.baseModels.map((base) => (
                          <Pill key={base} state={base === "*" || base === current ? "on" : "off"}>
                            {base}
                          </Pill>
                        ))
                      ) : (
                        <Pill state="off">空</Pill>
                      )}
                    </span>
                  </td>
                  <td className="px-2 py-1.5">
                    <Pill state={item.present ? "on" : "off"}>{item.present ? "在" : "缺"}</Pill>
                  </td>
                  <td className="px-2 py-1.5">{item.usedBy.length ? item.usedBy.join("、") : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
