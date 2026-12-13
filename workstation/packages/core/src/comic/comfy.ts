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

import { submitRequest, rememberPrompt, observeComfy } from "../comfy-cancellation.ts";
import fs from "node:fs";
import path from "node:path";
import type { LoraSpec, PromptLibrary } from "./types.ts";

export interface ComfyOptions {
  /** 默认读取 ComfyUI service definition；测试可覆盖。 */
  baseUrl?: string;
  signal?: AbortSignal;
}

export class ComfyError extends Error {}

import { serviceUrl } from "../services.ts";

function url(opts: ComfyOptions | undefined, suffix: string): string {
  return `${opts?.baseUrl ?? serviceUrl("comfyui")}${suffix}`;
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
 *
 * 两种生成方式共用同一条主干，只在两处分叉：
 *   - **latent 来源**：t2i 用 EmptyLatentImage(28)；img2img 用 LoadImage -> VAEEncode
 *   - **denoise**：t2i 必须是 1（否则空 latent 上留噪声，等于出噪声图）；img2img 用配置值
 * 结果一律走 SaveImage(9)，所以 runner 与下游（归档/判重/落盘/对白/拼页）无需感知模式。
 */
/** 图的输入：图生图要有参考图，以及「改多少」 */
export interface GraphOptions {
  outputPrefix?: string;
  /**
   * 生成方式。四种走同一条主干，只在「latent 来源」与「denoise」上分叉：
   *   t2i      EmptyLatentImage
   *   img2img  LoadImage → VAEEncode
   *   inpaint  LoadImage → VAEEncode → SetLatentNoiseMask（多一张遮罩）
   *   edit     Qwen-Image-Edit 那条 DiT 链（换整套加载器）
   */
  mode?: "t2i" | "img2img" | "inpaint" | "edit";
  /** 已上传到 ComfyUI 的参考图文件名（LoadImage 的 image 参数） */
  inputImage?: string;
  /** inpaint 的遮罩文件名（已上传；白色=重画，黑色=保留） */
  maskImage?: string;
  /** img2img / inpaint 的改动幅度；t2i 下忽略 */
  denoise?: number;
  /**
   * 实际要挂的 LoRA（强度已由 resolveLoras 算好，含逐格缩放）。
   * 给了就用它，没给才退回 lib.model.lora —— 这样「逐格强度缩放」
   * 才有机会生效，而不是被库级配置盖掉。
   */
  loras?: LoraSpec[];
}

export function apiGraph(
  lib: PromptLibrary,
  positive: string,
  negative: string,
  seed: number,
  opts?: GraphOptions,
) {
  const { model, sampling, canvas } = lib;
  const loras = opts?.loras ?? model.lora ?? [];
  const mode = opts?.mode ?? "t2i";

  // 参考编辑是另一套加载器（DiT + qwen_vl 文本编码器），单独构造，不混进下面那条 SD 风格主干。
  if (mode === "edit") return editGraph(lib, positive, negative, seed, opts);

  /*
   * 2026-11-27：Qwen-Image 2.1 这类「单文件 DiT + 独立文本编码器」的底模，权重放在
   * diffusion_models/，走 UNETLoader（不是 CheckpointLoaderSimple）。
   * 底模清单里用 base 区分：qwen-image-2.1。
   */
  if (model.base === "qwen-image-2.1") {
    return unetGraph(lib, positive, negative, seed, opts);
  }

  /*
   * Anima-3.8B（Pro52 / Qwen3.5）需要 comfyui-anima-3-8B 自定义节点和它自己的
   * SamplerCustomAdvanced 流程，与这条主干节点完全不同 —— 没接之前明确报错，
   * 不要让它带着 anima 1.x 的图去跑、出一张糊图让人以为模型不行。
   */
  if (model.base === "anima-3.8b") {
    throw new ComfyError("Anima-3.8B 需要 comfyui-anima-3-8B 节点的专用工作流，当前流水线还没接");
  }

  const img2img = mode === "img2img" || mode === "inpaint";
  const inpaint = mode === "inpaint";

  const graph: Record<string, { class_type: string; inputs: Record<string, unknown> }> = {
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
    "11": { class_type: "CLIPTextEncode", inputs: { text: positive, clip: ["45", 0] } },
    "12": { class_type: "CLIPTextEncode", inputs: { text: negative, clip: ["45", 0] } },
    "8": { class_type: "VAEDecode", inputs: {} },
    "9": { class_type: "SaveImage", inputs: { images: ["8", 0], filename_prefix: opts?.outputPrefix ?? "comic/_tmp" } },
  };

  /*
   * LoRA 链使用独立 lora_ 命名空间，避免数量增长后覆盖参考图/遮罩节点 70–73。
   *
   * 用 LoraLoader（同时接 model 与 clip）而不是 LoraLoaderModelOnly：
   * 角色 LoRA 学到的触发词往往也编码在文本侧，只挂 UNet 会漏一半。
   * strength_clip 填 0 想要「只影响模型」时，走 ModelOnly 更省一次 clip 前向，
   * 但两种情况都要支持，所以按 strength_clip 是否为 0 选节点。
   */
  let modelRef: [string, number] = ["53", 0];
  let clipRef: [string, number] = ["45", 0];
  let nextLoraId = 0;
  const addLora = (node: (typeof graph)[string]): string => {
    const id = `lora_${nextLoraId++}`;
    if (id in graph) throw new ComfyError(`重复的工作流节点：${id}`);
    graph[id] = node;
    return id;
  };
  for (const lora of loras) {
    if (lora.strength_clip === 0) {
      const id = addLora({
        class_type: "LoraLoaderModelOnly",
        inputs: {
          model: modelRef,
          lora_name: lora.name,
          strength_model: lora.strength_model,
        },
      });
      modelRef = [id, 0];
      // 不接 clip，clipRef 保持不变
    } else {
      const id = addLora({
        class_type: "LoraLoader",
        inputs: {
          model: modelRef,
          clip: clipRef,
          lora_name: lora.name,
          strength_model: lora.strength_model,
          strength_clip: lora.strength_clip,
        },
      });
      modelRef = [id, 0];
      clipRef = [id, 1];
    }
  }

  // 文本编码接在 LoRA 链的末端（挂在 clip 上的 LoRA 才会生效）
  graph["11"].inputs.clip = clipRef;
  graph["12"].inputs.clip = clipRef;

  if (img2img) {
    if (!opts?.inputImage) throw new ComfyError(`${mode} 需要参考图，但没给 inputImage`);
    graph["70"] = { class_type: "LoadImage", inputs: { image: opts.inputImage, upload: "image" } };
    graph["71"] = { class_type: "VAEEncode", inputs: { pixels: ["70", 0], vae: ["15", 0] } };
  } else {
    graph["28"] = {
      class_type: "EmptyLatentImage",
      inputs: { width: canvas.width, height: canvas.height, batch_size: 1 },
    };
  }

  /*
   * 局部重画：遮罩从 LoadImageMask 进来，挂在 VAEEncode 的潜变量上。
   *
   * 用的是 SetLatentNoiseMask（在潜空间压噪声），不是像素空间的遮罩合成：
   * 后者会把「遮罩边缘」留成一条硬缝，模型没有机会把过渡画顺。
   */
  let latentRef: [string, number] = img2img ? ["71", 0] : ["28", 0];
  if (inpaint) {
    if (!opts?.maskImage) throw new ComfyError("inpaint 需要遮罩，但没给 maskImage");
    graph["72"] = {
      class_type: "LoadImageMask",
      inputs: { image: opts.maskImage, channel: "red", upload: "image" },
    };
    graph["73"] = {
      class_type: "SetLatentNoiseMask",
      inputs: { samples: latentRef, mask: ["72", 0] },
    };
    latentRef = ["73", 0];
  }

  graph["19"] = {
    class_type: "KSampler",
    inputs: {
      model: modelRef,
      positive: ["11", 0],
      negative: ["12", 0],
      latent_image: latentRef,
      seed,
      steps: sampling.steps,
      cfg: sampling.cfg,
      sampler_name: sampling.sampler_name,
      scheduler: sampling.scheduler,
      // t2i 必须 1：EmptyLatentImage 是纯噪声，降 denoise 只会出噪声图。
      // inpaint 反过来要接近 1，否则遮罩区只擦掉一点、等于没改。
      denoise: inpaint ? (opts?.denoise ?? 0.9) : img2img ? (opts?.denoise ?? 0.55) : sampling.denoise,
    },
  };

  graph["8"].inputs.samples = ["19", 0];
  graph["8"].inputs.vae = ["15", 0];
  return graph;
}

/**
 * 参考编辑（Qwen-Image-Edit）：文字 + 参考图 → 新图。
 *
 * 与上面那条主干的区别是**整套加载器**都不同：
 *   - 底模走 UNETLoader（diffusion_models 里的单文件），不是 CheckpointLoaderSimple
 *   - 文本编码器是 qwen_2.5_vl 7B，CLIPLoader 的 type 必须是 qwen_image
 *   - 正向条件由 TextEncodeQwenImageEdit 生成（它把参考图编码进 conditioning）
 *
 * 采样参数也完全不同：euler / simple / cfg 2.5~4 / denoise 1.0。
 * 这些值来自底模清单（scripts/comic/models/qwen-image-edit-v1.json），
 * 不在这里写死，免得换一版权重就失效。
 */
/**
 * Qwen-Image 2.1 主链（文字 → 图）。
 *
 * 与 anima 那条主干的差别：
 *   - 底模 UNETLoader（diffusion_models 里的单文件）
 *   - 文本编码器 CLIPLoader，type 由清单给（qwen_image）
 *   - 潜变量 EmptySD3LatentImage（16 通道），不是 EmptyLatentImage
 * LoRA 链与采样参数照旧，由清单控制。
 */
export function unetGraph(
  lib: PromptLibrary,
  positive: string,
  negative: string,
  seed: number,
  opts?: GraphOptions,
) {
  const { model, sampling, canvas } = lib;
  const loras = opts?.loras ?? model.lora ?? [];

  const graph: Record<string, { class_type: string; inputs: Record<string, unknown> }> = {
    "53": { class_type: "UNETLoader", inputs: { unet_name: model.checkpoint, weight_dtype: "default" } },
    "45": {
      class_type: "CLIPLoader",
      inputs: { clip_name: model.clip_name, type: model.clip_type, device: model.clip_device ?? "default" },
    },
    "15": { class_type: "VAELoader", inputs: { vae_name: model.vae } },
    "11": { class_type: "CLIPTextEncode", inputs: { text: positive, clip: ["45", 0] } },
    "12": { class_type: "CLIPTextEncode", inputs: { text: negative, clip: ["45", 0] } },
    "28": {
      class_type: "EmptySD3LatentImage",
      inputs: { width: canvas.width, height: canvas.height, batch_size: 1 },
    },
    "8": { class_type: "VAEDecode", inputs: { samples: ["19", 0], vae: ["15", 0] } },
    "9": { class_type: "SaveImage", inputs: { images: ["8", 0], filename_prefix: opts?.outputPrefix ?? "comic/_tmp" } },
  };

  let modelRef: [string, number] = ["53", 0];
  let clipRef: [string, number] = ["45", 0];
  for (const [index, lora] of loras.entries()) {
    const id = `lora_${index}`;
    graph[id] = {
      class_type: lora.strength_clip === 0 ? "LoraLoaderModelOnly" : "LoraLoader",
      inputs: {
        model: modelRef,
        ...(lora.strength_clip === 0 ? {} : { clip: clipRef }),
        lora_name: lora.name,
        strength_model: lora.strength_model,
        ...(lora.strength_clip === 0 ? {} : { strength_clip: lora.strength_clip }),
      },
    };
    modelRef = [id, 0];
    if (lora.strength_clip !== 0) clipRef = [id, 1];
  }

  graph["11"].inputs.clip = clipRef;
  graph["12"].inputs.clip = clipRef;
  graph["19"] = {
    class_type: "KSampler",
    inputs: {
      model: modelRef,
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
  };
  return graph;
}

export function editGraph(
  lib: PromptLibrary,
  positive: string,
  negative: string,
  seed: number,
  opts?: GraphOptions,
) {
  const { model, sampling, canvas } = lib;
  if (!opts?.inputImage) throw new ComfyError("edit 需要参考图，但没给 inputImage");

  const graph: Record<string, { class_type: string; inputs: Record<string, unknown> }> = {
    "53": { class_type: "UNETLoader", inputs: { unet_name: model.checkpoint, weight_dtype: "default" } },
    "45": {
      class_type: "CLIPLoader",
      inputs: { clip_name: model.clip_name, type: model.clip_type ?? "qwen_image", device: "default" },
    },
    "15": { class_type: "VAELoader", inputs: { vae_name: model.vae } },
    "70": { class_type: "LoadImage", inputs: { image: opts.inputImage, upload: "image" } },
    "11": {
      class_type: "TextEncodeQwenImageEdit",
      inputs: {
        clip: ["45", 0],
        vae: ["15", 0],
        image: ["70", 0],
        prompt: positive,
      },
    },
    "12": { class_type: "CLIPTextEncode", inputs: { text: negative, clip: ["45", 0] } },
    "28": {
      class_type: "EmptySD3LatentImage",
      inputs: { width: canvas.width, height: canvas.height, batch_size: 1 },
    },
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
        denoise: sampling.denoise ?? 1,
      },
    },
    "8": { class_type: "VAEDecode", inputs: { samples: ["19", 0], vae: ["15", 0] } },
    "9": { class_type: "SaveImage", inputs: { images: ["8", 0], filename_prefix: opts?.outputPrefix ?? "comic/_tmp" } },
  };
  return graph;
}

