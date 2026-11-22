/**
 * 漫画脚本的纯逻辑。规格见 docs/漫画脚本.md。
 *
 * 这里不读盘。确认状态、格 id、交接进 comic.json 的形状都在这里定，
 * 磁盘和校验在 disk.ts。
 */

import type { ComicPage, ComicSpec, Dialogue, Fixes, Panel } from "../comic/types.ts";

export class ScriptError extends Error {
  /** 稿已经写入 script.json，但这一步确认没有通过。 */
  saved = false;
}

export type ScriptStep = "theme" | "outline" | "plot" | "prompts";

export interface ScriptPanel {
  id: string;
  scene: string;
  /**
   * 这一格的对白（2026-11-19 加）。
   *
   * 以前对白只能进 comic.json 的 pages[].dialogue，脚本稿里写不了，
   * 于是「热点漫画」自动出的稿子全是无台词格，配音链路整条接不上。
   * 现在允许稿子里写：speaker 是角色 key（saki / kotone / ume …），
   * text 是日文念稿，zh 是中文（成片底部字幕，不念出来），tone 是语气。
   */
  dialogue?: ScriptLine[];
}

/** 脚本稿里的一句对白。 */
export interface ScriptLine {
  speaker: string;
  /** 日文念稿（给 TTS） */
  text: string;
  /** 中文译文（给字幕） */
  zh?: string;
  /** 语气标记，取值来自该说话人的语气目录 */
  tone?: string;
}

export interface ScriptPage {
  beat: string;
  plot: string;
  panels: ScriptPanel[];
}

export interface ScriptConfirmed {
  theme: boolean;
  outline: boolean;
  plot: boolean;
  prompts: boolean;
}

export interface ComicScript {
  theme: string;
  characterTags: string[];
  styleTag: string;
  negativeTag: string;
  title: string;
  confirmed: ScriptConfirmed;
  pages: ScriptPage[];
  /**
   * 剧本来源（2026-11-19 修）：热点自动出稿时记下「从哪条热点来的」。
   * 以前这字段在 handoff 读写一圈后会被 parseScript 丢掉，事后查不到出处。
   */
  source?: object;
}

export const DEFAULT_SEED = 20260214;

const STEPS: ScriptStep[] = ["theme", "outline", "plot", "prompts"];

/** 与 validate.ts 的分格词同一份。剧情段里出现这些词，模型会自己画分格。 */
const BANNED_SCENE_TERMS = [
  "panel 1",
  "panel 2",
  "2x2",
  "four panels",
  "comic page",
  "grid",
  "split screen",
];

const STEP_NAME: Record<ScriptStep, string> = {
  theme: "主题",
  outline: "大纲",
  plot: "每页剧情",
  prompts: "每格提示词",
};

export function stepName(step: ScriptStep): string {
  return STEP_NAME[step];
}

export function previousStep(step: ScriptStep): ScriptStep | null {
  const index = STEPS.indexOf(step);
  return index <= 0 ? null : STEPS[index - 1];
}

export function confirmLabel(confirmed: ScriptConfirmed): string {
  if (confirmed.prompts) return "提示词已确认";
  if (confirmed.plot) return "剧情已确认";
  if (confirmed.outline) return "大纲已确认";
  if (confirmed.theme) return "主题已确认";
  return "还没确认";
}

export function formatPanelId(n: number): string {
  return `p${String(n).padStart(2, "0")}`;
}

export function panelNumber(id: string): number {
  const matched = /^p(\d+)$/.exec(id);
  return matched ? Number(matched[1]) : 0;
}

function blankConfirmed(): ScriptConfirmed {
  return { theme: false, outline: false, plot: false, prompts: false };
}

function asRecord(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ScriptError("稿的格式不对");
  }
  return raw as Record<string, unknown>;
}

/** 读盘时保留确认状态。上游没确认时，下游确认一律作废。 */
export function parseScript(raw: unknown): ComicScript {
  const body = asRecord(raw);
  const script = parseDraft(body);
  const flags = asRecord(body.confirmed ?? {});
  script.confirmed = {
    theme: flags.theme === true,
    outline: flags.outline === true,
    plot: flags.plot === true,
    prompts: flags.prompts === true,
  };
  if (!script.confirmed.theme) script.confirmed.outline = false;
  if (!script.confirmed.outline) script.confirmed.plot = false;
  if (!script.confirmed.plot) script.confirmed.prompts = false;
  return script;
}

