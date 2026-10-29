"use client";

import { mutate, errorMessage } from "../shared/api/request";
import { useFormDraft } from "../shared/drafts/use-form-draft";
import { DraftNotice } from "../shared/drafts/draft-notice";
import { PageError } from "../shared/ui/page-feedback";
import { Button, Card, Input } from "../primitives";
import { useShell } from "../shell";
import { useState } from "react";

export default function ScriptCreate() {
  const { navigate, refresh } = useShell();
  const draft = useFormDraft("script", "create", { name: "" });
  const { name } = draft.value;
  const setName = (name: string) => draft.setValue({ name });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    setError("");
    const submitted = draft.value;
    try {
      const data = await mutate<{ name?: string }>("script", "/script", { action: "create", name: submitted.name }, "POST");
      draft.accepted(submitted);
      navigate(`/script/${encodeURIComponent(data.name ?? name)}`);
      refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Card className="rounded-xl border border-ws-border bg-ws-surface p-3.5 grid gap-[9px]">
      <header>
        <strong>开题</strong>
      </header>
      <p className="text-ws-dim">项目名就是目录名，建好不能改。已有稿会直接打开。已有漫画、但没有这份稿的名字不能用。</p>
      <DraftNotice recovered={draft.recovered} conflict={draft.conflict} />
      {error ? <PageError>{error}</PageError> : null}
      <div className="flex flex-wrap items-center gap-2">
        <label>
          项目名
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="my_comic" />
        </label>
        <Button tone="primary" type="button" disabled={busy || !name.trim()} onClick={() => void create()}>
          {busy ? "正在建立…" : "建立脚本"}
        </Button>
      </div>
    </Card>
  );
}
