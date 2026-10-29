"use client";

import { comicCreationClient } from '../shared/api/comic-creation-client';
import { useDomainResource } from '../shared/api/use-domain-resource';
import { errorMessage } from '../shared/api/request';
import { useFormDraft } from '../shared/drafts/use-form-draft';
import { DraftNotice } from '../shared/drafts/draft-notice';
import { PageError, PageLoading } from '../shared/ui/page-feedback';
import { Button, Card, Input, Select } from "../primitives";
import { useShell } from '../shell';
import { useCallback, useEffect, useState } from "react";


/**
 * 新建项目。
 *
 * 放在项目列表路由上：新建是「列表级」操作，之前塞在工作台左栏里
 * 会同时承担导航和表单两个角色，是那次样式混乱的直接原因。
 */
export default function NewComicProject() {
  const { navigate } = useShell();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const draft = useFormDraft("comic", "create", { name: "", title: "", character: "", style: "", negative: "", panels: 8, seed: "20260214" });
  const { name, title, character, style, negative, panels, seed } = draft.value;
  const setName = (name: string) => draft.setValue(value => ({ ...value, name }));
  const setTitle = (title: string) => draft.setValue(value => ({ ...value, title }));
  const setCharacter = (character: string) => draft.setValue(value => ({ ...value, character }));
  const setStyle = (style: string) => draft.setValue(value => ({ ...value, style }));
  const setNegative = (negative: string) => draft.setValue(value => ({ ...value, negative }));
  const setPanels = (panels: number) => draft.setValue(value => ({ ...value, panels }));
  const setSeed = (seed: string) => draft.setValue(value => ({ ...value, seed }));
  const loadOptions = useCallback((signal: AbortSignal) => open ? comicCreationClient.options(signal) : Promise.resolve(null), [open]);
  const { data: options, error: loadError } = useDomainResource(loadOptions, "comic");
  useEffect(() => {
    if (!options || draft.recovered) return;
    draft.setValue(value => ({ ...value,
      character: value.character || options.characters[0] || "",
      style: value.style || options.styles[0] || "",
      negative: value.negative || (options.negatives.includes("panel") ? "panel" : options.negatives[0] || ""),
    }));
  }, [options, draft.recovered, draft.setValue]);

  async function create() {
    setBusy(true);
    setError("");
    const submitted = draft.value;
    try {
      const data = await comicCreationClient.create({
          action: "create",
          name,
          title,
          characterTag: character,
          styleTag: style,
          negativeTag: negative,
          panelCount: panels,
          seed,
      });
      draft.accepted(submitted);
      // 建好直接进新项目的工作台
      navigate(`/comic/${encodeURIComponent(data.project.name)}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Button tone="primary" className="justify-self-start" onClick={() => setOpen(true)}>
        ＋ 新建漫画项目
      </Button>
    );
  }

  return (
    <Card className="rounded-xl border border-ws-border bg-ws-surface p-3.5 grid gap-[9px]">
      <header>
        <strong>新建漫画项目</strong>
        <Button onClick={() => setOpen(false)}>收起</Button>
      </header>
      <DraftNotice recovered={draft.recovered} conflict={draft.conflict} />
      {error || loadError ? <PageError>{error || loadError}</PageError> : null}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label>
          项目名（= 目录名，建好不能改）
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="my_comic" />
        </label>
        <label>
          标题
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="留空就用项目名" />
        </label>
      </div>
      {options ? (
        <>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label>
              角色
              <Select value={character} onChange={(e) => setCharacter(e.target.value)}>
                {options.characters.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
            </label>
            <label>
              画风
              <Select value={style} onChange={(e) => setStyle(e.target.value)}>
                {options.styles.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </label>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label>
              负向
              <Select value={negative} onChange={(e) => setNegative(e.target.value)}>
                {options.negatives.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </Select>
            </label>
            <label>
              总格数（两格一页）
              <Input
                type="number"
                min={1}
                max={64}
                value={panels}
                onChange={(e) => setPanels(Number(e.target.value))}
              />
            </label>
          </div>
        </>
      ) : (
        <PageLoading>正在读取角色/画风列表…</PageLoading>
      )}
      <label>
        种子（全篇统一）
        <Input value={seed} onChange={(e) => setSeed(e.target.value)} />
      </label>
      <p className="text-ws-dim">
        建好后每格是空的，写了画面描述才能出图（校验会把空格挡下来，避免拿占位文字白烧 GPU）。
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <Button className="btn-strong" disabled={busy || !name.trim() || !options} onClick={() => void create()}>
          {busy ? "建立中…" : "建立并进入"}
        </Button>
      </div>
    </Card>
  );
}
