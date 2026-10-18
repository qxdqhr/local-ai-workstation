/**
 * 参考立绘走文生图。部件不再重画：从参考图上把像素切开。
 *
 * 切开的做法跟 illust2psd 的启发式路径一样：先取前景，再按身体和五官
 * 把同一批像素分到 PSD2Live 的图层名上。
 */

import fs from "node:fs";
import path from "node:path";
import { comfyAlive, comfyDownload, comfySubmit, comfyWait } from "../comic/comfy.ts";
import type { PromptLibrary } from "../comic/types.ts";
import { negativePrompt, referencePrompt } from "./logic.ts";
import { LIVE2D_PATHS, projectDir } from "./paths.ts";
import { getPreset } from "./preset.ts";
import { layerPath, readProject, referencePath } from "./project.ts";
import { runPython } from "./python.ts";

export interface GenerateProgress {
  message: string;
  done: number;
  total: number;
}

function loadLibrary(): PromptLibrary {
  return JSON.parse(fs.readFileSync(LIVE2D_PATHS.promptLib, "utf8")) as PromptLibrary;
}

async function generateReference(name: string, signal?: AbortSignal): Promise<void> {
  const project = readProject(name);
  const preset = getPreset(project.preset);
  const lib = loadLibrary();
  const promptId = await comfySubmit(
    lib,
    referencePrompt(project, preset),
    negativePrompt(project, preset),
    project.seed,
    { signal },
  );
  const result = await comfyWait(promptId, { signal });
  const file = result.files[0];
  if (!file) throw new Error("ComfyUI 没有返回参考图");
  await comfyDownload(file, referencePath(name), { signal });
}

async function splitFromReference(name: string, signal?: AbortSignal): Promise<void> {
  const project = readProject(name);
  const preset = getPreset(project.preset);
  const ref = referencePath(name);
  if (!fs.existsSync(ref)) throw new Error("还没有参考立绘，不能分件");
  const out = path.join(projectDir(name), "layers");
  fs.mkdirSync(out, { recursive: true });
  await runPython(
    ["split", "--input", ref, "--output", out, "--ids", preset.layers.map((layer) => layer.id).join(",")],
    signal,
  );
}

export async function runGenerate(options: {
  name: string;
  only?: string[];
  force?: boolean;
  signal?: AbortSignal;
  onProgress?: (event: GenerateProgress) => void;
}): Promise<void> {
  const project = readProject(options.name);
  const preset = getPreset(project.preset);
  if (!preset.available) throw new Error(`${preset.label}是下一期的预设，这一期还不能生成`);
  const only = new Set(options.only ?? []);
  const wantReference = only.size === 0 || only.has("reference");
  const layerIds = preset.layers
    .map((layer) => layer.id)
    .filter((id) => (only.size === 0 ? true : only.has(id)));
  for (const id of only) {
    if (id !== "reference" && !preset.layers.some((layer) => layer.id === id)) {
      throw new Error(`预设里没有图层 ${id}`);
    }
  }
  const steps: Array<{ kind: "reference" | "split"; label: string }> = [];
  if (wantReference && (options.force || !fs.existsSync(referencePath(options.name)))) {
    steps.push({ kind: "reference", label: "参考立绘" });
  }
  if (layerIds.some((id) => options.force || !fs.existsSync(layerPath(options.name, id)))) {
    steps.push({ kind: "split", label: "参考图分件" });
  }
  if (!steps.length) {
    options.onProgress?.({ message: "参考图和部件都在，没有要重跑的", done: 0, total: 0 });
    return;
  }
  if (steps.some((step) => step.kind === "reference") && !(await comfyAlive())) {
    throw new Error("ComfyUI 没在听（127.0.0.1:8188）。先去「服务监听」把它启动，再回来出图。");
  }
  let done = 0;
  for (const step of steps) {
    if (options.signal?.aborted) throw new Error("已取消");
    options.onProgress?.({
      message: step.kind === "reference" ? "正在生成参考立绘" : "正在从参考图切开",
      done,
      total: steps.length,
    });
    if (step.kind === "reference") await generateReference(options.name, options.signal);
    else await splitFromReference(options.name, options.signal);
    done += 1;
    options.onProgress?.({
      message: step.kind === "reference" ? "参考立绘已落盘" : "部件已从参考图切开",
      done,
      total: steps.length,
    });
  }
}
