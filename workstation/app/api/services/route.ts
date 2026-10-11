import { queueReady } from "@/lib/queue";
import { listJobs } from "@/lib/store";
import { openService, serviceViews, startService, stopService } from "@/lib/services";
import type { ServiceId } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  queueReady();
  const services = await serviceViews();
  const jobs = listJobs().slice(0, 30);
  return Response.json({ services, jobs });
}

export async function POST(request: Request) {
  queueReady();
  try {
    const body = (await request.json()) as { id: ServiceId; action: "start" | "stop" | "open" };
    if (body.action === "stop") {
      await stopService(body.id);
      return Response.json({ ok: true });
    }
    if (body.action === "open") {
      const url = await openService(body.id);
      return Response.json({ ok: true, url });
    }
    await startService(body.id);
    return Response.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}
