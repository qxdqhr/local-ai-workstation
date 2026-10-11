"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DialogueEditor } from "./comic-fields.tsx";
import type { Dialogue } from "./comic-fields.tsx";
import { dragResult, normFromLocal } from "./dialogue-drag.ts";

/**
 * 分格 tab —— 「概览 + 详细」两态。
 *
 * 概览：一屏看完全部格，缩略图 + 状态 + 勾选，用来挑要重跑的格。
 *   原来每格都铺满编辑框，8 格就要滚很久，也看不出整体进度。
 * 详细：只编辑一格，大预览 + 全部字段。
 *
 * 勾选状态放在 workspace（重跑要用），所以这里只收发。
 */

export interface PanelState {
  id: string;
  title: string;
  scene: string;
  unfilled: boolean;
  seed: number | string | null;
  dialogue: Dialogue[];
  /** 本格的人设段覆盖；空 = 用全篇/词库 */
  persona: string;
  negative: string;
  generated: boolean;
  bytes: number;
  mtime: string | null;
  /** 数值型 mtime：用来跟成品页比谁更新（判断重跑分格后成品页是否已过期） */
  mtimeMs: number | null;
  image: string | null;
  thumb: string | null;
  fixed: { seed?: number | string; scene?: string } | null;
  /*
   * 生成方式。本格覆盖值为 null/"" 表示「继承」—— 与 seed 同理，
   * 只回本格自己的值，不把继承来的写死。
   */
  mode?: "t2i" | "img2img" | null;
  /** 参考图取自哪一格；"" = 用这一格自己的当前图 */
  reference_panel?: string;
  /** 本格 denoise 覆盖；null = 继承 */
  denoise?: number | null;
  /** 本格 LoRA 强度缩放；null/undefined = 不覆盖（按 1 算） */
  lora_scale?: number | null;
  /** 解析后的生效值（格 > 篇 > 库），界面只用于显示 */
  resolvedMode?: "t2i" | "img2img";
  resolvedDenoise?: number;
  /** 历史版本（重跑前的旧图），新的在前 */
  takes?: {
    id: string;
    seed: string | null;
    at: string | null;
    bytes: number;
    full: string;
    thumb: string;
  }[];
}

export interface CompiledState {
  id: string;
  persona: string;
  personaSource: "panel" | "spec" | "lib" | "character";
  scene: string;
  style: string;
  positive: string;
  negative: string;
  seed: number | string;
  loras?: { name: string; strength_model: number; strength_clip: number; label?: string; trigger?: string }[];
}

