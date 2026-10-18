import { cancelJob, getJob } from "@/lib/live2d";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!cancelJob(id)) return Response.json({ error: "没有正在跑的作业" }, { status: 400 });
  return Response.json({ job: getJob(id) });
}
