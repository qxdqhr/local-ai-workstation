"use client";


import { useEffect, useMemo, useState } from "react";
import { dubLibraryClient } from "../shared/api/dub-client";
import { useFormDraft } from "../shared/drafts/use-form-draft";
import { DraftNotice } from "../shared/drafts/draft-notice";
import { errorMessage } from "../shared/api/request";
import { PageError } from "../shared/ui/page-feedback";
import type { Speaker, WeightChoice } from "@ws/core/dub/types";

interface Props {
  speakers: Record<string, Speaker>;
  weights: { gpt: WeightChoice[]; sovits: WeightChoice[] };
  refMissing: string[];
}

export default function DubLibrary({ speakers, weights, refMissing }: Props) {
  const [list, setList] = useState(speakers);
  useEffect(() => setList(speakers), [speakers]);
  const draft = useFormDraft("dub", "speaker-register", { id: "", name: "", gpt: weights.gpt[0]?.file ?? "", sovits: "" });
  const { id, name, gpt, sovits } = draft.value;
  const setId = (id: string) => draft.setValue(value => ({ ...value, id }));
  const setName = (name: string) => draft.setValue(value => ({ ...value, name }));
  const setGpt = (gpt: string) => draft.setValue(value => ({ ...value, gpt }));
  const setSovits = (sovits: string) => draft.setValue(value => ({ ...value, sovits }));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState("");

  const gptVersion = weights.gpt.find((item) => item.file === gpt)?.version ?? "";
  const sovitsChoices = useMemo(
    () => weights.sovits.filter((item) => !gptVersion || item.version === gptVersion),
    [weights.sovits, gptVersion],
  );

  async function addSpeaker(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const submitted = draft.value;
    try {
      const body = await dubLibraryClient.register(submitted);
      setList(body.speakers);
      if (draft.accepted(submitted)) draft.setValue({ ...submitted, id: "", name: "" });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(speakerId: string) {
    setBusy(true);
    setError("");
    try {
      const body = await dubLibraryClient.remove(speakerId);
      setList(body.speakers);
      setPendingDelete("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-xl border border-ws-border bg-ws-surface p-3.5 grid gap-2">
      <DraftNotice recovered={draft.recovered} conflict={draft.conflict} />
      <header>
        <strong>角色库</strong>
        <span className="text-ws-dim">全局。一个人是一对已经训好的权重。</span>
      </header>
      {refMissing.length ? (
        <p className="text-ws-bad">
          还不能开声：{refMissing.join("；")}。把固定参考音写进{" "}
          <code>tools/GPT-SoVITS/GPT_SoVITS/configs/tts_infer.yaml</code> 的 custom 段。
        </p>
      ) : (
        <p className="text-ws-dim">推理配置里的固定参考音已就绪。界面不管理 wav。</p>
      )}
      {!weights.gpt.length || !weights.sovits.length ? (
        <p className="text-ws-dim">
          权重目录是空的。先在 GPT-SoVITS 原来的 WebUI 里训练，训完再回到这里登记。
        </p>
      ) : null}
      {Object.keys(list).length ? (
        <ul className="m-0 list-none p-0 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {Object.entries(list).map(([speakerId, speaker]) => (
            <li
              key={speakerId}
              className="flex min-w-0 flex-col gap-2 rounded-[10px] border border-ws-border bg-ws-surface p-3 shadow-ws-soft"
            >
              <span className="min-w-0">
                <strong className="block truncate text-[12.5px]">{speaker.name}</strong>
                <code className="mt-0.5 block truncate text-ws-dim" title={speakerId}>
                  {speakerId}
                </code>
              </span>
              <button
                type="button"
                disabled={busy}
                aria-label={pendingDelete === speakerId ? `确认删除${speaker.name}` : `删除${speaker.name}`}
                onClick={() => {
                  if (pendingDelete !== speakerId) {
                    setPendingDelete(speakerId);
                    return;
                  }
                  void remove(speakerId);
                }}
              >
                {pendingDelete === speakerId ? "确认删除" : "删除"}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ws-dim">还没有说话人。</p>
      )}
      <details className="">
        <summary className="cursor-pointer text-ws-brand hover:underline">登记新的说话人</summary>
      <form className="grid gap-2" onSubmit={addSpeaker}>
        <div className="flex flex-wrap items-center gap-2">
          <label>
            id
            <input value={id} onChange={(event) => setId(event.target.value)} placeholder="ume" required />
          </label>
          <label>
            显示名
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="佑芽" required />
          </label>
        </div>
        <label>
          GPT 权重
          <select value={gpt} onChange={(event) => setGpt(event.target.value)} required>
            <option value="">选择</option>
            {weights.gpt.map((item) => (
              <option key={item.file} value={item.file}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          SoVITS 权重
          <select value={sovits} onChange={(event) => setSovits(event.target.value)} required>
            <option value="">选择{gptVersion ? `（${gptVersion}）` : ""}</option>
            {sovitsChoices.map((item) => (
              <option key={item.file} value={item.file}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        {error ? <PageError>{error}</PageError> : null}
        <div>
          <button className="btn-strong" type="submit" disabled={busy || !weights.gpt.length || !weights.sovits.length}>
            登记说话人
          </button>
        </div>
      </form>
      </details>
    </section>
  );
}