export function PanelOverview({
  panels,
  compiled,
  selected,
  onToggle,
  onOpen,
  onSelectAll,
  onClearSelection,
  runtime,
  busy,
  onRerunOne,
  onAdoptTake,
}: {
  panels: PanelState[];
  compiled: CompiledState[];
  selected: string[];
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  /** 每格的实时状态（来自作业事件流）*/
  runtime: Map<string, CellRuntime>;
  /** 有作业在跑时禁用重跑入口 */
  busy: boolean;
  /** 单格重跑（换新种子）*/
  onRerunOne: (id: string) => void;
  /** 采用某一格的历史版本（卡片上的「↶ 用上一版」） */
  onAdoptTake: (panelId: string, takeId: string) => void;
}) {
  const byId = new Map(compiled.map((c) => [c.id, c]));
  const selectedSet = new Set(selected);
  const failed = panels.filter((p) => runtime.get(p.id) === "failed").map((p) => p.id);

  return (
    <div className="stack">
      <div className="row">
        <button onClick={onSelectAll}>全选</button>
        <button onClick={onClearSelection} disabled={!selected.length}>
          清空选择
        </button>
        {failed.length ? (
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={() => onRerunOne(failed[0])}
            title="逐个重跑失败的格"
          >
            有 {failed.length} 格失败
          </button>
        ) : null}
        <span className="muted">
          {panels.filter((p) => p.generated).length}/{panels.length} 格已出图 · 点缩略图进详细编辑 ·
          卡片操作行可单独重跑
        </span>
      </div>

      <div className="grid overview">
        {panels.map((panel, index) => {
          const c = byId.get(panel.id);
          const rt = runtime.get(panel.id);
          return (
            <div
              key={panel.id}
              className={[
                "ov-card",
                selectedSet.has(panel.id) ? "checked" : "",
                rt ? `rt-${rt}` : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {/*
                必须是真的 <button>，不能用 <div onClick>。
                critique 的 P0-3：div 既不进 Tab 序列、也不能用 Enter/Space 激活，
                键盘用户根本进不了分格编辑器 —— 这是整个界面的主入口。
                用 button 之后焦点环（globals.css 的 :focus-visible）自动生效。
              */}
              <button
                type="button"
                className="ov-thumb"
                onClick={() => onOpen(panel.id)}
                title={
                  panel.thumb
                    ? `打开 ${panel.id} 的详细编辑`
                    : `打开 ${panel.id} 的详细编辑（还没出图，可以先填画面描述）`
                }
                aria-label={`打开第 ${index + 1} 格（${panel.id}）的详细编辑`}
                /*
                 * 这里**不能** disabled={!panel.thumb}。
                 *
                 * critique 第二轮 B 抓到的：这个按钮是进详细编辑的**唯一**入口
                 * （onOpen 只有这一个调用点）。一旦没图就 disabled，
                 * 还没出图的格就完全打不开 —— hanamisaki_4p 是 0/8，等于 8 格全锁死。
                 * 而且「没图时更该能进去填画面描述」，禁用它连这个都做不到。
                 * 所以没图也保持可点，只是里面显示「无图」。
                 */
              >
                {panel.thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img alt={panel.id} src={panel.thumb} loading="lazy" />
                ) : (
                  <span className="muted">无图</span>
                )}
                {rt ? (
                  <span className={`ov-badge ${rt}`}>
                    {rt === "running" ? <span className="ps-spinner" aria-hidden="true" /> : null}
                    {RUNTIME_LABEL[rt]}
                  </span>
                ) : null}
                {/*
                  有历史版本就标出来。
                  归档原来只活在详细视图里，概览网格上一点痕迹都没有 ——
                  于是「这格有旧图」这件事根本没人知道（用户反馈"历史版本找不到"）。
                  放在封面右上角，与运行状态角标（左下）分开，两者可以同时出现。
                */}
                {panel.takes?.length ? (
                  <span className="ov-takes" title={`这格有 ${panel.takes.length} 个旧版本，进详细编辑可以换回`}>
                    ↶ {panel.takes.length}
                  </span>
                ) : null}
              </button>
              <div className="ov-meta">
                <label className="row tight">
                  <input
                    type="checkbox"
                    checked={selectedSet.has(panel.id)}
                    onChange={() => onToggle(panel.id)}
                    aria-label={`选中 ${panel.id}`}
                  />
                  <strong>{panel.id}</strong>
                  <span className="muted">#{index + 1}</span>
                </label>
                <span className="row snug">
                  <span
                    className={panel.generated ? "pill on" : panel.unfilled ? "pill wait" : "pill off"}
                  >
                    {panel.generated ? "已出图" : panel.unfilled ? "未填写" : "待生成"}
                  </span>
                  {/*
                    单格重跑：这是原来最缺的一条。
                    之前要重跑一格得「点缩略图 → 返回概览 → 等选中状态还在 → 滚到角落面板按全局重跑」。
                    这里直接给一格一个按钮，并且**换新种子** —— 同种子只会重现同一张图。
                  */}
                  <button
                    type="button"
                    className="ov-rerun"
                    disabled={busy || panel.unfilled}
                    onClick={() => onRerunOne(panel.id)}
                    /*
                     * 文案里写明**代价与后果**，不只写动作。
                     *
                     * critique 第 4 轮指出的不一致：全局主按钮已经会写「约 N 分钟」，
                     * 而这里重跑一格（同样烧 45~57 秒 GPU、并且会替换掉当前那张图）
                     * 却一个字都不说，用户只能从 title 猜。
                     * 「当前版会先归档」这件事是上一轮才修好的（重跑与采用都会先归档），
                     * 界面应该说出来，让用户敢按。
                     */
                    title={
                      panel.unfilled
                        ? "先填画面描述"
                        : `重跑 ${panel.id}：换新随机种子，约 1 分钟。当前这一版会先进历史，可以换回来。`
                    }
                    aria-label={`重跑 ${panel.id}，换新随机种子，当前版会先归档进历史`}
                  >
                    ↻
                  </button>
                  {/*
                    「用上一版」。
                    用户反馈「回退到第一版这种操作貌似执行不了」—— 确实没有这个入口：
                    归档只能看，不能回退。这里直接把**最近一版**放成卡片上的一个动作，
                    点一下就把当前图换回去（当前这一版会进历史，所以还能再换回来）。
                  */}
                  {panel.generated && panel.takes?.length ? (
                    <button
                      type="button"
                      className="ov-rerun"
                      disabled={busy}
                      onClick={() => onAdoptTake(panel.id, panel.takes![0].id)}
                      title={`把 ${panel.id} 换回上一版（种子 ${panel.takes[0].seed ?? "未知"}）。当前这一版会留在历史里，可以再换回来。`}
                      aria-label={`把 ${panel.id} 换回上一版`}
                    >
                      ↶
                    </button>
                  ) : null}
                </span>
              </div>
              {/*
                这里保留 title：`.ov-scene` 只截 3 行，完整描述靠悬停看。
                注：审阅曾建议去掉它（说会与正文重复朗读），但 title 在
                有文本内容的 <p> 上**不参与**可访问名/描述的计算，
                读屏不会听到两遍 —— 加了 aria-hidden 反而会连正文一起藏掉。
                所以这条按现状保留，不改。
              */}
              <p className="ov-scene" title={panel.scene}>
                {panel.unfilled ? "（还没填画面描述）" : panel.scene}
              </p>
              <p className="muted ov-sub">
                种子 {c?.seed ?? panel.seed ?? "继承全篇"} · 对白 {panel.dialogue.length}
                {c?.personaSource === "panel" || panel.persona
                  ? " · 本格人设覆盖"
                  : ""}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export type CellRuntime = "queued" | "running" | "done" | "failed" | "skipped";

const RUNTIME_LABEL: Record<CellRuntime, string> = {
  queued: "排队中",
  running: "生成中",
  done: "完成",
  failed: "失败",
  skipped: "已存在",
};

/**
 * 历史版本条。
 *
 * 这是工具核心循环缺的一环：出 8 张 → 挑 → 重跑坏的。
 * 重跑原本**原地覆盖**，于是既没法 A/B 对比（要判断「新的更好吗」必须能同时看到两张），
 * 也没法反悔（新的一版更差时，旧的已经没了）。
 *
 * 「采用」= 把这一版复制回 `<格id>.png`。因为当前版的路径不变，
 * 采用之后落版/导出自然跟上，不需要再动别的地方。
 */
function TakesStrip({
  panelId,
  takes,
  onAdopt,
  onRemove,
}: {
  panelId: string;
  takes: NonNullable<PanelState["takes"]>;
  onAdopt: (takeId: string) => void;
  onRemove: (takeId: string) => void;
}) {
  const [confirming, setConfirming] = useState<string | null>(null);
  if (!takes.length) return null;

  return (
    <div className="takes">
      <div className="takes-head">
        <strong>历史版本</strong>
        <span className="muted">重跑前的旧图，最多留 5 版。点「采用」把这一版换回当前。</span>
      </div>
      <div className="takes-strip">
        {takes.map((t) => (
          <figure key={t.id} className="take">
            {/* 缩略图走同一套 assets 口，宽度限制住，不拉原图 */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.thumb} alt={`${panelId} 的历史版本，种子 ${t.seed ?? "未知"}`} loading="lazy" />
            <figcaption>
              <span className="muted">种子 {t.seed ?? "未知"}</span>
              {t.at ? (
                <span className="muted">{new Date(t.at).toLocaleString("zh-CN", { hour12: false })}</span>
              ) : null}
            </figcaption>
            <div className="take-actions">
              <button
                type="button"
                className="vp-jump"
                onClick={() => onAdopt(t.id)}
                title="把这一版换回当前（旧的当前版会留在历史里）"
              >
                采用
              </button>
              {confirming === t.id ? (
                <>
                  <button type="button" className="vp-jump" onClick={() => onRemove(t.id)} title="确认删除这一版">
                    确认删
                  </button>
                  <button type="button" className="vp-jump" onClick={() => setConfirming(null)}>
                    取消
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="vp-jump"
                  onClick={() => setConfirming(t.id)}
                  title="删掉这一版，腾出磁盘"
                >
                  删除
                </button>
              )}
            </div>
          </figure>
        ))}
      </div>
    </div>
  );
}

export function PanelDetail({
  panel,
  compiled,
  index,
  total,
  persona,
  refOptions,
  refList,
  pageRef,
  onEdit,
  onSeed,
  onSeedRandom,
  onClearFix,
  onAdoptTake,
  onRemoveTake,
  onDialogue,
  onPrev,
  onNext,
  onBack,
  onRerunOne,
  busy,
}: {
  panel: PanelState;
  compiled?: CompiledState;
  index: number;
  total: number;
  /** 词库的人设默认原文，作为「留空即继承」的提示显示 */
  persona?: { positive: string; negative: string };
  onEdit: (patch: Partial<PanelState>) => void;
  /** 可作为参考图的其他格（只有已出图的才有意义） */
  refOptions?: { id: string; title: string }[];
  /** 已登记的角色设定图（供「本页统一参考」和逐格参考选择） */
  refList?: { id: string; label?: string }[];
  /** 本页统一参考：页面标识、本页格 id、当前值、改值回调。缺省则不渲染那一栏 */
  pageRef?: {
    page: string;
    panels: string[];
    value: string;
    onChange: (v: string) => void;
  };
  onSeed: (value: string) => void;
  onSeedRandom: () => void;
  /** 解除这一格在 fixes.json 里的种子锁定 */
  onClearFix: () => void;
  /** 采用某个历史版本（复制回当前） */
  onAdoptTake: (takeId: string) => void;
  /** 删除某个历史版本 */
  onRemoveTake: (takeId: string) => void;
  onDialogue: (next: Dialogue[]) => void;
  onPrev: () => void;
  onNext: () => void;
  onBack: () => void;
  /** 重跑这一格（换新种子）。详细信息页原先把这条漏了 */
  onRerunOne: () => void;
  /** 有作业在跑时禁用重跑，避免重复提交 */
  busy?: boolean;
}) {
  // 这一格自己的种子（null = 继承全篇）。注意不要显示继承来的值 ——
  // 显示了会被当成「本格独立种子」在保存时写死，继承关系就丢了。
  const ownSeed = panel.seed === null || panel.seed === undefined ? "" : String(panel.seed);
  // 对白落点示意图的开关。默认开着：坐标是 0~1 的比例，纯看数字猜不出画在哪。
  const [showBubbles, setShowBubbles] = useState(true);

  /*
   * 选版对比的状态。
   *
   * `display` = 预览里正在看哪一版（null = 当前版）。点「上一版 / 更早 N / 当前」
   * 就在**同一位置**换图 —— 这是看出「新的是不是更好」最有效的方式：
   * 并排要眼睛来回移动，原地闪切位置完全不动，只有内容在变，差异直接跳出来。
   *
   * `comparePane` = 是否额外开一栏并排（补充手段，不是主手段）。
   */
  const takes = panel.takes ?? [];
  /*
   * `?panel=p01&take=<takeId>` 直接进到「正在对比这一版」的状态。
   * 和 panel 深链同一个理由：能把「你看这个」发给未来的自己，也让这个状态可复现。
   *
   * 注意这里是**惰性初始化**，不是 useEffect。
   * 写成 effect 会被下面那条「换格就重置」的 effect 冲掉 ——
   * 两条 effect 都依赖 panel.id，而重置那条在挂载时也会跑一次，
   * 于是刚读到的 take 立刻被清成 null（这个坑实际踩到了：截图里显示的仍是当前版）。
   */
  const [display, setDisplay] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    const want = new URLSearchParams(window.location.search).get("take");
    return want && takes.some((t) => t.id === want) ? want : null;
  });
  const [comparePane, setComparePane] = useState(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("cmp") === "1";
  });
  /** 预览里切换版本。抽成函数只为可读性，逻辑就是 setDisplay。 */
  const onDisplayChange = (takeId: string | null) => setDisplay(takeId);

  /*
   * 换到别的格时清掉对比状态，否则会拿上一格的 take id 去查这一格。
   *
   * ⚠️ 必须跳过**首次**运行。
   * 这个 effect 在挂载时也会跑一次，而 `display` 的初值可能是从 `?take=` 读来的 ——
   * 不跳过的话刚读到的深链目标立刻被清成 null（实际踩到了：截图里显示的仍是当前版）。
   * 用 ref 记住上一格 id，只有真的换格才清。
   */
  const prevPanelRef = useRef<string | null>(null);
  useEffect(() => {
    if (prevPanelRef.current === null) {
      prevPanelRef.current = panel.id; // 首次：只记下来，不清
      return;
    }
    if (prevPanelRef.current !== panel.id) {
      prevPanelRef.current = panel.id;
      setDisplay(null);
      setComparePane(false);
    }
  }, [panel.id]);

  return (
    <div className={comparePane ? "detail-layout comparing" : "detail-layout"}>
      <div className="detail-left">
        <div className="cmp-bar">
          {/*
            版本切换：当前 + 每个历史版。
            这是「选版」的主手段 —— 在同一位置换图，闪切即刻可辨。
          */}
          {takes.length ? (
            <>
              <span className="cmp-label">版本</span>
              <button
                type="button"
                className={display === null ? "cmp-chip on" : "cmp-chip"}
                onClick={() => onDisplayChange(null)}
                aria-pressed={display === null}
              >
                当前
              </button>
              {takes.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  className={display === t.id ? "cmp-chip on" : "cmp-chip"}
                  onClick={() => onDisplayChange(t.id)}
                  aria-pressed={display === t.id}
                  title={`第 ${i + 1} 个旧版本 · 种子 ${t.seed ?? "未知"}${t.at ? ` · ${new Date(t.at).toLocaleString("zh-CN", { hour12: false })}` : ""}`}
                >
                  {i === 0 ? "上一版" : `更早 ${i}`}
                </button>
              ))}
            </>
          ) : (
            <span className="cmp-label">还没有旧版本（换种子重跑一次就会出现）</span>
          )}
          <span className="cmp-spacer" />
          {/*
            重跑这一格。原来只有在概览页的缩略图上才有这个按钮 ——
            进了详细信息页想重跑，得先返回概览。这里补上同一个动作。
            文案写明代价与后果（换新种子、约 1 分钟、当前版会进历史），
            与概览页那个按钮口径一致，不只是写个动作名。
          */}
          <button
            type="button"
            className="cmp-chip rerun"
            disabled={busy || panel.unfilled}
            onClick={onRerunOne}
            title={
              panel.unfilled
                ? "先填画面描述"
                : `重跑 ${panel.id}：换新随机种子，约 1 分钟。当前这一版会先进历史，可以换回来。`
            }
            aria-label={`重跑 ${panel.id}，换新随机种子，当前版会先归档进历史`}
          >
            {busy ? "重跑中…" : "↻ 重跑这一格"}
          </button>
          {takes.length ? (
            <>
              {/*
                并排按钮在窄屏隐藏（见 globals.css 的 1100px 断点）：
                那里 detail-layout 会塌成单列，两栏变成上下堆叠的两个小图 ——
                那不叫对比。窄屏只留闪切（点版本切按钮）。
              */}
              <button
                type="button"
                className="cmp-chip cmp-side"
                onClick={() => setComparePane((v) => !v)}
                aria-pressed={comparePane}
                title="左右并排看两版（窄屏不可用，用版本切换闪切更有效）"
              >
                {comparePane ? "单栏" : "并排"}
              </button>
              {display ? (
                <>
                  <button
                    type="button"
                    className="cmp-chip"
                    onClick={() => onDisplayChange(null)}
                    title="看回当前版"
                  >
                    看当前
                  </button>
                  <button
                    type="button"
                    className="cmp-chip adopt"
                    onClick={() => onAdoptTake(display)}
                    title="把正在看的这一版换成正式版（当前版会进历史，可再换回）"
                  >
                    用这一版
                  </button>
                </>
              ) : null}
            </>
          ) : null}
        </div>

        <div className={comparePane ? "cmp-grid" : undefined}>
          <div className="detail-preview">
            {panel.image ? (
              <BubblePreview
                panel={panel}
                visible={showBubbles}
                onDialogue={onDialogue}
                display={display}
              />
            ) : (
              <span className="muted">这一格还没有图</span>
            )}
          </div>
          {/*
            并排的第二栏：当前版 or 另一版，**只读**。
            只读是有意的：两栏都能拖对白会让人分不清改的是哪一张，
            而对白本身是格级别的数据（两版共用），拖哪一张效果都一样。
          */}
          {comparePane && takes.length ? (
            <div className="detail-preview">
              {panel.image ? (
                <BubblePreview
                  panel={panel}
                  visible={showBubbles}
                  onDialogue={() => {}}
                  display={display ? null : takes[0].id}
                  readOnly
                />
              ) : null}
            </div>
          ) : null}
        </div>
        <div className="row">
          <button
            type="button"
            className={showBubbles ? "toggle on" : "toggle"}
            onClick={() => setShowBubbles((v) => !v)}
            disabled={!panel.dialogue.length}
            /* 选中态原来只有颜色；标签虽然会变，但程序化状态仍应给出 */
            aria-pressed={showBubbles}
            title={
              panel.dialogue.length
                ? "在图上显示对白框位置，可直接拖动"
                : "这一格还没有对白"
            }
          >
            {showBubbles ? "隐藏对白位置" : "显示对白位置"}
          </button>
          <span className="muted">{panel.dialogue.length} 条</span>
        </div>
        <p className="muted">
          第 {index + 1} / {total} 格 · {panel.id}
          {panel.bytes ? ` · ${(panel.bytes / 1024).toFixed(0)} KB` : ""}
        </p>
      </div>

      <div className="detail-right">
        <div className="row between">
          <span className="row">
            <button onClick={onBack} title="回概览">
              ← 概览
            </button>
            <button onClick={onPrev} disabled={index <= 0}>
              上一格
            </button>
            <button onClick={onNext} disabled={index >= total - 1}>
              下一格
            </button>
          </span>
          <span className={panel.generated ? "pill on" : panel.unfilled ? "pill wait" : "pill off"}>
            {panel.generated ? "已出图" : panel.unfilled ? "未填写" : "待生成"}
          </span>
        </div>

        <label>
          备注（不参与出图）
          <input value={panel.title} onChange={(e) => onEdit({ title: e.target.value })} />
        </label>

        <label>
          画面描述（英文短句，一格里只放一个镜头）
          <textarea
            className={panel.unfilled ? "unfilled" : ""}
            rows={3}
            value={panel.scene}
            onChange={(e) => onEdit({ scene: e.target.value })}
          />
        </label>

        {/*
          这里不能用 <label> 包住整行：里面还有「随机」「清除」两个按钮，
          隐式 label 的控件会变成那个按钮，种子输入框反而失去可访问名
          （critique 的 P2-8 明确点了这条）。改成独立 label + htmlFor。
        */}
        <label htmlFor={`seed-${panel.id}`}>种子（留空 = 继承全篇）</label>
        <span className="row seed-row">
          <input
            id={`seed-${panel.id}`}
            value={ownSeed}
            onChange={(e) => onSeed(e.target.value)}
            placeholder={compiled ? `继承全篇 ${compiled.seed}` : "继承全篇"}
            aria-describedby={`seed-hint-${panel.id}`}
          />
          <button
            type="button"
            onClick={onSeedRandom}
            title={
              panel.fixed?.seed != null
                ? "填入一个随机种子，并解除 fixes.json 对这一格的锁定（否则改了也不会生效）"
                : "填入一个随机种子"
            }
            aria-label={`给 ${panel.id} 填入随机种子`}
          >
            随机
          </button>
          {ownSeed ? (
            <button type="button" onClick={() => onSeed("")} title="清空，回到继承全篇" aria-label={`清空 ${panel.id} 的种子`}>
              清除
            </button>
          ) : null}
          <span id={`seed-hint-${panel.id}`} className="sr-only">
            留空表示沿用全篇种子{compiled ? ` ${compiled.seed}` : ""}；填入数字则这一格单独使用该种子。
          </span>
        </span>

        {/*
          fixes.json 锁定提示。
          compile.ts 的取值顺序是 fixes[格].seed ?? 格.seed ?? 全篇.seed ——
          所以这一格一旦被单格重跑/换种子写进 fixes.json，
          在这里改种子、按「随机」都**不会生效**，而且是静默的。
          必须说出来，否则这个输入框看起来就是坏的（critique 第二轮 P1-1）。
        */}
        {panel.fixed?.seed != null ? (
          <p className="warn-line seed-locked">
            这一格的种子被 <code>fixes.json</code> 锁定为 <code>{String(panel.fixed.seed)}</code>，
            优先级高于 <code>comic.json</code> —— 在这里直接改<strong>不会生效</strong>。
            <button type="button" className="vp-jump" onClick={onClearFix}>
              解除锁定
            </button>
          </p>
        ) : null}

        {/*
          历史版本（重跑前的旧图）。
          这是这个工具核心循环缺的一环：出 8 张 → 挑 → 重跑坏的。
          重跑原本原地覆盖，于是既没法 A/B 对比，也没法反悔。
        */}
        <TakesStrip panelId={panel.id} takes={panel.takes ?? []} onAdopt={onAdoptTake} onRemove={onRemoveTake} />

        <label>
          本格人设段（留空 = 用全篇人设）
          <textarea
            rows={3}
            value={panel.persona}
            onChange={(e) => onEdit({ persona: e.target.value })}
            placeholder={
              persona?.positive
                ? `留空即用全篇人设：\n${persona.positive.slice(0, 90)}…`
                : "留空即用全篇人设"
            }
          />
        </label>

        {/*
          本页统一参考。一页四格本该是同一个场景，逐格填 reference_panel
          要填四次、还容易漏一格。这里填一次、本页所有格生效；
          某一格自己填了 reference_panel 时以逐格为准。
        */}
        {pageRef ? (
          <label>
            本页统一参考（{pageRef.page}，覆盖 {pageRef.panels.join("、")}）
            <select value={pageRef.value} onChange={(e) => pageRef.onChange(e.target.value)}>
              <option value="">不设（各格自己决定）</option>
              <optgroup label="取某一格">
                {pageRef.panels.map((id) => (
                  <option key={id} value={id}>
                    参考 {id}
                  </option>
                ))}
              </optgroup>
              {(refList ?? []).length ? (
                <optgroup label="取角色设定图">
                  {(refList ?? []).map((r) => (
                    <option key={r.id} value={`ref:${r.id}`}>
                      参考设定图 {r.label || r.id}
                    </option>
                  ))}
                </optgroup>
              ) : null}
            </select>
            <span className="muted">
              本页所有格共用同一个参考；某一格自己填了 reference_panel 则以逐格为准。
            </span>
          </label>
        ) : null}

        {/*
          这一格的生成方式。默认继承全篇，只有动过才写进 spec ——
          与种子同样的理由：把继承值写死会让「留空 = 继承」失效。
          下拉里的「跟随全篇（…）」那项就是「没有本格覆盖」。
        */}
        <label>
          这一格的生成方式
          <select
            value={panel.mode ?? ""}
            onChange={(e) => {
              const v = e.target.value;
              onEdit({
                mode: (v || null) as PanelState["mode"],
                // 本格没填过 denoise 就落一个和全篇相同的起点，免得显示成继承值却算不出来
                denoise: v === "img2img" ? (panel.denoise ?? panel.resolvedDenoise ?? 0.55) : panel.denoise,
              });
            }}
          >
            <option value="">跟随全篇（{panel.resolvedMode === "img2img" ? "图生图" : "文生图"}）</option>
            <option value="t2i">本格：文生图</option>
            <option value="img2img">本格：图生图</option>
          </select>
        </label>

        {panel.resolvedMode === "img2img" ? (
          <>
            <label>
              参考图取自（留空 = 这一格自己的图）
              <select
                value={panel.reference_panel ?? ""}
                onChange={(e) => onEdit({ reference_panel: e.target.value })}
              >
                <option value="">这一格自己的当前图（＝把这张重画一遍）</option>
                {(refOptions ?? [])
                  .filter((o) => o.id !== panel.id)
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      参考 {o.id}{o.title ? `（${o.title}）` : ""}
                    </option>
                  ))}
              </select>
            </label>

            <label>
              改动幅度 denoise（{panel.resolvedDenoise?.toFixed(2)}）
              <input
                type="range"
                min={0.1}
                max={0.9}
                step={0.05}
                value={panel.denoise ?? panel.resolvedDenoise ?? 0.55}
                onChange={(e) => onEdit({ denoise: Number(e.target.value) })}
              />
            </label>

            {!panel.generated && !(panel.reference_panel ?? "") ? (
              <p className="warn-line">
                这一格还没有图，也没有指定参考格 —— 图生图无处可依，先去出图或指定一个参考格。
              </p>
            ) : null}
          </>
        ) : null}

        {/*
          LoRA 强度缩放。只有全局挂了 LoRA 时才显示 —— 没挂的时候这根滑块
          没有任何作用，摆在那里只会让人以为它在生效。
        */}
        {(compiled?.loras?.length ?? 0) > 0 ? (
          <label>
            本格 LoRA 强度缩放（{panel.lora_scale ?? 1}×）
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.05}
              value={panel.lora_scale ?? 1}
              onChange={(e) => onEdit({ lora_scale: Number(e.target.value) })}
            />
            <span className="muted">
              实得：{compiled?.loras?.map((l) => `${l.label || l.name} ${l.strength_model.toFixed(2)}`).join("、")}
              {panel.lora_scale == null ? "（未覆盖，跟随全篇）" : ""}
            </span>
          </label>
        ) : null}

        <label>
          本格负向提示词（留空 = 用全篇人设）
          <textarea
            rows={2}
            value={panel.negative}
            onChange={(e) => onEdit({ negative: e.target.value })}
            placeholder="留空即用全篇人设负向"
          />
        </label>

        {compiled ? (
          <details className="compiled" open>
            <summary>这一格最终提交的提示词</summary>
            <p className="muted">
              种子 {compiled.seed} · 人设段来自
              {compiled.personaSource === "panel"
                ? "本格覆盖"
                : compiled.personaSource === "spec"
                  ? "全篇框"
                  : "词库默认"}
            </p>
            <pre className="log">{`[POSITIVE]\n${compiled.persona}\n+ ${compiled.scene}\n+ ${compiled.style}\n\n= ${compiled.positive}\n\n[NEGATIVE]\n${compiled.negative}`}</pre>
          </details>
        ) : null}

        <DialogueBlock dialogue={panel.dialogue} onChange={onDialogue} />
      </div>
    </div>
  );
}

