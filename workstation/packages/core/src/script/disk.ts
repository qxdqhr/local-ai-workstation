/**
 * 漫画脚本的读写和交接。规则在 logic.ts，这里只负责落盘。
 *
 * 交接先在临时目录跑现有 validate。有错误就不改项目目录里的
 * comic.json、layout.json、fixes.json，确认状态也不前进。
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DEFAULT_LAYOUT, assertSafeName, writeLayoutFile, writeSpecFile } from '../comic/project.ts';
import { loadFixes, loadPromptLib, loadSpec, saveFixes } from '../comic/spec.ts';
import { validate } from '../comic/validate.ts';
import { COMIC_PATHS, comicProjectDir, pagesDir, panelsDir } from "../comic/paths.ts";
import type { ComicSpec, Fixes } from "../comic/types.ts";
import {
  ScriptError,
  blankScript,
  buildHandoffSpec,
  confirmLabel,
  outlineProblems,
  panelCount,
  parseDraft,
  parseScript,
  personaOf,
  plotProblems,
  pageDialogueProblems,
  previousStep,
  reconcile,
  sceneProblems,
  stepName,
  stripFixScenes,
  themeProblems,
  type ComicScript,
  type ScriptConfirmed,
  type ScriptStep,
} from "./logic.ts";

export interface ScriptSummary {
  name: string;
  title: string;
  theme: string;
  pageCount: number;
  panelCount: number;
  confirmed: ScriptConfirmed;
  label: string;
  handedOff: boolean;
  updatedAt: string;
}

export interface ScriptOptions {
  characters: { tag: string; text: string }[];
  styles: string[];
  negatives: string[];
}

function scriptFile(name: string): string {
  return path.join(comicProjectDir(assertSafeName(name, "项目名")), "script.json");
}

function comicFile(name: string): string {
  return path.join(comicProjectDir(assertSafeName(name, "项目名")), "comic.json");
}

export function scriptOptions(): ScriptOptions {
  const lib = loadPromptLib();
  const usable = (key: string) => !key.startsWith("_");
  return {
    characters: Object.entries(lib.character)
      .filter(([key]) => usable(key))
      .map(([tag, text]) => ({ tag, text })),
    styles: Object.keys(lib.style).filter(usable),
    negatives: Object.keys(lib.negative).filter(usable),
  };
}

export function handedOff(name: string): boolean {
  return fs.existsSync(comicFile(name));
}

function reservedIds(name: string, script: ComicScript): string[] {
  const ids = new Set(script.pages.flatMap((page) => page.panels.map((panel) => panel.id)));
  if (handedOff(name)) {
    for (const panel of loadSpec(name).spec.panels) ids.add(panel.id);
  }
  return [...ids];
}

function readScript(name: string): ComicScript {
  const file = scriptFile(name);
  if (!fs.existsSync(file)) throw new ScriptError(`找不到漫画脚本: ${name}`);
  try {
    return parseScript(JSON.parse(fs.readFileSync(file, "utf8")) as unknown);
  } catch (err) {
    if (err instanceof ScriptError) throw err;
    throw new ScriptError(`script.json 不是合法 JSON: ${err instanceof Error ? err.message : err}`);
  }
}

function writeScript(name: string, script: ComicScript): void {
  const file = scriptFile(name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(script, null, 1)}\n`, "utf8");
}

export function listScripts(): ScriptSummary[] {
  const root = COMIC_PATHS.projects;
  if (!fs.existsSync(root)) return [];
  const out: ScriptSummary[] = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const file = path.join(root, entry.name, "script.json");
    if (!fs.existsSync(file)) continue;
    try {
      const script = parseScript(JSON.parse(fs.readFileSync(file, "utf8")) as unknown);
      out.push({
        name: entry.name,
        title: script.title.trim() || entry.name,
        theme: script.theme.trim(),
        pageCount: script.pages.length,
        panelCount: panelCount(script.pages),
        confirmed: script.confirmed,
        label: confirmLabel(script.confirmed),
        handedOff: fs.existsSync(path.join(root, entry.name, "comic.json")),
        updatedAt: fs.statSync(file).mtime.toISOString(),
      });
    } catch {
      // 一份坏稿不该让整个列表挂掉
    }
  }
  return out.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function loadScript(name: string): { script: ComicScript; handedOff: boolean } {
  return { script: readScript(name), handedOff: handedOff(name) };
}

/**
 * 已有 script.json 就当打开。已有 comic.json 但没有稿则拒绝，
 * 避免覆盖漫画构建里手建的项目。
 */
