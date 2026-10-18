import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { layerPath, projectView, readProject, writeProject } from "@/lib/live2d";
import { matteFile } from "@/lib/live2d/python";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function pngSize(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 24 || buf.toString("ascii", 1, 4) !== "PNG") return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

export async function POST(request: Request, ctx: { params: Promise<{ name: string }> }) {
  try {
    const { name } = await ctx.params;
    const project = decodeURIComponent(name);
    const form = await request.formData();
    const layerId = String(form.get("layer") ?? "");
    const file = form.get("file");
    if (!(file instanceof File)) return Response.json({ error: "没有上传文件" }, { status: 400 });
    const view = projectView(project);
    const layer = view.layers.find((item) => item.id === layerId);
    if (!layer) return Response.json({ error: "没有这个图层" }, { status: 400 });
    const bytes = Buffer.from(await file.arrayBuffer());
    const size = pngSize(bytes);
    if (!size) return Response.json({ error: "请上传 PNG" }, { status: 400 });
    const anchored = Boolean(view.referenceUrl) || view.layers.some((item) => item.ready && item.id !== layerId);
    if (anchored && (size.width !== view.canvas.width || size.height !== view.canvas.height)) {
      return Response.json(
        {
          error: `这张图是 ${size.width}×${size.height}，要和现有画布 ${view.canvas.width}×${view.canvas.height} 一样大`,
        },
        { status: 400 },
      );
    }
    const dest = layerPath(project, layerId);
    const temp = path.join(os.tmpdir(), `live2d-${project}-${layerId}.png`);
    fs.writeFileSync(temp, bytes);
    await matteFile(temp, dest);
    fs.rmSync(temp, { force: true });
    writeProject(readProject(project));
    return Response.json(projectView(project));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return Response.json({ error: message }, { status: 400 });
  }
}
