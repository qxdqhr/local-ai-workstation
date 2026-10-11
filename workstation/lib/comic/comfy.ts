/**
 * ComfyUI HTTP 客户端（漫画专用）。
 *
 * 与 lib/comfy.ts 的分工：
 *   lib/comfy.ts      服务现有 4 类作业，工作流是写死的 imagePrompt/modelPrompt
 *   lib/comic/comfy.ts 服务漫画，工作流由 promptlib.json 的参数生成，
 *                      并且**支持外部 AbortSignal**（现有那版要求 signal 必传且语义不同）
 *
 * 为什么不复用：现有 imagePrompt 的多半参数写死，而漫画要求
 * 分辨率/步数/cfg/采样器全部来自 promptlib.json；改现有函数会波及另外几类作业。
 * 两者打的是同一个 ComfyUI 实例、同一套 /prompt /history /view 接口。
 */

import fs from "node:fs";
import path from "node:path";
import type { PromptLibrary } from "./types.ts";

export interface ComfyOptions {
  /** 默认 http://127.0.0.1:8188 */
  baseUrl?: string;
  signal?: AbortSignal;
}

export class ComfyError extends Error {}

const DEFAULT_URL = "http://127.0.0.1:8188";

function url(opts: ComfyOptions | undefined, suffix: string): string {
  return `${opts?.baseUrl ?? DEFAULT_URL}${suffix}`;
}

/** 探活。给界面显示「ComfyUI 是否在听」用。 */
export async function comfyAlive(opts?: ComfyOptions): Promise<boolean> {
  try {
    const res = await fetch(url(opts, "/system_stats"), { signal: opts?.signal });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * 按 promptlib.json 组装 API 格式的工作流。
 *
 * 节点编号刻意与 tools/ComfyUI/user/default/workflows/基本图片生成.json 对齐
 * （53=底模 45=文本编码器 15=VAE 28=空 latent 11/12=正负向 19=采样 8=解码 9=存图），
 * 这样在 ComfyUI 网页里排障时两边能对上号。
 */
export function apiGraph(lib: PromptLibrary, positive: string, negative: string, seed: number) {
  const { model, sampling, canvas } = lib;
  return {
    "53": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: model.checkpoint } },
    "45": {
      class_type: "CLIPLoader",
      inputs: {
        clip_name: model.clip_name,
        type: model.clip_type,
        device: model.clip_device ?? "default",
      },
    },
    "15": { class_type: "VAELoader", inputs: { vae_name: model.vae } },
    "28": {
      class_type: "EmptyLatentImage",
      inputs: { width: canvas.width, height: canvas.height, batch_size: 1 },
    },
    "11": { class_type: "CLIPTextEncode", inputs: { text: positive, clip: ["45", 0] } },
    "12": { class_type: "CLIPTextEncode", inputs: { text: negative, clip: ["45", 0] } },
    "19": {
      class_type: "KSampler",
      inputs: {
        model: ["53", 0],
        positive: ["11", 0],
        negative: ["12", 0],
        latent_image: ["28", 0],
        seed,
        steps: sampling.steps,
        cfg: sampling.cfg,
        sampler_name: sampling.sampler_name,
        scheduler: sampling.scheduler,
        denoise: sampling.denoise,
      },
    },
    "8": { class_type: "VAEDecode", inputs: { samples: ["19", 0], vae: ["15", 0] } },
    "9": { class_type: "SaveImage", inputs: { images: ["8", 0], filename_prefix: "comic/_tmp" } },
  };
}

interface HistoryItem {
  status?: { status_str?: string; messages?: unknown };
  outputs?: Record<string, Record<string, unknown>>;
}

export interface OutputFile {
  filename: string;
  subfolder?: string;
  type?: string;
}

/** 从 history 的 outputs 里把所有文件挑出来。 */
export function collectOutputs(outputs: Record<string, Record<string, unknown>> = {}): OutputFile[] {
  const files: OutputFile[] = [];
  for (const node of Object.values(outputs)) {
    for (const value of Object.values(node)) {
      if (!Array.isArray(value)) continue;
      for (const item of value) {
        if (item && typeof item === "object" && "filename" in item) {
          files.push(item as OutputFile);
        }
      }
    }
  }
  return files;
}

/** 提交一条作业，返回 prompt_id。 */
export async function comfySubmit(
  lib: PromptLibrary,
  positive: string,
  negative: string,
  seed: number,
  opts?: ComfyOptions,
): Promise<string> {
  const res = await fetch(url(opts, "/prompt"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt: apiGraph(lib, positive, negative, seed),
      client_id: "local-ai-comic",
    }),
    signal: opts?.signal,
  });
  const body = (await res.json()) as { prompt_id?: string; error?: unknown; node_errors?: unknown };
  if (!res.ok || !body.prompt_id) {
    throw new ComfyError(
      `ComfyUI 拒绝工作流: ${JSON.stringify(body.error ?? body.node_errors ?? body).slice(0, 900)}`,
    );
  }
  return body.prompt_id;
}

export interface WaitResult {
  files: OutputFile[];
  seconds: number;
}

/**
 * 轮询 history 直到有文件或出错。
 * ComfyUI 的 status_str 有时停在 "running" 但 outputs 已经就绪，
 * 所以判据是「有文件」而不是等 success。
 */
export async function comfyWait(
  promptId: string,
  opts?: ComfyOptions & { timeoutMs?: number; pollMs?: number },
): Promise<WaitResult> {
  const started = Date.now();
  const timeoutMs = opts?.timeoutMs ?? 60 * 60 * 1000;
  const pollMs = opts?.pollMs ?? 2000;

  while (Date.now() - started < timeoutMs) {
    if (opts?.signal?.aborted) throw new ComfyError("已取消");
    try {
      const res = await fetch(url(opts, `/history/${promptId}`), { signal: opts?.signal });
      const data = (await res.json()) as Record<string, HistoryItem>;
      const item = data[promptId];
      if (item) {
        const str = item.status?.status_str;
        if (str === "error") {
          throw new ComfyError(
            `ComfyUI 执行失败: ${JSON.stringify(item.status?.messages).slice(0, 1500)}`,
          );
        }
        const files = collectOutputs(item.outputs);
        if (files.length) return { files, seconds: (Date.now() - started) / 1000 };
      }
    } catch (err) {
      if (err instanceof ComfyError) throw err;
      // 网络抖动不算失败，继续轮询
    }
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
  throw new ComfyError(`等待 ComfyUI 结果超时: ${promptId}`);
}

/** 把结果文件下载到 dest。 */
export async function comfyDownload(file: OutputFile, dest: string, opts?: ComfyOptions): Promise<void> {
  const params = new URLSearchParams({
    filename: file.filename,
    subfolder: file.subfolder ?? "",
    type: file.type ?? "output",
  });
  const res = await fetch(url(opts, `/view?${params}`), { signal: opts?.signal });
  if (!res.ok) throw new ComfyError(`下载 ComfyUI 文件失败: ${file.filename}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buffer);
}
