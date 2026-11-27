/**
 * 底模清单。权重不入库，`scripts/comic/models/<id>.json` 入库。
 *
 * `MODELS_DIR` 是相对 Local_AI 根的路径。绝对路径每次现算，
 * 这样插件在 apply 里 configureCore 之后才读得到对的根。
 */

import fs from "node:fs";
import path from "node:path";
import { localAiRoot } from "../config.ts";
import { loraProjectRefs } from "./loras.ts";
import { COMIC_PATHS } from "./paths.ts";
import type { CanvasConfig, ModelConfig, PromptModelFile, SamplingConfig } from "./types.ts";

export const MODELS_DIR = path.join("scripts", "comic", "models");

export function modelsDir(): string {
  return path.join(localAiRoot(), MODELS_DIR);
}

export interface ModelManifest {
  id: string;
  label: string;
  base: string;
  checkpoint: string;
  clip_name: string;
  clip_type: string;
  clip_device?: string;
  vae: string;
  /**
   * checkpoint 放在 `models/comfyui/` 下哪个目录。不给就是 `checkpoints`。
   *
   * 参考编辑那条链（Qwen-Image-Edit）走 UNETLoader，读的是 `diffusion_models/`；
   * 检查器不看架构、一律找 `checkpoints/` 的话，会把装好的 20GB 报成「缺」。
   */
  checkpoint_dir?: "checkpoints" | "diffusion_models";
  sampling?: Partial<SamplingConfig>;
  canvas?: Partial<CanvasConfig>;
  notes?: string;
}

export interface ModelIssue {
  level: "error" | "warn";
  id: string;
  message: string;
}

export interface ResolvedModel extends ModelConfig {
  id: string;
  label: string;
  base: string;
  from: "manifest" | "inline";
  warning?: string;
  sampling?: Partial<SamplingConfig>;
  canvas?: Partial<CanvasConfig>;
}

export interface ModelFiles {
  checkpoint: boolean;
  clip: boolean;
  vae: boolean;
}

function assertId(id: string): void {
  if (!id || /[\\/]/.test(id) || id.includes("..")) {
    throw new Error(`找不到模型清单: ${id}`);
  }
}

export function hasModelManifest(id: string): boolean {
  assertId(id);
  return fs.existsSync(path.join(modelsDir(), `${id}.json`));
}

export function readModelManifest(id: string): ModelManifest {
  assertId(id);
  const file = path.join(modelsDir(), `${id}.json`);
  if (!fs.existsSync(file)) throw new Error(`找不到模型清单: ${id}`);
  let raw: ModelManifest;
  try {
    raw = JSON.parse(fs.readFileSync(file, "utf8")) as ModelManifest;
  } catch (err) {
    throw new Error(`模型清单不是合法 JSON (${id}): ${err instanceof Error ? err.message : err}`);
  }
  if (raw.id !== id) throw new Error(`模型清单 id 与文件名不一致: ${file} 里是 ${String(raw.id)}`);
  for (const key of ["label", "base", "checkpoint", "clip_name", "clip_type", "vae"] as const) {
    if (typeof raw[key] !== "string" || !raw[key]) throw new Error(`模型清单 ${id} 缺 ${key}`);
  }
  if (raw.checkpoint_dir !== undefined && raw.checkpoint_dir !== "checkpoints" && raw.checkpoint_dir !== "diffusion_models") {
    throw new Error(`模型清单 ${id} 的 checkpoint_dir 只能是 checkpoints 或 diffusion_models`);
  }
  return raw;
}

export function listModelManifests(): ModelManifest[] {
  const dir = modelsDir();
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .map((name) => readModelManifest(name.slice(0, -".json".length)))
    .sort((a, b) => a.id.localeCompare(b.id));
}

/** 读 promptlib 磁盘上的 version，不走规范化，避免和 loadPromptLib 绕圈。 */
export function currentDefaultModelVersion(): string {
  const file = COMIC_PATHS.promptLib;
  if (!fs.existsSync(file)) return "";
  try {
    const raw = JSON.parse(fs.readFileSync(file, "utf8")) as { model?: { version?: unknown } };
    return typeof raw.model?.version === "string" ? raw.model.version : "";
  } catch {
    return "";
  }
}

function versionOf(model: PromptModelFile): string {
  return model && typeof (model as { version?: unknown }).version === "string"
    ? (model as { version: string }).version
    : "";
}

/**
 * `lib.model.version` → 清单。没有 version、但是旧的 inline checkpoint 时回退，并带 warning。
 * version 写了但清单不存在则抛「找不到模型清单」。
 */
