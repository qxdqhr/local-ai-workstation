import fs from "node:fs";
import path from "node:path";
import { clampDenoise, exportBlocker, layerDenoise, layerPrompt, negativePrompt } from "./logic.ts";
import { assertProjectName, projectDir, projectsDir } from "./paths.ts";
import { getPreset, requireAvailablePreset } from "./preset.ts";
import type { ExportInfo, Live2dProject, ProjectSummary, ProjectView } from "./types.ts";

function projectFile(name: string): string {
  return path.join(projectDir(name), "project.json");
}

export function layerPath(name: string, layerId: string): string {
  if (!/^[a-z0-9_]+$/.test(layerId)) throw new Error(`非法图层: ${layerId}`);
  return path.join(projectDir(name), "layers", `${layerId}.png`);
}

export function referencePath(name: string): string {
  return path.join(projectDir(name), "reference.png");
}

export function readProject(name: string): Live2dProject {
  const file = projectFile(assertProjectName(name));
  if (!fs.existsSync(file)) throw new Error(`没有这个 Live2D 项目: ${name}`);
  const raw = JSON.parse(fs.readFileSync(file, "utf8")) as Live2dProject;
  raw.denoise ??= {};
  raw.negative ??= "";
  raw.confirmed = Boolean(raw.confirmed);
  raw.export ??= null;
  return raw;
}

export function writeProject(project: Live2dProject): void {
  const dir = projectDir(project.name);
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(path.join(dir, "layers"), { recursive: true });
  project.updatedAt = new Date().toISOString();
  fs.writeFileSync(projectFile(project.name), JSON.stringify(project, null, 2), "utf8");
}

export function createProject(input: {
  name: string;
  title?: string;
  prompt: string;
  preset?: string;
  seed?: number;
}): Live2dProject {
  const name = assertProjectName(input.name);
  const preset = requireAvailablePreset(input.preset ?? "chibi");
  const prompt = input.prompt.trim();
  if (!prompt) throw new Error("先写角色提示词");
  if (prompt.length > 2000) throw new Error("角色提示词超过 2000 字");
  if (fs.existsSync(projectFile(name))) throw new Error(`项目已存在: ${name}`);
  const project: Live2dProject = {
    name,
    title: input.title?.trim() || name,
    preset: preset.id,
    prompt,
    negative: "",
    seed: normalizeSeed(input.seed),
    confirmed: false,
    denoise: {},
    updatedAt: "",
    export: null,
  };
  writeProject(project);
  return project;
}

export function updateProject(
  name: string,
  patch: {
    title?: string;
    prompt?: string;
    negative?: string;
    seed?: number;
    confirmed?: boolean;
    denoise?: Record<string, number>;
  },
): Live2dProject {
  const project = readProject(name);
  if (patch.title != null) project.title = patch.title.trim() || project.name;
  if (patch.prompt != null) {
    const prompt = patch.prompt.trim();
    if (!prompt) throw new Error("角色提示词不能空");
    if (prompt.length > 2000) throw new Error("角色提示词超过 2000 字");
    project.prompt = prompt;
  }
  if (patch.negative != null) project.negative = patch.negative.trim();
  if (patch.seed != null) project.seed = normalizeSeed(patch.seed);
  if (patch.confirmed != null) project.confirmed = Boolean(patch.confirmed);
  if (patch.denoise) {
    const preset = getPreset(project.preset);
    for (const [id, value] of Object.entries(patch.denoise)) {
      if (!preset.layers.some((layer) => layer.id === id)) throw new Error(`预设里没有图层 ${id}`);
      project.denoise[id] = clampDenoise(Number(value));
    }
  }
  writeProject(project);
  return project;
}

export function setExport(name: string, info: ExportInfo): Live2dProject {
  const project = readProject(name);
  project.export = info;
  writeProject(project);
  return project;
}

function normalizeSeed(seed: number | undefined): number {
  if (seed == null || !Number.isFinite(seed)) return 20261014;
  const whole = Math.floor(seed);
  if (whole < 0 || whole > 2 ** 31 - 1) throw new Error("种子要在 0 到 2147483647 之间");
  return whole;
}

