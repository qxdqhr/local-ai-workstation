/**
 * 漫画项目的写操作（建项目、存 comic.json / layout.json）。
 *
 * 读操作在 spec.ts（loadSpec/loadLayout/loadPromptLib），本文件只管写。
 * 所有路径都经过 assertName 校验，避免从 HTTP 参数拼出目录穿越。
 */

import fs from "node:fs";
import path from "node:path";
import { COMIC_PATHS, comicProjectDir, panelsDir, pagesDir } from "./paths.ts";
import { currentDefaultModelVersion } from "./models.ts";
import { SpecError } from "./spec.ts";
import { prepareCharacterRegistry, readCharacterRegistry } from './character-registry.ts';
import type { ComicPage, ComicSpec, Layout, Panel } from "./types.ts";

/** 项目名 / 文件名白名单：字母数字、下划线、连字符、中文。 */
const SAFE_NAME = /^[A-Za-z0-9_\u4e00-\u9fa5-]{1,64}$/;

export function assertSafeName(name: string, what = "名称"): string {
  if (!SAFE_NAME.test(name)) {
    throw new SpecError(`${what} 只能用字母、数字、下划线、连字符、中文，且不超过 64 字：${name}`);
  }
  return name;
}

/** 项目名一旦建好就不允许改（它同时是目录名和界面标识）。 */
export function assertProjectDir(name: string): string {
  const dir = comicProjectDir(assertSafeName(name, "项目名"));
  if (!fs.existsSync(path.join(dir, "comic.json"))) {
    throw new SpecError(`找不到漫画项目: ${name}`);
  }
  return dir;
}

// ---------------------------------------------------------------- 项目列表

export interface ProjectSummary {
  name: string;
  title: string;
  characterTag: string;
  styleTag: string;
  panelCount: number;
  pageCount: number;
  /** 已出图的格数 */
  generated: number;
  /** 已有成品的页数 */
  composed: number;
  updatedAt: string;
}

export function listProjects(): ProjectSummary[] {
  const root = COMIC_PATHS.projects;
  if (!fs.existsSync(root)) return [];

  const out: ProjectSummary[] = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const specFile = path.join(root, entry.name, "comic.json");
    if (!fs.existsSync(specFile)) continue;
    try {
      const spec = JSON.parse(fs.readFileSync(specFile, "utf8")) as ComicSpec;
      if (spec.characterMode === 'cast-v1') spec.characters = readCharacterRegistry(specFile)?.characters ?? spec.characters;
      const pdir = path.join(root, entry.name, "panels");
      const pagedir = path.join(root, entry.name, "pages");
      const generated = fs.existsSync(pdir)
        ? spec.panels.filter((p) => fs.existsSync(path.join(pdir, `${p.id}.png`))).length
        : 0;
      const composed = fs.existsSync(pagedir)
        ? fs.readdirSync(pagedir).filter((n) => /^page_\d+\.png$/.test(n)).length
        : 0;
      out.push({
        name: entry.name,
        title: spec.title ?? entry.name,
        characterTag: spec.characterMode === 'cast-v1' ? spec.characters?.map(c => c.name).join('、') || '未添加角色' : spec.character_tag,
        styleTag: spec.style_tag,
        panelCount: spec.panels?.length ?? 0,
        pageCount: spec.pages?.length ?? 0,
        generated,
        composed,
        updatedAt: fs.statSync(specFile).mtime.toISOString(),
      });
    } catch {
      // 单个项目坏了不该让整个列表挂掉，跳过即可
    }
  }
  return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

// ---------------------------------------------------------------- 新建项目

export const DEFAULT_LAYOUT: Layout = {
  panel_size: [600, 780],
  gap: 16,
  margin: 28,
  background: [252, 250, 246],
  line_gap: 8,
  caption_size: 30,
  caption_band: 52,
  font_sizes: { speech: 31, thought: 29, narration: 28 },
  /*
   * 2026-11-22：统一页面尺寸（"每页一样大"）。
   * 页面固定后，格子的像素由版式决定，再反推出每格的出图分辨率（×2 超采样）。
   * 想换纸张比例只改这里；三种常用比例：
   *   A4  1240×1754（0.707）· 9:16 1080×1920（0.5625）· 3:4 1200×1600（0.75）
   */
  page: { width: 1240, height: 1754 },
  defaults: { '1': '1', '2': '2-v', '3': '3-v', '4': '4' },
};

export interface CreateInput {
  characterMode?: 'cast-v1';
  loraPolicy?: 'group-only';
  name: string;
  title?: string;
  characterTag: string;
  styleTag: string;
  negativeTag: string;
  /** 总格数；页数 = ceil(格数/2)，一页两格竖排 */
  panelCount: number;
  seed?: number;
  /** 可选：每格的画面描述，按顺序给；没给的留占位 */
  scenes?: string[];
}

