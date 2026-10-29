"use client";

import { dubLibraryClient } from "../shared/api/dub-client";
import { useDomainResource } from "../shared/api/use-domain-resource";
import { Link } from "../shell";
import { PageError, PageLoading, PageEmpty } from "../shared/ui/page-feedback";
import { ListPage } from "../shared/ui/page-layout";
import { useState } from 'react';
import { Tabs } from '../primitives';
import DubLibrary from "./dub-library";


/**
 * 有声漫画列表的客户端版。
 *
 * 与 `ComicIndex` / `ScriptIndex` 同一套做法：插件壳不能在服务端读盘，所以走 `/dub`。
 * 类名已改成 Tailwind utility，作用域仍由外层 `.ws-app` 提供。
 */
export default function DubIndex() {
  const [tab, setTab] = useState('comic');
  const { data, error, refresh } = useDomainResource(dubLibraryClient.list, "dub");

  return (
    <ListPage className="desk">
      <div className="flex flex-wrap items-center gap-2 justify-between items-baseline">
        <h1>有声漫画</h1>
        <span className="text-ws-dim">
          <Link href="/">← 概览</Link>
        </span>
      </div>
      <p className="max-w-[62ch] leading-[1.55]">
        选一部已经出好的漫画，给每条气泡指定说话人，再导出 1080×1920 的竖屏视频。台词仍在漫画项目里改。
      </p>
      {error ? <PageError task="无法读取有声漫画" onRetry={refresh}>读不到有声漫画：{error}</PageError> : null}
      {data == null && !error ? <PageLoading>读取有声漫画…</PageLoading> : null}

      <Tabs label="有声漫画分区" value={tab} onChange={setTab} items={[{key:'comic',label:'漫画列表'},{key:'library',label:'角色库'}]} />
      <div hidden={tab !== 'comic'}>
      {data?.projects.length ? (
        <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3">
          {data.projects.map((project) => (
            <Link key={project.name} className="rounded-xl border border-ws-border bg-ws-surface p-3.5 grid gap-1.5 text-ws-text hover:no-underline hover:border-ws-brand hover:bg-ws-surface" href={`/dub/${encodeURIComponent(project.name)}`}>
              <header>
                <strong>{project.title}</strong>
                <span className="inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-ws-dim">
                  {project.generated}/{project.panelCount} 格
                </span>
              </header>
              <p className="text-ws-dim m-0">
                <code>{project.name}</code> · {project.pageCount} 页
              </p>
            </Link>
          ))}
        </div>
      ) : data ? (
        <PageEmpty title="还没有漫画项目" action={<Link href="/comic">打开漫画构建</Link>}>先创建漫画并生成分格，再来配音。</PageEmpty>
      ) : null}

      </div>
      {data && tab === "library" ? (
        <DubLibrary speakers={data.speakers} weights={data.weights} refMissing={data.summary.refMissing} />
      ) : null}
    </ListPage>
  );
}
