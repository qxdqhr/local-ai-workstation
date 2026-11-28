"use client";

import { projectListsClient } from "../shared/api/project-lists-client";
import { useDomainResource } from "../shared/api/use-domain-resource";
import { Link } from "../shell";
import { PageError, PageLoading } from "../shared/ui/page-feedback";
import { ListPage } from "../shared/ui/page-layout";
import { PagedList } from "../shared/ui/paged-list";
import { ProjectDeleteButton } from "../shared/ui/project-delete-button";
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
      <ScriptCreate />
      {error ? <PageError task="无法读取脚本列表" onRetry={refresh}>读不到脚本列表：{error}</PageError> : null}
      {scripts == null && !error ? <PageLoading>读取脚本…</PageLoading> : null}
      {scripts ? (
        <PagedList
          items={scripts}
          rowHeight={72}
          searchText={(script) => `${script.name} ${script.title ?? ''}`}
          searchPlaceholder="搜索项目名或标题"
          empty="还没有脚本，点右下角的 + 新建一个。"
          renderRow={(script) => (
            <div className="grid w-full grid-cols-[minmax(260px,1.2fr)_minmax(220px,1fr)_150px_88px] items-center gap-6 px-3 text-ws-text hover:bg-ws-raised">
              <Link className="grid min-w-0 gap-1 text-ws-text hover:no-underline" href={`/script/${encodeURIComponent(script.name)}`}>
                <strong>{script.title || script.name}</strong>
                <span className="truncate text-xs text-ws-dim">{script.name}</span>
              </Link>
              <Link className="grid gap-1 text-xs hover:no-underline" href={`/script/${encodeURIComponent(script.name)}`}>
                <span className={script.handedOff ? 'text-ws-ok' : 'text-ws-warn'}>{script.handedOff ? '已交接' : script.label}</span>
                <span className="tabular-nums text-ws-dim">{script.pageCount} 页 · {script.panelCount} 格</span>
              </Link>
              <time className="text-right text-xs tabular-nums text-ws-dim" dateTime={script.updatedAt} title={new Date(script.updatedAt).toLocaleString()}>{new Date(script.updatedAt).toLocaleDateString()}</time>
              <ProjectDeleteButton kind="script" name={script.name} label={script.title || script.name} domain="script" onDeleted={refresh} />
            </div>
          )}
        />
      ) : null}
    </ListPage>
  );
}