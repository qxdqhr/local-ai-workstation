import { launcherStatus, savePort, startLauncher, stopLauncher } from "@/lib/launcher";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";


export async function GET() {
  return Response.json({ items: await launcherStatus() });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { id?: string; action?: "start" | "stop" | "save"; port?: number };
    if (!body.id || (body.action !== "start" && body.action !== "stop" && body.action !== "save")) {
      return Response.json({ error: "缺少启动项或动作" }, { status: 400 });
    }
    if (body.action === "save") {
      savePort(body.id, Number(body.port));
    } else if (body.action === "start") {
      await startLauncher(body.id, Number(body.port));
    } else {
      await stopLauncher(body.id);
    }
    return Response.json({ ok: true, items: await launcherStatus() });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}