/** 页面提交的稿。确认状态以磁盘上的一份为准，不采用客户端传来的标志。 */
export function parseDraft(raw: unknown): ComicScript {
  const body = asRecord(raw);
  if (!Array.isArray(body.pages)) throw new ScriptError("稿里没有 pages");
  const seenTags = new Set<string>();
  const characterTags: string[] = [];
  for (const tag of Array.isArray(body.characterTags) ? body.characterTags : []) {
    const name = String(tag).trim();
    if (!name || seenTags.has(name)) continue;
    seenTags.add(name);
    characterTags.push(name);
  }
  return {
    theme: String(body.theme ?? ""),
    characterTags,
    styleTag: String(body.styleTag ?? "").trim(),
    negativeTag: String(body.negativeTag ?? "").trim(),
    title: String(body.title ?? ""),
    confirmed: blankConfirmed(),
    pages: body.pages.map(parsePage),
    // 来源要留在稿里，否则热点出处丢了
    ...(body.source && typeof body.source === "object" && !Array.isArray(body.source)
      ? { source: body.source as Record<string, unknown> }
      : {}),
  };
}

function parsePage(raw: unknown): ScriptPage {
  const body = asRecord(raw);
  if (!Array.isArray(body.panels)) throw new ScriptError("有一页没有 panels");
  return {
    beat: String(body.beat ?? ""),
    plot: String(body.plot ?? ""),
    panels: body.panels.map(parsePanel),
  };
}

function parsePanel(raw: unknown): ScriptPanel {
  const body = asRecord(raw);
  const panel: ScriptPanel = { id: String(body.id ?? "").trim(), scene: String(body.scene ?? "") };
  // 对白要跟着稿走（2026-11-19）：漏掉这一步，自动出的台词在读写一圈后就没了
  if (Array.isArray(body.dialogue)) {
    const lines: ScriptLine[] = [];
    for (const rawLine of body.dialogue) {
      const line = asRecord(rawLine);
      const text = String(line.text ?? "").trim();
      if (!text) continue;
      const speaker = String(line.speaker ?? "").trim();
      const zh = String(line.zh ?? "").trim();
      const tone = String(line.tone ?? "").trim();
      lines.push({ speaker, text, ...(zh ? { zh } : {}), ...(tone ? { tone } : {}) });
    }
    if (lines.length) panel.dialogue = lines;
  }
  return panel;
}

export function pageIds(pages: ScriptPage[]): string[][] {
  return pages.map((page) => page.panels.map((panel) => panel.id));
}

export function panelCount(pages: ScriptPage[]): number {
  return pages.reduce((sum, page) => sum + page.panels.length, 0);
}

function pageShapeProblem(pages: ScriptPage[]): string | null {
  if (pages.length < 1) return "至少留一页";
  const total = panelCount(pages);
  if (total > 64) return "排进页的格最多 64";
  /*
   * 2026-11-22：单页多分镜 —— 每页 1~4 格。上限 4 是版面模板与字号可读性定的
   * （1152 宽下 4 格每格 ~560px，再小字就看不清）。
   */
  for (const page of pages) {
    if (page.panels.length < 1 || page.panels.length > 4) return "每页 1~4 格";
  }
  return null;
}

function sameIds(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((id, index) => id === right[index]);
}

function lastPageEdit(oldIds: string[], newIds: string[], oldIdsSet: Set<string>): boolean {
  if (sameIds(oldIds, newIds)) return true;
  if (oldIds.length === 2 && newIds.length === 1 && newIds[0] === oldIds[0]) return true;
  if (
    oldIds.length === 1 &&
    newIds.length === 2 &&
    newIds[0] === oldIds[0] &&
    (!newIds[1] || !oldIdsSet.has(newIds[1]))
  ) {
    return true;
  }
  return false;
}

/**
 * 已经交接之后允许的结构改动：末尾加减整页，或只改最后一页的格数。
 * 新格的 id 用空串表示，具体编号由 allocateIds 分配。
 */
