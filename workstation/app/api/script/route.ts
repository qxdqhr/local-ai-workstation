import { createScript, listScripts, scriptOptions } from "@/lib/script";
import { ScriptError } from "@/lib/script/logic";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    return Response.json({ scripts: listScripts(), options: scriptOptions() });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, unknown>;
    if (body.action !== "create") return Response.json({ error: "未知操作" }, { status: 400 });
    const created = createScript(String(body.name ?? ""));
    return Response.json({ ...created, scripts: listScripts() });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const status = err instanceof ScriptError ? 400 : 500;
    return Response.json({ error: message }, { status });
  }
}
