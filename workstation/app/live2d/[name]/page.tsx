import type { Metadata } from "next";
import Live2dProject from "@/components/live2d-project";
import { projectView, runningJob } from "@/lib/live2d";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }): Promise<Metadata> {
  const { name } = await params;
  return { title: `${decodeURIComponent(name)} · Live2D` };
}

export default async function Live2dProjectPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const project = decodeURIComponent(name);
  try {
    const view = projectView(project, runningJob(project)?.id ?? null);
    return <Live2dProject initial={view} />;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return (
      <div className="desk">
        <h1>Live2D</h1>
        <p className="error">{message}</p>
      </div>
    );
  }
}