function DialogueBlock({ dialogue, onChange }: { dialogue: Dialogue[]; onChange: (next: Dialogue[]) => void }) {
  return (
    <div className="dialogue-block">
      {/*
        用 h2 而不是 h3：页面里 h1 是项目标题，下面直接跳到 h3 会缺一级
        （detector 的 skipped-heading 抓到的）。这页的结构就是
        「h1 项目 → h2 各个区块 → h3 更细的」，中间不该空。
      */}
      <h2 className="section-h">对白</h2>
      <DialogueEditor dialogue={dialogue} onChange={onChange} />
    </div>
  );
}

// ---------------------------------------------------------------- 对白落点示意

/**
 * 在分格图上叠出每条约对白的位置，并支持拖动。
 *
 * 为什么不做成和成品一样的圆角气泡 + 中文排版：
 *   真正画气泡的是服务端的 PIL（scripts/comic/comic.py），浏览器里没有那套排版；
 *   而且气泡的**实际大小取决于文字换行后的宽高**，只有在落版时才知道。
 *   所以这里给的是示意图：一个按 `at`/`size` 比例画出的框，
 *   头两行文字预览，再加上尾巴尖的落点。它的用途是「定位」，不是「预览成品外观」。
 *   要看成品的真实效果，用操作区的「拼页」。
 *
 * 拖拽分两种：
 *   拖动框内  → 改 at（位置）
 *   拖动圆点  → 改 tail（尾巴尖）
 * 两者都会换算回 0~1 的比例坐标，所以跟落版脚本用的是同一套值。
 */
