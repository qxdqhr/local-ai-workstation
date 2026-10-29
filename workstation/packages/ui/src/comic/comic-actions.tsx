"use client";

import { useEffect, useState } from "react";
import type { ValidationReport } from '@ws/core/comic';

/**
 * 操作区 —— 右侧悬浮窗（高 z-index，可折叠）
 *
 * 每个按钮都配一句说明。之前只写「拼页」「联络表」「校验」「漂移」，
 * 不点一次根本猜不到是干什么的，这是当时反馈里最直接的一条。
 *
 * ---------------------------------------------------------------------------
 * 重排（impeccable critique 的 P1-6 / 启发式「美观与极简」只拿 1 分）：
 *
 * 原来这里是**一列 7~9 个等权重的宽按钮，每个下面挂 2~3 行常驻说明**，
 * 约 900px 内容塞进 300px 宽的框，是整页最响的物件 —— 而真正在做的活
 * （分格图）反而被挤到次要位置。评审的话是「最响的常驻物件不该是一个命令堆」。
 *
 * 现在按**意图**分成四层，每层最多露 1 个主操作：
 *   1) 主操作（大字、只有一个）  —— 按当前阶段自动选：出图 / 拼页 / 去导出
 *   2) 修（次）                  —— 重跑、换种子
 *   3) 出图以外（次）            —— 联络表
 *   4) 诊断（默认收起）          —— 校验、漂移；有错误时自动展开
 *
 * 说明文字从「常驻」改成 hover 的 title + 键盘可读的 aria-describedby：
 * 「一个按钮一句永久显示的解释」本身就是噪音源。
 * ---------------------------------------------------------------------------
 */

const HELP = {
  save: "把当前编辑写回项目的 comic.json。不按保存就不落盘。",
  generate: "按顺序给「还没出图」的格出图，已有的格自动跳过。一格约 1 分钟。",
  rerun:
    "强制重新出图：勾了哪几格就重跑哪几格，一格没勾就全部重跑。注意同样的种子 + 同样的提示词" +
    "必然出一样的图 —— 想看到不同结果，把上面的「换新种子」打开。",
  reshuffle:
    "重跑时给每一格换一个新的随机种子，并写回 comic.json，同时记进 fixes.json（留痕）。" +
    "种子是采样锚点，同一个种子只会重现同一张图；换种子才能换构图。" +
    "注意 fixes.json 的优先级高于 comic.json —— 已经记进去的格，之后要改种子得改 fixes.json。",
  compose:
    "落版。把每格按两格一页拼成成品页，并把中文对白气泡、旁白框叠上去。" +
    "对白由 PIL 绘制，不交给模型 —— 底模写中文必糊。",
  contact:
    "出联络表。把全部分格缩略图拼成一张总览图，用来一眼找出哪格构图崩了，" +
    "好决定重跑哪几格。不改动任何原图。",
  validate:
    "契约校验。检查人设段/风格段是否逐字唯一、剧情段有没有重复、有没有没填的画面描述。" +
    "纯 CPU，秒级。",
  drift:
    "配色漂移度量。统计每格红棕发像素的色相，算跨格的圆标准差。" +
    "只覆盖配色，脸型比例不在指标内。纯 CPU。",
} as const;

