"use client";

import { mutate, errorMessage } from "../shared/api/request";
import { useFormDraft } from "../shared/drafts/use-form-draft";
import { DraftNotice } from "../shared/drafts/draft-notice";
import { PageError } from "../shared/ui/page-feedback";
import { CreateFab } from "../shared/ui/create-fab";
import { Button, Dialog, Input } from "../primitives";
import { useShell } from "../shell";
import { useEffect, useRef, useState } from "react";

/**
 * 新建脚本。
 *
 * 入口是右下角的悬浮按钮，表单放在**弹窗**里：
 * 之前点「+」会把表单插到列表顶端，页面被顶开、视线还要往上跳，
 * 是「点右下、看顶部」的割裂设计。弹窗之后按钮和结果在同一块视线里，
 * 关掉也不动列表布局。
 */
export default function ScriptCreate() {
  const { navigate, refresh } = useShell();
  const draft = useFormDraft("script", "create", { name: "" });
  const { name } = draft.value;
  const setName = (name: string) => draft.setValue({ name });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const fabRef = useRef<HTMLButtonElement>(null);
  /** 弹窗关掉后把焦点还给浮按钮（它期间是卸载的，Dialog 自己还不了） */
  const restoreFocus = useRef(false);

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
      const data = await mutate<{ name?: string }>("script", "/script", { action: "create", name: submitted.name }, "POST");
      draft.accepted(submitted);
      setOpen(false);
      navigate(`/script/${encodeURIComponent(data.name ?? name)}`);
      refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  function close() {
    restoreFocus.current = true;
    setOpen(false);
  }

  return (
    <>
      {!open ? <CreateFab ref={fabRef} label="新建脚本" onClick={() => setOpen(true)} /> : null}
      <Dialog
        open={open}
        title="新建脚本"
        onClose={close}
        footer={
          <>
            <Button disabled={busy} onClick={close}>
              收起
            </Button>
            <Button tone="primary" type="button" disabled={busy || !name.trim()} onClick={() => void create()}>
              {busy ? "正在建立…" : "建立脚本"}
            </Button>
          </>
        }
      >
        <div className="grid gap-3">
          <DraftNotice recovered={draft.recovered} conflict={draft.conflict} />
          {error ? <PageError>{error}</PageError> : null}
          <label className="grid gap-1.5">
            项目名
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="my_comic" />
          </label>
        </div>
      </Dialog>
    </>
  );
}
