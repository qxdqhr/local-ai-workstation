import { createProject, listProjects } from "@/lib/comic";
import { loadPromptLib } from "@/lib/comic";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** 项目列表 + 新建项目可用的角色/画风选项。 */
export async function GET() {
  try {
    const lib = loadPromptLib();
    return Response.json({
      projects: listProjects(),
      options: {
        characters: Object.keys(lib.character),
        styles: Object.keys(lib.style),
        // 与 detail 接口保持同一形状：风格串原文表（新建项目页暂未用到，
        // 但两个接口给同一份 options，省得以后有人按这个形状写代码时踩坑）
        styleStrings: lib.style,
        negatives: Object.keys(lib.negative),
        canvas: lib.canvas,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const action = String(body.action ?? "");
    if (action !== "create") return Response.json({ error: "未知操作" }, { status: 400 });
    const project = createProject({
      name: String(body.name ?? ""),
      title: body.title == null ? undefined : String(body.title),
      characterTag: String(body.characterTag ?? ""),
      styleTag: String(body.styleTag ?? ""),
      negativeTag: String(body.negativeTag ?? "panel"),
      panelCount: Number(body.panelCount ?? 8),
      seed: body.seed == null || body.seed === "" ? undefined : Number(body.seed),
    });
    return Response.json({ project, projects: listProjects() });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}
