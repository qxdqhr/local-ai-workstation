import { draftKey, readDraft, clearDraft, useDraftPersistence } from '../shared/drafts/draft-store';
import { invalidate } from '../shared/api/request';
"use client";

import { api } from "../api";
import { Link } from "../shell";
import { useRef, useState } from "react";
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
  const [draft, setDraft] = useState(recovered.current.value);
  const latestDraft = useRef(draft); latestDraft.current = draft;
  const [saved, setSaved] = useState(initial);
  const [handedOff, setHandedOff] = useState(initialHandedOff);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(recovered.current.conflict ? 'Recovered draft differs from the server. Review before saving.' : recovered.current.recovered ? 'Recovered local draft.' : '');
  const [busy, setBusy] = useState<null | "save" | ScriptStep>(null);
  const [tab, setTab] = useState<ScriptStep>("theme");
  const tabRefs = useRef<Partial<Record<ScriptStep, HTMLButtonElement | null>>>({});

  const flags = nextConfirmed(saved, draft);
  const dirty =
    JSON.stringify({ ...draft, confirmed: saved.confirmed }) !== JSON.stringify(saved);
  useDraftPersistence(recoveryKey, draft, dirty, initial, true,
    () => setNotice('Draft changed in another window. Local recovery writes are paused; reload before saving.'));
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

  function toggleCharacter(tag: string) {
    setDraft((prev) => ({
      ...prev,
      characterTags: prev.characterTags.includes(tag)
        ? prev.characterTags.filter((item) => item !== tag)
        : [...prev.characterTags, tag],
    }));
  }

  async function send(action: "save" | "confirm", step?: ScriptStep) {
    setBusy(action === "save" ? "save" : (step ?? null));
    setError("");
    setNotice("");
    try {
      const res = await fetch(api(`/script/${encodeURIComponent(name)}`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, step, draft }),
      });
      const data = (await res.json()) as { error?: string; script?: ComicScript; handedOff?: boolean };
      if (data.script) {
        const next = clone(data.script);
        if (latestDraft.current === draft) setDraft(next);
        setSaved(next);
      }
      if (typeof data.handedOff === "boolean") setHandedOff(data.handedOff);
      if (!res.ok) throw new Error(data.error ?? "没有写成");
      if (latestDraft.current === draft) clearDraft(recoveryKey);
      invalidate('script', name);
      if (data.handedOff) invalidate('comic', name);
      setNotice(action === "save" ? "已保存" : step === "prompts" ? "已交接给漫画构建" : `已确认${stepName(step!)}`);
      if (action === "confirm" && step && step !== "prompts") {
        const order: ScriptStep[] = ["theme", "outline", "plot", "prompts"];
        const next = order[order.indexOf(step) + 1];
        if (next) setTab(next);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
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
    <div className="script-stack">
      <div className="row script-head">
        <div className="row">
          <code>{name}</code>
          {dirty ? <span className="pill wait">未保存</span> : null}
          <span className={handedOff ? "pill on" : "pill off"}>{handedOff ? "已交接" : "未交接"}</span>
          {handedOff ? <Link href={`/comic/${encodeURIComponent(name)}`}>到漫画构建里出图</Link> : null}
        </div>
      </div>
      {error ? <ErrorLines message={error} /> : null}
      {notice ? (
        <p className="flash" role="status">
          {notice}
        </p>
      ) : null}

      <div className="card script-tabs">
        <div className="script-sticky">
        <div className="tabs" role="tablist" aria-label="漫画脚本的四步" onKeyDown={onTabKeyDown}>
          {steps.map((step) => (
            <button
              key={step}
              type="button"
              role="tab"
              id={`script-tab-${step}`}
              aria-selected={tab === step}
              aria-controls={`script-panel-${step}`}
              tabIndex={tab === step ? 0 : -1}
              className={tab === step ? "active" : ""}
              onClick={() => setTab(step)}
              ref={(el) => {
                tabRefs.current[step] = el;
              }}
            >
              {stepName(step)}
              <span className={flags[step] ? "script-flag on" : "script-flag wait"}>
                {flags[step] ? "已确认" : "待确认"}
              </span>
            </button>
          ))}
        </div>
        <div className="script-actions">
          <button type="button" disabled={busy !== null || !dirty} onClick={() => void send("save")}>
            {busy === "save" ? "正在保存…" : "保存"}
          </button>
          <Confirm busy={busy} step={tab} flags={flags} handedOff={handedOff} onConfirm={(step) => void send("confirm", step)} />
        </div>
        </div>

      <section
        className="script-step"
        role="tabpanel"
        id="script-panel-theme"
        aria-labelledby="script-tab-theme"
        hidden={tab !== "theme"}
      >
        <label>
          主题（中文，不进提示词）
          <textarea value={draft.theme} onChange={(e) => setDraft((prev) => ({ ...prev, theme: e.target.value }))} />
        </label>
        <div>
          <span className="cmp-label">角色，按勾选顺序</span>
          {draft.characterTags.length ? (
            <p className="muted script-order">当前顺序：{draft.characterTags.join("，")}</p>
          ) : (
            <p className="muted">还没选。至少一名。取消再勾可以改顺序。</p>
          )}
          <ul className="script-cast">
            {options.characters.map((character) => {
              const order = draft.characterTags.indexOf(character.tag);
              return (
                <li key={character.tag}>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={order >= 0}
                      onChange={() => toggleCharacter(character.tag)}
                    />
                    <span className="script-ord" aria-hidden="true">
                      {order >= 0 ? order + 1 : ""}
                    </span>
                    <span>
                      {character.tag}
                      {order >= 0 ? <span className="sr-only">，顺序 {order + 1}</span> : null}
                      <span className="persona">{character.text}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="two">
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
        className="script-step"
        role="tabpanel"
        id="script-panel-outline"
        aria-labelledby="script-tab-outline"
        hidden={tab !== "outline"}
      >
        <p className="muted">
          每页 1 格或 2 格，默认 2。排进页的格现在是 {total}，最多 64。
          {handedOff ? " 已经交接，只能在末尾加减页，或改最后一页的格数。" : " 还没交接，页可以调换。"}
        </p>
        <label>
          标题
          <input value={draft.title} onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))} />
        </label>
        {draft.pages.map((page, index) => {
          const lockedCount = handedOff && index !== last;
          return (
            <div className="script-page" key={`page-${index}`}>
              <div className="script-page-head">
                <p className="script-page-title">第 {index + 1} 页</p>
                <label className="script-count">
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
                <div className="row">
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
        <button type="button" disabled={total >= 64} onClick={addPage}>
          在末尾加一页
        </button>
      </section>

      <section
        className="script-step"
        role="tabpanel"
        id="script-panel-plot"
        aria-labelledby="script-tab-plot"
        hidden={tab !== "plot"}
      >
        <p className="muted">扩写上面的提要。这段不进画面描述，也不印在页眉上。</p>
        {draft.pages.map((page, index) => (
          <div className="script-page" key={`plot-${index}`}>
            <p className="script-page-title">第 {index + 1} 页</p>
            <p className="muted script-ref">{page.beat.trim() || "还没有提要"}</p>
            <label>
              剧情
              <textarea value={page.plot} onChange={(e) => patchPage(index, { ...page, plot: e.target.value })} />
            </label>
          </div>
        ))}
      </section>

      <section
        className="script-step"
        role="tabpanel"
        id="script-panel-prompts"
        aria-labelledby="script-tab-prompts"
        hidden={tab !== "prompts"}
      >
        <p className="muted">英文短句，一格一个镜头。这一格谁出场，写在这句话里。</p>
        {draft.pages.map((page, index) => (
          <div className="script-scene" key={`scene-${index}`}>
            <div className="script-ref-col">
              <p className="script-page-title">第 {index + 1} 页</p>
              <p className="script-ref">{page.plot.trim() || "这一页还没有剧情。"}</p>
            </div>
            <div className="script-fields">
              {page.panels.map((panel, panelIndex) => (
                <label key={`${panel.id || "new"}-${panelIndex}`}>
                  {panel.id || "新格"} 的画面
                  <textarea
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
    <button type="button" className="primary" disabled={busy !== null || blocked} onClick={() => onConfirm(step)}>
      {busy === step ? "正在确认…" : blocked && prior ? `先确认${stepName(prior)}` : label}
    </button>
  );
}

function ErrorLines({ message }: { message: string }) {
  const lines = message.split("\n").filter(Boolean);
  if (lines.length < 2) return <p className="error" role="alert">{message}</p>;
  return (
    <ul className="error" role="alert">
      {lines.map((line, index) => (
        <li key={`${index}-${line}`}>{line}</li>
      ))}
    </ul>
  );
}