function BubblePreview({
  panel,
  visible,
  onDialogue,
  display,
  readOnly = false,
}: {
  panel: PanelState;
  visible: boolean;
  onDialogue: (next: Dialogue[]) => void;
  /**
   * 预览里显示哪一版：`null` = 当前版，否则是某个历史 take 的 id。
   *
   * 这是「选版」的核心交互：**在同一位置切换版本**。
   * 并排对比需要眼睛在两张图之间来回移动，而原地闪切位置完全不动 ——
   * 只有内容在变，差异（表情、手、构图）会直接跳出来。
   * 所以闪切是主手段，并排是补充。
   */
  display: string | null;
  /**
   * 只读：并排的第二栏用。
   * 两栏都能拖对白会让人分不清自己改的是哪一张，而对白是**格级别**的数据
   * （两版共用同一份），拖哪一张效果都一样 —— 所以只让主栏可交互。
   */
  readOnly?: boolean;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [box, setBox] = useState({ left: 0, top: 0, width: 0, height: 0 });
  const [drag, setDrag] = useState<{ kind: "box" | "tail"; index: number } | null>(null);

  const takes = panel.takes ?? [];
  const shown = display ? takes.find((t) => t.id === display) ?? null : null;
  const shownImage = shown ? shown.full : panel.image;

  /** 图片以 object-fit: contain 显示，会留边；量出它真正占的那块矩形。 */
  const measure = useCallback(() => {
    const img = imgRef.current;
    if (!img) return;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    if (!nw || !nh) return;
    const cw = img.clientWidth;
    const chh = img.clientHeight;
    const scale = Math.min(cw / nw, chh / nh);
    const w = nw * scale;
    const h = nh * scale;
    setBox({ left: (cw - w) / 2, top: (chh - h) / 2, width: w, height: h });
  }, []);

  useEffect(() => {
    /*
     * 换版本后必须重新量。
     * 不同版本的图尺寸可能不同（正常都是 896×1152，但历史上不一定），
     * 不重算的话对白框会按旧矩形摆，位置就错了。
     * 先清空 box，避免用上一版的矩形去画这一版的框。
     */
    setBox({ left: 0, top: 0, width: 0, height: 0 });
    measure();
    const img = imgRef.current;
    if (!img) return;
    const observer = new ResizeObserver(measure);
    observer.observe(img);
    return () => observer.disconnect();
  }, [measure, shownImage, panel.image]);

  const clientToNorm = useCallback(
    (clientX: number, clientY: number): [number, number] | null => {
      const img = imgRef.current;
      if (!img || box.width <= 0 || box.height <= 0) return null;
      const rect = img.getBoundingClientRect();
      return normFromLocal(clientX - rect.left - box.left, clientY - rect.top - box.top, box.width, box.height);
    },
    [box],
  );

  function beginDrag(kind: "box" | "tail", index: number, event: React.PointerEvent) {
    event.preventDefault();
    event.stopPropagation();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    setDrag({ kind, index });
  }

  function onPointerMove(event: React.PointerEvent) {
    if (!drag) return;
    const point = clientToNorm(event.clientX, event.clientY);
    if (!point) return;
    const next = panel.dialogue.map((b) => ({ ...b }));
    const bubble = next[drag.index];
    if (!bubble) return;

    const result = dragResult(drag.kind, point, bubble.size ?? [0.58, 0.18]);
    if (drag.kind === "tail") bubble.tail = result;
    else bubble.at = result;
    onDialogue(next);
  }

  /**
   * 键盘微调：方向键移动，Shift 加大步长。
   *
   * 钳制与取整复用 dialogue-drag.ts 里那两个**已经有测试覆盖**的函数
   * （clampAt / clampPoint），不在这里另写一套边界逻辑 ——
   * 那套边界逻辑当初就是测试才发现 NaN 会写进 comic.json 的。
   */
  function nudge(kind: "box" | "tail", index: number, event: React.KeyboardEvent) {
    const step = event.shiftKey ? 0.05 : 0.01;
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const d = delta[event.key];
    if (!d) return;
    event.preventDefault();

    const next = panel.dialogue.map((b) => ({ ...b }));
    const bubble = next[index];
    if (!bubble) return;

    if (kind === "tail") {
      const [x, y] = bubble.tail ?? [0.5, 0.5];
      bubble.tail = dragResult("tail", [x + d[0], y + d[1]], [1, 1]);
    } else {
      const [x, y] = bubble.at ?? [0.06, 0.05];
      bubble.at = dragResult("box", [x + d[0], y + d[1]], bubble.size ?? [0.58, 0.18]);
    }
    onDialogue(next);
  }

  function endDrag(event: React.PointerEvent) {
    if (!drag) return;
    try {
      (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
    } catch {
      /* 指针已经不在这个元素上了 */
    }
    setDrag(null);
  }

  const overlaid = visible && box.width > 0;
  const active = drag !== null;

  return (
    <div
      className={[active ? "bubble-stage dragging" : "bubble-stage", readOnly ? "readonly" : ""]
        .filter(Boolean)
        .join(" ")}
      onPointerMove={readOnly ? undefined : onPointerMove}
      onPointerUp={readOnly ? undefined : endDrag}
      onPointerCancel={readOnly ? undefined : endDrag}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        alt={shown ? `${panel.id} 的历史版本` : panel.id}
        src={shownImage ?? ""}
        draggable={false}
        onLoad={measure}
      />
      {/*
        闪切时不能有过渡动画 —— 任何淡入都会把"两张图的差别"糊掉，
        而看出差别正是这个交互唯一的用途。
      */}
      {shown ? <span className="stage-tag">历史版</span> : null}
      {overlaid ? (
        <div
          className="bubble-guides"
          style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
        >
          {panel.dialogue.map((bubble, i) => {
            const [gx, gy] = bubble.at ?? [0.06, 0.05];
            const [gw, gh] = bubble.size ?? [0.58, 0.18];
            const bx = gx * box.width;
            const by = gy * box.height;
            const bw = gw * box.width;
            const bh = gh * box.height;
            const tail = bubble.tail;
            const tipX = tail ? tail[0] * box.width : null;
            const tipY = tail ? tail[1] * box.height : null;
            const mark = i < 26 ? String.fromCharCode(65 + i) : String(i + 1);

            return (
              <div key={i}>
                {tipX !== null && tipY !== null ? (
                  <>
                    <svg className="bubble-tail-svg" width={box.width} height={box.height} aria-hidden="true">
                      <line
                        x1={bx + bw / 2}
                        y1={by + bh / 2}
                        x2={tipX}
                        y2={tipY}
                        stroke="rgba(224,164,90,0.95)"
                        strokeWidth="2"
                        strokeDasharray="5 4"
                      />
                    </svg>
                    <span
                      className="bubble-tail-dot"
                      style={{ left: tipX, top: tipY }}
                      title={`第${i + 1}条尾巴尖：拖动，或用方向键微调（Shift 加大步长）`}
                      onPointerDown={readOnly ? undefined : (e) => beginDrag("tail", i, e)}
                      /*
                       * 键盘：方向键移动尾巴尖。critique 的 P0-3 说原来只有指针事件。
                       *
                       * ⚠️ 这里**不用** role="slider"。
                       * 这是个**二维**控制点：四个方向键分别改 x 和 y，而 slider 只有一维，
                       * 它的 aria-valuenow 只能表达一个数。硬套的结果是读屏会宣布
                       * 「x 50，范围 0 到 100」—— 但按上/下键动的是 y，宣布的内容是错的。
                       * 而且 slider 还承诺 Home/End/PageUp/PageDown，我们也没实现。
                       *
                       * 改成不加 role（保持为一个可聚焦的自定义控件）+ aria-roledescription
                       * 给出人话角色名，当前读数与键盘用法放进描述里。
                       * 不加 role 比加一个撒谎的 role 更诚实。
                       */
                      tabIndex={0}
                      aria-roledescription="对白尾巴尖"
                      aria-label={`第 ${i + 1} 条对白的尾巴尖`}
                      aria-describedby={`tail-hint-${i}`}
                      onKeyDown={(e) => nudge("tail", i, e)}
                    >
                      <span className="sr-only" id={`tail-hint-${i}`}>
                        当前 x {tail?.[0]?.toFixed(2) ?? "0.50"}，y {tail?.[1]?.toFixed(2) ?? "0.50"}。
                        方向键微调 0.01，按住 Shift 为 0.05。
                      </span>
                    </span>
                  </>
                ) : null}
                <div
                  className={bubble.kind === "narration" ? "guide-box narration" : "guide-box"}
                  style={{ left: bx, top: by, width: bw, height: bh }}
                  title={`第${i + 1}条：拖动，或用方向键微调（Shift 加大步长）`}
                  onPointerDown={readOnly ? undefined : (e) => beginDrag("box", i, e)}
                  // 键盘：方向键移动气泡本体。这样键盘用户可以完整地做落版定位
                  tabIndex={0}
                  /* 同尾巴尖：二维控制不加 role="slider"，改成角色描述 + 描述性读数 */
                  aria-roledescription="对白位置框"
                  aria-label={`第 ${i + 1} 条对白（${bubble.kind ?? "speech"}）`}
                  aria-describedby={`box-hint-${i}`}
                  onKeyDown={(e) => nudge("box", i, e)}
                >
                  <span className="guide-mark" aria-hidden="true">{mark}</span>
                  <span className="guide-text">{bubble.text || "（空）"}</span>
                  <span className="sr-only" id={`box-hint-${i}`}>
                    当前 x {gx.toFixed(2)}，y {gy.toFixed(2)}，宽 {gw.toFixed(2)}，高 {gh.toFixed(2)}。
                    方向键微调 0.01，按住 Shift 为 0.05。
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
