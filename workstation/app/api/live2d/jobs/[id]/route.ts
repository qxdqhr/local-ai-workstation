import { getJob } from "@/lib/live2d";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const job = getJob(id);
  if (!job) return Response.json({ error: "没有这个作业" }, { status: 404 });
  return Response.json({ job });
}