export function createScript(name: string): { name: string; existed: boolean } {
  const safe = assertSafeName(name, "项目名");
  const file = scriptFile(safe);
  if (fs.existsSync(file)) return { name: safe, existed: true };
  if (fs.existsSync(comicFile(safe))) {
    throw new ScriptError(`已有漫画项目「${safe}」，这个工具不接手手建的稿`);
  }
  const options = scriptOptions();
  const negative = options.negatives.includes("panel") ? "panel" : (options.negatives[0] ?? "panel");
  writeScript(safe, blankScript(negative));
  return { name: safe, existed: false };
}

export function saveDraft(name: string, draft: unknown): ComicScript {
  const prev = readScript(name);
  const next = reconcile(prev, parseDraft(draft), {
    handedOff: handedOff(name),
    reservedIds: reservedIds(name, prev),
  });
  writeScript(name, next);
  return next;
}

export function confirmStep(name: string, step: ScriptStep, draft: unknown): ComicScript {
  const saved = saveDraft(name, draft);
  try {
    const prior = previousStep(step);
    if (prior && !saved.confirmed[prior]) {
      throw new ScriptError(`先确认${stepName(prior)}`);
    }
    const lib = loadPromptLib();
    const problems =
      step === "theme"
        ? themeProblems(saved, lib)
        : step === "outline"
          ? outlineProblems(saved)
          : step === "plot"
            ? plotProblems(saved)
            : sceneProblems(saved);
    if (problems.length) throw new ScriptError(problems.join("\n"));
    if (step === "prompts") handoff(name, saved);
    const next: ComicScript = { ...saved, confirmed: { ...saved.confirmed, [step]: true } };
    writeScript(name, next);
    return next;
  } catch (err) {
    if (err instanceof ScriptError) err.saved = true;
    else {
      const wrapped = new ScriptError(err instanceof Error ? err.message : String(err));
      wrapped.saved = true;
      throw wrapped;
    }
    throw err;
  }
}

function validateInTemp(spec: ComicSpec, fixes: Fixes): string[] {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "comic-script-"));
  try {
    const specPath = path.join(dir, "comic.json");
    fs.writeFileSync(specPath, `${JSON.stringify(spec, null, 1)}\n`, "utf8");
    fs.writeFileSync(path.join(dir, "fixes.json"), `${JSON.stringify(fixes, null, 1)}\n`, "utf8");
    return validate({ specPath }).errors;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function handoff(name: string, script: ComicScript): void {
  const existing = handedOff(name) ? loadSpec(name).spec : null;
  const lib = loadPromptLib();
  /*
   * 2026-11-21：多人 cast 时**不能**把几个角色的外貌串拼成一段全篇人设。
   * 拼起来等于「1girl 同时是金发和棕发」，模型只会满足其中一方，
   * 结果每格都画成同一个人。多人时用词库的通用人设串（不含具体角色），
   * 谁出场交给每格 scene —— 与 cast-v1 项目（temari_diet_10p）的既有约定一致。
   */
  const persona =
    script.characterTags.length > 1
      ? (lib._persona?.positive ?? '1girl, solo').trim()
      : personaOf(script.characterTags, lib.character);
  const spec = buildHandoffSpec(script, existing, persona);
  const specPath = comicFile(name);
  const fixes = existing ? loadFixes(specPath) : {};
  const stripped = stripFixScenes(fixes, script.pages.flatMap((page) => page.panels.map((panel) => panel.id)));
  const errors = [...pageDialogueProblems(spec), ...validateInTemp(spec, stripped.fixes)];
  if (errors.length) throw new ScriptError(errors.join("\n"));

  const dir = path.dirname(specPath);
  fs.mkdirSync(panelsDir(specPath), { recursive: true });
  fs.mkdirSync(pagesDir(specPath), { recursive: true });
  writeSpecFile(specPath, spec);
  const layout = path.join(dir, "layout.json");
  if (!fs.existsSync(layout)) writeLayoutFile(layout, DEFAULT_LAYOUT);
  if (existing && stripped.changed) saveFixes(specPath, stripped.fixes);
}
