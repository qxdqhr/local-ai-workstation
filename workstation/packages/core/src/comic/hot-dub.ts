/**
 * 热点漫画 → 有声漫画：按稿子里的 speaker/tone 自动绑定 GPT-SoVITS 说话人。
 */

import fs from "node:fs";
import path from "node:path";
import { loadScript } from "../script/disk.ts";
import type { ScriptLine } from "../script/logic.ts";
import {
  dubFilePath,
  loadDub,
  loadSpeakers,
  projectView,
  setBinding,
  toneFolders,
} from "../dub/disk.ts";
import { buildCues } from "../dub/script.ts";
import { loadSpec } from "./spec.ts";

/** 角色 key → dub 说话人 id */
const EXPLICIT_MAP: Record<string, string> = {
  hanami_saki: "saki",
  hanami_ume: "ume",
  fujita_kotone: "kotone",
};

/** promptlib 里其余 hanami_* / 短名角色，短名与 dub id 一致。 */
const SHORT_NAMES = new Set([
  "china",
  "sena",
  "rinami",
  "temari",
  "mao",
  "misuzu",
  "hiro",
  "sumika",
  "lilja",
  "tsubame",
  "saki",
  "ume",
  "kotone",
]);

export interface HotDubBindResult {
  bound: number;
  skipped: number;
  problems: string[];
}

export function mapCharacterKeyToSpeakerId(key: string): string | null {
  const trimmed = key.trim();
  if (!trimmed) return null;
  const mapped = EXPLICIT_MAP[trimmed];
  if (mapped) return mapped;
  if (SHORT_NAMES.has(trimmed)) return trimmed;
  /*
   * 2026-11-20 修：角色库扩到 33 个之后，key 是完整名字（himezaki_rinami、
   * shizuku_sumika、kuramoto_china…），声线 id 却是短名（rinami/sumika/china）。
   * 原来只认 `hanami_` 前缀，抽到「姬崎莉波」时 18 句台词全被跳过，出来是哑片。
   * 规则：取最后一个下划线段当短名，命中声线库才算有效
   * （`hiiwatari_kanae` → kanae 不在库里，正确返回 null）。
   */
  const tail = trimmed.split("_").pop() ?? "";
  return SHORT_NAMES.has(tail) ? tail : null;
}

function scriptDialogueMap(project: string): Map<string, ScriptLine[]> {
  const map = new Map<string, ScriptLine[]>();
  try {
    const { script } = loadScript(project);
    for (const page of script.pages) {
      for (const panel of page.panels) {
        if (panel.dialogue?.length) map.set(panel.id, panel.dialogue);
      }
    }
  } catch {
    /* 无 script.json 时只靠 spec */
  }
  return map;
}

function speakerFromSpec(
  panelId: string,
  index: number,
  scriptLines: Map<string, ScriptLine[]>,
): { speaker?: string; tone?: string } {
  const script = scriptLines.get(panelId);
  if (script?.[index]) {
    return { speaker: script[index].speaker, tone: script[index].tone };
  }
  return {};
}

function normalizeTone(speakerId: string, tone?: string): string | undefined {
  const wanted = tone?.trim();
  if (!wanted) return undefined;
  const speakers = loadSpeakers();
  const speaker = speakers[speakerId];
  if (!speaker) return undefined;
  return toneFolders(speaker).includes(wanted) ? wanted : undefined;
}

function writeDubTextLang(project: string, lang: "ja" | "zh") {
  const dub = loadDub(project);
  if (dub.textLang === lang) return;
  const body = { ...dub, textLang: lang, lines: dub.lines };
  fs.mkdirSync(path.dirname(dubFilePath(project)), { recursive: true });
  fs.writeFileSync(dubFilePath(project), `${JSON.stringify(body, null, 2)}\n`, "utf8");
}

/**
 * 为项目里所有有台词的格绑定说话人。
 * speaker 不在角色库 → 跳过该句；语气不合法 → 只绑 speaker。
 */
export function bindHotComicSpeakers(
  project: string,
  log?: (line: string) => void,
): HotDubBindResult {
  const { spec } = loadSpec(project);
  const scriptLines = scriptDialogueMap(project);
  const cues = buildCues(spec).filter((cue) => !cue.silent);
  const speakers = loadSpeakers();
  const problems: string[] = [];
  let bound = 0;
  let skipped = 0;

  writeDubTextLang(project, "ja");

  for (const cue of cues) {
    const fromScript = speakerFromSpec(cue.panel, cue.index, scriptLines);
    const rawSpeaker = fromScript.speaker?.trim() ?? "";
    const speakerId = mapCharacterKeyToSpeakerId(rawSpeaker);
    if (!speakerId) {
      const msg = `${cue.panel} 第 ${cue.index + 1} 句：未知角色「${rawSpeaker || "（空）"}」`;
      problems.push(msg);
      log?.(`SKIP: ${msg}`);
      skipped += 1;
      continue;
    }
    if (!speakers[speakerId]) {
      const msg = `${cue.panel} 第 ${cue.index + 1} 句：角色库没有 ${speakerId}`;
      problems.push(msg);
      log?.(`SKIP: ${msg}`);
      skipped += 1;
      continue;
    }
    const tone = normalizeTone(speakerId, fromScript.tone);
    if (fromScript.tone?.trim() && !tone) {
      log?.(`WARN: ${cue.panel} 第 ${cue.index + 1} 句语气「${fromScript.tone}」无效，只绑说话人`);
    }
    try {
      setBinding(project, cue.panel, cue.index, speakerId, tone);
      bound += 1;
      log?.(`BOUND: ${cue.panel}[${cue.index}] → ${speakerId}${tone ? ` · ${tone}` : ""}`);
    } catch (err) {
      const msg = `${cue.panel} 第 ${cue.index + 1} 句：${err instanceof Error ? err.message : String(err)}`;
      problems.push(msg);
      log?.(`SKIP: ${msg}`);
      skipped += 1;
    }
  }

  // 触发一次读盘，方便调用方立刻查 dub detail
  void projectView(project);
  return { bound, skipped, problems };
}