export function listProjects(): ProjectSummary[] {
  const root = projectsDir();
  if (!fs.existsSync(root)) return [];
  const names = fs.readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory());
  const items: ProjectSummary[] = [];
  for (const entry of names) {
    try {
      const view = projectView(entry.name);
      items.push({
        name: view.project.name,
        title: view.project.title,
        preset: view.preset.label,
        ready: view.layers.filter((layer) => layer.ready).length,
        total: view.layers.length,
        exported: Boolean(view.project.export),
        updatedAt: view.project.updatedAt,
        canvas: view.canvas,
        thumbs: view.layers.flatMap((layer) => (layer.url ? [layer.url] : [])),
      });
    } catch {
      // 坏掉的目录不让整个列表失败
    }
  }
  items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return items;
}

export function projectView(name: string, jobId: string | null = null): ProjectView {
  const project = readProject(name);
  const preset = getPreset(project.preset);
  const referenceReady = fs.existsSync(referencePath(name));
  const layers = preset.layers.map((layer) => {
    const ready = fs.existsSync(layerPath(name, layer.id));
    const rawName = `layers/_raw/${layer.id}.png`;
    const rawReady = fs.existsSync(path.join(projectDir(name), rawName));
    return {
      id: layer.id,
      name: layer.name,
      label: layer.label,
      denoise: layerDenoise(project, preset, layer.id),
      ready,
      url: ready ? `${mediaUrl(name, `layers/${layer.id}.png`)}&v=${revision(layerPath(name, layer.id))}` : null,
      rawUrl: rawReady ? `${mediaUrl(name, rawName)}&v=${revision(path.join(projectDir(name), rawName))}` : null,
      prompt: layerPrompt(project, preset, layer.id),
      negative: negativePrompt(project, preset, layer.id),
    };
  });
  const missing = layers.filter((layer) => !layer.ready).map((layer) => layer.label);
  const sized = referenceReady
    ? referencePath(name)
    : layers.map((layer) => layerPath(name, layer.id)).find((file) => fs.existsSync(file)) ?? null;
  return {
    project,
    preset: { id: preset.id, label: preset.label, note: preset.note },
    canvas: imageSize(sized),
    referenceUrl: referenceReady ? `${mediaUrl(name, "reference.png")}&v=${revision(referencePath(name))}` : null,
    layers,
    exportBlocker: exportBlocker({ confirmed: project.confirmed, missingLabels: missing }),
    jobId,
  };
}

function revision(file: string): string {
  try {
    return String(Math.round(fs.statSync(file).mtimeMs));
  } catch {
    return "0";
  }
}

function mediaUrl(name: string, file: string): string {
  return `/api/live2d/${encodeURIComponent(name)}/media?file=${encodeURIComponent(file)}`;
}

/** 没有参考图时用词库画布。有图时读 PNG 头，换层必须跟这张图一样大。 */
export function imageSize(file: string | null): { width: number; height: number } {
  if (!file || !fs.existsSync(file)) return { width: 896, height: 1152 };
  const buf = fs.readFileSync(file);
  if (buf.length < 24 || buf.toString("ascii", 1, 4) !== "PNG") return { width: 896, height: 1152 };
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

export function resolveMedia(name: string, file: string): string {
  const decoded = file.replace(/\\/g, "/");
  if (decoded.includes("..")) throw new Error("非法路径");
  const allowed =
    decoded === "reference.png" ||
    /^layers\/[a-z0-9_]+\.png$/.test(decoded) ||
    /^layers\/_raw\/[a-z0-9_]+\.png$/.test(decoded) ||
    /^output\/(?:[^/]+\/)?[^/]+\.(png|json|mp4|webm|gif|moc3|cmo3|can3)$/.test(decoded);
  if (!allowed) throw new Error("这个文件不对外提供");
  const full = path.resolve(projectDir(name), decoded);
  const root = path.resolve(projectDir(name));
  if (!full.startsWith(root + path.sep) && full !== root) throw new Error("非法路径");
  if (!fs.existsSync(full)) throw new Error("文件不在");
  return full;
}
