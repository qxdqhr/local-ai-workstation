import Link from "next/link";
import { listProjects } from "@/lib/comic";
import NewComicProject from "@/components/comic-new-project";

export const dynamic = "force-dynamic";

/**
 * /comic —— 漫画项目列表。
 *
 * 之前项目列表挤在工作台左栏里，既是导航又是表单，样式容易乱。
 * 拆成两条路由后：这里只负责「有哪些项目、进度如何、进哪一个」，
 * 工作台只负责「编辑某一部」。
 *
 * 这是服务端组件：listProjects() 直接读盘，不用绕一圈 API。
 */
export default async function ComicListPage() {
  let projects: ReturnType<typeof listProjects> = [];
  let error = "";
  try {
    projects = listProjects();
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }

  return (
    <>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "baseline" }}>
        <h1>漫画</h1>
        <span className="muted">
          <Link href="/">← 工作站首页</Link> · <Link href="/status">服务监听</Link>
        </span>
      </div>
      <p className="lead">
        一部漫画 = 一个项目目录（<code>projects/comic/&lt;项目名&gt;/</code>）。点进去编辑分格、出图、拼页。
      </p>

      <div className="stack" style={{ marginBottom: 14 }}>
        <NewComicProject />
      </div>

      {error ? <p className="error">读不到项目列表：{error}</p> : null}

      {projects.length ? (
        <div className="grid proj-grid">
          {projects.map((p) => (
            <Link key={p.name} className="card proj-card" href={`/comic/${encodeURIComponent(p.name)}`}>
              <header>
                <strong>{p.title}</strong>
                <span className={p.generated === p.panelCount && p.panelCount > 0 ? "pill on" : "pill off"}>
                  {p.generated}/{p.panelCount} 格
                </span>
              </header>
              <p className="muted proj-meta">
                <code>{p.name}</code>
              </p>
              <p className="muted proj-meta">
                角色 {p.characterTag} · 风格 {p.styleTag}
              </p>
              <div className="proj-bar" title={`已出图 ${p.generated}/${p.panelCount} 格`}>
                <span style={{ width: `${p.panelCount ? (p.generated / p.panelCount) * 100 : 0}%` }} />
              </div>
              <p className="muted proj-meta">
                成品 {p.composed}/{p.pageCount} 页 · 改动 {new Date(p.updatedAt).toLocaleString()}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <p className="muted">还没有漫画项目，点上面的「新建漫画项目」。</p>
      )}
    </>
  );
}
