import { queueReady } from "@/lib/queue";
import { readJob, readLogTail } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  queueReady();
  const { id } = await ctx.params;
  const job = readJob(id);
  if (!job) return Response.json({ error: "作业不存在" }, { status: 404 });
  return Response.json({ job, log: readLogTail(id) });
}
