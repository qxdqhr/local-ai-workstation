import { listLoraPresets, presetIssues } from './lora-presets.ts';
/**
 * 「视图」= 基准项目 或 它的某个 run（变体）
 *
 * ## 为什么要这一层
 *
 * 需求是「同一个项目，用每一种风格 tag 各跑一组分格」，并且每组都能各自调对白、各自导出。
 * 最省事的做法是给 spec 加个 `variant` 字段把结果混在一起，但那样每格都要记
 * 「我属于哪一组」，输出目录、成品页、导出全得跟着分叉 —— 到处是 if。
 *
 * 所以改成**目录级隔离**：
 *
 *   projects/comic/<项目>/                  基准
 *     comic.json  layout.json  panels/  pages/  exports/
 *     runs/
 *       <风格>-<时间戳>/                      一组变体，结构与基准完全一样
 *         comic.json  layout.json  panels/  pages/  exports/
 *
 * 这么做的直接好处：comic.json 与 layout.json 各自独立，而现有那条
 * 「路径驱动」的链路（loadSpec / compileAll / runComic / composePages / exportZip）
 * **一行都不用改** —— 它们本来就只认一个目录。差异只落在 run 自己的 comic.json 里
 * （主要是 style_tag，也可以改角色、人设、种子）。
 *
 * ## 代价，说清楚
 *
 * run 是**在创建时从基准快照出去的**，之后不自动同步：
 * 改了基准的剧情/对白/人设，已有 run 不会跟着变。这是有意的选择（快照稳定、
 * 对比才有意义），要同步得显式操作。
 */

import fs from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { comicProjectDir } from "./paths.ts";
import { loadLayout, loadSpec, SpecError } from "./spec.ts";
import type { ComicSpec, Layout } from "./types.ts";

const SAFE_RUN_ID = /^[A-Za-z0-9_\u4e00-\u9fa5-]{1,80}$/;

export interface ComicView {
  project: string;
  /** run 的 id；基准视图为 null */
  run: string | null;
  /** 展示名：基准是项目名，run 是 id */
  label: string;
  /** 这个视图的目录（spec 与 panels/pages/exports 都在它下面） */
  dir: string;
  specPath: string;
  layoutPath: string;
}

function runsRoot(project: string): string {
  return path.join(comicProjectDir(project), "runs");
}

export function assertRunId(run: string): string {
  if (!SAFE_RUN_ID.test(run)) throw new SpecError(`非法的组名: ${run}`);
  return run;
}

/**
 * 解析出要操作的视图。
 *
 * run 给 null / 空 → 基准项目；否则必须是已存在的 run 目录。
 * 所有 API 路由都从这里拿路径，避免各自拼目录。
 */
export function resolveView(project: string, run?: string | null): ComicView {
  const base = comicProjectDir(project);
  if (!fs.existsSync(path.join(base, "comic.json"))) {
    throw new SpecError(`找不到漫画项目: ${project}`);
  }
  if (!run) {
    return {
      project,
      run: null,
      label: project,
      dir: base,
      specPath: path.join(base, "comic.json"),
      layoutPath: path.join(base, "layout.json"),
    };
  }

  const id = assertRunId(run);
  const dir = path.join(runsRoot(project), id);
  const specPath = path.join(dir, "comic.json");
  if (!fs.existsSync(specPath)) {
    throw new SpecError(`找不到组: ${project} / ${id}`);
  }
  return {
    project,
    run: id,
    label: id,
    dir,
    specPath,
    layoutPath: path.join(dir, "layout.json"),
  };
}

export function downstreamDefaultRun(project: string): string | null {
  const base = resolveView(project, null);
  const file = path.join(base.dir, "downstream-view.json");
  if (!fs.existsSync(file)) return null;
  const { run } = JSON.parse(fs.readFileSync(file, "utf8")) as { run: string | null };
  if (typeof run !== "string" || !SAFE_RUN_ID.test(run)) return null;
  if (!fs.existsSync(path.join(runsRoot(project), run, "comic.json"))) return null;
  return run;
}

