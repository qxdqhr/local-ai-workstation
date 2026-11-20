"use client";
import { draftKey, readDraft, clearDraft, useDraftPersistence } from '../shared/drafts/draft-store';
import { errorMessage } from '../shared/api/request';
import { scriptEditorClient } from '../shared/api/script-editor-client';
import { DraftNotice } from '../shared/drafts/draft-notice';

import { CharacterPickerDialog } from '../characters/character-picker';
import { Button } from '../primitives';
import { Link } from "../shell";
import { useEffect, useRef, useState } from "react";
import {
  nextConfirmed,
  panelCount,
  previousStep,
  stepName,
  type ComicScript,
  type ScriptPage,
  type ScriptStep,
} from "@ws/core/script/logic";

interface Options {
  characters: { tag: string; text: string }[];
  styles: string[];
  negatives: string[];
}

interface Props {
  name: string;
  initial: ComicScript;
  initialHandedOff: boolean;
  options: Options;
}

function clone(script: ComicScript): ComicScript {
  return structuredClone(script);
}

export default function ScriptEditor({ name, initial, initialHandedOff, options }: Props) {
  const recoveryKey = draftKey('script', name);
  const recovered = useRef(readDraft(recoveryKey, initial, (value): value is ComicScript =>
    Boolean(value && typeof value === 'object' && Array.isArray((value as ComicScript).pages) && typeof (value as ComicScript).theme === 'string')));
  const [pageIndex, setPageIndex] = useState(0);
  const [draft, setDraft] = useState(recovered.current.value);
  const latestDraft = useRef(draft); latestDraft.current = draft;
  const foreignWrite = useRef(false);
  const [foreignDraft, setForeignDraft] = useState(false);
  const [saved, setSaved] = useState(initial);
  const [handedOff, setHandedOff] = useState(initialHandedOff);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<null | "save" | ScriptStep>(null);
  const [tab, setTab] = useState<ScriptStep>("theme");
  const [pickerOpen, setPickerOpen] = useState(false);
  const tabRefs = useRef<Partial<Record<ScriptStep, HTMLButtonElement | null>>>({});
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (contentRef.current) contentRef.current.scrollTop = 0; }, [tab, pageIndex]);

  const flags = nextConfirmed(saved, draft);
  const dirty =
    JSON.stringify({ ...draft, confirmed: saved.confirmed }) !== JSON.stringify(saved);
  useDraftPersistence(recoveryKey, draft, dirty, initial, !recovered.current.conflict,
    () => { foreignWrite.current = true; setForeignDraft(true); });
  const total = panelCount(draft.pages);

  function patchPage(index: number, page: ScriptPage) {
    setDraft((prev) => ({ ...prev, pages: prev.pages.map((item, i) => (i === index ? page : item)) }));
  }

  function setCount(index: number, count: 1 | 2) {
    const page = draft.pages[index];
    if (!page || page.panels.length === count) return;
    const panels =
      count === 1 ? page.panels.slice(0, 1) : [...page.panels, { id: "", scene: "" }];
    patchPage(index, { ...page, panels });
  }

  function addPage() {
    const room = 64 - total;
    if (room < 1) return;
    const panels = Array.from({ length: Math.min(2, room) }, () => ({ id: "", scene: "" }));
    setDraft((prev) => ({ ...prev, pages: [...prev.pages, { beat: "", plot: "", panels }] }));
  }

  function removePage(index: number) {
    setDraft((prev) => ({ ...prev, pages: prev.pages.filter((_, i) => i !== index) }));
  }

  function movePage(index: number, dir: -1 | 1) {
    setDraft((prev) => {
      const next = index + dir;
      if (next < 0 || next >= prev.pages.length) return prev;
      const pages = [...prev.pages];
      const [item] = pages.splice(index, 1);
      pages.splice(next, 0, item);
      return { ...prev, pages };
    });
  }

  async function send(action: "save" | "confirm", step?: ScriptStep) {
    setBusy(action === "save" ? "save" : (step ?? null));
    setError("");
    setNotice("");
    try {
      const data = await scriptEditorClient.send(name, action, draft, step);
      if (data.script) {
        const next = clone(data.script);
        if (latestDraft.current === draft) setDraft(next);
        setSaved(next);
      }
      if (typeof data.handedOff === "boolean") setHandedOff(data.handedOff);
      if (!foreignWrite.current && latestDraft.current === draft) clearDraft(recoveryKey);
      setNotice(action === "save" ? "已保存" : step === "prompts" ? "已交接给漫画构建" : `已确认${stepName(step!)}`);
      if (action === "confirm" && step && step !== "prompts") {
        const order: ScriptStep[] = ["theme", "outline", "plot", "prompts"];
        const next = order[order.indexOf(step) + 1];
        if (next) setTab(next);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  const last = draft.pages.length - 1;
  const steps: ScriptStep[] = ["theme", "outline", "plot", "prompts"];

  function onTabKeyDown(event: React.KeyboardEvent) {
    const index = steps.indexOf(tab);
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % steps.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + steps.length) % steps.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = steps.length - 1;
    else return;
    event.preventDefault();
    const key = steps[next];
    setTab(key);
    tabRefs.current[key]?.focus();
  }

  return (
    <div data-script-editor className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 gap-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <code>{name}</code>
          {dirty ? <span className="text-xs text-ws-warn">未保存</span> : null}
          <span className={handedOff ? 'text-xs text-ws-ok' : 'text-xs text-ws-dim'}>{handedOff ? "已交接" : "未交接"}</span>
          <span className="text-xs tabular-nums text-ws-dim">{draft.pages.length} 页 · {total}/64 格</span>
          {handedOff ? <Link href={`/comic/${encodeURIComponent(name)}`}>到漫画构建里出图</Link> : null}
        </div>
      </div>
      <DraftNotice recovered={recovered.current.recovered} conflict={foreignDraft || recovered.current.conflict} />
      {error ? <ErrorLines message={error} /> : null}
      {notice ? (
        <p className="flash" role="status">
          {notice}
        </p>
      ) : null}

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-ws-surface">
        {/*
          页签栏原来用 `sticky top-0 z-[3]` + 负外边距贴在卡片顶上。
          在滚动容器里它会被后面的面板盖住（内容压到页签上面），
          而且负边距会把卡片圆角顶破。现在整块改成「卡片自己是一列 flex」：
          页签 flex-none 钉在卡片顶部，下面的面板区 flex-1 自己滚。
          不再依赖 sticky / z-index，也就没有覆盖问题。
        */}
        <div className="flex-none border-b border-ws-border px-3">
        <div className="flex" role="tablist" aria-label="漫画脚本的四步" onKeyDown={onTabKeyDown}>
          {steps.map((step) => (
            <button
              key={step}
              type="button"
              role="tab"
              id={`script-tab-${step}`}
              aria-selected={tab === step}
              aria-controls={`script-panel-${step}`}
              tabIndex={tab === step ? 0 : -1}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-none! border-0 border-b-2 border-transparent bg-transparent px-3 text-sm text-ws-dim hover:bg-ws-raised aria-selected:border-ws-text aria-selected:bg-ws-raised aria-selected:font-semibold aria-selected:text-ws-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ws-brand active:translate-y-0!"
              onClick={() => setTab(step)}
              ref={(el) => {
                tabRefs.current[step] = el;
              }}
            >
              {stepName(step)}
              <span className={flags[step] ? "text-xs font-normal text-ws-ok" : "text-xs font-normal text-ws-warn"}>
                {flags[step] ? "已确认" : "待确认"}
              </span>
            </button>
          ))}
        </div>

        </div>

        <div className="flex flex-none items-center gap-2 border-b border-ws-border px-4 py-3">
          <Button type="button" disabled={busy !== null || !dirty} onClick={() => void send("save")}>
            {busy === "save" ? "正在保存…" : "保存"}
          </Button>
          <Confirm busy={busy} step={tab} flags={flags} handedOff={handedOff} onConfirm={(step) => void send("confirm", step)} />
        </div>
      <div className="flex min-h-0 flex-1 gap-4">
      {tab !== 'theme' ? <nav aria-label="脚本页码" className="flex w-24 shrink-0 flex-col gap-1 overflow-y-auto border-r border-ws-border pr-2 pt-3" onKeyDown={event => {
        const current = Math.min(pageIndex, last);
        const next = event.key === 'ArrowDown' ? Math.min(current + 1, last) : event.key === 'ArrowUp' ? Math.max(current - 1, 0) : event.key === 'Home' ? 0 : event.key === 'End' ? last : -1;
        if (next < 0) return;
        event.preventDefault(); setPageIndex(next);
        event.currentTarget.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();
      }}>
        {draft.pages.map((_, index) => <button key={index} type="button" aria-current={index === Math.min(pageIndex, last) ? 'page' : undefined} className={index === Math.min(pageIndex, last) ? 'min-h-11 shrink-0 rounded-md bg-ws-raised px-2 py-2 text-left font-semibold text-ws-brand' : 'min-h-11 shrink-0 rounded-md px-2 py-2 text-left text-ws-dim hover:bg-ws-raised'} onClick={() => setPageIndex(index)}>第 {index + 1} 页</button>)}
      </nav> : null}
      {/* 面板区自己滚：页签栏永远停在卡片顶部，不会被内容压住 */}
      <div ref={contentRef} data-script-scroll className="min-h-0 min-w-0 flex-1 overflow-y-auto px-5 py-4 [scrollbar-gutter:stable]">
      <div className="grid gap-4 [&_label:not(.script-check)]:grid [&_label]:gap-2">

      <section
        className="grid gap-3.5"
        role="tabpanel"
        id="script-panel-theme"
        aria-labelledby="script-tab-theme"
        style={{ display: tab === 'theme' ? undefined : 'none' }}
      >
        <label>
          主题（中文，不进提示词）
          <textarea rows={5} className="leading-relaxed" value={draft.theme} onChange={(e) => setDraft((prev) => ({ ...prev, theme: e.target.value }))} />
        </label>
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" onClick={() => setPickerOpen(true)} data-script-character-picker>选择角色</Button>
            {draft.characterTags.length ? (
              <p className="m-0 text-ws-dim text-xs">当前顺序：{draft.characterTags.join("，")}</p>
            ) : (
              <p className="m-0 text-ws-dim text-xs">还没选。至少一名。</p>
            )}
          </div>
          <CharacterPickerDialog
            open={pickerOpen}
            multiple
            max={2}
            selected={draft.characterTags}
            onClose={() => setPickerOpen(false)}
            onConfirm={(keys) => {
              setDraft((prev) => ({ ...prev, characterTags: keys }));
              setPickerOpen(false);
            }}
          />
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <label>
            画风
            <select value={draft.styleTag} onChange={(e) => setDraft((prev) => ({ ...prev, styleTag: e.target.value }))}>
              <option value="">选择画风</option>
              {options.styles.map((style) => (
                <option key={style} value={style}>
                  {style}
                </option>
              ))}
            </select>
          </label>
          <label>
            负向
            <select
              value={draft.negativeTag}
              onChange={(e) => setDraft((prev) => ({ ...prev, negativeTag: e.target.value }))}
            >
              {options.negatives.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section
        className="grid gap-3.5"
        role="tabpanel"
        id="script-panel-outline"
        aria-labelledby="script-tab-outline"
        style={{ display: tab === 'outline' ? undefined : 'none' }}
      >
        {handedOff ? <p className="m-0 text-xs text-ws-dim">已交接：仅可在末尾增减页，或修改最后一页格数。</p> : null}
        <label>
          标题
          <input value={draft.title} onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))} />
        </label>
        {draft.pages.map((page, index) => {
          const lockedCount = handedOff && index !== last;
          return (
            <div className="grid gap-2 border-t border-ws-border/55 pt-3.5" style={{ display: index === Math.min(pageIndex, last) ? undefined : "none" }} key={`page-${index}`} >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <p className="m-0 text-base font-semibold">第 {index + 1} 页</p>
                <label className="script-check flex w-auto flex-row items-center gap-2">
                  格数
                  <select
                    value={page.panels.length}
                    disabled={lockedCount}
                    onChange={(e) => setCount(index, Number(e.target.value) as 1 | 2)}
                  >
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                  </select>
                </label>
              </div>
              <label>
                一句提要
                <input value={page.beat} onChange={(e) => patchPage(index, { ...page, beat: e.target.value })} />
              </label>
              {!handedOff || index === last ? (
                <div className="flex flex-wrap items-center gap-2">
                  {handedOff ? null : (
                    <>
                      <button type="button" disabled={index === 0} onClick={() => movePage(index, -1)}>
                        上移
                      </button>
                      <button type="button" disabled={index === last} onClick={() => movePage(index, 1)}>
                        下移
                      </button>
                    </>
                  )}
                  <button type="button" disabled={draft.pages.length === 1} onClick={() => removePage(index)}>
                    去掉这页
                  </button>
                </div>
              ) : null}
            </div>
          );
        })}
        <button className="justify-self-start" type="button" disabled={total >= 64} onClick={addPage}>
          在末尾加一页
        </button>
      </section>

      <section
        className="grid gap-3.5"
        role="tabpanel"
        id="script-panel-plot"
        aria-labelledby="script-tab-plot"
        style={{ display: tab === 'plot' ? undefined : 'none' }}
      >
        {draft.pages.map((page, index) => (
          <div className="grid gap-2 border-t border-ws-border/55 pt-3.5" style={{ display: index === Math.min(pageIndex, last) ? undefined : "none" }} key={`plot-${index}`} >
            <p className="m-0 text-base font-semibold">第 {index + 1} 页</p>
            <p className="text-ws-dim m-0 max-w-[65ch] leading-[1.55]">{page.beat.trim() || "还没有提要"}</p>
            <label>
              剧情
              <textarea rows={10} className="leading-relaxed" value={page.plot} onChange={(e) => patchPage(index, { ...page, plot: e.target.value })} />
            </label>
          </div>
        ))}
      </section>

      <section
        className="grid gap-3.5"
        role="tabpanel"
        id="script-panel-prompts"
        aria-labelledby="script-tab-prompts"
        style={{ display: tab === 'prompts' ? undefined : 'none' }}
      >
        {draft.pages.map((page, index) => (
          <div className="grid gap-3 border-t border-ws-border/55 pt-3.5" style={{ display: index === Math.min(pageIndex, last) ? undefined : "none" }} key={`scene-${index}`} >
            <div className="grid content-start gap-1.5">
              <p className="m-0 text-base font-semibold">第 {index + 1} 页</p>
              <p className="m-0 max-w-[65ch] leading-[1.55]">{page.plot.trim() || "这一页还没有剧情。"}</p>
            </div>
            <div className="grid grid-cols-2 items-start gap-4">
              {page.panels.map((panel, panelIndex) => (
                <label key={`${panel.id || "new"}-${panelIndex}`}>
                  {panel.id || "新格"} 的画面
                  <textarea
                    rows={9}
                    className="font-ws-mono leading-relaxed"
                    value={panel.scene}
                    placeholder="英文短句，一格一个镜头"
                    onChange={(e) => {
                      const panels = page.panels.map((item, i) =>
                        i === panelIndex ? { ...item, scene: e.target.value } : item,
                      );
                      patchPage(index, { ...page, panels });
                    }}
                  />
                </label>
              ))}
            </div>
          </div>
        ))}
      </section>
      </div>
      </div>
      </div>
      </div>
    </div>
  );
}

function Confirm({
  busy,
  step,
  flags,
  handedOff,
  onConfirm,
}: {
  busy: null | "save" | ScriptStep;
  step: ScriptStep;
  flags: ComicScript["confirmed"];
  handedOff: boolean;
  onConfirm: (step: ScriptStep) => void;
}) {
  const prior = previousStep(step);
  const blocked = prior ? !flags[prior] : false;
  const label =
    step === "prompts" ? (handedOff ? "再次确认并交接" : "确认提示词并交接") : `确认${stepName(step)}`;
  return (
    <Button tone="primary" className="enabled:bg-ws-brand enabled:text-ws-bg" disabled={busy !== null || blocked} onClick={() => onConfirm(step)}>
      {busy === step ? "正在确认…" : blocked && prior ? `先确认${stepName(prior)}` : label}
    </Button>
  );
}

function ErrorLines({ message }: { message: string }) {
  const lines = message.split("\n").filter(Boolean);
  if (lines.length < 2) return <p className="text-ws-bad" role="alert">{message}</p>;
  return (
    <ul className="text-ws-bad" role="alert">
      {lines.map((line, index) => (
        <li key={`${index}-${line}`}>{line}</li>
      ))}
    </ul>
  );
}
