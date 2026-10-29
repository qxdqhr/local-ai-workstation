"use client";

import { projectListsClient } from "../shared/api/project-lists-client";
import { useDomainResource } from "../shared/api/use-domain-resource";
import { PageError, PageLoading } from "../shared/ui/page-feedback";
import { Link } from "../shell";
import { ListPage } from "../shared/ui/page-layout";
import NewComicProject from "./comic-new-project";


/**
 * 漫画项目列表的客户端版。插件壳不能在服务端读盘，所以走 `/comic`。
 * Next 的列表页仍然直接读盘，两边看到的是同一批项目。
 */
export default function ComicIndex() {
  const { data: projects, error } = useDomainResource(projectListsClient.comic, "comic");

  return (
    <ListPage>
      <div className="flex flex-wrap items-center gap-2 justify-between items-baseline">
        <h1>漫画</h1>
        <span className="text-ws-dim">
          <Link href="/">← 概览</Link>
        </span>
      </div>
      <p className="max-w-[62ch] leading-[1.55]">一部漫画 = 一个项目目录。点进去编辑分格、出图、拼页。</p>
      <div className="grid gap-2" style={{ marginBottom: 14 }}>
        <NewComicProject />
      </div>
      {error ? <PageError>读不到项目列表：{error}</PageError> : null}
      {projects == null && !error ? <PageLoading>读取项目…</PageLoading> : null}
      {projects?.length ? (
        <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3">
          {projects.map((project) => (
            <Link key={project.name} className="rounded-xl border border-ws-border bg-ws-surface p-3.5 grid gap-1.5 text-ws-text hover:no-underline hover:border-ws-brand hover:bg-ws-surface" href={`/comic/${encodeURIComponent(project.name)}`}>
              <header>
                <strong>{project.title}</strong>
                <span className={project.generated === project.panelCount && project.panelCount > 0 ? "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-ok border-[#3f5a38]" : "inline-flex flex-none items-center whitespace-nowrap rounded-full border border-ws-border px-2 py-0.5 text-[12px] text-ws-dim"}>
                  {project.generated}/{project.panelCount} 格
                </span>
              </header>
              <p className="text-ws-dim m-0">
                <code>{project.name}</code>
              </p>
              <p className="text-ws-dim m-0">
                角色 {project.characterTag} · 风格 {project.styleTag}
              </p>
              <div className="h-[5px] overflow-hidden rounded-full bg-ws-surface" title={`已出图 ${project.generated}/${project.panelCount} 格`}>
                <span style={{ width: `${project.panelCount ? (project.generated / project.panelCount) * 100 : 0}%` }} />
              </div>
              <p className="text-ws-dim m-0">
                成品 {project.composed}/{project.pageCount} 页 · 改动 {new Date(project.updatedAt).toLocaleString()}
              </p>
            </Link>
          ))}
        </div>
      ) : projects ? (
        <p className="text-ws-dim">还没有漫画项目，点上面的「新建漫画项目」。</p>
      ) : null}
    </ListPage>
  );
}