export function setDownstreamDefaultRun(project: string, run: string | null): void {
  resolveView(project, run);
  const file = path.join(resolveView(project, null).dir, "downstream-view.json");
  const temp = `${file}.${randomUUID()}.tmp`;
  try {
    fs.writeFileSync(temp, JSON.stringify({ run }) + "\n", { flag: "wx" });
    fs.renameSync(temp, file);
  } finally {
    fs.rmSync(temp, { force: true });
  }
}

// ---------------------------------------------------------------- run 列表

export interface RunSummary {
  id: string;
  title: string;
  loraPreset?: {id:string;name:string;revision:number};
  loraCount?: number;
  styleTag: string;
  characterTag: string;
  panelCount: number;
  pageCount: number;
  generated: number;
  /** 出过图的具体格 id（顺序与 spec.panels 一致）。待办队列靠它说「还差哪几格」。 */
  generatedIds: string[];
  composed: number;
  /** 导出过几个 zip */
  exports: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * 数一个「带 comic.json 的项目目录」里到底有多少东西。
 *
 * 抽出来是因为**基准项目和变体组必须是同一套数法**。
 * 之前基准的计数是前端从当前视图（`detail`）里推的，而 `detail` 会随 `?run=` 变 ——
 * 于是站在变体组里时，基准卡片显示的是**那一组**的数字（critique 的 P1：
 * 唯一用来判断「哪一组落后了」的界面在说假话）。共用这个函数之后，
 * 两边的口径不可能再分叉。
 */
export function countSpecDir(dir: string, spec: ComicSpec, id: string): RunSummary {
  const panelsDir = path.join(dir, "panels");
  const pagesDir = path.join(dir, "pages");
  const exportsDir = path.join(dir, "exports");
  const specFile = path.join(dir, "comic.json");
  /*
   * 出图的**具体是哪几格**，不只是一个计数。
   *
   * 「还差哪几格」是待办队列唯一说不出替代品的信息 ——
   * 有了它才能在基准页回答「op_art 缺 p03、p04，约 2 分钟」，
   * 而不用挨个进去看。计数可以从它推出来，反过来推不出。
   */
  const generatedIds = fs.existsSync(panelsDir)
    ? (spec.panels ?? [])
        .filter((p) => fs.existsSync(path.join(panelsDir, `${p.id}.png`)))
        .map((p) => p.id)
    : [];
  const composed = fs.existsSync(pagesDir)
    ? fs.readdirSync(pagesDir).filter((n) => /^page_\d+\.png$/.test(n)).length
    : 0;
  const exported = fs.existsSync(exportsDir)
    ? fs.readdirSync(exportsDir).filter((n) => n.endsWith(".zip")).length
    : 0;
  const stat = fs.existsSync(specFile) ? fs.statSync(specFile) : null;
  return {
    id,
    title: spec.title ?? id,
    loraPreset: spec.loraPreset,
    loraCount: spec.loras?.length ?? 0,
    styleTag: spec.style_tag,
    characterTag: spec.character_tag,
    panelCount: spec.panels?.length ?? 0,
    pageCount: spec.pages?.length ?? 0,
    generated: generatedIds.length,
    generatedIds,
    composed,
    exports: exported,
    createdAt: stat ? stat.birthtime.toISOString() : new Date(0).toISOString(),
    updatedAt: stat ? stat.mtime.toISOString() : new Date(0).toISOString(),
  };
}

export function listRuns(project: string): RunSummary[] {
  const root = runsRoot(project);
  if (!fs.existsSync(root)) return [];

  const out: RunSummary[] = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(root, entry.name);
    const specFile = path.join(dir, "comic.json");
    if (!fs.existsSync(specFile)) continue;
    try {
      const spec = JSON.parse(fs.readFileSync(specFile, "utf8")) as ComicSpec;
      out.push(countSpecDir(dir, spec, entry.name));
    } catch {
      // 单个 run 坏了不该让整张列表挂掉
    }
  }
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// ---------------------------------------------------------------- 建组

export interface CreateRunsInput {
  project: string;
  /** 每种风格建一组 */
  styles: string[];
  presetIds?: string[];
  sourceRun?: string | null;
  copyCurrent?: boolean;
  /** 把基准的剧情段与对白复制过去（默认 true：只换风格，其它保持一致才好比） */
  copyScenes?: boolean;
  /** 覆盖各格种子；不传则沿用基准（基准没设就仍是继承） */
  reshuffleSeed?: boolean;
  titlePrefix?: string;
}

function safeSlug(text: string): string {
  return text.replace(/[^A-Za-z0-9_\u4e00-\u9fa5-]/g, "-");
}

function stamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

/**
 * 一次性建多组：每组 = 基准 spec 的一份快照，只把 style_tag 换成指定风格。
 *
 * 输出目录 panels/ pages/ exports/ 一开始都是空的，所以每组各自出图、各自拼页、各自导出，
 * 彼此不会互相覆盖。
 */
export function createRuns(input: CreateRunsInput): RunSummary[] {
  const presets=(input.presetIds??[]).map(id=>{const p=listLoraPresets().find(p=>p.id===id);if(!p)throw new SpecError('组合不存在');return p;});
  const styles = presets.length ? presets.map(p=>p.name) : input.copyCurrent ? ['当前配置'] : input.styles.filter(Boolean);
  if (!styles.length) throw new SpecError("至少要选一种风格");
  if (styles.length > 12) throw new SpecError("一次最多建 12 组");

  const base = resolveView(input.project, input.sourceRun);
  const baseSpec = loadSpec(base.specPath).spec;
  const baseLayout = loadLayout(base.specPath);

  // 每组的 id 要唯一：同一秒里建两组同风格也得区分开
  const createdIds: string[] = [];
  const now = stamp();

  for(const preset of presets) { const issues=presetIssues(preset,baseSpec.modelVersion); if(issues.length)throw new SpecError(preset.name+'：'+issues.join('；')); }
  for (const [index,style] of styles.entries()) {
    let id = `${safeSlug(style)}-${now}`;
    let n = 2;
    while (fs.existsSync(path.join(runsRoot(input.project), id))) {
      id = `${safeSlug(style)}-${now}-${n}`;
      n += 1;
    }

    const dir = path.join(runsRoot(input.project), id);
    fs.mkdirSync(path.join(dir, "panels"), { recursive: true });
    fs.mkdirSync(path.join(dir, "pages"), { recursive: true });
    fs.mkdirSync(path.join(dir, "exports"), { recursive: true });

    const spec: ComicSpec = structuredClone(baseSpec);
    if(presets[index]) { const p=presets[index]; spec.loras=structuredClone(p.loras); spec.loraPreset={id:p.id,name:p.name,revision:p.revision}; }
    else if(!input.copyCurrent) spec.style_tag = style;
    if (input.titlePrefix) spec.title = `${input.titlePrefix} · ${style}`;
    else spec.title = `${baseSpec.title ?? input.project} · ${style}`;

    for (const panel of spec.panels) {
      if (input.copyScenes === false) {
        // 不复制剧情：给占位、标未填，逼着为这一组单独写
        panel.scene = `（${panel.id}：把这里换成这一组的画面描述）`;
        panel.unfilled = true;
      }
      if (!input.copyScenes && panel.dialogue) delete panel.dialogue;
      if (input.reshuffleSeed) {
        panel.seed = Math.floor(Math.random() * 2 ** 48);
      }
    }
    // 换了种子就不要再留全篇种子，否则留空的格还是会共用同一个
    if (input.reshuffleSeed) delete spec.seed;

    fs.writeFileSync(path.join(dir, "comic.json"), `${JSON.stringify(spec, null, 1)}\n`, "utf8");
    const layout: Layout = structuredClone(baseLayout);
    fs.writeFileSync(path.join(dir, "layout.json"), `${JSON.stringify(layout, null, 1)}\n`, "utf8");
    createdIds.push(id);
  }

  const all = listRuns(input.project);
  return all.filter((r) => createdIds.includes(r.id));
}

/** 整组删掉（含它的图、成品页、导出）。 */
export function deleteRun(project: string, run: string): void {
  const id = assertRunId(run);
  const dir = path.join(runsRoot(project), id);
  if (!fs.existsSync(dir)) throw new SpecError(`找不到组: ${id}`);
  fs.rmSync(dir, { recursive: true, force: true });
}
