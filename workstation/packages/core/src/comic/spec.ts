/**
 * 读写漫画项目的 JSON 定义。
 *
 * 这里只做「读盘 + 结构检查」，不做一致性校验（那是 validate.ts 的事）。
 * runner / render / validate / drift 都从这里取数据，保证读的是同一份。
 */

import fs from "node:fs";
import path from "node:path";
import { characterMap } from "../characters/store.ts";
import type { PromptStore } from "../prompts/store.ts";
import { listLoras } from "./loras.ts";
import { resolveModel } from "./models.ts";
import { readCharacterRegistry, characterProjectDir } from './character-registry.ts';
import { COMIC_PATHS, fixesPath, resolveSpecPath } from "./paths.ts";
import type { CanvasConfig, ComicSpec, Fixes, Layout, LoraOption, PanelFix, PromptLibrary, SamplingConfig } from "./types.ts";

const PROMPTLIB_CACHE_MS = 60_000;
let promptLibCache: { key: string; at: number; lib: PromptLibrary } | null = null;

/** 测试或热更新后清缓存。 */
export function clearPromptLibCache(): void {
  promptLibCache = null;
}

export class SpecError extends Error {}

function readJson<T>(file: string, what: string): T {
  if (!fs.existsSync(file)) throw new SpecError(`找不到${what}: ${file}`);
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as T;
  } catch (err) {
    throw new SpecError(`${what} 不是合法 JSON (${file}): ${err instanceof Error ? err.message : err}`);
  }
}

function overlaySampling(base: SamplingConfig, over?: Partial<SamplingConfig>): SamplingConfig {
  if (!over) return base;
  return {
    steps: over.steps ?? base.steps,
    cfg: over.cfg ?? base.cfg,
    sampler_name: over.sampler_name ?? base.sampler_name,
    scheduler: over.scheduler ?? base.scheduler,
    denoise: over.denoise ?? base.denoise,
  };
}

function overlayCanvas(base: CanvasConfig, over?: Partial<CanvasConfig>): CanvasConfig {
  if (!over) return base;
  return {
    ...base,
    width: over.width ?? base.width,
    height: over.height ?? base.height,
    note: over.note ?? base.note,
  };
}

export function loadPromptLib(file?: string, promptsStore?: PromptStore): PromptLibrary {
  const target = file ?? COMIC_PATHS.promptLib;
  const cacheKey = `${target}\0${promptsStore?.file ?? ''}`;
  const now = Date.now();
  if (promptLibCache && promptLibCache.key === cacheKey && now - promptLibCache.at < PROMPTLIB_CACHE_MS) {
    return structuredClone(promptLibCache.lib);
  }

  const lib = readJson<PromptLibrary>(target, "提示词库");
  for (const key of ["model", "sampling", "canvas", "character", "style", "negative"] as const) {
    if (!lib[key]) throw new SpecError(`提示词库缺 ${key} 段`);
  }
  const resolved = resolveModel(lib);
  if (resolved.warning) console.warn(resolved.warning);
  lib.model = {
    version: resolved.version,
    checkpoint: resolved.checkpoint,
    clip_name: resolved.clip_name,
    clip_type: resolved.clip_type,
    clip_device: resolved.clip_device,
    vae: resolved.vae,
    lora: resolved.lora,
  };
  lib.sampling = overlaySampling(lib.sampling, resolved.sampling);
  lib.canvas = overlayCanvas(lib.canvas, resolved.canvas);
  const available: LoraOption[] = listLoras()
    .filter((entry) => entry.catalogued)
    .map((entry) => ({
      name: entry.name,
      label: entry.label,
      kind: entry.kind,
      trigger: entry.trigger,
      note: entry.note,
    }));
  lib.lora = { _note: lib.lora?._note, available };
  /*
   * AUDIT-007：角色的唯一真源是提示词库（usage=character）。
   * promptlib.json 里的 `character` 段现在是**编译期缓存**：只用来兜住「提示词库还没有的角色」，
   * 库里有的 key 一律以库为准。要改角色请改提示词库（角色页/定时任务都写那边）。
   */
  lib.character = { ...lib.character, ...characterMap(promptsStore) };
  promptLibCache = { key: cacheKey, at: now, lib: structuredClone(lib) };
  return structuredClone(lib);
}

/**
 * 把词库写回 JSON。缩进 2，键序保持调用方对象的插入顺序，便于 round-trip。
 * `models use` 传入的是磁盘上的原文对象（只改 model.version），不要把规范化后的 checkpoint 写回去。
 */
