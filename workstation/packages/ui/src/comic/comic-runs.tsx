"use client";


import { api } from '../api';
import { useState } from "react";

/**
 * 变体组面板：管理「同一个项目，用不同风格各跑一组分格」。
 *
 * UI 取舍说明：
 *   需求原话里提过「左栏改成可折叠导航」，但那条已经被改成路由拆分
 *   （/comic 列表 + /comic/[name] 工作台），再塞一个左栏会跟「项目列表」这个
 *   概念打架 —— 用户分不清「在哪一层切」。所以这里用**顶部横向视图条**：
 *   一行就是「基准 + 各变体组」，点哪张卡就整页切到那一组，
 *   下面是分格/成品图/联络表三个 tab。层级只有两层，不会迷路。
 */

export interface RunSummary {
  id: string;
  title: string;
  styleTag: string;
  characterTag: string;
  panelCount: number;
  pageCount: number;
  generated: number;
  /** 出过图的具体格 id。待办队列靠它说「这一组还差哪几格」。 */
  generatedIds?: string[];
  composed: number;
  exports: number;
  createdAt: string;
  updatedAt: string;
  /** 组的封面：取它第一个已出图的格。没出过图就是 null。 */
  cover?: { image: string; thumb: string } | null;
}

/**
 * 组卡片上的可读标签。
 *
 * 原来直接把组 id（`op_art-20261010-015239`）当标题显示 —— 对人就是噪声：
 * 风格名后面拖着一串时间戳。这里拆成「风格名」+「创建时间 HH:MM」，
 * 完整 id 留在 title / aria-label 里，需要精确指认时仍拿得到。
 *
 * 基准卡没有时间戳，单独给名字。
 */
