import type { Metadata } from "next";
import Link from "next/link";
import DubProject from "@/components/dub-project";
import { projectView } from "@/lib/dub";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }): Promise<Metadata> {
  const { name } = await params;
  const project = decodeURIComponent(name);
  try {
    return { title: `${projectView(project).title} · 有声漫画` };
  } catch {
    return { title: `${project} · 有声漫画` };
  }
}

export default async function DubProjectPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const project = decodeURIComponent(name);
  let error = "";
  let view: ReturnType<typeof projectView> | null = null;
  try {
    view = projectView(project);
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }

  return (
    <div className="desk">
      <div className="row between baseline">
        <h1>{view?.title ?? project}</h1>
        <span className="muted">
          <Link href="/dub">← 有声漫画</Link>
          {" · "}
          <Link href={`/comic/${encodeURIComponent(project)}`}>改台词</Link>
        </span>
      </div>
      <p className="lead">
        对白是只读的。改字回到漫画项目，改完后这一句会变成待确认，需要重新选一次说话人。
      </p>
      {error ? <p className="error">{error}</p> : null}
      {view ? <DubProject initial={view} /> : null}
    </div>
  );
}