export function structureProblem(oldPages: string[][], newPages: string[][]): string | null {
  const oldIds = new Set(oldPages.flat());
  const freshPage = (ids: string[]) => ids.every((id) => !id || !oldIds.has(id));

  if (newPages.length <= oldPages.length && newPages.every((page, index) => sameIds(page, oldPages[index]))) {
    return null;
  }
  if (
    newPages.length > oldPages.length &&
    oldPages.every((page, index) => sameIds(page, newPages[index])) &&
    newPages.slice(oldPages.length).every(freshPage)
  ) {
    return null;
  }
  if (newPages.length === oldPages.length && newPages.length > 0) {
    const last = newPages.length - 1;
    const frontSame = newPages.slice(0, last).every((page, index) => sameIds(page, oldPages[index]));
    if (frontSame && lastPageEdit(oldPages[last], newPages[last], oldIds)) return null;
  }
  return "已经交接之后，只能在末尾加减页，或只改最后一页的格数";
}

export function renumber(pages: ScriptPage[]): ScriptPage[] {
  let n = 0;
  return pages.map((page) => ({
    ...page,
    panels: page.panels.map((panel) => {
      n += 1;
      // dialogue 必须跟着走：漏掉它，「热点漫画」自动出的台词就全丢了（2026-11-19 修）
      return {
        id: formatPanelId(n),
        scene: panel.scene,
        ...(panel.dialogue && panel.dialogue.length ? { dialogue: panel.dialogue } : {}),
      };
    }),
  }));
}

export function allocateIds(pages: ScriptPage[], previousIds: Set<string>, reserved: string[]): ScriptPage[] {
  const reservedSet = new Set(reserved);
  let max = 0;
  for (const id of reserved) max = Math.max(max, panelNumber(id));
  const used = new Set(reserved);
  return pages.map((page) => ({
    ...page,
    panels: page.panels.map((panel) => {
      const dialogue = panel.dialogue && panel.dialogue.length ? { dialogue: panel.dialogue } : {};
      if (panel.id && previousIds.has(panel.id)) {
        used.add(panel.id);
        return { id: panel.id, scene: panel.scene, ...dialogue };
      }
      if (panel.id && reservedSet.has(panel.id)) {
        throw new ScriptError(`格 ${panel.id} 已经用过，不能再放回页里`);
      }
      do {
        max += 1;
      } while (used.has(formatPanelId(max)));
      const id = formatPanelId(max);
      used.add(id);
      return { id, scene: panel.scene, ...dialogue };
    }),
  }));
}

function changed(left: string, right: string): boolean {
  return left.trim() !== right.trim();
}

export function nextConfirmed(prev: ComicScript, next: ComicScript): ScriptConfirmed {
  const themeChanged =
    changed(prev.theme, next.theme) ||
    prev.styleTag !== next.styleTag ||
    prev.negativeTag !== next.negativeTag ||
    prev.characterTags.join("\0") !== next.characterTags.join("\0");
  if (themeChanged) return blankConfirmed();

  const outlineChanged =
    changed(prev.title, next.title) ||
    prev.pages.length !== next.pages.length ||
    prev.pages.some((page, index) => {
      const other = next.pages[index];
      return (
        changed(page.beat, other.beat) ||
        page.panels.length !== other.panels.length ||
        page.panels.some((panel, panelIndex) => panel.id !== other.panels[panelIndex].id)
      );
    });
  if (outlineChanged) return { ...prev.confirmed, outline: false, plot: false, prompts: false };

  const plotChanged = prev.pages.some((page, index) => changed(page.plot, next.pages[index].plot));
  if (plotChanged) return { ...prev.confirmed, plot: false, prompts: false };

  const sceneChanged = prev.pages.some((page, index) =>
    page.panels.some((panel, panelIndex) => changed(panel.scene, next.pages[index].panels[panelIndex].scene)),
  );
  if (sceneChanged) return { ...prev.confirmed, prompts: false };
  return { ...prev.confirmed };
}

export interface ReconcileOptions {
  handedOff: boolean;
  /** comic.json 与上一份 script.json 里已经出现过的格 id */
  reservedIds: string[];
}