export function runLabel(run: string | null, createdAt: string | undefined, fallback: string) {
  if (!run) return { name: fallback, when: "" };
  // id 形状是 `<风格>-<YYYYMMDD>-<HHMMSS>`；但风格名里可能带连字符，
  // 所以从**尾部**解析时间戳，剩下的就是风格名。
  const m = /^(.*)-(\d{8})-(\d{6})$/.exec(run);
  if (!m) {
    const when = createdAt ? new Date(createdAt) : null;
    return {
      name: run,
      when: when && !Number.isNaN(when.getTime()) ? when.toLocaleString("zh-CN", { hour12: false, month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "",
    };
  }
  const [, style, ymd, hms] = m;
  const when = new Date(
    `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}T${hms.slice(0, 2)}:${hms.slice(2, 4)}:${hms.slice(4, 6)}`,
  );
  return {
    name: style,
    when: Number.isNaN(when.getTime())
      ? ""
      : when.toLocaleString("zh-CN", { hour12: false, month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }),
  };
}

export function ViewSwitcher({
  views,
  base,
  baseCover,
  current,
  onSelect,
}: {
  views: RunSummary[];
  base: { panelCount: number; generated: number; composed: number; styleTag: string; title: string };
  /** 基准项目自己的封面。基准不在 views 里，所以单独传。 */
  baseCover?: { image: string; thumb: string } | null;
  current: string | null;
  onSelect: (run: string | null) => void;
}) {
  const cards: {
    key: string;
    run: string | null;
    name: string;
    when: string;
    style: string;
    panelCount: number;
    generated: number;
    composed: number;
    exports?: number;
    cover?: { image: string; thumb: string } | null;
  }[] = [
    {
      key: "__base__",
      run: null,
      ...runLabel(null, undefined, "基准"),
      style: base.styleTag,
      panelCount: base.panelCount,
      generated: base.generated,
      composed: base.composed,
      cover: baseCover ?? null,
    },
    ...views.map((v) => ({
      key: v.id,
      run: v.id,
      ...runLabel(v.id, v.createdAt, v.styleTag),
      style: v.styleTag,
      panelCount: v.panelCount,
      generated: v.generated,
      composed: v.composed,
      exports: v.exports,
      cover: v.cover ?? null,
    })),
  ];

  return (
    <div className="view-strip">
      {cards.map((card) => {
        const active = card.run === current;
        const full = card.panelCount > 0 && card.generated === card.panelCount;

        return (
          <button
            key={card.key}
            type="button"
            className={active ? "view-card active" : "view-card"}
            onClick={() => onSelect(card.run)}
            /* 选中状态原来只有颜色；补上程序化状态，读屏才知道当前在哪一组 */
            aria-current={active ? "true" : undefined}
            aria-label={
              `${card.name}${card.when ? `（创建于 ${card.when}）` : ""}，` +
              `风格 ${card.style}，已出图 ${card.generated}/${card.panelCount} 格，成品 ${card.composed} 页` +
              (active ? "，当前所在分组" : "") +
              (card.run ? `。完整标识 ${card.run}` : "")
            }
            title={card.run ? `切到这一组：${card.run}` : "切回基准项目"}
          >
            {/*
              封面是这张卡片的**身份**。
              原来这里只有文字（还带着时间戳），7 个组看起来是 7 个一样的灰盒子，
              差别得"读"才知道。放上真实生成图之后，扫一眼就能分辨风格 ——
              而这个身份别的产品偷不走。
            */}
            <span className="vc-cover">
              {card.cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={card.cover.thumb} alt="" loading="lazy" />
              ) : (
                /* 没出过图的组：虚线占位，明确表示"还没跑"，而不是"跑失败了" */
                <span className="vc-cover-empty">未出图</span>
              )}
              {active ? <span className="vc-here">当前</span> : null}
            </span>

            <span className="vc-body">
              <span className="vc-title">
                <span className="view-name">{card.name}</span>
                {card.when ? <span className="vc-when">{card.when}</span> : null}
              </span>
              <span className="view-style">{card.style}</span>
              {/*
                进度用一条细进度条 + 一个数字，替代原来两个胶囊。
                原来「4/4 格」和「0 页」是两个 pill，得读两遍才知道进行到哪；
                而且 pill 在这个语境里是状态标签（在听/没在听），被借用成了计数器。
              */}
              <span className="vc-progress">
                <span className="vc-bar" aria-hidden="true">
                  <span style={{ width: `${card.panelCount ? Math.round((card.generated / card.panelCount) * 100) : 0}%` }} />
                </span>
                <span className={full ? "vc-count full" : "vc-count"}>
                  {card.generated}/{card.panelCount} 格
                </span>
              </span>
              <span className="vc-meta">
                {card.composed > 0 ? `${card.composed} 页成品` : "未拼页"}
                {card.exports ? ` · 导出 ${card.exports}` : ""}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * 建组表单：一次给多种风格各建一组。
 *
 * 默认勾上「复制基准的剧情与对白」：只换风格、其它保持不变，
 * 几组之间才有可比性 —— 这正是这个功能的主要用途。
 */
export function CreateRunsForm({
  project,
  styles,
  onCreated,
  onClose,
}: {
  project: string;
  styles: string[];
  onCreated: (runIds: string[]) => void;
  onClose: () => void;
}) {
  // comic_page 是「让模型画整页四格」的风格，与本流程相冲，默认不选
  const recommended = styles.filter((s) => s !== "comic_page");
  const [picked, setPicked] = useState<string[]>(recommended.slice(0, 2));
  const [copyScenes, setCopyScenes] = useState(true);
  const [reshuffleSeed, setReshuffleSeed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function toggle(style: string) {
    setPicked((prev) => (prev.includes(style) ? prev.filter((s) => s !== style) : [...prev, style]));
  }

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(api(`/comic/${encodeURIComponent(project)}/runs`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ styles: picked, copyScenes, reshuffleSeed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "建组失败");
      onCreated((data.runs ?? []).map((r: RunSummary) => r.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card create-runs">
      <header>
        <strong>按风格建组</strong>
        <button onClick={onClose}>收起</button>
      </header>
      <p className="muted">
        每种风格建一组：各自有独立的 <code>panels/</code>、<code>pages/</code>、
        <code>exports/</code>，所以各组出图、拼页、导出互不覆盖。建好后在下面切组编辑。
      </p>
      <div className="style-picker">
        {styles.map((style) => {
          const on = picked.includes(style);
          return (
            <button
              key={style}
              type="button"
              className={on ? "style-chip on" : "style-chip"}
              onClick={() => toggle(style)}
              /* 选中态原来只有颜色，没有程序化状态 —— 读屏听不出选没选 */
              aria-pressed={on}
              aria-label={
                style === "comic_page"
                  ? `${style}（整页四格风格，与一格一图流程相冲）`
                  : style
              }
            >
              {style}
              {style === "comic_page" ? <span className="warn-dot" aria-hidden="true">!</span> : null}
            </button>
          );
        })}
      </div>
      {picked.includes("comic_page") ? (
        <p className="warn-line">
          你选了 <code>comic_page</code>：它让模型自己画一整页四格，格数每次都不一样，
          跟本流程「一格一图 + 程序拼页」相冲。可以建来对比，但别指望能对齐格子。
        </p>
      ) : null}
      <div className="row">
        <label className="row check">
          <input type="checkbox" checked={copyScenes} onChange={(e) => setCopyScenes(e.target.checked)} />
          <span>复制基准的剧情与对白（只换风格，便于对比）</span>
        </label>
        <label className="row check">
          <input type="checkbox" checked={reshuffleSeed} onChange={(e) => setReshuffleSeed(e.target.checked)} />
          <span>给每格换新随机种子</span>
        </label>
      </div>
      <div className="row">
        <button className="primary" disabled={busy || !picked.length} onClick={() => void submit()}>
          {busy ? "建立中…" : `建 ${picked.length} 组`}
        </button>
        {!picked.length ? <span className="muted">先选至少一种风格。</span> : null}
      </div>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}
