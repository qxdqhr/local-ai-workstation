"use client";

import { projectListsClient } from "../shared/api/project-lists-client";
import { useDomainResource } from "../shared/api/use-domain-resource";
import { PageError, PageLoading } from "../shared/ui/page-feedback";
import { Link } from "../shell";
import { ListPage } from "../shared/ui/page-layout";
import NewComicProject from "./comic-new-project";
import { Progress } from '../shared/ui/page-frame';
import { ProjectDeleteButton } from '../shared/ui/project-delete-button';
import { PagedList } from '../shared/ui/paged-list';
import { invalidate } from '../shared/api/request';


/**
 * 漫画项目列表的客户端版。插件壳不能在服务端读盘，所以走 `/comic`。
 * Next 的列表页仍然直接读盘，两边看到的是同一批项目。
 */
export default function ComicIndex() {
  const { data: projects, error, refresh } = useDomainResource(projectListsClient.comic, "comic");

  return (
    <ListPage>
      <div className="flex flex-wrap items-center gap-2 justify-end items-baseline">
        <span className="text-ws-dim">
          <Link href="/">← 概览</Link>
        </span>
      </div>
      <NewComicProject />
      {error ? <PageError>读不到项目列表：{error}</PageError> : null}
      {projects == null && !error ? <PageLoading>读取项目…</PageLoading> : null}
      {projects ? (
        <PagedList
          items={projects}
          rowHeight={84}
          searchText={(project) => `${project.name} ${project.title}`}
          searchPlaceholder="搜索项目名或标题"
          empty="还没有漫画项目。"
          renderRow={(project) => (
            <div className="grid w-full grid-cols-[minmax(240px,1.2fr)_minmax(260px,1fr)_210px_88px] items-center gap-6 px-3 text-ws-text hover:bg-ws-raised">
              <Link className="min-w-0 hover:no-underline" href={`/comic/${encodeURIComponent(project.name)}`}>
                <strong className="block truncate text-sm" title={project.title}>{project.title}</strong>
                <code className="mt-1 block truncate bg-transparent text-xs text-ws-dim">{project.name}</code>
              </Link>
              <Link className="grid min-w-0 gap-2 hover:no-underline" href={`/comic/${encodeURIComponent(project.name)}`}>
                <p className="m-0 truncate text-xs text-ws-dim" title={`角色 ${project.characterTag} · 风格 ${project.styleTag}`}>角色 {project.characterTag} · 风格 {project.styleTag}</p>
                <Progress done={project.generated} total={project.panelCount} label={`${project.title} 出图进度`} />
              </Link>
              <div className="grid gap-1 text-right text-xs">
                <span className={project.generated === project.panelCount && project.panelCount > 0 ? 'text-ws-ok' : 'text-ws-dim'}>出图 {project.generated}/{project.panelCount} · 成品 {project.composed}/{project.pageCount} 页</span>
                <time className="text-ws-dim" dateTime={project.updatedAt} title={new Date(project.updatedAt).toLocaleString()}>更新于 {new Date(project.updatedAt).toLocaleDateString()}</time>
              </div>
              <ProjectDeleteButton kind="comic" name={project.name} label={project.title} domain="comic" onDeleted={() => { refresh(); invalidate('script'); }} />
            </div>
          )}
        />
      ) : projects ? (
        <p className="text-ws-dim">还没有漫画项目，点右下角的「+」新建一部。</p>
      ) : null}
    </ListPage>
  );
}
