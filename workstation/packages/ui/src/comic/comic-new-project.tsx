"use client";

import { comicCreationClient } from '../shared/api/comic-creation-client';
import { useDomainResource } from '../shared/api/use-domain-resource';
import { errorMessage } from '../shared/api/request';
import { useFormDraft } from '../shared/drafts/use-form-draft';
import { DraftNotice } from '../shared/drafts/draft-notice';
import { PageError, PageLoading } from '../shared/ui/page-feedback';
import { CreateFab } from '../shared/ui/create-fab';
import { Button, Dialog, Input, Select } from "../primitives";
import { useShell } from '../shell';
import { useCallback, useEffect, useRef, useState } from "react";


/**
 * 新建项目。
 *
 * 放在项目列表路由上：新建是「列表级」操作，之前塞在工作台左栏里
 * 会同时承担导航和表单两个角色，是那次样式混乱的直接原因。
 *
 * 入口是右下角悬浮按钮，表单在弹窗里：点「+」不再把列表顶开，
 * 建完直接进入新项目工作台。
 */
export default function NewComicProject() {
  const { navigate } = useShell();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fabRef = useRef<HTMLButtonElement>(null);
  /** 弹窗关掉后把焦点还给浮按钮（它期间是卸载的，Dialog 自己还不了） */
  const restoreFocus = useRef(false);

  const draft = useFormDraft("comic", "create", { name: "", title: "", character: "", style: "", negative: "", panels: 8, seed: "20260214" });
  const { name, title, character, style, negative, panels, seed } = draft.value;
  const setName = (name: string) => draft.setValue(value => ({ ...value, name }));
  const setTitle = (title: string) => draft.setValue(value => ({ ...value, title }));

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

  useEffect(() => {
    if (!open && restoreFocus.current) {
      restoreFocus.current = false;
      fabRef.current?.focus();
    }
  }, [open]);

  async function create() {
    setBusy(true);
    setError("");
    const submitted = draft.value;
    try {
      const data = await comicCreationClient.create({
          action: "create",
          characterMode: 'cast-v1',
          loraPolicy: 'group-only',
          name,
          title,
          characterTag: character,
          styleTag: style,
          negativeTag: negative,
          panelCount: panels,
          seed,
      });
      draft.accepted(submitted);
      setOpen(false);
      // 建好直接进新项目的工作台
      navigate(`/comic/${encodeURIComponent(data.project.name)}`);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function close() {
    restoreFocus.current = true;
    setOpen(false);
  }

  return (
    <>
      {!open ? <CreateFab ref={fabRef} label="新建漫画项目" onClick={() => setOpen(true)} /> : null}
      <Dialog
        open={open}
        title="新建漫画项目"
        onClose={close}
        footer={
          <>
            <Button disabled={busy} onClick={close}>收起</Button>
            <Button tone="primary" disabled={busy || !name.trim() || !options} onClick={() => void create()}>
              {busy ? "建立中…" : "建立并进入"}
            </Button>
          </>
        }
      >
        <div className="grid max-h-[60vh] gap-4 overflow-y-auto pr-1">
          <DraftNotice recovered={draft.recovered} conflict={draft.conflict} />
          {error || loadError ? <PageError>{error || loadError}</PageError> : null}
          <label className="grid gap-1.5">
            项目目录名（创建后不可修改）
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="my_comic" />
          </label>
          <label className="grid gap-1.5">
            标题
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="留空就用项目名" />
          </label>
          {options ? (
            <>
              <label className="grid gap-1.5">
                画风
                <Select value={style} onChange={(e) => setStyle(e.target.value)}>
                  {options.styles.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </Select>
              </label>
              <label className="grid gap-1.5">
                负向
                <Select value={negative} onChange={(e) => setNegative(e.target.value)}>
                  {options.negatives.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </Select>
              </label>
              <label className="grid gap-1.5">
                分格数量（两格一页）
                <Input
                  type="number"
                  min={1}
                  max={64}
                  value={panels}
                  onChange={(e) => setPanels(Number(e.target.value))}
                />
              </label>
            </>
          ) : (
            <PageLoading>正在读取角色/画风列表…</PageLoading>
          )}
          <label className="grid gap-1.5">
            种子（全篇统一）
            <Input value={seed} onChange={(e) => setSeed(e.target.value)} />
          </label>
          <p className="m-0 text-xs text-ws-dim">
            创建后请填写分格画面描述，再开始生成。
          </p>
        </div>
      </Dialog>
    </>
  );
}