/** 把页面上的稿收成可以落盘的一份。结构不合法时抛 ScriptError，不改内容。 */
export function reconcile(prev: ComicScript, draft: ComicScript, options: ReconcileOptions): ComicScript {
  const shape = pageShapeProblem(draft.pages);
  if (shape) throw new ScriptError(shape);
  let pages = draft.pages;
  if (!options.handedOff) {
    pages = renumber(pages);
  } else {
    const problem = structureProblem(pageIds(prev.pages), pageIds(pages));
    if (problem) throw new ScriptError(problem);
    const previousIds = new Set(prev.pages.flatMap((page) => page.panels.map((panel) => panel.id)));
    pages = allocateIds(pages, previousIds, options.reservedIds);
  }
  const next: ComicScript = {
    theme: draft.theme,
    characterTags: draft.characterTags,
    styleTag: draft.styleTag,
    negativeTag: draft.negativeTag,
    title: draft.title,
    confirmed: prev.confirmed,
    pages,
    // 来源要跟着走（2026-11-19）：新稿带就用新的，否则沿用旧的，别让热点出处丢掉
    ...(draft.source ?? prev.source ? { source: draft.source ?? prev.source } : {}),
  };
  next.confirmed = nextConfirmed(prev, next);
  return next;
}

export function themeProblems(
  script: ComicScript,
  lib: { character: Record<string, string>; style: Record<string, string>; negative: Record<string, string> },
): string[] {
  const errors: string[] = [];
  if (!script.theme.trim()) errors.push("主题不能为空");
  if (!script.characterTags.length) errors.push("至少选一名角色");
  for (const tag of script.characterTags) {
    if (!lib.character[tag]) errors.push(`角色「${tag}」不在词库里`);
  }
  if (!script.styleTag || !lib.style[script.styleTag]) errors.push("画风要选词库里的一项");
  if (!script.negativeTag || !lib.negative[script.negativeTag]) errors.push("负向要选词库里的一项");
  return errors;
}

export function outlineProblems(script: ComicScript): string[] {
  const errors: string[] = [];
  if (!script.title.trim()) errors.push("标题不能为空");
  if (!script.pages.length) errors.push("至少一页");
  const total = panelCount(script.pages);
  if (total < 1 || total > 64) errors.push("排进页的格要在 1 到 64 之间");
  script.pages.forEach((page, index) => {
    if (!page.beat.trim()) errors.push(`第 ${index + 1} 页的提要不能为空`);
    // 2026-11-22：单页多分镜，1~4 格（与 pageShapeProblem 保持一致）
    if (page.panels.length < 1 || page.panels.length > 4) errors.push(`第 ${index + 1} 页要有 1~4 格`);
  });
  return errors;
}

export function plotProblems(script: ComicScript): string[] {
  const errors: string[] = [];
  script.pages.forEach((page, index) => {
    if (!page.plot.trim()) errors.push(`第 ${index + 1} 页的剧情不能为空`);
  });
  return errors;
}

export function sceneProblems(script: ComicScript): string[] {
  const errors: string[] = [];
  const seen = new Map<string, string>();
  for (const page of script.pages) {
    for (const panel of page.panels) {
      const scene = panel.scene.trim();
      if (!scene) {
        errors.push(`[${panel.id}] 画面描述不能为空`);
        continue;
      }
      const previous = seen.get(scene);
      if (previous) errors.push(`[${panel.id}] 画面描述与 ${previous} 相同`);
      else seen.set(scene, panel.id);
      const hit = BANNED_SCENE_TERMS.filter((term) => scene.toLowerCase().includes(term));
      if (hit.length) errors.push(`[${panel.id}] 剧情段含分格词 [${hit.join(", ")}]`);
    }
  }
  return errors;
}

export function personaOf(tags: string[], character: Record<string, string>): string {
  return tags.map((tag) => (character[tag] ?? "").trim()).filter(Boolean).join(", ");
}

export function blankScript(negativeTag = "panel"): ComicScript {
  return {
    theme: "",
    characterTags: [],
    styleTag: "",
    negativeTag,
    title: "",
    confirmed: blankConfirmed(),
    pages: [{ beat: "", plot: "", panels: [{ id: "p01", scene: "" }, { id: "p02", scene: "" }] }],
  };
}

