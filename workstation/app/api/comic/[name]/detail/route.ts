import { comicDetailGet } from "@/lib/comic/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  return comicDetailGet(request, name);
}