/**
 * ComfyUI 现在能加载哪些 LoRA（就是 LoraLoader 的 lora_name 枚举）。
 *
 * 为什么值得单独查：`extra_model_paths.yaml` 决定真实目录，写错地方时
 * 文件在磁盘上存在、ComfyUI 却看不到，提交后**静默不生效** ——
 * 界面显示「已挂 LoRA」而图完全没变，是最坏的失败模式。
 */
export async function comfyLoraNames(opts?: ComfyOptions): Promise<string[]> {
  const res = await fetch(url(opts, "/object_info/LoraLoader"), { signal: opts?.signal });
  if (!res.ok) throw new ComfyError(`读不到 LoraLoader 节点（HTTP ${res.status}）`);
  const data = (await res.json()) as {
    LoraLoader?: { input?: { required?: { lora_name?: [string[]] } } };
  };
  return data.LoraLoader?.input?.required?.lora_name?.[0] ?? [];
}

/**
 * 把项目里的图送进 ComfyUI 的 input/ 目录，返回可供 LoadImage 用的文件名。
 *
 * 为什么需要：LoadImage 只能引用 ComfyUI 自己 input/ 下的文件（它的枚举就是那个目录），
 * 不能直接读项目的 panels/ 路径。overwrite=true 让同名的重复上传覆盖而不是堆积。
 */
