/**
 * 图生图 / LoRA 的工作流形状。运行：node tests/i2i-graph.test.ts
 *
 * 为什么值得钉住：
 *   这套图是「提交给 ComfyUI 就会被执行」的东西，接错线不会报错，
 *   只会烧掉 45~57 秒 GPU 之后给你一张不对的图。所以不看渲染结果，
 *   直接断言节点与连线。
 *
 * 一并钉住**旧行为不变**：没有 LoRA 的 t2i 必须和接图生图之前逐节点一致。
 * 图生图是加法，不该改到既有出图路径。
 */
import { apiGraph } from "../packages/core/src/comic/comfy.ts";
import type { PromptLibrary } from "../packages/core/src/comic/types.ts";

const lib = {
  model: {
    checkpoint: "anima-base-v1.0.safetensors",
    clip_name: "qwen_3_06b_base.safetensors",
    clip_type: "pixeldit",
    vae: "qwen_image_vae.safetensors",
  },
  sampling: { steps: 30, cfg: 5, sampler_name: "er_sde", scheduler: "simple", denoise: 1 },
  canvas: { width: 896, height: 1152 },
  character: {},
  style: {},
  negative: {},
} as unknown as PromptLibrary;

let pass = 0;
let fail = 0;

function check(name: string, actual: unknown, expected: unknown) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    pass++;
    console.log(`  ✓ ${name}`);
  } else {
    fail++;
    console.log(`  ✗ ${name}\n      期望 ${e}\n      实际 ${a}`);
  }
}

type G = Record<string, { class_type: string; inputs: Record<string, unknown> }>;
const withLora = (loras: unknown[]) =>
  ({ ...lib, model: { ...(lib as { model: object }).model, lora: loras } }) as unknown as PromptLibrary;

console.log("t2i 无 LoRA —— 既有行为不能变");
{
  const g = apiGraph(lib, "POS", "NEG", 123) as unknown as G;
  check("53 是 CheckpointLoaderSimple", g["53"].class_type, "CheckpointLoaderSimple");
  check("28 是 EmptyLatentImage", g["28"].class_type, "EmptyLatentImage");
  check("KSampler.latent_image <- 28", g["19"].inputs.latent_image, ["28", 0]);
  check("KSampler.model <- 53（没插 LoRA）", g["19"].inputs.model, ["53", 0]);
  check("正向 clip <- 45", g["11"].inputs.clip, ["45", 0]);
  check("t2i denoise 恒为 1", g["19"].inputs.denoise, 1);
  check("没有 LoadImage 残留", g["70"], undefined);
  check("VAEDecode.samples <- 19", g["8"].inputs.samples, ["19", 0]);
  check("SaveImage.images <- 8", g["9"].inputs.images, ["8", 0]);
}

console.log("\nt2i + 1 条 LoRA —— model 与 clip 都要接上");
{
  const g = apiGraph(withLora([{ name: "ume.safetensors", strength_model: 0.8, strength_clip: 0.8 }]), "POS", "NEG", 1) as unknown as G;
  check("lora_0 是 LoraLoader", g["lora_0"].class_type, "LoraLoader");
  check("lora_name 传入", g["lora_0"].inputs.lora_name, "ume.safetensors");
  check("lora_0.model <- 53", g["lora_0"].inputs.model, ["53", 0]);
  check("lora_0.clip <- 45", g["lora_0"].inputs.clip, ["45", 0]);
  check("KSampler.model <- lora_0", g["19"].inputs.model, ["lora_0", 0]);
  check("正向 clip <- lora_0 的第 1 路输出", g["11"].inputs.clip, ["lora_0", 1]);
  check("负向也接 LoRA 后的 clip", g["12"].inputs.clip, ["lora_0", 1]);
  check("文本没被改动", g["11"].inputs.text, "POS");
}

console.log("\n两条 LoRA 必须串联，不能并联");
{
  const g = apiGraph(
    withLora([
      { name: "a.safetensors", strength_model: 0.8, strength_clip: 0.8 },
      { name: "b.safetensors", strength_model: 0.5, strength_clip: 0.5 },
    ]),
    "POS", "NEG", 1,
  ) as unknown as G;
  check("lora_0.model <- 53", g["lora_0"].inputs.model, ["53", 0]);
  check("lora_1.model <- lora_0", g["lora_1"].inputs.model, ["lora_0", 0]);
  // LoraLoader 的输出是 (MODEL, CLIP)，所以 clip 取第 1 路 —— 写 0 会接到 model 上
  check("lora_1.clip <- lora_0 的第 1 路输出", g["lora_1"].inputs.clip, ["lora_0", 1]);
  check("KSampler.model <- lora_1（链尾）", g["19"].inputs.model, ["lora_1", 0]);
  check("clip <- lora_1（链尾）", g["11"].inputs.clip, ["lora_1", 1]);
}

