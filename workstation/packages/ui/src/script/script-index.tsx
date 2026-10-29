"use client";

import { projectListsClient } from "../shared/api/project-lists-client";
import { useDomainResource } from "../shared/api/use-domain-resource";
import { Link } from "../shell";
import { PageError, PageLoading, PageEmpty } from "../shared/ui/page-feedback";
import { ListPage } from "../shared/ui/page-layout";
import ScriptCreate from "./script-create";


/**
 * 漫画脚本列表的客户端版。
 *
 * 与 `ComicIndex` 同一套做法：插件壳不能在服务端读盘，所以走 `/script`；
 * 类名已改成 Tailwind utility，作用域仍由外层 `.ws-app` 提供。
 */
export default function ScriptIndex() {
  const { data: scripts, error, refresh } = useDomainResource(projectListsClient.script, "script");

  return (
    <ListPage>
      <div className="flex flex-wrap items-center gap-2 justify-between items-baseline">
        <h1>漫画脚本</h1>
        <span className="text-ws-dim">
          <Link href="/">← 概览</Link>
        </span>
      </div>
      <p className="max-w-[62ch] leading-[1.55]">先确认主题、大纲、每页剧情和每格提示词，再交给漫画构建出图。这里不写对白，也不出图。</p>
      <div id="script-create"><ScriptCreate /></div>
      {error ? <PageError task="无法读取脚本列表" onRetry={refresh}>读不到脚本列表：{error}</PageError> : null}
      <h2>稿</h2>
      {scripts == null && !error ? <PageLoading>读取脚本…</PageLoading> : null}
      {scripts?.length ? (
        <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3">
          {scripts.map((script) => (
            <Link key={script.name} className="rounded-xl border border-ws-border bg-ws-surface p-3.5 grid gap-1.5 text-ws-text hover:no-underline hover:border-ws-brand hover:bg-ws-surface" href={`/script/${encodeURIComponent(script.name)}`}>
              <header>
                <strong>{script.title || script.name}</strong>
                <span className={script.handedOff ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-ok border-[#3f5a38]" : "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-warn"}>
                  {script.handedOff ? "已交接" : "未交接"}
                </span>
              </header>
              <p className="text-ws-dim m-0">
                <code>{script.name}</code> · {script.pageCount} 页 · {script.panelCount} 格
              </p>
              <p className="text-ws-dim">{script.label}</p>
            </Link>
          ))}
        </div>
      ) : scripts ? (
        <PageEmpty action={<a href="#script-create" onClick={() => document.querySelector<HTMLInputElement>("#script-create input")?.focus()}>填写项目名开题</a>}>还没有脚本，先填写项目名。</PageEmpty>
      ) : null}
    </ListPage>
  );
}