export async function comfyUploadImage(
  filePath: string,
  opts?: ComfyOptions,
): Promise<string> {
  const bytes = fs.readFileSync(filePath);
  const body = new FormData();
  body.append("image", new Blob([new Uint8Array(bytes)]), path.basename(filePath));
  body.append("overwrite", "true");
  const res = await fetch(url(opts, "/upload/image"), { method: "POST", body, signal: opts?.signal });
  const data = (await res.json()) as { name?: string };
  if (!res.ok || !data.name) throw new ComfyError("上传参考图到 ComfyUI 失败");
  return data.name;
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
  graph?: GraphOptions,
): Promise<string> {
  return comfySubmitGraph(apiGraph(lib, positive, negative, seed, graph), opts);
}

export async function comfySubmitGraph(prompt: Record<string, unknown>, opts?: ComfyOptions): Promise<string> {
  opts?.signal?.throwIfAborted();
  const baseUrl = opts?.baseUrl ?? serviceUrl("comfyui");
  const res = await submitRequest(baseUrl, JSON.stringify({
      prompt,
      client_id: "local-ai-comic",
    }));
  const body = (await res.json()) as { prompt_id?: string; error?: unknown; node_errors?: unknown };
  if (!res.ok || !body.prompt_id) {
    throw new ComfyError(
      `ComfyUI 拒绝工作流: ${JSON.stringify(body.error ?? body.node_errors ?? body).slice(0, 900)}`,
    );
  }
  rememberPrompt(opts?.signal, body.prompt_id, baseUrl);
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
  return observeComfy(opts?.signal, async () => {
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
      if (opts?.signal?.aborted || err instanceof ComfyError) throw err;
      // 网络抖动不算失败，继续轮询
    }
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
  throw new ComfyError(`等待 ComfyUI 结果超时: ${promptId}`);
  });
}

/** 把结果文件下载到 dest。 */
export async function comfyDownload(file: OutputFile, dest: string, opts?: ComfyOptions): Promise<void> {
  return observeComfy(opts?.signal, async () => {
  const params = new URLSearchParams({
    filename: file.filename,
    subfolder: file.subfolder ?? "",
    type: file.type ?? "output",
  });
  const res = await fetch(url(opts, `/view?${params}`), { signal: opts?.signal });
  if (!res.ok) throw new ComfyError(`下载 ComfyUI 文件失败: ${file.filename}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  opts?.signal?.throwIfAborted();
  fs.writeFileSync(dest, buffer);
  });
}
