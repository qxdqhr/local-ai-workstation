"use client";

/**
 * 作业进度条 —— 8 分钟等待期间唯一「一直看得见」的反馈。
 *
 * 为什么单独做这一条：
 *   critique 给「系统状态可见」打 1/40 里最低档，理由是这个产品里最贵的一段等待
 *   （约 60 秒/格 × 8 格）在屏幕上只有一行「4/8 格已出图」，而且它待在一张
 *   可以被滚走的卡片里；你点按钮的地方却是固定在角落的另一个面板。
 *   所以这条做成 sticky：滚到哪儿都看得见，并且给出当前格与预计剩余时间。
 */

export interface ProgressJob {
  action: string;
  status: "running" | "cancelling" | "unknown" | "succeeded" | "failed" | "cancelled";
  events: { phase: string; panelId?: string; seconds?: number; error?: string }[];
  result?: {
    generated?: number;
    failed?: number;
    seconds?: number;
    pages?: number;
    failedPanels?: { panel: string; error?: string }[];
  };
}

export interface ProgressInfo {
  total: number;
  done: number;
  avg: number;
  etaSec: number;
  current?: string;
}

function humanDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "不到 1 分";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  if (m <= 0) return `${s} 秒`;
  return s ? `${m} 分 ${s} 秒` : `${m} 分`;
}

const ACTION_LABEL: Record<string, string> = {
  generate: "出图",
  compose: "拼页",
  contact: "联络表",
  validate: "校验",
  drift: "漂移",
};

export default function ProgressStrip({
  job,
  progress,
  onCancel,
}: {
  job: ProgressJob;
  progress: ProgressInfo;
  onCancel: () => void;
}) {
  const isGenerate = job.action === "generate";
  const total = progress.total || 0;
  const done = progress.done || 0;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const running = job.status === "running";

  return (
    <div className={running ? "progress-strip live" : "progress-strip"}>
      <div className="ps-head">
        {/*
          live region 只包**文本**，不包整条 ——
          整条带 role="status" 会把里面的「取消」按钮随每次进度更新重复播报。
          这些 span 合成一句播报（aria-atomic），视觉上仍是分开的块。
        */}
        <span aria-live="polite" aria-atomic="true">
          <strong>{ACTION_LABEL[job.action] ?? job.action}</strong>
          {isGenerate && total > 0 ? (
            <span className="ps-count">
              {" "}
              <strong>{done}</strong>/{total} 格
            </span>
          ) : null}
          {running && progress.current ? (
            <span className="ps-current" title="正在生成的格">
              {" "}
              <span className="ps-spinner" aria-hidden="true" />
              {progress.current}
            </span>
          ) : null}
          {running && isGenerate && total > 0 ? (
            <span className="ps-eta"> 预计还需 {humanDuration(progress.etaSec)}</span>
          ) : null}
          {!running ? (
            <span
              className={
                job.status === "succeeded" ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-ok border-[#3f5a38]" : job.status === "cancelled" ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-dim" : "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-bad"
              }
            >
              {" "}
              {job.status === "cancelling" ? "正在取消，等待远端停止" : job.status === "unknown" ? "执行状态未知，请检查 ComfyUI 队列" : job.status === "succeeded" ? "完成" : job.status === "cancelled" ? "已取消" : "失败"}
            </span>
          ) : null}
        </span>

        {running ? (
          <button
            type="button"
            className="ps-cancel"
            onClick={onCancel}
            title="停掉正在跑的作业；如果还有排队的组，它们也不会再自动开始"
          >
            停止
          </button>
        ) : null}
      </div>

      {isGenerate && total > 0 ? (
        <>
          <div
            className="ps-bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={done}
            aria-label={`出图进度 ${done}/${total} 格`}
          >
            <span style={{ width: `${pct}%` }} />
          </div>
          {/*
            逐格小方块：一眼看出哪几格成了、哪几格挂了。
            原来失败和「从没跑过」在界面上长得一模一样。

            这些方块**只靠颜色**表达状态，而且不是可聚焦元素（title 用不上），
            所以不能用 aria-hidden 一藏了事 —— 那等于对读屏完全消失
            （critique 第二轮 B 点出来的唯一「纯色状态」）。
            现在给每个方块一个 sr-only 的「格号：状态」，读屏能听到；
            视觉上的色块保持紧凑。
          */}
          <div className="ps-cells">
            {job.events
              .filter((e, i, arr) => e.panelId && arr.findIndex((x) => x.panelId === e.panelId) === i)
              .map((e) => {
                const state = cellState(job, e.panelId!);
                return (
                  <span key={e.panelId} className={`ps-cell ${state}`} title={`${e.panelId}：${CELL_LABEL[state]}`}>
                    <span className="sr-only">
                      {e.panelId}：{CELL_LABEL[state]}
                    </span>
                  </span>
                );
              })}
          </div>
        </>
      ) : null}

      {!running && job.result?.failed ? (
        <p className="text-ws-dim ps-note">
          {job.result.failed} 格失败
          {job.result.failedPanels?.length
            ? `（${job.result.failedPanels.map((p) => p.panel).join("、")}）—— 在分格概览里点这些格子即可单独重跑`
            : ""}
        </p>
      ) : null}
    </div>
  );
}

type CellState = "queued" | "running" | "done" | "failed" | "skipped" | "idle";

const CELL_LABEL: Record<CellState, string> = {
  queued: "排队中",
  running: "生成中",
  done: "完成",
  failed: "失败",
  skipped: "已存在，跳过",
  idle: "未开始",
};

function cellState(job: ProgressJob, panelId: string): CellState {
  let state: CellState = "idle";
  for (const e of job.events) {
    if (e.panelId !== panelId) continue;
    if (e.phase === "start") state = "queued";
    else if (e.phase === "submitted") state = "running";
    else if (e.phase === "done") state = "done";
    else if (e.phase === "failed") state = "failed";
    else if (e.phase === "skipped") state = "skipped";
  }
  return state;
}
