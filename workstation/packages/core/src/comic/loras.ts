/**
 * LoRA 清单。元数据在 `scripts/comic/loras.json`，文件在 `models/comfyui/loras/`。
 * 两边取并集：清单有而文件没有 → present=false；文件有而清单没有 → baseModels 记为通用。
 */

import fs from "node:fs";
import path from "node:path";
import { localAiRoot } from "../config.ts";
import { readLoraIndex, localLoraFiles, previewFile, validLoraName } from "../models/lora-store.ts";
import { COMIC_PATHS } from "./paths.ts";
import { readCharacterRegistry } from './character-registry.ts';
import type { LoraKind } from './lora-kinds.ts';
import type { ComicSpec } from './types.ts';

export interface LoraStrengthHint {
  model: number;
  clip: number;
}

export interface LoraEntry {
  name: string;
  createdAt?: string; updatedAt?: string; sizeBytes: number; source: string; downloads: number;
  label?: string;
  kind?: LoraKind;
  kindPending?: boolean;
  trigger?: string;
  baseModels: string[];
  strengthHint?: LoraStrengthHint;
  note?: string;
  /** 下载页（Civitai / Hugging Face 等）；没有登记就不显示下载入口 */
  downloadUrl?: string;
  /** 下载地址的补充说明，例如版本、文件大小、是否需登录 */
  downloadNote?: string;
  /** 是否存在 `*.preview.jpg` / `*.preview.png` 风格图 */
  preview: boolean;
  /** 文件是否在 models/comfyui/loras/ */
  present: boolean;
  /** 清单里登记过（不是扫目录临时补上的） */
  catalogued: boolean;
  usedBy: string[];
  compatibleWith(modelId: string): boolean;
}

interface LoraFileItem {
  label?: string;
  kind?: LoraKind;
  kindPending?: boolean;
  trigger?: string;
  baseModels?: string[];
  strengthHint?: LoraStrengthHint;
  note?: string;
  downloadUrl?: string;
  downloadNote?: string;
}

function lorasFile(): string {
  return path.join(COMIC_PATHS.scripts, "loras.json");
}

export function lorasWeightDir(): string {
  return path.join(localAiRoot(), "models", "comfyui", "loras");
}

function readCatalog(): Record<string, LoraFileItem> {
  const file = lorasFile();
  if (!fs.existsSync(file)) return {};
  const raw = JSON.parse(fs.readFileSync(file, "utf8")) as { items?: Record<string, LoraFileItem> };
  return raw.items ?? {};
}

export function compatibleWith(baseModels: string[] | undefined, modelId: string): boolean {
  const list = baseModels ?? [];
  return list.includes("*") || list.includes(modelId);
}

interface SpecRef {
  project: string;
  modelVersion?: string;
  names: string[];
}

function specFiles(): { project: string; file: string }[] {
  const root = COMIC_PATHS.projects;
  if (!fs.existsSync(root)) return [];
  const out: { project: string; file: string }[] = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const spec = path.join(root, entry.name, "comic.json");
    if (fs.existsSync(spec)) out.push({ project: entry.name, file: spec });
    const runs = path.join(root, entry.name, "runs");
    if (!fs.existsSync(runs)) continue;
    for (const run of fs.readdirSync(runs, { withFileTypes: true })) {
      if (!run.isDirectory()) continue;
      const nested = path.join(runs, run.name, "comic.json");
      if (fs.existsSync(nested)) out.push({ project: `${entry.name}/${run.name}`, file: nested });
    }
  }
  return out;
}

function readSpecRefs(): SpecRef[] {
  const refs: SpecRef[] = [];
  const presetFile=path.join(COMIC_PATHS.scripts,'lora-presets.json');
  if(fs.existsSync(presetFile)) {
    const presets=JSON.parse(fs.readFileSync(presetFile,'utf8')) as {items?:{name:string;modelVersion:string;loras:{name:string}[]}[]};
    for(const preset of presets.items??[])refs.push({project:'LoRA组合：'+preset.name,modelVersion:preset.modelVersion,names:preset.loras.map(l=>l.name)});
  }
  for (const { project, file } of specFiles()) {
    try {
      const raw = JSON.parse(fs.readFileSync(file, "utf8")) as ComicSpec;
      const characters = raw.characterMode === 'cast-v1' ? readCharacterRegistry(file)?.characters ?? raw.characters ?? [] : [];
      const names = [...new Set([...(raw.loras ?? []), ...characters.flatMap(c => c.loras ?? [])].map(item => item?.name).filter((name): name is string => typeof name === "string" && !!name))];
      refs.push({
        project,
        modelVersion: typeof raw.modelVersion === "string" ? raw.modelVersion : undefined,
        names,
      });
    } catch {
      /* 坏掉的 comic.json 不参与引用统计 */
    }
  }
  return refs;
}

export function loraProjectRefs(): { project: string; modelVersion?: string; loras: LoraEntry[] }[] {
  const entries = listLoras();
  const byName = new Map(entries.map((entry) => [entry.name, entry]));
  return readSpecRefs().map((ref) => ({
    project: ref.project,
    modelVersion: ref.modelVersion,
    loras: ref.names.map((name) => byName.get(name)).filter((entry): entry is LoraEntry => !!entry),
  }));
}

export function listLoras(includeProjectRefs = true): LoraEntry[] {
  const index = readLoraIndex();
  const legacy = readCatalog();
  const catalog = { ...legacy, ...index.items };
  const files = localLoraFiles();
  const refs = includeProjectRefs ? readSpecRefs() : [];
  const used = new Map<string, string[]>();
  for (const ref of refs) {
    for (const name of ref.names) {
      const list = used.get(name) ?? [];
      list.push(ref.project);
      used.set(name, list);
    }
  }

  const names = new Set<string>([...Object.keys(catalog), ...used.keys()]);
  for (const name of files.keys()) names.add(name);
  return [...names].filter(name => validLoraName(name) && !index.deleted.includes(name)).sort((a, b) => a.localeCompare(b)).map((name) => {
    const meta = catalog[name] ? { ...legacy[name], ...catalog[name] } : undefined;
    const baseModels = meta ? (Array.isArray(meta.baseModels) ? meta.baseModels.map(String) : []) : ["*"];
    const entry: LoraEntry = {
      name,
      createdAt: meta?.createdAt ?? files.get(name)?.stat.birthtime.toISOString() ?? (fs.existsSync(lorasFile()) ? fs.statSync(lorasFile()).birthtime.toISOString() : new Date(0).toISOString()),
      updatedAt: meta?.updatedAt ?? files.get(name)?.stat.mtime.toISOString() ?? (fs.existsSync(lorasFile()) ? fs.statSync(lorasFile()).mtime.toISOString() : new Date(0).toISOString()),
      sizeBytes: files.get(name)?.stat.size ?? 0,
      source: meta?.source ?? (meta?.downloadUrl ? 'remote' : 'local'),
      downloads: meta?.downloads ?? 0,
      label: meta?.label,
      kind: meta?.kind,
      kindPending: meta?.kindPending,
      trigger: meta?.trigger,
      baseModels,
      strengthHint: meta?.strengthHint,
      note: meta?.note ?? (meta ? undefined : "清单未登记，按通用 LoRA 处理"),
      downloadUrl: meta?.downloadUrl,
      downloadNote: meta?.downloadNote,
      preview: meta?.previewRemoved ? false : !!previewFile(name),
      present: files.has(name),
      catalogued: !!meta,
      usedBy: used.get(name) ?? [],
      compatibleWith(modelId: string) {
        return compatibleWith(baseModels, modelId);
      },
    };
    return entry;
  });
}
