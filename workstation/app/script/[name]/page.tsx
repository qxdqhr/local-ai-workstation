import type { Metadata } from "next";
import Link from "next/link";
import ScriptEditor from "@/components/script-editor";
import { loadScript, scriptOptions } from "@/lib/script";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }): Promise<Metadata> {
  const { name } = await params;
  return { title: `${decodeURIComponent(name)} · 漫画脚本` };
}

export default async function ScriptProjectPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const decoded = decodeURIComponent(name);
  try {
    const { script, handedOff } = loadScript(decoded);
    const options = scriptOptions();
    return (
      <div className="desk">
        <div className="row between baseline">
          <h1>{script.title.trim() || decoded}</h1>
          <span className="muted">
            <Link href="/script">← 全部脚本</Link>
          </span>
        </div>
        <ScriptEditor name={decoded} initial={script} initialHandedOff={handedOff} options={options} />
      </div>
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return (
      <div className="desk">
        <h1>漫画脚本</h1>
        <p className="error">{message}</p>
        <p>
          <Link href="/script">返回列表</Link>
        </p>
      </div>
    );
  }
}