export function writePromptLib(lib: PromptLibrary | Record<string, unknown>, file?: string): void {
  const target = file ?? COMIC_PATHS.promptLib;
  fs.writeFileSync(target, `${JSON.stringify(lib, null, 2)}\n`, "utf8");
}

export function loadSpec(projectOrSpec: string): { spec: ComicSpec; specPath: string } {
  const specPath = resolveSpecPath(projectOrSpec);
  const spec = readJson<ComicSpec>(specPath, "漫画定义");
  if (!Array.isArray(spec.panels) || !spec.panels.length) {
    throw new SpecError("漫画定义里 panels 为空");
  }
  if (!Array.isArray(spec.pages) || !spec.pages.length) {
    throw new SpecError("漫画定义里 pages 为空");
  }
  const root = characterProjectDir(specPath);
  const base = root && path.join(root, 'comic.json');
  const baseSpec = base && path.resolve(base) !== specPath && fs.existsSync(base)
    ? readJson<ComicSpec>(base, '项目定义') : undefined;
  if (baseSpec) spec.dialogueDefaults = baseSpec.dialogueDefaults;
  if (spec.characterMode === 'cast-v1') {
    const registry = readCharacterRegistry(specPath);
    if (registry) { spec.characters = registry.characters; spec.characterRevision = registry.revision; }
    if (baseSpec) {
      spec.references = [...new Map([...(baseSpec.references ?? []), ...(spec.references ?? [])].map(r => [r.id, r])).values()];
    }
  }
  return { spec, specPath };
}

/** fixes.json 是可选文件；不存在就当没有覆盖。 */
export function loadFixes(specPath: string): Fixes {
  const file = fixesPath(specPath);
  if (!fs.existsSync(file)) return {};
  const raw = readJson<Record<string, unknown>>(file, "重跑覆盖表");
  // 去掉 _about 之类的说明键：它们不是格，别让它们流进按 id 查表的逻辑
  const out: Fixes = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k.startsWith("_")) continue;
    if (v && typeof v === "object") out[k] = v as PanelFix;
  }
  return out;
}

/**
 * fixes.json 里的 `_about` 说明字段。
 *
 * 它不在 Fixes 类型里：`Fixes` 是 `Record<string, PanelFix>`，
 * 每个键都得是 PanelFix。把说明塞进去等于对类型系统撒谎，
 * 所以读写都在这一层单独处理 —— 类型保持诚实，文件里照样有说明。
 */
export const FIXES_ABOUT_KEY = "_about";

/** 读原有的说明（没有就返回空串）。 */
export function loadFixesAbout(specPath: string): string {
  const file = fixesPath(specPath);
  if (!fs.existsSync(file)) return "";
  try {
    const raw = JSON.parse(fs.readFileSync(file, "utf8")) as Record<string, unknown>;
    const v = raw[FIXES_ABOUT_KEY];
    return typeof v === "string" ? v : "";
  } catch {
    return "";
  }
}

/**
 * 写回 fixes.json —— 单格换种子的**留痕**。
 *
 * 文档 §4.4 要求「单格换种子必须记录在 fixes.json」，这样「有意重跑」和
 * 「手滑改了」可以区分开。但在此之前只有 CLI 会写它：
 * 界面上的「换新种子 / 单格重跑」把种子直接写进 comic.json，fixes.json 完全绕过，
 * 等于审计链断在按钮上（critique 的 P2-9）。
 *
 * 显式 UTF-8：文件里有中文说明，靠平台默认编码会出乱码。
 */
export function saveFixes(specPath: string, fixes: Fixes, about?: string): void {
  const file = fixesPath(specPath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const text = about ?? loadFixesAbout(specPath);
  // _about 放最前，人打开文件先看到它
  const body: Record<string, unknown> = {};
  if (text) body[FIXES_ABOUT_KEY] = text;
  for (const [k, v] of Object.entries(fixes)) {
    if (k === FIXES_ABOUT_KEY) continue;
    body[k] = v;
  }
  fs.writeFileSync(file, `${JSON.stringify(body, null, 1)}\n`, "utf8");
}

export function loadLayout(specPath: string, override?: string): Layout {
  const file = override ?? `${specPath.replace(/comic\.json$/, "")}layout.json`;
  const lay = readJson<Layout>(file, "落版参数");
  if (!Array.isArray(lay.panel_size) || lay.panel_size.length !== 2) {
    throw new SpecError("落版参数缺 panel_size: [宽, 高]");
  }
  return lay;
}

/** 本地日期时间戳，用于日志前缀（不依赖时区库）。 */
export function stamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