export interface ActionState {
  comfyOnline: boolean;
  running: boolean;
  dirty: boolean;
  busy: string;
  selectedCount: number;
  panelCount: number;
  generatedCount: number;
  /** 已拼好的成品页数 / 总页数 —— 决定主操作该不该是「拼页」 */
  pagesDone: number;
  pagesTotal: number;
  /**
   * 有分格图比成品页更新 —— 说明重跑过分格，页已经过期。
   *
   * 为什么要这个：`pagesDone === pagesTotal` 只说明「页都在」，
   * 不说明「页是最新的」。重跑一格之后页数没变，光看数量会让主操作自信地写着
   * 「导出成品（4 页）」，而导出的 zip 里是**重跑之前**的格。
   */
  pagesStale: boolean;
  report: ValidationReport | null;
  /**
   * 每格实测耗时（秒），来自当前作业的均值；没有作业时传 0。
   *
   * 为什么要在按钮上写耗时（critique 的 P2）：
   * 「生成全部 4 格」是全场最贵的动作（4 格 × 45~57 秒 ≈ 4 分钟 GPU），
   * 却是摩擦最小的 —— 不确认、不预估、没撤销。
   * 这里不加确认弹窗（那会给高频动作添堵），而是把**代价写在按钮上**。
   */
  secondsPerPanel: number;
}

/**
 * 这批格大约要跑多久（分钟）。返回 0 表示估不出来（没有实测数据）。
 *
 * 用**这个作业自己的实测均值**而不是硬编码常数 —— 同一台机器上不同
 * 分辨率/步数的耗时差别很大。没有实测值时宁可不显示，也不编一个数。
 */
function estMinutes(secondsPerPanel: number, count: number): number {
  if (!secondsPerPanel || secondsPerPanel <= 0 || count <= 0) return 0;
  return Math.max(1, Math.round((secondsPerPanel * count) / 60));
}

