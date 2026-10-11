import { cancelJob, getJob } from "@/lib/comic";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const job = getJob(id);
  if (!job) return Response.json({ error: "找不到作业" }, { status: 404 });
  return Response.json({ job });
}

/** 取消。排队中等价于直接取消，正在跑的那一格会被 AbortSignal 打断。 */
export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const ok = cancelJob(id);
  const job = getJob(id);
  if (!job) return Response.json({ error: "找不到作业" }, { status: 404 });
  return Response.json({ ok, job });
}
