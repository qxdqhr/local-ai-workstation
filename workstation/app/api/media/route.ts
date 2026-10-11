import fs from "fs";
import { mediaFile } from "@/lib/review";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".wav": "audio/wav",
  ".glb": "model/gltf-binary",
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const job = url.searchParams.get("job") ?? "";
  const kind = url.searchParams.get("kind") ?? "";
  const name = url.searchParams.get("name") ?? "";
  try {
    const file = mediaFile(job, kind, name);
    if (!fs.existsSync(file)) return new Response("找不到文件", { status: 404 });
    const ext = file.slice(file.lastIndexOf(".")).toLowerCase();
    const data = fs.readFileSync(file);
    return new Response(data, {
      headers: {
        "Content-Type": TYPES[ext] ?? "application/octet-stream",
        "Content-Length": String(data.length),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(message, { status: 400 });
  }
}
