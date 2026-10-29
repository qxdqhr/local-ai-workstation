"use client";

/**
 * 校验结果面板 —— 把「有 3 个错误」变成「[p03] 还没填画面描述 → 跳到这一格」。
 *
 * critique 给「错误恢复」打 1 分（最低档）的理由：
 *   原来只显示错误的**数量**，`report.errors` 的具体内容（比如「p03 还没填画面描述」）
 *   和**全部 warnings** 从不渲染。于是用户被告知有问题，却要自己去 8 格里找，
 *   还要一边找一边记住那个 panel id。
 *
 * 现在每条都能点，直接跳过去改。
 */

import { useState } from "react";
import type { ValidationReport } from '@ws/core/comic';

interface Issue {
  raw: string;
  panelId: string | null;
  text: string;
}

function parseAll(list: string[]): Issue[] {
  return list.map((raw) => {
    const m = /^\[([^\]]+)\]\s*(.*)$/.exec(raw);
    if (!m) return { raw, panelId: null, text: raw };
    return { raw, panelId: m[1], text: m[2] };
  });
}

export default function ValidationPanel({
  report,
  onJump,
}: {
  report: ValidationReport;
  /** 跳到某一格的详细编辑 */
  onJump: (panelId: string) => void;
}) {
  const [showWarnings, setShowWarnings] = useState(false);

  const errors = parseAll(report.errors);
  const warnings = parseAll(report.warnings);

  // 全绿就彻底不占地方（只在有话说的时候出现）
  if (!errors.length && !warnings.length) return null;

  return (
    <div className={errors.length ? "validate-panel bad" : "validate-panel"}>
      <div className="vp-head">
        <strong>校验</strong>
        {errors.length ? (
          <span className="inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-bad">{errors.length} 个错误</span>
        ) : (
          <span className="inline-flex flex-none items-center whitespace-nowrap rounded-full px-2 py-0.5 text-ws-ok border-[#3f5a38]">契约成立</span>
        )}
        <span className="text-ws-dim">
          人设段 {report.distinctSegments.persona} · 风格段 {report.distinctSegments.style} · 剧情段{" "}
          {report.distinctSegments.scene} · 种子 {report.distinctSegments.seed}
        </span>
      </div>

      {errors.length ? (
        <ul className="vp-list">
          {errors.map((issue, i) => (
            <li key={`e${i}`}>
              <span className="vp-mark text-ws-bad" aria-hidden="true">
                !</span>
              {issue.panelId ? (
                <>
                  <button
                    type="button"
                    className="flex-none border border-ws-border bg-ws-surface px-[7px] py-[1px] font-ws-mono text-[12px] text-ws-brand hover:border-ws-brand"
                    onClick={() => onJump(issue.panelId!)}
                    title={`跳到 ${issue.panelId} 的详细编辑`}
                  >
                    {issue.panelId}
                  </button>
                  <span>{issue.text}</span>
                </>
              ) : (
                <span>{issue.text}</span>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      {warnings.length ? (
        <div className="vp-warn">
          <button type="button" className="vp-toggle" onClick={() => setShowWarnings((v) => !v)} aria-expanded={showWarnings}>
            {showWarnings ? "▾" : "▸"} {warnings.length} 条警告
          </button>
          {showWarnings ? (
            <ul className="vp-list">
              {warnings.map((issue, i) => (
                <li key={`w${i}`}>
                  <span className="vp-mark warn" aria-hidden="true">
                    ?</span>
                  {issue.panelId ? (
                    <>
                      <button
                        type="button"
                        className="flex-none border border-ws-border bg-ws-surface px-[7px] py-[1px] font-ws-mono text-[12px] text-ws-brand hover:border-ws-brand"
                        onClick={() => onJump(issue.panelId!)}
                        title={`跳到 ${issue.panelId} 的详细编辑`}
                      >
                        {issue.panelId}
                      </button>
                      <span>{issue.text}</span>
                    </>
                  ) : (
                    <span>{issue.text}</span>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
