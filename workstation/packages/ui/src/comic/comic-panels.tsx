"use client";


import { api } from '../api';
import { useCallback, useEffect, useRef, useState } from "react";
import { ImageLightbox, type LightboxImage } from "../image-lightbox";
import { DialogueEditor } from "./comic-fields.tsx";
import type { Dialogue } from "./comic-fields.tsx";
import { atFromCenter, dragResult, followOrigin, followTransform, normFromLocal, resizeAboutCenter, resizeBox } from "./dialogue-drag.ts";
import type { Point, ResizeEdge } from "./dialogue-drag.ts";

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
  mode?: "t2i" | "img2img" | "inpaint" | "edit" | null;
  /** 参考图取自哪一格；"" = 用这一格自己的当前图 */
  reference_panel?: string;
  /** 局部重画的遮罩（项目内相对路径，白色=重画） */
  mask?: string | null;
  /** 本格 denoise 覆盖；null = 继承 */
  denoise?: number | null;
  /** 本格 LoRA 强度缩放；null/undefined = 不覆盖（按 1 算） */
  lora_scale?: number | null;
  /** 解析后的生效值（格 > 篇 > 库），界面只用于显示 */
  resolvedMode?: "t2i" | "img2img" | "inpaint" | "edit";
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
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={onSelectAll}>全选</button>
        <button onClick={onClearSelection} disabled={!selected.length}>
          清空选择
        </button>
        {failed.length ? (
          <button
            type="button"
            className="btn-strong"
            disabled={busy}
            onClick={() => onRerunOne(failed[0])}
            title="逐个重跑失败的格"
          >
            有 {failed.length} 格失败
          </button>
        ) : null}
        <span className="text-ws-dim">
          {panels.filter((p) => p.generated).length}/{panels.length} 格已出图 · 点缩略图进详细编辑 ·
          卡片操作行可单独重跑
        </span>
      </div>

      <div className="grid gap-[10px] grid-cols-[repeat(auto-fill,minmax(190px,1fr))]">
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
                  <img alt={panel.id} src={panel.thumb} loading="lazy" />
                ) : (
                  <span className="text-ws-dim">无图</span>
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
                <label className="flex flex-wrap items-center gap-[5px]">
                  <input
                    type="checkbox"
                    checked={selectedSet.has(panel.id)}
                    onChange={() => onToggle(panel.id)}
                    aria-label={`选中 ${panel.id}`}
                  />
                  <strong>{panel.id}</strong>
                  <span className="text-ws-dim">#{index + 1}</span>
                </label>
                <span className="flex flex-wrap items-center gap-1">
                  <span
                    className={panel.generated ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-ok border-[#3f5a38]" : panel.unfilled ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-warn" : "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-dim"}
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
              <p className="text-ws-dim ov-sub">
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
        <span className="text-ws-dim">重跑前的旧图，最多留 5 版。点「采用」把这一版换回当前。</span>
      </div>
      <div className="takes-strip">
        {takes.map((t) => (
          <figure key={t.id} className="take">
            {/* 缩略图走同一套 assets 口，宽度限制住，不拉原图 */}
            <img src={t.thumb} alt={`${panelId} 的历史版本，种子 ${t.seed ?? "未知"}`} loading="lazy" />
            <figcaption>
              <span className="text-ws-dim">种子 {t.seed ?? "未知"}</span>
              {t.at ? (
                <span className="text-ws-dim">{new Date(t.at).toLocaleString("zh-CN", { hour12: false })}</span>
              ) : null}
            </figcaption>
            <div className="take-actions">
              <button
                type="button"
                className="flex-none border border-ws-border bg-ws-surface px-[7px] py-[1px] font-ws-mono text-[12px] text-ws-brand hover:border-ws-brand"
                onClick={() => onAdopt(t.id)}
                title="把这一版换回当前（旧的当前版会留在历史里）"
              >
                采用
              </button>
              {confirming === t.id ? (
                <>
                  <button type="button" className="flex-none border border-ws-border bg-ws-surface px-[7px] py-[1px] font-ws-mono text-[12px] text-ws-brand hover:border-ws-brand" onClick={() => onRemove(t.id)} title="确认删除这一版">
                    确认删
                  </button>
                  <button type="button" className="flex-none border border-ws-border bg-ws-surface px-[7px] py-[1px] font-ws-mono text-[12px] text-ws-brand hover:border-ws-brand" onClick={() => setConfirming(null)}>
                    取消
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="flex-none border border-ws-border bg-ws-surface px-[7px] py-[1px] font-ws-mono text-[12px] text-ws-brand hover:border-ws-brand"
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
  project,
  run,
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
  /** 真实气泡预览接口要的项目名与组名（预览按这一组的 spec/layout 画） */
  project: string;
  run: string | null;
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
  const [lightbox, setLightbox] = useState<LightboxImage | null>(null);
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
      setLightbox(null);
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
              <span className="text-[11.5px] text-ws-dim">版本</span>
              <button
                type="button"
                className={display === null ? "min-h-[26px] rounded-full border border-ws-border bg-ws-surface px-[9px] py-[3px] text-[12px] text-ws-brand" : "min-h-[26px] rounded-full border border-ws-border bg-ws-surface px-[9px] py-[3px] text-[12px] text-ws-dim"}
                onClick={() => onDisplayChange(null)}
                aria-pressed={display === null}
              >
                当前
              </button>
              {takes.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  className={display === t.id ? "min-h-[26px] rounded-full border border-ws-border bg-ws-surface px-[9px] py-[3px] text-[12px] text-ws-brand" : "min-h-[26px] rounded-full border border-ws-border bg-ws-surface px-[9px] py-[3px] text-[12px] text-ws-dim"}
                  onClick={() => onDisplayChange(t.id)}
                  aria-pressed={display === t.id}
                  title={`第 ${i + 1} 个旧版本 · 种子 ${t.seed ?? "未知"}${t.at ? ` · ${new Date(t.at).toLocaleString("zh-CN", { hour12: false })}` : ""}`}
                >
                  {i === 0 ? "上一版" : `更早 ${i}`}
                </button>
              ))}
            </>
          ) : (
            <span className="text-[11.5px] text-ws-dim">还没有旧版本（换种子重跑一次就会出现）</span>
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
            className="min-h-[26px] rounded-full border border-ws-border bg-ws-surface px-[9px] py-[3px] text-[12px] text-ws-dim rerun"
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
                className="min-h-[26px] rounded-full border border-ws-border bg-ws-surface px-[9px] py-[3px] text-[12px] text-ws-dim cmp-side"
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
                    className="min-h-[26px] rounded-full border border-ws-border bg-ws-surface px-[9px] py-[3px] text-[12px] text-ws-dim"
                    onClick={() => onDisplayChange(null)}
                    title="看回当前版"
                  >
                    看当前
                  </button>
                  <button
                    type="button"
                    className="min-h-[26px] rounded-full border border-ws-border bg-ws-surface px-[9px] py-[3px] text-[12px] text-ws-dim adopt"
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
                project={project}
                run={run}
                onFullscreen={setLightbox}
              />
            ) : (
              <span className="text-ws-dim">这一格还没有图</span>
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
                  project={project}
                  run={run}
                  onFullscreen={setLightbox}
                />
              ) : null}
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={showBubbles ? "toggle on" : "toggle"}
            onClick={() => setShowBubbles((v) => !v)}
            disabled={!panel.dialogue.length}
            /* 选中态原来只有颜色；标签虽然会变，但程序化状态仍应给出 */
            aria-pressed={showBubbles}
            title={
              panel.dialogue.length
                ? "在图上显示对白框 —— 成品里的气泡就画在这个框的位置和大小上。拖框内按中心移动，拖边框改大小"
                : "这一格还没有对白"
            }
          >
            {showBubbles ? "隐藏对白位置" : "显示对白位置"}
          </button>
          <span className="text-ws-dim">{panel.dialogue.length} 条</span>
        </div>
        <p className="text-ws-dim">
          第 {index + 1} / {total} 格 · {panel.id}
          {panel.bytes ? ` · ${(panel.bytes / 1024).toFixed(0)} KB` : ""}
        </p>
      </div>

      <div className="detail-right">
        <div className="flex flex-wrap items-center gap-2 justify-between">
          <span className="flex flex-wrap items-center gap-2">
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
          <span className={panel.generated ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-ok border-[#3f5a38]" : panel.unfilled ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-warn" : "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-dim"}>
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
        <span className="flex flex-wrap items-center gap-2 seed-row">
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
          <p className="m-0 rounded-lg border border-ws-warn/45 bg-ws-warn/10 px-2.5 py-2 text-[12.5px] leading-[1.55] seed-locked">
            这一格的种子被 <code>fixes.json</code> 锁定为 <code>{String(panel.fixed.seed)}</code>，
            优先级高于 <code>comic.json</code> —— 在这里直接改<strong>不会生效</strong>。
            <button type="button" className="flex-none border border-ws-border bg-ws-surface px-[7px] py-[1px] font-ws-mono text-[12px] text-ws-brand hover:border-ws-brand" onClick={onClearFix}>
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
            <span className="text-ws-dim">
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
                denoise:
                  v === "img2img"
                    ? (panel.denoise ?? panel.resolvedDenoise ?? 0.55)
                    : v === "inpaint"
                      ? (panel.denoise ?? 0.9)
                      : panel.denoise,
              });
            }}
          >
            <option value="">
              跟随全篇（{panel.resolvedMode === "img2img" ? "图生图" : panel.resolvedMode === "inpaint" ? "局部重画" : panel.resolvedMode === "edit" ? "参考编辑" : "文生图"}）
            </option>
            <option value="t2i">本格：文生图</option>
            <option value="img2img">本格：图生图（保构图）</option>
            <option value="inpaint">本格：局部重画（只改遮罩内）</option>
            <option value="edit">本格：参考编辑（保人物/画风）</option>
          </select>
        </label>

        {panel.mode === "inpaint" || panel.resolvedMode === "inpaint" ? (
          <label>
            遮罩（项目内相对路径，白色=重画）
            <input
              type="text"
              value={(panel as { mask?: string }).mask ?? ""}
              placeholder="masks/p01.png"
              onChange={(e) => onEdit({ mask: e.target.value } as Partial<PanelState>)}
            />
          </label>
        ) : null}

        {(panel.mode === "img2img" ||
          panel.mode === "inpaint" ||
          panel.mode === "edit" ||
          panel.resolvedMode === "img2img" ||
          panel.resolvedMode === "inpaint" ||
          panel.resolvedMode === "edit") ? (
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
              <p className="m-0 rounded-lg border border-ws-warn/45 bg-ws-warn/10 px-2.5 py-2 text-[12.5px] leading-[1.55]">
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
            <span className="text-ws-dim">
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
            <p className="text-ws-dim">
              种子 {compiled.seed} · 人设段来自
              {compiled.personaSource === "panel"
                ? "本格覆盖"
                : compiled.personaSource === "spec"
                  ? "全篇框"
                  : "词库默认"}
            </p>
            <pre className="m-0 max-h-[280px] overflow-auto whitespace-pre-wrap rounded-lg bg-ws-raised text-ws-text border border-ws-border px-2.5 py-2.5 font-ws-mono text-[12px]">{`[POSITIVE]\n${compiled.persona}\n+ ${compiled.scene}\n+ ${compiled.style}\n\n= ${compiled.positive}\n\n[NEGATIVE]\n${compiled.negative}`}</pre>
          </details>
        ) : null}

        <DialogueBlock dialogue={panel.dialogue} onChange={onDialogue} />
      </div>
      {lightbox ? <ImageLightbox image={lightbox} onClose={() => setLightbox(null)} /> : null}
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

// ---------------------------------------------------------------- 对白框落点

/**
 * 在分格图上叠出每条约对白的位置，并支持拖动。
 *
 * 这个框**就是成品里气泡的位置和大小**（不是示意图）：
 *   `scripts/comic/comic.py` 现在严格按 `at`/`size` 画气泡 —— 位置、宽高、圆角、尾巴
 *   都以它为准，文字也只在框内排（放不下就按框裁切，并在拼页日志里点名提示）。
 *   所以「拖了框、成品没变」不可能再发生；反过来说，框拖小了字就会被裁掉。
 *
 * 为什么不在浏览器里画出和成品一模一样的气泡：
 *   真正排版的是服务端 PIL，浏览器里没有那套字体度量；
 *   这里给的是同一个矩形的示意 + 头两行文字预览 + 尾巴尖落点。
 *   要看成品的真实外观，用操作区的「拼页」。
 *
 * 拖拽分三种：
 *   拖动框内  → 按中心平移（抓哪里都不会让左上角跳到指针上）
 *   拖动边框  → 改 size，对边钉住
 *   拖动圆点  → 改 tail（尾巴尖）
 * 三者都会换算回 0~1 的比例坐标，所以跟落版脚本用的是同一套值。
 * at 仍然是左上角：中心只在拖动换算里用，写进 comic.json 的还是左上角 + 宽高。
 */

const RESIZE_EDGES: ResizeEdge[] = ["n", "ne", "e", "se", "s", "sw", "w", "nw"];

function resizeTitle(edge: ResizeEdge): string {
  const name: Record<ResizeEdge, string> = {
    n: "上边",
    s: "下边",
    e: "右边",
    w: "左边",
    ne: "右上角",
    nw: "左上角",
    se: "右下角",
    sw: "左下角",
  };
  return `拖${name[edge]}改大小`;
}

/** 把手中心落在边或角上，CSS 再用 translate 把方块自身居中。 */
function resizeHandleStyle(edge: ResizeEdge, bx: number, by: number, bw: number, bh: number): React.CSSProperties {
  const right = bx + bw;
  const bottom = by + bh;
  const cx = bx + bw / 2;
  const cy = by + bh / 2;
  const pos: Record<ResizeEdge, [number, number]> = {
    n: [cx, by],
    s: [cx, bottom],
    e: [right, cy],
    w: [bx, cy],
    ne: [right, by],
    nw: [bx, by],
    se: [right, bottom],
    sw: [bx, bottom],
  };
  const [left, top] = pos[edge];
  return { left, top };
}

type BubbleDrag =
  | { kind: "tail"; index: number }
  /** 拖尾巴**起点**（气泡上出尾的地方）—— 与终点分开两个变体，判别式联合才能正确收敛 */
  | { kind: "tailFrom"; index: number }
  | { kind: "move"; index: number; originAt: Point; originSize: Point; originPointer: Point }
  | { kind: "resize"; index: number; edge: ResizeEdge; originAt: Point; originSize: Point };

/** 一条对白的真气泡预览图（服务端画的那张），连同它是按哪个矩形画的。 */
interface BubbleShot {
  index: number;
  at: [number, number];
  size: [number, number];
  url: string;
  need_h: number;
  box_h: number;
  clipped: boolean;
  /** 渲染器回报的尾巴几何：底边中点 / 尖 / 根部宽度（归一化） */
  tail: { base: [number, number]; tip: [number, number]; width: number } | null;
}

/**
 * 最近一次拿到的预览：`key` 是它对应的那串对白 JSON。
 * 当前对白与 key 不一样，就说明图落后于界面（正在拖 / 刚改完、请求还在路上）。
 */
interface ShotState {
  key: string;
  shots: BubbleShot[];
}
function BubblePreview({
  panel,
  visible,
  onDialogue,
  display,
  readOnly = false,
  project,
  run,
  onFullscreen,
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
  /** 预览接口要的项目名与组名 */
  project: string;
  run: string | null;
  /** 点击图片或右上角按钮时打开全屏 */
  onFullscreen?: (image: LightboxImage) => void;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [box, setBox] = useState({ left: 0, top: 0, width: 0, height: 0 });
  const [drag, setDrag] = useState<BubbleDrag | null>(null);
  const [shot, setShot] = useState<ShotState | null>(null);
  const [shotBusy, setShotBusy] = useState(false);

  /*
   * 真实气泡预览。
   *
   * 图上叠的不是「示意方块」，而是**服务端 PIL 照界面上当前值画出来的真气泡**
   * （`/comic/<项目>/preview` 经 `api()` 拼前缀，一条对白一张透明 PNG）。走同一份 draw_bubble，
   * 所以预览与成品不可能分叉 —— 浏览器里再实现一套排版必然分叉。
   *
   * 代价是每次都要起一次 Python（约 300ms），所以：
   *   · 拖动**过程中不发请求**：拖动时先把上一张真图按新矩形平移/缩放跟着指针走
   *     （移动是精确的，缩放会略微拉伸文字，松手后立刻换成真图）；
   *   · 松手、改文字、改开关时再请求，带 250ms 防抖，且只认最后一次响应。
   */
  const dlgKey = JSON.stringify(panel.dialogue);
  const shotSeq = useRef(0);
  /*
   * 最新一份 panel 的引用：松手时要把**当前**对白发出去，
   * 而事件回调闭包里的 panel 可能还是上一次渲染的那份（拖动刚结束、React 还没重渲染）。
   */
  const panelRef = useRef(panel);
  panelRef.current = panel;

  const loadShot = useCallback(
    async (key: string) => {
      const want = ++shotSeq.current;
      setShotBusy(true);
      try {
        const res = await fetch(
          api(`/comic/${encodeURIComponent(project)}/preview${run ? `?run=${encodeURIComponent(run)}` : ""}`),
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ panelId: panel.id, dialogue: panelRef.current.dialogue }),
          },
        );
        const data = (await res.json()) as { error?: string; shots?: BubbleShot[] };
        if (!res.ok) throw new Error(data.error ?? "预览失败");
        if (want !== shotSeq.current) return; // 期间又改过 → 这次的结果已经过时
        setShot({ key, shots: data.shots ?? [] });
      } catch {
        /* 预览失败不该打断编辑：留上一张图，输入照旧 */
      } finally {
        if (want === shotSeq.current) setShotBusy(false);
      }
    },
    // 对白不放进依赖：正文是现读 panelRef.current 的，靠 dlgKey 变化来触发重取
    [project, run, panel.id],
  );

  useEffect(() => {
    if (!visible || box.width <= 0) return;
    if (shot?.key === dlgKey) return;
    if (drag) return; // 拖动中不请求，松手时 endDrag 里立刻发一次
    const timer = window.setTimeout(() => void loadShot(dlgKey), 250);
    return () => window.clearTimeout(timer);
  }, [dlgKey, visible, box.width, drag, shot?.key, loadShot]);

  useEffect(
    () => () => {
      shotSeq.current += 1; // 卸载后到达的响应一律丢弃
    },
    [],
  );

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

  function capture(event: React.PointerEvent) {
    event.preventDefault();
    event.stopPropagation();
    try {
      (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    } catch {
      /* 指针已经松开时抓不住；移动事件仍会冒泡到舞台 */
    }
  }

  function boxOf(index: number): { at: Point; size: Point } | null {
    const bubble = panel.dialogue[index];
    if (!bubble) return null;
    return { at: bubble.at ?? [0.06, 0.05], size: bubble.size ?? [0.58, 0.18] };
  }

  function beginMove(index: number, event: React.PointerEvent) {
    const point = clientToNorm(event.clientX, event.clientY);
    const box = boxOf(index);
    if (!point || !box) return;
    capture(event);
    setDrag({ kind: "move", index, originAt: box.at, originSize: box.size, originPointer: point });
  }

  function beginResize(edge: ResizeEdge, index: number, event: React.PointerEvent) {
    const box = boxOf(index);
    if (!box) return;
    capture(event);
    setDrag({ kind: "resize", index, edge, originAt: box.at, originSize: box.size });
  }

  function beginDrag(kind: "tail" | "tailFrom", index: number, event: React.PointerEvent) {
    capture(event);
    const bubble = panel.dialogue[index];
    if (!bubble) return;
    /*
     * 第一次拖某个把手时，先把这个字段按界面上显示的位置写实：
     *   起点没设过 → 写气泡中心（虚线本来就从那儿画）
     *   终点没设过 → 写「气泡上边中间往外一点」（虚把手显示的位置）
     * 否则会「拖了但没反应」—— 拖动换算要有个起点值才算得下去。
     */
    const [gx, gy] = bubble.at ?? [0.06, 0.05];
    const [gw, gh] = bubble.size ?? [0.58, 0.18];
    const missing =
      kind === "tailFrom"
        ? !bubble.tail_from
        : !bubble.tail;
    if (missing) {
      const next = panel.dialogue.map((b) => ({ ...b }));
      const seed: Point =
        kind === "tailFrom"
          ? [gx + gw / 2, gy + gh / 2]
          : [gx + gw / 2, Math.max(0, gy - 0.06)];
      const pt = dragResult("tail", seed, [1, 1]);
      if (kind === "tailFrom") next[index].tail_from = pt;
      else next[index].tail = pt;
      onDialogue(next);
    }
    setDrag({ kind, index });
  }

  function onPointerMove(event: React.PointerEvent) {
    if (!drag) return;
    const point = clientToNorm(event.clientX, event.clientY);
    if (!point) return;
    const next = panel.dialogue.map((b) => ({ ...b }));
    const bubble = next[drag.index];
    if (!bubble) return;

    if (drag.kind === "tail" || drag.kind === "tailFrom") {
      const moved = dragResult("tail", point, bubble.size ?? [0.58, 0.18]);
      if (drag.kind === "tail") bubble.tail = moved;
      else bubble.tail_from = moved;
    } else if (drag.kind === "move") {
      const cx = drag.originAt[0] + drag.originSize[0] / 2 + (point[0] - drag.originPointer[0]);
      const cy = drag.originAt[1] + drag.originSize[1] / 2 + (point[1] - drag.originPointer[1]);
      bubble.at = atFromCenter([cx, cy], drag.originSize);
    } else {
      const resized = resizeBox(drag.edge, point, drag.originAt, drag.originSize);
      bubble.at = resized.at;
      bubble.size = resized.size;
    }
    onDialogue(next);
  }

  /**
   * 键盘微调：方向键移动，Shift 加大步长。
   *
   * 钳制与取整复用 dialogue-drag.ts 里那两个**已经有测试覆盖**的函数
   * （clampAt / clampPoint），不在这里另写一套边界逻辑 ——
   * 那套边界逻辑当初就是测试才发现 NaN 会写进 comic.json 的。
   */
  function nudge(kind: "box" | "tail" | "tailFrom", index: number, event: React.KeyboardEvent) {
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

    // 气泡位置/大小：尾巴两个把手在「还没设过」时都以它为基准（和界面上显示的一致）
    const [gx, gy] = bubble.at ?? [0.06, 0.05];
    const [gw, gh] = bubble.size ?? [0.58, 0.18];

    if (kind === "tail") {
      const [x, y] = bubble.tail ?? [gx + gw / 2, Math.max(0, gy - 0.06)];
      bubble.tail = dragResult("tail", [x + d[0], y + d[1]], [1, 1]);
    } else if (kind === "tailFrom") {
      const [x, y] = bubble.tail_from ?? [gx + gw / 2, gy + gh / 2];
      bubble.tail_from = dragResult("tail", [x + d[0], y + d[1]], [1, 1]);
    } else if (event.altKey) {
      const [x, y] = bubble.at ?? [0.06, 0.05];
      const size = bubble.size ?? [0.58, 0.18];
      const resized = resizeAboutCenter([x, y], size, d[0], d[1]);
      bubble.at = resized.at;
      bubble.size = resized.size;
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
    /*
     * 松手立刻要一次真图：拖动过程中不发请求（一次预览要起一个 Python 进程），
     * 但松手后必须马上对齐 —— 不然界面上留着的是几何变换后的近似图。
     * 用 setTimeout(0) 而不是直接调：等 React 把最后一帧的拖动结果刷进 state，
     * panelRef 里才是真正的最新值。
     */
    window.setTimeout(() => void loadShot(JSON.stringify(panelRef.current.dialogue)), 0);
  }

  const overlaid = visible && box.width > 0;
  const active = drag !== null;
  const stageClass = [
    "bubble-stage",
    "group",
    active ? "dragging" : "",
    drag?.kind === "resize" ? `resize-${drag.edge}` : "",
    readOnly ? "readonly" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const openFullscreen = () => {
    if (!shownImage || !onFullscreen) return;
    onFullscreen({
      src: shownImage,
      alt: shown ? `${panel.id} 的历史版本` : panel.id,
    });
  };

  return (
    <div
      className={stageClass}
      onPointerMove={readOnly ? undefined : onPointerMove}
      onPointerUp={readOnly ? undefined : endDrag}
      onPointerCancel={readOnly ? undefined : endDrag}
    >
      <img
        ref={imgRef}
        alt={shown ? `${panel.id} 的历史版本` : panel.id}
        src={shownImage ?? ""}
        draggable={false}
        onLoad={measure}
        onClick={openFullscreen}
        className="cursor-zoom-in"
      />
      {shownImage && onFullscreen ? (
        <button
          type="button"
          onClick={openFullscreen}
          className="absolute right-2 top-2 z-10 inline-flex size-8 items-center justify-center rounded-md border-ws-border bg-ws-surface text-ws-text transition-colors hover:bg-ws-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          aria-label="全屏查看这张图"
          title="全屏查看（也可以直接点图片）"
        >
          <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M7.5 3.5H3.5v4M12.5 3.5h4v4M7.5 16.5H3.5v-4M12.5 16.5h4v-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      ) : null}
      {/*
        闪切时不能有过渡动画 —— 任何淡入都会把"两张图的差别"糊掉，
        而看出差别正是这个交互唯一的用途。
      */}
      {shown ? <span className="absolute left-1.5 top-1.5 text-[11px] font-semibold">历史版</span> : null}
      {shotBusy && visible ? <span className="absolute left-1.5 top-1.5 text-[11px] font-semibold preview-busy">预览更新中…</span> : null}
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
            const tailOff = Boolean(bubble.no_tail);
            // 尾巴起点：自己定过就用它；没定过用渲染器回报的底边中点（见 lineFrom）
            const from = bubble.tail_from ?? [gx + gw / 2, gy + gh / 2];
            const fromX = from[0] * box.width;
            const fromY = from[1] * box.height;
            /*
             * 还没设过尾巴时也给一个**虚的**终点把手（在气泡上边中间往外一点）：
             * 「＋ 加对白」新建的那条本来就没有 tail，早先这时一个圆点都不显示，
             * 于是尾巴只能靠手打坐标才能建出来 —— 拖一下才是自然的做法。
             * 拖它（或按方向键）就把 tail 真正写进 comic.json。
             */
            const hasTail = Boolean(tail);
            const effTip = tail ?? [gx + gw / 2, Math.max(0, gy - 0.06)];
            const tipX = tailOff ? null : effTip[0] * box.width;
            const tipY = tailOff ? null : effTip[1] * box.height;
            const mark = i < 26 ? String.fromCharCode(65 + i) : String(i + 1);
            const thisShot = shot?.shots.find((s) => s.index === i) ?? null;
            // 这张真图是按 s.at/s.size 画的；当前值不一样就说明它还没跟上（正在拖）
            const shotStale =
              thisShot !== null &&
              (thisShot.at[0] !== gx || thisShot.at[1] !== gy || thisShot.size[0] !== gw || thisShot.size[1] !== gh);
            const transform = shotStale
              ? followTransform(
                  { at: thisShot!.at, size: thisShot!.size },
                  { at: [gx, gy], size: [gw, gh] },
                  box,
                )
              : undefined;
            /*
             * 那条虚线画在**渲染器回报的尾巴中线**上：底边中点 → 尖。
             *
             * 为什么不按「气泡中心 → 尖」画：没设过 tail_from 时，渲染器会把底边中心
             * 自动贴在「离尖最近的那条边」上（还要往气泡里躲一点），那时的中线并不经过
             * 气泡中心 —— 照着气泡中心画，线就和真实尾巴错开了（用户就是这么发现的）。
             * 起点自己定过（tail_from）时，中线本来就从它出发，用当前值画即可跟手。
             */
            const liveFrom = bubble.tail_from ?? null;
            const lineFrom = liveFrom
              ? [liveFrom[0] * box.width, liveFrom[1] * box.height]
              : thisShot?.tail
                ? [thisShot.tail.base[0] * box.width, thisShot.tail.base[1] * box.height]
                : [fromX, fromY];

            const ts = thisShot?.tail ?? null;
            const frameOff = ts === null ? 50 : Math.max(18, ts.width * box.width * 0.6);
            const fb1x = ts ? ts.base[0] * box.width : 0;
            const fb1y = ts ? ts.base[1] * box.height : 0;
            const ftx = ts ? ts.tip[0] * box.width : 0;
            const fty = ts ? ts.tip[1] * box.height : 0;

            return (
              <div key={i}>
                {/*
                  真气泡：服务端 PIL 照界面上当前值画的透明 PNG，按「框」的比例铺满整格。
                  拖动时它先按新矩形做几何变换跟着指针走（见 followTransform），
                  真图回来后就对齐了 —— 所以你调整的就是实际样式本身。
                */}
                {thisShot ? (
                  <div
                    className={shotStale ? "bubble-shot following" : "bubble-shot"}
                    style={{
                      left: 0,
                      top: 0,
                      width: box.width,
                      height: box.height,
                      // 缩放要绕「这张图里那条气泡的左上角」，不是绕整格中心
                      transformOrigin: followOrigin({ at: thisShot.at }, box),
                      transform,
                    }}
                  >
                    <img alt="" src={thisShot.url} draggable={false} />
                  </div>
                ) : null}
                {/*
                  尾巴中线（渲染器回报的真实轴线）+ 根部宽度那两条短线。
                  宽度线只在「有真图」时画：它要的就是成品里那个宽度，不靠界面自己算。
                */}
                {!tailOff && tail && lineFrom ? (
                  <svg className="bubble-tail-svg" width={box.width} height={box.height} aria-hidden="true">
                    <line
                      x1={lineFrom[0]}
                      y1={lineFrom[1]}
                      x2={tail[0] * box.width}
                      y2={tail[1] * box.height}
                      stroke="rgba(224,164,90,0.95)"
                      strokeWidth="2"
                      strokeDasharray="5 4"
                    />
                    {ts && !shotStale ? (
                      <>
                        <line
                          x1={fb1x - frameOff}
                          y1={fb1y}
                          x2={fb1x + frameOff}
                          y2={fb1y}
                          stroke="rgba(224,164,90,0.85)"
                          strokeWidth="2"
                        />
                        <line
                          x1={ftx - frameOff}
                          y1={fty}
                          x2={ftx + frameOff}
                          y2={fty}
                          stroke="rgba(224,164,90,0.85)"
                          strokeWidth="2"
                        />
                      </>
                    ) : null}
                  </svg>
                ) : null}
                {tipX !== null && tipY !== null ? (
                  <>
                    <span
                      className={hasTail ? "bubble-tail-dot" : "bubble-tail-dot unset"}
                      style={{ left: tipX, top: tipY }}
                      title={
                        hasTail
                          ? `第${i + 1}条尾巴终点：拖动，或用方向键微调（Shift 加大步长）`
                          : `第${i + 1}条还没设尾巴：拖这个圆点（或按方向键）就加上一条`
                      }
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
                      aria-roledescription="对白尾巴终点"
                      aria-label={`第 ${i + 1} 条对白的尾巴终点`}
                      aria-describedby={`tail-hint-${i}`}
                      onKeyDown={(e) => nudge("tail", i, e)}
                    >
                      <span className="sr-only" id={`tail-hint-${i}`}>
                        当前 x {tail?.[0]?.toFixed(2) ?? "0.50"}，y {tail?.[1]?.toFixed(2) ?? "0.50"}。
                        方向键微调 0.01，按住 Shift 为 0.05。
                      </span>
                    </span>
                    <span
                      className={liveFrom ? "bubble-tail-dot from" : "bubble-tail-dot from unset"}
                      style={{ left: lineFrom[0], top: lineFrom[1] }}
                      title={
                        liveFrom
                          ? `第${i + 1}条尾巴起点：尾巴从这儿出去（气泡里那截会被盖住）。拖动，或用方向键微调`
                          : `第${i + 1}条还没定过尾巴起点：成品会自动贴离终点最近的那条边（图上这个位置就是它）。拖一下就固定下来`
                      }
                      onPointerDown={readOnly ? undefined : (e) => beginDrag("tailFrom", i, e)}
                      tabIndex={0}
                      aria-roledescription="对白尾巴起点"
                      aria-label={`第 ${i + 1} 条对白的尾巴起点`}
                      aria-describedby={`tail-from-hint-${i}`}
                      onKeyDown={(e) => nudge("tailFrom", i, e)}
                    >
                      <span className="sr-only" id={`tail-from-hint-${i}`}>
                        当前 x {(lineFrom[0] / Math.max(1, box.width)).toFixed(2)}，
                        y {(lineFrom[1] / Math.max(1, box.height)).toFixed(2)}。方向键微调 0.01，按住 Shift 为 0.05。
                      </span>
                    </span>
                  </>
                ) : null}
                <div
                  className={[
                    "guide-box",
                    bubble.kind === "narration" ? "narration" : "",
                    bubble.no_fill ? "bare" : "",
                    readOnly ? "readonly" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  style={{ left: bx, top: by, width: bw, height: bh }}
                  title={
                    `第${i + 1}条：图上这个就是成品里的气泡（服务端 PIL 画的）。` +
                    (bubble.no_fill ? "这条关掉了白底：成品里只有文字 + 白描边，不画气泡。" : "") +
                    "拖框内按中心移动；拖边框上的方块改某一边；方向键移动，Alt+方向键改大小"
                  }
                  onPointerDown={readOnly ? undefined : (e) => beginMove(i, e)}
                  // 键盘：方向键移动中心，Alt+方向键以中心为锚改大小
                  tabIndex={0}
                  /* 同尾巴尖：二维控制不加 role="slider"，改成角色描述 + 描述性读数 */
                  aria-roledescription="对白位置框"
                  aria-label={`第 ${i + 1} 条对白（${bubble.kind ?? "speech"}）`}
                  aria-describedby={`box-hint-${i}`}
                  onKeyDown={(e) => nudge("box", i, e)}
                >
                  <span className="guide-mark" aria-hidden="true">{mark}</span>
                  <span className="guide-center" aria-hidden="true" />
                  {thisShot?.clipped ? (
                    <span
                      className="guide-warn"
                      title={`这条台词放不进框：${Math.round(thisShot.need_h)}px 的字要装在 ${Math.round(thisShot.box_h)}px 的框里，超出的部分成品里不画。把框拖高一点或缩短台词。`}
                    >
                      放不下
                    </span>
                  ) : null}
                  <span className="sr-only" id={`box-hint-${i}`}>
                    当前左上角 x {gx.toFixed(2)}，y {gy.toFixed(2)}，宽 {gw.toFixed(2)}，高 {gh.toFixed(2)}。
                    拖框内按中心移动。方向键移动 0.01，按住 Shift 为 0.05。
                    Alt 加方向键以中心为锚改宽高。拖边框上的方块改某一边。
                  </span>
                </div>
                {readOnly
                  ? null
                  : RESIZE_EDGES.map((edge) => (
                      <span
                        key={edge}
                        className={
                          bubble.kind === "narration" ? `guide-handle ${edge} narration` : `guide-handle ${edge}`
                        }
                        style={resizeHandleStyle(edge, bx, by, bw, bh)}
                        title={resizeTitle(edge)}
                        aria-label={`第 ${i + 1} 条${resizeTitle(edge)}`}
                        onPointerDown={(e) => beginResize(edge, i, e)}
                      />
                    ))}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
