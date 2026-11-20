"use client";

/**
 * 待办队列：**还差哪几格要出图**，一屏说完。
 *
 * 为什么要有它（critique 的方向）：这个工具最贵的资源是时间 ——
 * 一格约 45~57 秒，一组 4 格接近 4 分钟，8 个组就是半小时。
 * 而原来你必须**挨个点进每一个组**才知道它缺不缺图，
 * 出来的时候又忘了别组什么情况。判断「接下来该跑哪一组」的成本
 * 比跑它本身还高。
 *
 * 而正确答案服务端**早就知道**了：它知道每组目录里有哪些 `panels/<id>.png`。
 * 所以这里不用进组，直接在基准页把队列列出来。
 *
 * 只读 + 一键跳转：点某一组就切到那一组。不在这里触发跨组生成
 * （跨组写会静默改掉风格段，那是语义变更；生成仍然在组内发起）。
 */

export interface QueueEntry {
  /** 空串 = 基准 */
  runId: string;
  /** 显示名（风格名或「基准」） */
  label: string;
  styleTag: string;
  /** 这一组还缺哪些格 */
  missing: string[];
  /** 这一组总格数 */
  total: number;
}

export default function ComicQueue({
  entries,
  secondsPerPanel,
  onOpen,
  queued,
  done,
  runningLabel,
  onQueueAll,
  onClearQueue,
}: {
  entries: QueueEntry[];
  /** 每格实测耗时（来自当前作业），没有就用 55 秒的保守估计 */
  secondsPerPanel: number;
  /** 跳到某一组 */
  onOpen: (runId: string) => void;
  /** 已排队、还没跑的组 */
  queued: string[];
  /** 这一轮队列里已经跑完的组 */
  done: string[];
  /** 队列当前正在跑的那一组（空串=基准），用于显示与播报 */
  runningLabel: string | null;
  /** 把 entries 里还缺图的组全部排进队列 */
  onQueueAll: () => void;
  /** 清空队列（中途想停时用） */
  onClearQueue: () => void;
}) {
  if (!entries.length) {
    return (
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ws-border py-3 done">
        <span>全部出齐</span>
        <span className="text-xs text-ws-dim">
          可继续拼页或导出。
        </span>
      </div>
    );
  }

  const totalMissing = entries.reduce((n, e) => n + e.missing.length, 0);
  const minutes = Math.max(1, Math.round((totalMissing * secondsPerPanel) / 60));
  const running = queued.length > 0;

  return (
    <div className="grid gap-2 border-b border-ws-border py-3">
      <div className="flex flex-wrap items-baseline gap-2">
        <strong>待办</strong>
        <span className="text-ws-dim">
          {entries.length} 组还缺图 · 共 {totalMissing} 格 · 约 {minutes} 分钟
        </span>
      </div>

      {/*
        排队按钮：替用户按顺序「切到 A、生成 A、切到 B、生成 B……」。
        复用每一组**自己的**作业，所以不会动到风格段 ——
        跨组大作业才会换风格段，那条规则不能被这个功能绕过。
      */}
      {running ? (
        <div className="flex flex-wrap items-center gap-2 queue-actions">
          <span className="text-xs text-ws-ok">排队中 · 还剩 {queued.length} 组</span>
          <button type="button" onClick={onClearQueue}>
            停止排队
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2 queue-actions">
          <button type="button" onClick={onQueueAll} disabled={!entries.length}>
            依次跑完这 {entries.length} 组（约 {minutes} 分钟）
          </button>
        </div>
      )}

      {/*
        常驻的队列状态行。
        critique 第 5 轮：点了「依次跑完」之后，界面唯一的变化是整页切了个视图 ——
        没有播报、没有「正在跑 A，下一组 B」。用户接下来十几分钟唯一要做的事
        （别关标签页）只在点击**之前**说过一次。
        这一行常驻挂载（不是在条件分支里新建），所以读屏能稳定播报它的变化。
      */}
      <p className="m-0 text-sm text-ws-brand" role="status" aria-live="polite">
        {running
          ? `正在跑 ${runningLabel ?? "（读不到）"}；还剩 ${queued.length} 组，结束后自动开始下一组。请保持这个标签页开着。`
          : ""}
      </p>

      <ul className="m-0 grid list-none gap-1 p-0">
        {entries.map((e) => {
          const mins = Math.max(1, Math.round((e.missing.length * secondsPerPanel) / 60));
          const isQueued = queued.includes(e.runId);
          const isDone = done.includes(e.runId);
          return (
            <li key={e.runId || "__base__"}>
              <button
                type="button"
                className="flex w-full flex-col gap-1 rounded-lg border border-transparent bg-ws-surface px-2 py-1.5 text-left text-sm hover:border-ws-brand"
                onClick={() => onOpen(e.runId)}
                title={`切到${e.label}，还差 ${e.missing.join("、")}`}
              >
                {/*
                  2026-11-18 布局修复：原来 label / 缺格列表 / 时间挤在一行，
                  中间那段被两边 flex-none 压到最窄，格 id 就竖着一个个掉下来。
                  现在拆两行：第一行放组名与状态，第二行让格 id 自然换行流动。
                */}
                <span className="flex w-full min-w-0 items-baseline gap-2">
                  <span className="min-w-0 flex-1 truncate font-ws-mono text-xs font-semibold">{e.label}</span>
                  {isDone ? <span className="flex-none text-xs text-ws-ok">已跑</span> : null}
                  {isQueued ? <span className="flex-none text-xs text-ws-warn">排队中</span> : null}
                  <span className="flex-none text-xs text-ws-dim">约 {mins} 分</span>
                </span>
                {/*
                  列出**具体缺哪几格**，不只是「缺 2 格」。
                  用户要的是「点进去重跑那两格」，格 id 就是他要找的东西。
                */}
                <span className="flex w-full min-w-0 flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                  <span className="flex-none text-xs text-ws-dim">缺 {e.missing.length} 格</span>
                  {e.missing.map((id) => (
                    <span key={id} className="font-ws-mono text-xs tabular-nums text-ws-dim">
                      {id}
                    </span>
                  ))}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