/**
 * 新建项目。
 *
 * 分格不预填画面描述，而是写一句中文占位并标 `unfilled: true`：
 *   - 界面能把空格标出来，不让人直接生成一堆「占位文字」的垃圾图
 *   - validate 会把 unfilled 当错误挡下
 *
 * 分格**也不写各自的种子**，只留一个全篇 `seed`：
 *   - 种子是「角色一致性锚点」，全片共用一个是有意的
 *   - 每格都写死同一个种子，会让「留空 = 继承」这个语义失效，
 *     界面上看起来像是每格各有一个相同种子，改全篇种子也带不动它们
 *   - 要让每格拿到不同的种子，用「全部重跑（换种子）」，那会写回各格并清掉全篇种子
 */
export function createProject(input: CreateInput): ProjectSummary {
  const name = assertSafeName(input.name, "项目名");
  const dir = comicProjectDir(name);
  if (fs.existsSync(path.join(dir, "comic.json"))) {
    throw new SpecError(`项目已存在: ${name}`);
  }
  const panelCount = Math.max(1, Math.min(64, Math.floor(input.panelCount)));
  const seed = input.seed ?? 20260214;

  const panels: Panel[] = [];
  for (let i = 0; i < panelCount; i++) {
    const id = `p${String(i + 1).padStart(2, "0")}`;
    const given = input.scenes?.[i]?.trim();
    panels.push({
      id,
      title: `第${i + 1}格`,
      scene: given || `（第${i + 1}格：把这里换成英文画面描述，一格里只放一个镜头）`,
      unfilled: !given,
    });
  }

  const pages: ComicPage[] = [];
  for (let i = 0; i < panels.length; i += 2) {
    pages.push({
      page: pages.length + 1,
      caption: `第${pages.length + 1}页`,
      panels: panels.slice(i, i + 2).map((p) => p.id),
    });
  }

  const modelVersion = currentDefaultModelVersion();
  if (!modelVersion) throw new SpecError("提示词库没有默认模型版本，不能新建项目");

  const spec: ComicSpec = {
    ...(input.loraPolicy === 'group-only' ? { loraPolicy: 'group-only' as const } : {}),
    ...(input.characterMode === 'cast-v1' ? { characterMode: 'cast-v1' as const, characters: [], commonPrompt: '', loras: [] } : {}),
    title: input.title?.trim() || name,
    character_tag: input.characterTag,
    style_tag: input.styleTag,
    negative_tag: input.negativeTag,
    modelVersion,
    seed,
    panels,
    pages,
  };

  fs.mkdirSync(panelsDir(path.join(dir, "comic.json")), { recursive: true });
  fs.mkdirSync(pagesDir(path.join(dir, "comic.json")), { recursive: true });
  writeSpecFile(path.join(dir, "comic.json"), spec);
  writeLayoutFile(path.join(dir, "layout.json"), DEFAULT_LAYOUT);

  const found = listProjects().find((p) => p.name === name);
  if (!found) throw new SpecError("项目已写入但读不回来");
  return found;
}

// ---------------------------------------------------------------- 写文件

function writeJson(file: string, value: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 1)}\n`, "utf8");
}

export function writeSpecFile(file: string, spec: ComicSpec): void {
  writeJson(file, spec);
}

export function writeLayoutFile(file: string, layout: Layout): void {
  writeJson(file, layout);
}

/** 保存界面上编辑过的分格与对白。 */
export function saveSpec(dir: string, spec: ComicSpec): void {
  const file = path.join(dir, 'comic.json');
  const registry = prepareCharacterRegistry(file, spec);
  const previous = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  try {
    writeSpecFile(file, registry ? { ...spec, characterRevision: registry.value.revision } : spec);
    if (registry?.changed) {
      const temporary = registry.file + '.tmp';
      fs.writeFileSync(temporary, JSON.stringify(registry.value, null, 2), 'utf8');
      fs.renameSync(temporary, registry.file);
    }
  } catch (error) {
    if (previous !== null) fs.writeFileSync(file, previous, 'utf8');
    throw error;
  }
}

/** 只重跑某几格时的覆盖表（fixes.json）。 */
export function writeFixes(dir: string, fixes: Record<string, { seed?: number | string; scene?: string }>): void {
  writeJson(path.join(dir, "fixes.json"), fixes);
}

export function deleteProject(name: string): void {
  const dir = assertProjectDir(name);
  fs.rmSync(dir, { recursive: true, force: true });
}
