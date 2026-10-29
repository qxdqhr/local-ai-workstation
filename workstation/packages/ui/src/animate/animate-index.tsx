"use client";


import { comicClient } from '../shared/api/domain-clients';
import { useDomainResource } from '../shared/api/use-domain-resource';
import { ListPage } from '../shared/ui/page-layout';
import { PageError, PageLoading, PageEmpty } from '../shared/ui/page-feedback';
import { Link } from "../shell";

/**
 * 有声动画列表：复用漫画项目清单，点进去做 2.5D 运镜。
 */
export default function AnimateIndex() {
  const { data, error, refresh } = useDomainResource(comicClient.list, 'comic');

  return (
    <ListPage>
      <div className="flex flex-wrap items-center gap-2 justify-between items-baseline">
        <h1>有声动画</h1>
        <span className="text-ws-dim">
          <Link href="/">← 概览</Link>
        </span>
      </div>
      <p className="max-w-[62ch] leading-[1.55]">
        选一部已经出好分格图的漫画，用 2.5D 运镜生成动态 mp4，并配置配音、字幕、背景音乐和插帧。
      </p>
      {error ? <PageError task="无法读取漫画项目" onRetry={refresh}>读不到漫画项目：{error}</PageError> : null}
      {data == null && !error ? <PageLoading>读取项目…</PageLoading> : null}

      <h2>漫画</h2>
      {data?.projects.length ? (
        <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3">
          {data.projects.map((project) => (
            <Link
              key={project.name}
              className="rounded-xl border border-ws-border bg-ws-surface p-3.5 grid gap-1.5 text-ws-text hover:no-underline hover:border-ws-brand hover:bg-ws-surface"
              href={`/animate/${encodeURIComponent(project.name)}`}
            >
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
        <PageEmpty title="还没有漫画项目" action={<Link href="/comic">打开漫画构建</Link>}>先创建漫画并生成分格，再来制作动画。</PageEmpty>
      ) : null}
    </ListPage>
  );
}
