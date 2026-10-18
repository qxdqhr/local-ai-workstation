import type { Metadata } from "next";
import Link from "next/link";
import ScriptCreate from "@/components/script-create";
import { listScripts } from "@/lib/script";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "漫画脚本" };

export default function ScriptHomePage() {
  let error = "";
  let scripts: ReturnType<typeof listScripts> = [];
  try {
    scripts = listScripts();
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }

  return (
    <div className="desk">
      <div className="row between baseline">
        <h1>漫画脚本</h1>
        <span className="muted">
          <Link href="/">← 工作站首页</Link>
        </span>
      </div>
      <p className="lead">
        先确认主题、大纲、每页剧情和每格提示词，再交给漫画构建出图。这里不写对白，也不出图。
      </p>
      {error ? <p className="error">{error}</p> : null}
      <ScriptCreate />
      <h2>稿</h2>
      {scripts.length ? (
        <div className="grid proj-grid">
          {scripts.map((script) => (
            <Link key={script.name} className="card proj-card" href={`/script/${encodeURIComponent(script.name)}`}>
              <header>
                <strong>{script.title}</strong>
                <span className={script.handedOff ? "pill on" : "pill wait"}>{script.handedOff ? "已交接" : "未交接"}</span>
              </header>
              <p className="muted proj-meta">
                <code>{script.name}</code> · {script.pageCount} 页 · {script.panelCount} 格
              </p>
              <p className="muted">{script.label}</p>
            </Link>
          ))}
        </div>
      ) : (
        <p className="muted">还没有脚本。上面开一个题。</p>
      )}
    </div>
  );
}
