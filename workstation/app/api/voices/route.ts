import { queueReady } from "@/lib/queue";
import { listVoices } from "@/lib/voices";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  queueReady();
  return Response.json({ voices: listVoices() });
}
