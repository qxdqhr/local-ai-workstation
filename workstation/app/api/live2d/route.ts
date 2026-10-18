import { createProject, listProjects, loadPresets } from "@/lib/live2d";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    return Response.json({
      projects: listProjects(),
      presets: loadPresets().map((preset) => ({
        id: preset.id,
        label: preset.label,
        available: preset.available,
        note: preset.note ?? "",
      })),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    if (body.action !== "create") return Response.json({ error: "未知操作" }, { status: 400 });
    const project = createProject({
      name: String(body.name ?? ""),
      title: body.title == null ? undefined : String(body.title),
      prompt: String(body.prompt ?? ""),
      preset: body.preset == null ? undefined : String(body.preset),
      seed: body.seed == null || body.seed === "" ? undefined : Number(body.seed),
    });
    return Response.json({ project, projects: listProjects() });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}