console.log("\nstrength_clip=0 走 LoraLoaderModelOnly，且不动 clip");
{
  const g = apiGraph(withLora([{ name: "m.safetensors", strength_model: 1, strength_clip: 0 }]), "POS", "NEG", 1) as unknown as G;
  check("lora_0 是 LoraLoaderModelOnly", g["lora_0"].class_type, "LoraLoaderModelOnly");
  check("ModelOnly 不带 clip 输入", g["lora_0"].inputs.clip, undefined);
  check("model 仍走 lora_0", g["19"].inputs.model, ["lora_0", 0]);
  check("clip 保持 45", g["11"].inputs.clip, ["45", 0]);
}

console.log("\nimg2img —— 换 latent 来源，denoise 生效");
{
  const g = apiGraph(lib, "POS", "NEG", 1, { mode: "img2img", inputImage: "ref.png", denoise: 0.42 }) as unknown as G;
  check("70 是 LoadImage", g["70"].class_type, "LoadImage");
  check("LoadImage.image = 参考图", g["70"].inputs.image, "ref.png");
  check("71 是 VAEEncode", g["71"].class_type, "VAEEncode");
  check("VAEEncode.pixels <- 70", g["71"].inputs.pixels, ["70", 0]);
  check("VAEEncode.vae <- 15", g["71"].inputs.vae, ["15", 0]);
  check("KSampler.latent_image <- 71", g["19"].inputs.latent_image, ["71", 0]);
  check("denoise 生效", g["19"].inputs.denoise, 0.42);
  check("没有 EmptyLatentImage 残留", g["28"], undefined);
  check("SaveImage 不变（下游无需感知模式）", g["9"].inputs.images, ["8", 0]);
}

console.log("\nimg2img 缺参考图必须抛错，不能静默退化成 t2i");
{
  let threw = false;
  try {
    apiGraph(lib, "POS", "NEG", 1, { mode: "img2img" });
  } catch {
    threw = true;
  }
  check("抛错", threw, true);
}

console.log("\nimg2img 不传 denoise 用 0.55 起点");
{
  const g = apiGraph(lib, "POS", "NEG", 1, { mode: "img2img", inputImage: "r.png" }) as unknown as G;
  check("denoise = 0.55", g["19"].inputs.denoise, 0.55);
}

console.log("\ninpaint —— 遮罩挂在 VAEEncode 的潜变量上，denoise 默认 0.9");
{
  const g = apiGraph(lib, "POS", "NEG", 1, {
    mode: "inpaint",
    inputImage: "ref.png",
    maskImage: "mask.png",
  }) as unknown as G;
  check("70 是 LoadImage", g["70"].class_type, "LoadImage");
  check("72 是 LoadImageMask", g["72"].class_type, "LoadImageMask");
  check("遮罩读红通道", g["72"].inputs.channel, "red");
  check("73 是 SetLatentNoiseMask", g["73"].class_type, "SetLatentNoiseMask");
  check("73.samples <- 71（先编码参考图）", g["73"].inputs.samples, ["71", 0]);
  check("73.mask <- 72", g["73"].inputs.mask, ["72", 0]);
  check("KSampler.latent_image <- 73", g["19"].inputs.latent_image, ["73", 0]);
  check("denoise 默认 0.9（低了等于没改）", g["19"].inputs.denoise, 0.9);
}

console.log("\ninpaint 缺遮罩必须抛错");
{
  let threw = false;
  try {
    apiGraph(lib, "POS", "NEG", 1, { mode: "inpaint", inputImage: "ref.png" });
  } catch {
    threw = true;
  }
  check("抛错", threw, true);
}

console.log("\nedit —— 换整套加载器（UNETLoader + qwen 编码器 + TextEncodeQwenImageEdit）");
{
  const editLib = {
    ...lib,
    model: { ...(lib as { model: object }).model, clip_type: "qwen_image" },
    sampling: { steps: 20, cfg: 4, sampler_name: "euler", scheduler: "simple", denoise: 1 },
  } as unknown as PromptLibrary;
  const g = apiGraph(editLib, "把背景换成海边", "NEG", 1, { mode: "edit", inputImage: "ref.png" }) as unknown as G;
  check("53 是 UNETLoader", g["53"].class_type, "UNETLoader");
  check("45 的 type 是 qwen_image", g["45"].inputs.type, "qwen_image");
  check("11 是 TextEncodeQwenImageEdit", g["11"].class_type, "TextEncodeQwenImageEdit");
  check("11.image <- 70", g["11"].inputs.image, ["70", 0]);
  check("28 是 EmptySD3LatentImage", g["28"].class_type, "EmptySD3LatentImage");
  check("采样器跟清单走（euler）", g["19"].inputs.sampler_name, "euler");
  check("没有 CheckpointLoaderSimple 残留", g["53"].inputs.ckpt_name, undefined);
}

console.log("\nedit 缺参考图必须抛错");
{
  let threw = false;
  try {
    apiGraph(lib, "POS", "NEG", 1, { mode: "edit" });
  } catch {
    threw = true;
  }
  check("抛错", threw, true);
}

console.log(`\n通过 ${pass}，失败 ${fail}`);
if (fail) process.exit(1);
