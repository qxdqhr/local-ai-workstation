/**
 * Wan2.2 I2V 的 API 工作流模板。
 *
 * 与 ComfyUI 官方模板 `video_wan2_2_14B_i2v` 等价：
 * 双 UNET（high/low 各挂 4 步加速 LoRA）、umt5 文本编码、两段 KSamplerAdvanced。
 * 这里只暴露会被改动的参数，节点 id 固定，方便排查。
 */

export interface WanParams {
  positive: string;
  negative: string;
  imageName: string;
  width: number;
  height: number;
  length: number;
  steps?: number;
  cfg?: number;
  shift?: number;
  seed?: number;
  fps?: number;
}

const UNET_HIGH = "wan2.2_i2v_high_noise_14B_fp8_scaled.safetensors";
const UNET_LOW = "wan2.2_i2v_low_noise_14B_fp8_scaled.safetensors";
const LORA_HIGH = "wan2.2_i2v_lightx2v_4steps_lora_v1_high_noise.safetensors";
const LORA_LOW = "wan2.2_i2v_lightx2v_4steps_lora_v1_low_noise.safetensors";
const TEXT_ENCODER = "umt5_xxl_fp8_e4m3fn_scaled.safetensors";
const VAE = "wan_2.1_vae.safetensors";

export function buildWanGraph(params: WanParams): Record<string, unknown> {
  const steps = params.steps ?? 4;
  const half = Math.max(1, Math.round(steps / 2));
  const cfg = params.cfg ?? 1;
  const shift = params.shift ?? 5;
  const seed = params.seed ?? Math.floor(Math.random() * 1e15);
  const fps = params.fps ?? 16;

  const link = (id: string, index = 0) => [id, index];

  return {
    "1": { class_type: "UNETLoader", inputs: { unet_name: UNET_HIGH, weight_dtype: "default" } },
    "2": {
      class_type: "LoraLoaderModelOnly",
      inputs: { model: link("1"), lora_name: LORA_HIGH, strength_model: 1 },
    },
    "3": { class_type: "ModelSamplingSD3", inputs: { model: link("2"), shift } },
    "4": { class_type: "UNETLoader", inputs: { unet_name: UNET_LOW, weight_dtype: "default" } },
    "5": {
      class_type: "LoraLoaderModelOnly",
      inputs: { model: link("4"), lora_name: LORA_LOW, strength_model: 1 },
    },
    "6": { class_type: "ModelSamplingSD3", inputs: { model: link("5"), shift } },
    "7": {
      class_type: "CLIPLoader",
      inputs: { clip_name: TEXT_ENCODER, type: "wan", device: "default" },
    },
    "8": { class_type: "VAELoader", inputs: { vae_name: VAE } },
    "9": { class_type: "CLIPTextEncode", inputs: { clip: link("7"), text: params.positive } },
    "10": { class_type: "CLIPTextEncode", inputs: { clip: link("7"), text: params.negative } },
    "11": { class_type: "LoadImage", inputs: { image: params.imageName } },
    "12": {
      class_type: "WanImageToVideo",
      inputs: {
        positive: link("9"),
        negative: link("10"),
        vae: link("8"),
        width: params.width,
        height: params.height,
        length: params.length,
        batch_size: 1,
        start_image: link("11"),
      },
    },
    "13": {
      class_type: "KSamplerAdvanced",
      inputs: {
        model: link("3"),
        positive: link("12", 0),
        negative: link("12", 1),
        latent_image: link("12", 2),
        add_noise: "enable",
        noise_seed: seed,
        steps,
        cfg,
        sampler_name: "euler",
        scheduler: "simple",
        start_at_step: 0,
        end_at_step: half,
        return_with_leftover_noise: "enable",
      },
    },
    "14": {
      class_type: "KSamplerAdvanced",
      inputs: {
        model: link("6"),
        positive: link("12", 0),
        negative: link("12", 1),
        latent_image: link("13", 0),
        add_noise: "disable",
        noise_seed: seed,
        steps,
        cfg,
        sampler_name: "euler",
        scheduler: "simple",
        start_at_step: half,
        end_at_step: 10000,
        return_with_leftover_noise: "disable",
      },
    },
    "15": { class_type: "VAEDecode", inputs: { samples: link("14", 0), vae: link("8") } },
    "16": {
      class_type: "SaveAnimatedWEBP",
      inputs: {
        images: link("15", 0),
        filename_prefix: "wan22_i2v",
        fps,
        lossless: false,
        quality: 90,
        method: "default",
      },
    },
  };
}

/** 提交前把缺的模型名字挑出来，让报错比 ComfyUI 的 400 更好读。 */
export function expectedModels(): string[] {
  return [UNET_HIGH, UNET_LOW, LORA_HIGH, LORA_LOW, TEXT_ENCODER, VAE];
}