export function resolveModel(lib: { model: PromptModelFile }): ResolvedModel {
  const model = lib.model;
  const version = versionOf(model);
  if (version) {
    const manifest = readModelManifest(version);
    const lora = "lora" in model ? model.lora : undefined;
    return {
      from: "manifest",
      id: manifest.id,
      label: manifest.label,
      base: manifest.base,
      version: manifest.id,
      checkpoint: manifest.checkpoint,
      ...(manifest.base ? { base: manifest.base } : {}),
      clip_name: manifest.clip_name,
      clip_type: manifest.clip_type,
      clip_device: manifest.clip_device,
      vae: manifest.vae,
      lora,
      sampling: manifest.sampling,
      canvas: manifest.canvas,
    };
  }
  if (model && typeof (model as ModelConfig).checkpoint === "string") {
    const inline = model as ModelConfig;
    return {
      from: "inline",
      id: "",
      label: inline.checkpoint,
      base: "",
      warning: `提示词库 model 仍是旧的 inline 写法（${inline.checkpoint}），未指向模型清单版本`,
      checkpoint: inline.checkpoint,
      clip_name: inline.clip_name,
      clip_type: inline.clip_type,
      clip_device: inline.clip_device,
      vae: inline.vae,
      lora: inline.lora,
    };
  }
  throw new Error("提示词库 model 段无法解析");
}

/** 把一份清单覆盖进已载入的词库（采样 / 画布缺字段则保留原值）。 */
export function applyModelManifest(lib: { model: ModelConfig; sampling: SamplingConfig; canvas: CanvasConfig }, id: string): void {
  const manifest = readModelManifest(id);
  lib.model = {
    version: manifest.id,
    checkpoint: manifest.checkpoint,
    clip_name: manifest.clip_name,
    clip_type: manifest.clip_type,
    clip_device: manifest.clip_device ?? lib.model.clip_device,
    vae: manifest.vae,
    lora: lib.model.lora,
  };
  if (manifest.sampling) {
    lib.sampling = {
      steps: manifest.sampling.steps ?? lib.sampling.steps,
      cfg: manifest.sampling.cfg ?? lib.sampling.cfg,
      sampler_name: manifest.sampling.sampler_name ?? lib.sampling.sampler_name,
      scheduler: manifest.sampling.scheduler ?? lib.sampling.scheduler,
      denoise: manifest.sampling.denoise ?? lib.sampling.denoise,
    };
  }
  if (manifest.canvas) {
    lib.canvas = {
      ...lib.canvas,
      width: manifest.canvas.width ?? lib.canvas.width,
      height: manifest.canvas.height ?? lib.canvas.height,
      note: manifest.canvas.note ?? lib.canvas.note,
    };
  }
}

export function modelFiles(manifest: Pick<ModelManifest, "checkpoint" | "clip_name" | "vae" | "checkpoint_dir">): ModelFiles {
  const root = path.join(localAiRoot(), "models", "comfyui");
  const checkpointDir = manifest.checkpoint_dir ?? "checkpoints";
  return {
    checkpoint: fs.existsSync(path.join(root, checkpointDir, manifest.checkpoint)),
    clip: fs.existsSync(path.join(root, "text_encoders", manifest.clip_name)),
    vae: fs.existsSync(path.join(root, "vae", manifest.vae)),
  };
}

function inRange(value: unknown, min: number, max: number): boolean {
  return typeof value === "number" && !Number.isNaN(value) && value >= min && value <= max;
}

export function checkModels(): ModelIssue[] {
  const issues: ModelIssue[] = [];
  let manifests: ModelManifest[] = [];
  try {
    manifests = listModelManifests();
  } catch (err) {
    issues.push({ level: "error", id: "", message: err instanceof Error ? err.message : String(err) });
    return issues;
  }

  for (const manifest of manifests) {
    const files = modelFiles(manifest);
    if (!files.checkpoint) {
      issues.push({
        level: "error",
        id: manifest.id,
        message: `找不到 checkpoint: models/comfyui/${manifest.checkpoint_dir ?? "checkpoints"}/${manifest.checkpoint}`,
      });
    }
    if (!files.clip) {
      issues.push({
        level: "error",
        id: manifest.id,
        message: `找不到文本编码器: models/comfyui/text_encoders/${manifest.clip_name}`,
      });
    }
    if (!files.vae) {
      issues.push({
        level: "error",
        id: manifest.id,
        message: `找不到 VAE: models/comfyui/vae/${manifest.vae}`,
      });
    }
    const sampling = manifest.sampling;
    if (sampling) {
      if (sampling.steps != null && !inRange(sampling.steps, 1, 100)) {
        issues.push({ level: "error", id: manifest.id, message: `sampling.steps=${sampling.steps} 越界，应在 1 ~ 100` });
      }
      if (sampling.cfg != null && !inRange(sampling.cfg, 0, 20)) {
        issues.push({ level: "error", id: manifest.id, message: `sampling.cfg=${sampling.cfg} 越界，应在 0 ~ 20` });
      }
      if (sampling.denoise != null && !inRange(sampling.denoise, 0, 1)) {
        issues.push({ level: "error", id: manifest.id, message: `sampling.denoise=${sampling.denoise} 越界，应在 0 ~ 1` });
      }
    }
  }

  const known = new Set(manifests.map((item) => item.id));
  const fallback = currentDefaultModelVersion();
  for (const ref of loraProjectRefs()) {
    const version = ref.modelVersion || fallback;
    if (!version || !known.has(version)) continue;
    for (const lora of ref.loras) {
      if (lora.compatibleWith(version)) continue;
      issues.push({
        level: "warn",
        id: version,
        message: `LoRA ${lora.name} 被 ${ref.project} 引用，但 baseModels 不含 ${version}`,
      });
    }
  }
  return issues;
}
