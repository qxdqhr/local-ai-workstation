"use client";

import { dubLibraryClient } from "../shared/api/dub-client";
import { useDomainResource } from "../shared/api/use-domain-resource";
import { Link } from "../shell";
import { PagedList } from '../shared/ui/paged-list';
import { PageError, PageLoading, PageEmpty } from "../shared/ui/page-feedback";
import { ListPage } from "../shared/ui/page-layout";
import { useState } from 'react';
import { Tabs } from '../primitives';
import DubLibrary from "./dub-library";
import { ProjectDeleteButton } from "../shared/ui/project-delete-button";


/**
 * 漫画配音列表的客户端版。
 *
 * 与 `ComicIndex` / `ScriptIndex` 同一套做法：插件壳不能在服务端读盘，所以走 `/dub`。
 * 类名已改成 Tailwind utility，作用域仍由外层 `.ws-app` 提供。
 */
export default function DubIndex() {
  const [tab, setTab] = useState('comic');
  const { data, error, refresh } = useDomainResource(dubLibraryClient.list, "dub");

  return (
    <ListPage className="desk">
      {error ? <PageError task="无法读取漫画配音" onRetry={refresh}>读不到漫画配音：{error}</PageError> : null}
      {data == null && !error ? <PageLoading>读取漫画配音…</PageLoading> : null}

      <Tabs label="漫画配音分区" value={tab} onChange={setTab} items={[{key:'comic',label:'漫画列表'},{key:'library',label:'角色库'}]} />
      <div hidden={tab !== 'comic'}>
      {data?.projects.length ? (
        <PagedList
          scrollKey="dub"
          projectId={item => item.name}
          items={data.projects}

          searchText={(project) => `${project.name} ${project.title}`}
          searchPlaceholder="搜索项目名或标题"
          renderRow={(project) => (
            <div className="grid w-full min-w-0 content-start gap-2 text-ws-text">
              <Link className="hover:no-underline" href={`/dub/${encodeURIComponent(project.name)}`}>
                <header className="flex flex-wrap items-baseline justify-between gap-2">
                  <strong>{project.title}</strong>
                  <span className="ml-2 inline-flex flex-none items-center whitespace-nowrap text-xs tabular-nums text-ws-dim">
                    {project.generated}/{project.panelCount} 格
                  </span>
                </header>
              </Link>
              <p className="m-0 break-words text-xs text-ws-dim">
                <code>{project.name}</code> · {project.pageCount} 页
              </p>
              <ProjectDeleteButton kind="dub" name={project.name} label={project.title} domain="dub" onDeleted={refresh} />
            </div>
          )}
        />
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