function dialogueByPanel(spec: ComicSpec | null): Map<string, Dialogue[]> {
  const found = new Map<string, Dialogue[]>();
  for (const page of spec?.pages ?? []) {
    for (const [id, lines] of Object.entries(page.dialogue ?? {})) found.set(id, lines);
  }
  return found;
}

/**
 * 组装即将写回的 comic.json。
 * 仍留在稿里的格只覆盖 scene；对白、本格人设、种子、气泡都留在原格上。
 * 从稿里去掉的格留在 panels 里，但不属于任何一页。
 */
export function buildHandoffSpec(script: ComicScript, existing: ComicSpec | null, persona: string): ComicSpec {
  const flat = script.pages.flatMap((page) => page.panels);
  const previous = new Map((existing?.panels ?? []).map((panel) => [panel.id, panel]));
  const scriptIds = new Set(flat.map((panel) => panel.id));
  const panels: Panel[] = flat.map((panel, index) => {
    const prior = previous.get(panel.id);
    if (!prior) return { id: panel.id, title: `第${index + 1}格`, scene: panel.scene.trim() };
    const next: Panel = { ...prior, scene: panel.scene.trim() };
    delete next.unfilled;
    return next;
  });
  for (const panel of existing?.panels ?? []) {
    if (!scriptIds.has(panel.id)) panels.push(panel);
  }

  const carried = dialogueByPanel(existing);
  // 稿子里新写的对白优先于旧稿带来的（2026-11-19）：自动出稿时 dialogue 直接写在 panel 上。
  const fromScript = new Map<string, Dialogue[]>();
  for (const panel of flat) {
    const lines = panel.dialogue ?? [];
    const spoken = lines
      .filter((line) => (line.text ?? "").trim())
      .map((line) => ({
        kind: "speech" as const,
        text: line.text.trim(),
        ...(line.zh && line.zh.trim() ? { zh: line.zh.trim() } : {}),
      }));
    if (spoken.length) fromScript.set(panel.id, spoken);
  }
  const pages: ComicPage[] = script.pages.map((page, index) => {
    const ids = page.panels.map((panel) => panel.id);
    const dialogue: Record<string, Dialogue[]> = {};
    for (const id of ids) {
      const lines = fromScript.get(id) ?? carried.get(id);
      if (lines) dialogue[id] = lines;
    }
    const built: ComicPage = { page: index + 1, caption: `第${index + 1}页`, panels: ids };
    if (Object.keys(dialogue).length) built.dialogue = dialogue;
    const old = existing?.pages?.[index];
    if (old?.reference && old.panels.length <= ids.length && old.panels.every((id, panelIndex) => id === ids[panelIndex])) {
      built.reference = old.reference;
    }
    return built;
  });

  const spec: ComicSpec = {
    ...(existing ?? {}),
    title: script.title.trim(),
    character_tag: script.characterTags[0] ?? "",
    style_tag: script.styleTag,
    negative_tag: script.negativeTag,
    persona,
    panels,
    pages,
  };
  if (!existing) spec.seed = DEFAULT_SEED;
  return spec;
}

/** 页上追加的气泡不在 validate 的逐格检查里，空对白仍不能交接。 */
export function pageDialogueProblems(spec: ComicSpec): string[] {
  const errors: string[] = [];
  for (const page of spec.pages) {
    for (const [id, lines] of Object.entries(page.dialogue ?? {})) {
      lines.forEach((line, index) => {
        if (!(line.text ?? "").trim()) {
          errors.push(`[${id}] 第 ${page.page} 页上第 ${index + 1} 条对白是空的（到漫画构建里填上或删掉）`);
        }
      });
    }
  }
  return errors;
}

/** 删掉被这次交接覆盖的 scene。种子覆盖留着。返回是否改动了表。 */
export function stripFixScenes(fixes: Fixes, ids: string[]): { fixes: Fixes; changed: boolean } {
  const drop = new Set(ids);
  const next: Fixes = {};
  let changed = false;
  for (const [id, fix] of Object.entries(fixes)) {
    if (!drop.has(id) || fix.scene === undefined) {
      next[id] = fix;
      continue;
    }
    changed = true;
    if (fix.seed !== undefined) next[id] = { seed: fix.seed };
  }
  return { fixes: next, changed };
}
