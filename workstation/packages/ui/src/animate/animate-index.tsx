"use client";


import { comicClient } from '../shared/api/domain-clients';
import { useDomainResource } from '../shared/api/use-domain-resource';
import { PagedList } from '../shared/ui/paged-list';
import { ListPage } from '../shared/ui/page-layout';
import { PageError, PageLoading, PageEmpty } from '../shared/ui/page-feedback';
import { Link } from "../shell";
import { ProjectDeleteButton } from "../shared/ui/project-delete-button";

/**
 * 有声动画列表：复用漫画项目清单，点进去做 2.5D 运镜。
 */
export default function AnimateIndex() {
  const { data, error, refresh } = useDomainResource(comicClient.list, 'comic');

  return (
    <ListPage>
      {error ? <PageError task="无法读取漫画项目" onRetry={refresh}>读不到漫画项目：{error}</PageError> : null}
      {data == null && !error ? <PageLoading>读取项目…</PageLoading> : null}

      {data?.projects.length ? (
        <PagedList
          items={data.projects}
          rowHeight={72}
          searchText={(project) => `${project.name} ${project.title}`}
          searchPlaceholder="搜索项目名或标题"
          renderRow={(project) => (
            <div className="grid w-full grid-cols-[minmax(260px,1fr)_220px_88px] items-center gap-6 px-3 text-ws-text hover:bg-ws-raised">
              <Link className="hover:no-underline" href={`/animate/${encodeURIComponent(project.name)}`}>
                <header className="flex flex-wrap items-baseline justify-between gap-2">
                  <strong>{project.title}</strong>
                  <span className="ml-2 inline-flex flex-none items-center whitespace-nowrap text-xs text-ws-dim">
                    {project.generated}/{project.panelCount} 格
                  </span>
                </header>
              </Link>
              <p className="text-xs text-ws-dim m-0 text-right">
                <code>{project.name}</code> · {project.pageCount} 页
              </p>
              <ProjectDeleteButton kind="animate" name={project.name} label={project.title} domain="animate" onDeleted={refresh} />
            </div>
          )}
        />
      ) : data ? (
        <PageEmpty title="还没有漫画项目" action={<Link href="/comic">打开漫画构建</Link>}>先创建漫画并生成分格，再来制作动画。</PageEmpty>
      ) : null}
    </ListPage>
  );
}