export default function ComicActions({
  state,
  part = "all",
  currentGroup,
  onSave,
  onGenerate,
  onRerun,
  onCompose,
  onContact,
  onValidate,
  onDrift,
  onGotoPages,
  onCancel,
}: {
  state: ActionState;
  part?: "all" | "primary" | "advanced";
  currentGroup?: string;
  onSave: () => void;
  onGenerate: () => void;
  /** reshuffle = true 时给参跑的每一格换新随机种子 */
  onRerun: (reshuffle: boolean) => void;
  onCompose: () => void;
  onContact: () => void;
  onValidate: () => void;
  onDrift: () => void;
  /** 跳到成品图 tab（主操作轮到「导出」时用） */
  onGotoPages: () => void;
  onCancel: () => void;
}) {
  const [open, setOpen] = useState(true);
  const [reshuffle, setReshuffle] = useState(true);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [showRerun, setShowRerun] = useState(false);

  useEffect(() => {
    /*
     * 默认**展开**（所有宽度）。
     *
     * 这里原来写的是「窄屏（<1100px）默认折叠」，理由在当时成立：
     * 那条面板是 `position: fixed` 的浮层，实测在 1000px 视口下占 82% 视口高，
     * 不收起就会盖住正文。
     *
     * 但现在面板已经并入左栏、是文档流里的普通卡片，而 ≤700px 时整页也恢复成
     * 正常滚动 —— 再默认折叠就只剩一个 "« 操作" 小条，主按钮被埋到文档靠下的位置
     * （critique 第 4 轮实测：约在 1300px 处，8 张组卡片之后，而真正要干活的
     * 分格网格还在它下面）。那正是「主操作够不着」这条 P1 换个形态复发。
     *
     * 用户显式选过就仍然以用户的为准（localStorage 有记录时不覆盖）。
     */
    const stored = window.localStorage.getItem("comic.actions.collapsed");
    if (stored !== null) setOpen(stored !== "1");
    // 默认打开「换新种子」：重跑却出一样的图是最常见的新手坑
    setReshuffle(window.localStorage.getItem("comic.rerun.reshuffle") !== "0");
  }, []);

  // 有校验错误就把诊断撑开 —— 错误会挡住出图，藏起来等于让人找不到原因
  const hasErrors = Boolean(state.report && state.report.errors.length);
  useEffect(() => {
    if (hasErrors) setShowDiagnostics(true);
  }, [hasErrors]);

  function setOpenPersist(next: boolean) {
    setOpen(next);
    window.localStorage.setItem("comic.actions.collapsed", next ? "0" : "1");
  }

  function setReshufflePersist(next: boolean) {
    setReshuffle(next);
    window.localStorage.setItem("comic.rerun.reshuffle", next ? "1" : "0");
  }

  const blocked = state.running || Boolean(state.busy);
  const missing = Math.max(0, state.panelCount - state.generatedCount);
  const allPanelsDone = state.panelCount > 0 && missing === 0;
  const pagesPending = Math.max(0, state.pagesTotal - state.pagesDone);
  const pagesComposed = state.pagesTotal > 0 && pagesPending === 0;

  /**
   * 当前阶段的唯一主操作。
   *
   * 排序原则：**下一步真正该做的事优先，且不要用不相关的理由挡住它。**
   *
   * 这里踩过一个坑：早先我把「ComfyUI 没在听」放在最前面判断，结果是
   * 所有格都出好图、页也拼好了、只想导出 —— 却因为 ComfyUI 关着而看到一个
   * 灰的「ComfyUI 没在听」。把「做不了下一步」当成了「做不了所有事」。
   *
   * 事实上只有**出图**需要 ComfyUI；**拼页和导出都不需要 GPU**。
   * 所以顺序是：
   *   1. 页齐了            → 导出（不需要 GPU）
   *   2. 格齐了            → 拼页（不需要 GPU，ComfyUI 关着也能干）
   *   3. 有格没出 + 服务在   → 出图
   *   4. 有格没出 + 服务关   → 提示去启 ComfyUI（此时确实卡住了）
   */
  const primary: {
    key: "generate" | "compose" | "export" | "offline";
    label: string;
    hint: string;
    disabled: boolean;
    run: () => void;
    tone: "primary" | "muted";
  } = pagesComposed && state.pagesStale
    ? {
        /*
         * 页数齐了，但有分格比重拼之后更新过 —— 页是过期的。
         * 这时候不能把「导出成品」当主操作：导出的会是旧格。
         * 主操作改回「拼页」，并把原因写在按钮上（否则用户不知道为什么又要拼一次）。
         */
        key: "compose",
        /*
         * 按钮上是**该做什么**，原因放 hint。
         * 原来这里写的是「重跑后需重新拼页」—— 那是一句状态抱怨，
         * 却占着整页最响、语义为「下一步做这个」的位置（critique 的 P1）：
         * 用户看到的是「出问题了」，而不是「点我」。
         */
        label: "重新拼页",
        hint: "有分格比重拼之后更新过，现在导出会拿到重跑之前的格。先再拼一次页。",
        disabled: blocked,
        run: onCompose,
        tone: "primary",
      }
    : pagesComposed
      ? {
          key: "export",
          label: `导出成品（${state.pagesDone} 页）`,
          hint: "成品页已经齐了。导出不需要 GPU，按钮在「成品图」tab 里。",
          disabled: false,
          run: onGotoPages,
          tone: "primary",
        }
      : allPanelsDone
        ? {
            key: "compose",
            label: pagesPending < state.pagesTotal ? `拼页（还差 ${pagesPending} 页）` : `拼页（${state.pagesTotal} 页）`,
            hint: HELP.compose + "拼页不需要 GPU，ComfyUI 关着也能拼。",
            disabled: blocked,
            run: onCompose,
            tone: "primary",
          }
        : !state.comfyOnline
          ? {
              key: "offline",
              /* 同上：按钮说做什么，原因放 hint —— 不能把「服务没开」当按钮标签 */
              label: "启动 ComfyUI 后出图",
              hint: `还有 ${missing} 格没出图，出图必须先启 ComfyUI。去「概览」的流程图里把它启动再回来。`,
              disabled: true,
              run: () => {},
              tone: "muted",
            }
          : {
              key: "generate",
              label:
                (state.generatedCount ? `生成缺的 ${missing} 格` : `生成全部 ${state.panelCount} 格`) +
                (estMinutes(state.secondsPerPanel, missing || state.panelCount)
                  ? ` · 约 ${estMinutes(state.secondsPerPanel, missing || state.panelCount)} 分钟`
                  : ""),
              hint: HELP.generate,
              disabled: blocked,
              run: onGenerate,
              tone: "primary",
            };

  const main = (<div className="acts-bottom">
        {currentGroup ? <strong>{currentGroup}</strong> : null}
        <button
          className={primary.tone === "primary" ? "btn-strong big" : "big"}
          disabled={primary.disabled}
          onClick={primary.run}
          title={primary.hint}
          aria-describedby="act-primary-hint"
        >
          {primary.label}
        </button>
        <button
          disabled={!state.dirty || state.busy === "save"}
          onClick={onSave}
          title={HELP.save}
        >
          {state.busy === "save" ? "保存中…" : state.dirty ? "保存" : "已保存"}
        </button>
        <button disabled={blocked} onClick={onContact} title={HELP.contact}>
          联络表
        </button>
        {state.dirty ? <span className="inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-warn">未保存</span> : null}
        {hasErrors ? <span className="inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-bad">{state.report!.errors.length} 个错误</span> : null}
        {/*
          说明始终留在可访问树里（aria-describedby 指向它），
          但视觉上只在 hover/focus 主操作时出现 ——
          「一个按钮一句永久显示的解释」本身就是噪音源。
          之前这里只有 title：指针能用，屏幕阅读器读不到（critique 第二轮 P1-5）。
        */}
        <span id="act-primary-hint" className="sr-only">{primary.hint}</span>
      </div>);
  if (part === 'primary') return <section aria-label="漫画主操作" className="comic-primary-row">{main}</section>;

  // 折叠态也把当前主操作带出来，否则收起来就完全不知道下一步该干嘛
  if (!open) {
    return (
      <div className="comic-actions collapsed">
        <button
          className="collapse-btn"
          onClick={() => setOpenPersist(true)}
          title={part === 'advanced' ? '展开高级操作' : `展开操作区（当前：${primary.label}）`}
        >
          « 操作
          {part === 'advanced' ? <span>高级操作</span> : <span className="collapsed-next">{primary.label}</span>}
        </button>
      </div>
    );
  }

  /*
   * ⚠️ 返回的是**两个兄弟节点**（fragment），不是一个包起来的框。
   *
   * 为什么必须这样：`position: sticky` 会被**父元素的盒子**夹住 ——
   * 它只能在父元素的高度范围内浮动。所以主操作条**不能**待在 `.comic-actions`
   * 里面（那个盒子只有约 308px 高），必须与它平级，才能相对左栏（真正的滚动容器）
   * 钉在可视区底部。实测：留在里面时，左栏得滚到底才看得见主按钮。
   */
  return (
    <>
      {part === 'all' ? main : null}

      <div className="comic-actions">
        <header>
        <strong>操作</strong>
        <button className="collapse-btn" onClick={() => setOpenPersist(false)} title="折叠操作区">
          »
        </button>
      </header>

      {/*
        ✅ 主操作条：**整块不可分割地钉在左栏底部**。
        里面除了主按钮，还放了「保存 / 联络表」与关键状态。

        为什么要把它们从下面那个面板里**拆出来**：
        之前试过两种做法都不行 ——
        只钉主按钮那一行：`position: sticky` 会被父元素的盒子夹住（父级只有 43px 高），等于没生效；
        整个面板 sticky：面板高约 280px，必然遮住左栏中段。
        拆开之后钉住的只有这一条（约 90px），不会遮住任何东西。

        一字排开也是有意的：主按钮原本是 `wide`（整行）80px，
        在栏底长驻会像一条横幅；收到自然宽度就只剩下真正需要常驻的东西。
      */}

      {/*
        主操作的说明。放在**正常流**里，不放常驻条 ——
        `.hint.on-demand` 是「1×1 裁剪、focus/hover 才展开」的技巧，
        在常驻条的嵌套 flex 里怎么调都会把条撑高或压住按钮。
        它靠 id 与主按钮的 aria-describedby 关联，位置在哪都成立。
      */}
      <p className="m-0 mb-[7px] text-[11.5px] leading-[1.5] text-ws-dim on-demand">
        {primary.hint}
      </p>

      {/* ---- 状态（不需要常驻，留在正常流里） ---- */}
      <div className="acts-status">
        <span className={state.comfyOnline ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-ok border-[#3f5a38]" : "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-bad"}>
          ComfyUI {state.comfyOnline ? "在听" : "没在听"}
        </span>
        <span className="text-ws-dim">
          {state.generatedCount}/{state.panelCount} 格已出图
        </span>
        {state.selectedCount ? <span className="inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-warn">选中 {state.selectedCount} 格</span> : null}
      </div>

      {/* ---- 3) 重跑（低频，折起来） ---- */}
      <div className="grid gap-[3px]">
        <button
          className="disclosure"
          onClick={() => setShowRerun((v) => !v)}
          aria-expanded={showRerun}
        >
          {showRerun ? "▾" : "▸"} 重跑 / 换种子
        </button>
        {showRerun ? (
          <div className="grid gap-[3px] rounded-lg bg-ws-surface/55 px-2 py-1.5">
            <label className="flex flex-wrap items-center gap-2 reshuffle-row">
              <input
                type="checkbox"
                checked={reshuffle}
                onChange={(e) => setReshufflePersist(e.target.checked)}
              />
              <span>重跑时换新种子</span>
            </label>
            <p className="m-0 mb-[7px] text-[11.5px] leading-[1.5] text-ws-dim">{HELP.reshuffle}</p>
            <button className="w-full text-center" disabled={!state.comfyOnline || blocked} onClick={() => onRerun(reshuffle)} title={HELP.rerun}>
              {state.selectedCount ? `重跑选中的 ${state.selectedCount} 格` : "全部重跑"}
              {reshuffle ? "（换种子）" : ""}
            </button>
            <p className="m-0 mb-[7px] text-[11.5px] leading-[1.5] text-ws-dim">{HELP.rerun}</p>
          </div>
        ) : null}
      </div>

      {/* ---- 4) 诊断（默认收起；有错误自动展开） ---- */}
      <div className="grid gap-[3px] border-t border-ws-border pt-[9px]">
        <button
          className="disclosure"
          onClick={() => setShowDiagnostics((v) => !v)}
          aria-expanded={showDiagnostics}
        >
          {showDiagnostics ? "▾" : "▸"} 诊断
          {hasErrors ? <span className="inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-bad">有错误</span> : null}
        </button>
        {showDiagnostics ? (
          <div className="grid gap-[3px] rounded-lg bg-ws-surface/55 px-2 py-1.5">
            <div className="acts-row">
              <button className="flex-1 text-center" disabled={blocked} onClick={onValidate} title={HELP.validate}>
                校验
              </button>
              <button className="flex-1 text-center" disabled={blocked} onClick={onDrift} title={HELP.drift}>
                漂移
              </button>
            </div>
            {state.report ? (
              <p className="m-0 mb-[7px] text-[11.5px] leading-[1.5] text-ws-dim">
                {state.report.ok ? "契约成立。" : `${state.report.errors.length} 个错误，详情见页面上方的校验面板（可点跳转）。`}
                人设段 {state.report.distinctSegments.persona} · 风格段 {state.report.distinctSegments.style} ·
                剧情段 {state.report.distinctSegments.scene} · 种子 {state.report.distinctSegments.seed}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {state.running ? (
        <div className="grid gap-[3px] border-t border-ws-border pt-[9px]">
          <button className="w-full text-center btn-danger" onClick={onCancel} title="打断正在跑的那一格，已出的图保留。">
            取消当前作业
          </button>
        </div>
      ) : null}
      </div>
    </>
  );
}
