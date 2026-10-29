import fs from "fs";
import path from "path";

import { submitRequest, rememberPrompt, observeComfy, cancelOwnedPrompts } from "./comfy-cancellation.ts";
import { serviceUrl } from "./services.ts";

export async function comfyPrompt(prompt: Record<string, unknown>, signal: AbortSignal) {
  signal.throwIfAborted();
  const baseUrl = serviceUrl("comfyui");
  const res = await submitRequest(baseUrl, JSON.stringify({ prompt, client_id: "local-ai-workstation" }));
  const body = (await res.json()) as { prompt_id?: string; error?: unknown; node_errors?: unknown };
  if (!res.ok || !body.prompt_id) {
    throw new Error(`ComfyUI 拒绝了工作流: ${JSON.stringify(body.error ?? body.node_errors ?? body)}`);
  }
  rememberPrompt(signal, body.prompt_id, baseUrl);
  return body.prompt_id;
}

export async function comfyInterrupt(signal: AbortSignal) {
  await cancelOwnedPrompts(signal);
}

interface HistoryImage {
  filename: string;
  subfolder?: string;
  type?: string;
}

export async function comfyWait(promptId: string, signal: AbortSignal) {
  return observeComfy(signal, async () => {
  const started = Date.now();
  while (Date.now() - started < 60 * 60 * 1000) {
    if (signal.aborted) {
      await comfyInterrupt(signal);
      throw new DOMException("Aborted", "AbortError");
    }
    const res = await fetch(`${serviceUrl("comfyui")}/history/${promptId}`, { signal });
    const data = (await res.json()) as Record<
      string,
      {
        status?: { status_str?: string; messages?: unknown[] };
        outputs?: Record<string, Record<string, unknown>>;
      }
    >;
    const item = data[promptId];
    if (item?.status?.status_str === "error") {
      throw new Error(`ComfyUI 执行失败: ${JSON.stringify(item.status.messages ?? item.status)}`);
    }
    if (item?.status?.status_str === "success" || (item?.outputs && Object.keys(item.outputs).length > 0 && item.status?.status_str !== "error")) {
      if (item.status?.status_str === "success" || hasFiles(item.outputs)) return item.outputs ?? {};
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
  throw new Error("ComfyUI 等待结果超时");
  });
}

function hasFiles(outputs: Record<string, Record<string, unknown>> | undefined) {
  return collectOutputs(outputs ?? {}).length > 0;
}

export async function comfyDownload(file: HistoryImage, dest: string, signal?: AbortSignal) {
  return observeComfy(signal, async () => {
  const params = new URLSearchParams({
    filename: file.filename,
    subfolder: file.subfolder ?? "",
    type: file.type ?? "output",
  });
  const res = await fetch(`${serviceUrl("comfyui")}/view?${params}`, {signal});
  if (!res.ok) throw new Error(`下载 ComfyUI 文件失败: ${file.filename}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  signal?.throwIfAborted();
  fs.writeFileSync(dest, buf);
  });
}

export async function comfyUploadImage(filePath: string, signal: AbortSignal) {
  const bytes = fs.readFileSync(filePath);
  const body = new FormData();
  body.append("image", new Blob([new Uint8Array(bytes)]), path.basename(filePath));
  body.append("overwrite", "true");
  const res = await fetch(`${serviceUrl("comfyui")}/upload/image`, { method: "POST", body, signal });
  const data = (await res.json()) as { name?: string };
  if (!res.ok || !data.name) throw new Error("上传图片到 ComfyUI 失败");
  return data.name;
}

export function imagePrompt(input: { positive: string; negative: string; seed: number; width: number; height: number }) {
  return {
    "53": {
      class_type: "CheckpointLoaderSimple",
      inputs: { ckpt_name: "anima-base-v1.0.safetensors" },
    },
    "45": {
      class_type: "CLIPLoader",
      inputs: { clip_name: "qwen_3_06b_base.safetensors", type: "pixeldit", device: "default" },
    },
    "15": {
      class_type: "VAELoader",
      inputs: { vae_name: "qwen_image_vae.safetensors" },
    },
    "28": {
      class_type: "EmptyLatentImage",
      inputs: { width: input.width, height: input.height, batch_size: 1 },
    },
    "11": {
      class_type: "CLIPTextEncode",
      inputs: { text: input.positive, clip: ["45", 0] },
    },
    "12": {
      class_type: "CLIPTextEncode",
      inputs: { text: input.negative, clip: ["45", 0] },
    },
    "19": {
      class_type: "KSampler",
      inputs: {
        model: ["53", 0],
        positive: ["11", 0],
        negative: ["12", 0],
        latent_image: ["28", 0],
        seed: input.seed,
        steps: 30,
        cfg: 5,
        sampler_name: "er_sde",
        scheduler: "simple",
        denoise: 1,
      },
    },
    "8": {
      class_type: "VAEDecode",
      inputs: { samples: ["19", 0], vae: ["15", 0] },
    },
    "9": {
      class_type: "SaveImage",
      inputs: { images: ["8", 0], filename_prefix: "workstation/image" },
    },
  };
}

export function modelPrompt(input: { imageName: string; seed: number; faces: number }) {
  return {
    "1": {
      class_type: "LoadImage",
      inputs: { image: input.imageName, upload: "image" },
    },
    "3": {
      class_type: "TripoSGLocalRun",
      inputs: {
        image: ["1", 0],
        seed: input.seed,
        steps: 50,
        guidance_scale: 7,
        faces: input.faces,
      },
    },
    "5": {
      class_type: "SaveGLB",
      inputs: { mesh: ["3", 0], filename_prefix: "3d/workstation" },
    },
  };
}

export function collectOutputs(outputs: Record<string, Record<string, unknown>>) {
  const files: HistoryImage[] = [];
  for (const node of Object.values(outputs ?? {})) {
    for (const value of Object.values(node)) {
      if (!Array.isArray(value)) continue;
      for (const item of value) {
        if (item && typeof item === "object" && "filename" in item) {
          files.push(item as HistoryImage);
        }
      }
    }
  }
  return files;
}
