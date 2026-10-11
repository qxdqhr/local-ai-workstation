import { continueCharacter } from "@/lib/review";
import { queueReady } from "@/lib/queue";
import type { ReviewBody } from "@/lib/review";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }) {
  queueReady();
  try {
    const { id } = await ctx.params;
    const body = (await request.json()) as ReviewBody;
    const result = await continueCharacter(id, body);
    return Response.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}
