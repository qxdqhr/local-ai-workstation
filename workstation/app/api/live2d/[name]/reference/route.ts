import fs from "node:fs";
import path from "node:path";
import { projectView, readProject, referencePath, writeProject } from "@/lib/live2d";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const project = decodeURIComponent(name);
    projectView(project);
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return Response.json({ error: "没有上传文件" }, { status: 400 });
    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.length < 24 || bytes.toString("ascii", 1, 4) !== "PNG") {
      return Response.json({ error: "参考图请上传 PNG" }, { status: 400 });
    }
    const dest = referencePath(project);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, bytes);
    writeProject(readProject(project));
    return Response.json(projectView(project));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}
