import { deleteSpeaker, dubHomeSummary, loadSpeakers, saveSpeaker, scanWeights } from "@/lib/dub";
import { listProjects } from "@/lib/comic";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const projects = listProjects().map((project) => ({
      name: project.name,
      title: project.title,
      panelCount: project.panelCount,
      pageCount: project.pageCount,
      generated: project.generated,
    }));
    return Response.json({
      summary: dubHomeSummary(),
      speakers: loadSpeakers(),
      weights: scanWeights(),
      projects,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const speakers = saveSpeaker({
      id: String(body.id ?? ""),
      name: String(body.name ?? ""),
      gpt: String(body.gpt ?? ""),
      sovits: String(body.sovits ?? ""),
    });
    return Response.json({ speakers, weights: scanWeights(), summary: dubHomeSummary() });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const speakers = deleteSpeaker(String(body.id ?? ""));
    return Response.json({ speakers, summary: dubHomeSummary() });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}
