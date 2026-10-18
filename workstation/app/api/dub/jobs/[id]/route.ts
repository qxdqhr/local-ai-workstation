import { getDubJob } from "@/lib/dub";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const job = getDubJob(decodeURIComponent(id));
  if (!job) return Response.json({ error: "找不到这个作业" }, { status: 404 });
  return Response.json({ job });
}
