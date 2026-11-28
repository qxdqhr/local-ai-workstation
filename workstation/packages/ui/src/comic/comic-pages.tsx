"use client";


import { api } from '../api';
import { useState } from "react";
import { PageEmpty } from '../shared/ui/page-feedback';
import { Button } from '../primitives';

/** 成品图 tab：拼好页的成品页。点缩略图看原图。 */

export interface PageState {
  page: number;
  caption: string;
  panels: string[];
  image: string | null;
  thumb: string | null;
  mtime: string | null;
  /** 数值型 mtime：用来跟分格图比谁更新 */
  mtimeMs: number | null;
}

export function PagesTab({
  pages,
  project,
  run,
  pagesStale = false,
  staleReason = null,
  onCompose,
  composeDisabled = false,
}: {
  pages: PageState[];
  project: string;
  /** 当前变体组；null = 基准。导出必须带上它 */
  run: string | null;
  /**
   * 成品页过期了 —— 判据在服务端 `pagesStale()`：分格图比成品页新（重跑过），
   * 或 comic.json 比成品页新（对白框位置/大小、页标题、分页改过）。
   *
   * 为什么这个 tab 必须知道：左栏的主操作在过期时会变成「重新拼页」并把用户
   * 明确劝离导出，而这里同时挂着一个同样醒目的「导出成品（N 页）」——
   * 同一屏两个强调按钮给出**相反建议**，而点错的那个会拿到用重跑前的格拼出来的 zip
   * （critique 的 P1）。过期时这里必须退让，并说明原因。
   */
  pagesStale?: boolean;
  /** 过期的人话原因，直接来自服务端 */
  staleReason?: string | null;
  onCompose?: () => void;
  composeDisabled?: boolean;
}) {
  const done = pages.filter((p) => p.image).length;
  const [includePanels, setIncludePanels] = useState(false);
  const [includeSpec, setIncludeSpec] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  /**
   * 导出走一个隐藏 iframe 直达下载。用 iframe 而不是 fetch + blob：
   * 浏览器自己处理下载和文件名（服务端放在 Content-Disposition 里），
   * 十几 MB 的包也不占页面内存。
   *
   * 代价是 iframe 里出错我们拿不到（会直接显示一坨 JSON），
   * 所以先 HEAD 一下探明「有没有成品页」，再决定要不要触发下载。
   *
   * ⚠️ 两处都必须带 run：否则在变体组里点导出会**静默导出基准那一份**。
   *    这个是 critique 的 P0-1，修之前每次在组里导出拿到的都是错的包。
   */
  async function exportNow() {
    if (!done) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const probeQs = run ? `?run=${encodeURIComponent(run)}` : "";
      const probe = await fetch(api(`/comic/${encodeURIComponent(project)}/export${probeQs}`), {
        method: "HEAD",
      });
      if (!probe.ok) {
        setError(run ? "这一组读不到，无法导出" : "这个项目读不到，无法导出");
        return;
      }
      /*
       * 注意：**不要**用 X-Export-Count 当门槛。
       * 它数的是「已经导出过几个 zip」——刚拼完页、还没导出过的组 count 就是 0，
       * 拿它拦会把正常情况也拦掉。真正的门槛是「这一组有没有成品页」，
       * 那由 detail 给的 pages 决定（下面的 done），所以入口已经用 done 把按钮禁掉了。
       * 这里只做一次读得到性检查，再触发下载。
       */
      const params = new URLSearchParams();
      if (run) params.set("run", run);
      if (includePanels) params.set("panels", "1");
      if (includeSpec) params.set("spec", "1");
      const url = api(`/comic/${encodeURIComponent(project)}/export?${params.toString()}`);

      const frame = document.createElement("iframe");
      frame.style.display = "none";
      frame.src = url;
      document.body.appendChild(frame);
      window.setTimeout(() => frame.remove(), 180_000);

      setNotice(
        `已开始下载${run ? `（组：${run}）` : "（基准）"}。zip 也留在${run ? "这一组的" : "项目的"} exports/ 目录里。`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      window.setTimeout(() => setBusy(false), 1200);
    }
  }

  return (
    <div className="grid gap-2">
      <div className="grid gap-3 border-b border-ws-border pb-4 export-bar">
        <header className="flex flex-wrap items-baseline justify-between gap-2">
          <strong>导出成品</strong>
          <span className={`text-xs tabular-nums ${done ? 'text-ws-ok' : 'text-ws-dim'}`}>
            {done}/{pages.length} 页可导出
          </span>
        </header>
        <p className="m-0 text-xs leading-relaxed text-ws-dim">
          ZIP 包含成品页及参数、剧情、对白清单。重跑分格或修改对白后需重新拼页。
        </p>
        <div className="grid gap-2">
          <label className="flex flex-wrap items-center gap-2 check">
            <input
              type="checkbox"
              checked={includePanels}
              onChange={(e) => setIncludePanels(e.target.checked)}
            />
            <span>包含分格原图</span>
          </label>
          <label className="flex flex-wrap items-center gap-2 check">
            <input type="checkbox" checked={includeSpec} onChange={(e) => setIncludeSpec(e.target.checked)} />
            <span>包含项目配置（comic.json / layout.json）</span>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/*
            过期时**不再**给出同样醒目的导出按钮。
            左栏此刻正明确劝用户先重新拼页；这里再放一个强调按钮，就是同一屏两个
            相反建议，而点错的那个会拿到用重跑前的格拼出来的 zip（critique 的 P1）。
            所以过期时降级 + 写清原因。
          */}
          <Button
            tone={pagesStale ? "default" : "primary"}
            className="justify-self-start"
            disabled={!done || busy || pagesStale}
            onClick={exportNow}
            title={
              pagesStale
                ? `${staleReason ?? "成品页过期了"}。现在导出会拿到过期的那一版，先去拼页。`
                : undefined
            }
          >
            {busy
              ? "正在打包…"
              : pagesStale
                ? `重新拼页后再导出（${done} 页）`
                : `导出成品（${done} 页）`}
          </Button>
          {pagesStale ? <span className="text-xs text-ws-warn">已过期</span> : null}
          {!done ? <PageEmpty title="还没有成品页" action={onCompose ? <Button disabled={composeDisabled} onClick={onCompose}>拼页</Button> : undefined}>分格齐全且当前任务结束后即可拼页。</PageEmpty> : null}
          {pagesStale && done ? (
            <span className="text-ws-dim">
              {staleReason ?? "成品页过期了"} —— 先拼页，否则导出的是改动之前那一版。
            </span>
          ) : null}
        </div>
        {/* 加上 live region：否则导出开始/失败对读屏完全静默（critique 第二轮 B） */}
        {error ? (
          <p className="text-ws-bad" role="alert">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p className="text-ws-dim" role="status" aria-live="polite">
            {notice}
          </p>
        ) : null}
      </div>

      <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
        {pages.map((page) => (
          <figure key={page.page} className="page-fig">
            {page.image ? (
              <a href={page.image} target="_blank" rel="noreferrer" title="点开看原图">
                <img alt={page.caption || `第${page.page}页`} src={page.thumb ?? page.image} loading="lazy" />
              </a>
            ) : (
              <div className="page-empty text-ws-dim">还没拼第{page.page}页</div>
            )}
            <figcaption className="text-ws-dim">
              {page.caption} · {page.panels.join(" + ")}
              {page.mtime ? ` · ${new Date(page.mtime).toLocaleString()}` : ""}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

/** 联络表 tab。 */
export function ContactTab({ thumb, full, onContact, disabled = false }: { thumb: string | null; full: string | null; onContact?: () => void; disabled?: boolean }) {
  if (!full) {
    return (
      <div className="grid gap-2">
        <PageEmpty title="还没有联络表" action={onContact ? <Button disabled={disabled} onClick={onContact}>生成联络表</Button> : undefined}>有分格图且当前任务结束后可生成总览；重跑分格后需重新生成，不改动原图。</PageEmpty>
      </div>
    );
  }
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ws-border pb-3">
        {onContact ? <Button disabled={disabled} onClick={onContact}>更新联络表</Button> : null}
      </div>
      <a href={full} target="_blank" rel="noreferrer" title="点开看原图">
        <img className="contact-img" alt="联络表" src={thumb ?? full} />
      </a>
    </div>
  );
}
