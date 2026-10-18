"use client";


import { useMemo, useState } from "react";
import { api } from "../api";
import type { Speaker, WeightChoice } from "@ws/core/dub/types";

interface Props {
  speakers: Record<string, Speaker>;
  weights: { gpt: WeightChoice[]; sovits: WeightChoice[] };
  refMissing: string[];
}

export default function DubLibrary({ speakers, weights, refMissing }: Props) {
  const [list, setList] = useState(speakers);
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [gpt, setGpt] = useState(weights.gpt[0]?.file ?? "");
  const [sovits, setSovits] = useState("");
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
    try {
      const response = await fetch(api("/dub"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, name, gpt, sovits }),
      });
      const body = (await response.json()) as { speakers?: Record<string, Speaker>; error?: string };
      if (!response.ok || !body.speakers) throw new Error(body.error || "登记失败");
      setList(body.speakers);
      setId("");
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(speakerId: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(api("/dub"), {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: speakerId }),
      });
      const body = (await response.json()) as { speakers?: Record<string, Speaker>; error?: string };
      if (!response.ok || !body.speakers) throw new Error(body.error || "删除失败");
      setList(body.speakers);
      setPendingDelete("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card stack">
      <header>
        <strong>角色库</strong>
        <span className="muted">全局。一个人是一对已经训好的权重。</span>
      </header>
      {refMissing.length ? (
        <p className="error">
          还不能开声：{refMissing.join("；")}。把固定参考音写进{" "}
          <code>tools/GPT-SoVITS/GPT_SoVITS/configs/tts_infer.yaml</code> 的 custom 段。
        </p>
      ) : (
        <p className="muted">推理配置里的固定参考音已就绪。界面不管理 wav。</p>
      )}
      {!weights.gpt.length || !weights.sovits.length ? (
        <p className="muted">
          权重目录是空的。先在 GPT-SoVITS 原来的 WebUI 里训练，训完再回到这里登记。
        </p>
      ) : null}
      {Object.keys(list).length ? (
        <ul className="stack dub-speakers">
          {Object.entries(list).map(([speakerId, speaker]) => (
            <li key={speakerId} className="row between">
              <span>
                <strong>{speaker.name}</strong> <code>{speakerId}</code>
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
        <p className="muted">还没有说话人。</p>
      )}
      <details className="dub-register">
        <summary>登记新的说话人</summary>
      <form className="stack" onSubmit={addSpeaker}>
        <div className="row">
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
        {error ? <p className="error">{error}</p> : null}
        <div>
          <button className="primary" type="submit" disabled={busy || !weights.gpt.length || !weights.sovits.length}>
            登记说话人
          </button>
        </div>
      </form>
      </details>
    </section>
  );
}
