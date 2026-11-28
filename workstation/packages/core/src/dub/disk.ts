/**
 * 角色库、绑定、权重扫描、参考音、wav 缓存。都是本机文件。
 */

import fs from "node:fs";
import path from "node:path";
import { resolveView } from "../comic/views.ts";
import { loadLayout, loadSpec } from "../comic/spec.ts";
import { PATHS } from "../paths.ts";
import { parseInferRef, refProblems } from "./ref.ts";
import {
  bindingKey,
  buildCuesIn,
  describeRow,
  exportBlockers,
  rowStatus,
  sameWeightVersion,
  unplacedPanels,
  wavFileName,
  weightVersion,
} from "./script.ts";
import type { DubBinding, DubFile, DubProjectView, DubRow, SpeakerFile, WeightChoice } from "./types.ts";

const WEIGHT_DIRS: { dir: string; kind: "gpt" | "sovits" }[] = [
  { dir: "GPT_weights", kind: "gpt" },
  { dir: "GPT_weights_v2", kind: "gpt" },
  { dir: "GPT_weights_v2Pro", kind: "gpt" },
  { dir: "GPT_weights_v2ProPlus", kind: "gpt" },
  { dir: "GPT_weights_v3", kind: "gpt" },
  { dir: "GPT_weights_v4", kind: "gpt" },
  { dir: "SoVITS_weights", kind: "sovits" },
  { dir: "SoVITS_weights_v2", kind: "sovits" },
  { dir: "SoVITS_weights_v2Pro", kind: "sovits" },
  { dir: "SoVITS_weights_v2ProPlus", kind: "sovits" },
  { dir: "SoVITS_weights_v3", kind: "sovits" },
  { dir: "SoVITS_weights_v4", kind: "sovits" },
];

const SPEAKER_ID = /^[A-Za-z0-9_]{1,32}$/;

function modelsSpeakersFile(): string {
  return path.join(path.resolve(PATHS.gptsovits, "..", ".."), "models", "gptsovits", "speakers.json");
}

export function speakersPath(): string {
  return modelsSpeakersFile();
}

export function inferConfigPath(): string {
  return path.join(PATHS.gptsovits, "GPT_SoVITS", "configs", "tts_infer.yaml");
}

export function dubDir(project: string, run?: string | null): string {
  return path.join(resolveView(project, run).dir, "dub");
}

export function dubFilePath(project: string, run?: string | null): string {
  return path.join(dubDir(project, run), "dub.json");
}

export function linesDir(project: string, run?: string | null): string {
  return path.join(dubDir(project, run), "lines");
}

export function videoPath(project: string, mode: "bubble" | "subtitle", run?: string | null): string {
  return path.join(dubDir(project, run), mode === "bubble" ? "video_bubble.mp4" : "video_subtitle.mp4");
}

function readJson<T>(file: string, fallback: T): T {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, "utf8")) as T;
}

function writeJson(file: string, value: unknown) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

export function loadSpeakers(): SpeakerFile {
  const raw = readJson<SpeakerFile>(speakersPath(), {});
  const out: SpeakerFile = {};
  for (const [id, speaker] of Object.entries(raw)) {
    if (!speaker || typeof speaker !== "object") continue;
    if (!SPEAKER_ID.test(id)) continue;
    const next: SpeakerFile[string] = {
      name: String(speaker.name ?? id),
      gpt: String(speaker.gpt ?? ""),
      sovits: String(speaker.sovits ?? ""),
    };
    if (speaker.refAudioPath) next.refAudioPath = String(speaker.refAudioPath);
    if (speaker.promptText) next.promptText = String(speaker.promptText);
    if (speaker.promptLang) next.promptLang = String(speaker.promptLang);
    out[id] = next;
  }
  return out;
}

export function dubHomeSummary() {
  const weights = scanWeights();
  const ref = loadInferRef();
  return {
    speakerCount: Object.keys(loadSpeakers()).length,
    weightCount: weights.gpt.length + weights.sovits.length,
    refMissing: ref.missing,
  };
}

function assertWeightFile(file: string, kind: "gpt" | "sovits"): string {
  const abs = path.resolve(file);
  const root = path.resolve(PATHS.gptsovits);
  if (abs !== root && !abs.startsWith(root + path.sep)) {
    throw new Error("权重必须在 GPT-SoVITS 的权重目录里");
  }
  const version = weightVersion(abs);
  const parent = path.basename(path.dirname(abs));
  const expect = kind === "gpt" ? parent.startsWith("GPT_weights") : parent.startsWith("SoVITS_weights");
  if (!version || !expect) throw new Error(`${kind === "gpt" ? "GPT" : "SoVITS"} 权重目录无法识别：${parent}`);
  const ext = path.extname(abs).toLowerCase();
  if (kind === "gpt" && ext !== ".ckpt") throw new Error("GPT 权重需要是 .ckpt");
  if (kind === "sovits" && ext !== ".pth") throw new Error("SoVITS 权重需要是 .pth");
  if (!fs.existsSync(abs)) throw new Error(`找不到权重文件：${abs}`);
  return abs;
}

export function saveSpeaker(input: { id: string; name: string; gpt: string; sovits: string }) {
  const id = input.id.trim();
  const name = input.name.trim();
  if (!SPEAKER_ID.test(id)) throw new Error("说话人 id 只用字母、数字、下划线，不超过 32 字");
  if (!name) throw new Error("显示名不能为空");
  const gpt = assertWeightFile(input.gpt, "gpt");
  const sovits = assertWeightFile(input.sovits, "sovits");
  if (!sameWeightVersion(gpt, sovits)) {
    throw new Error(
      `GPT（${weightVersion(gpt) ?? "未知"}）和 SoVITS（${weightVersion(sovits) ?? "未知"}）主版本不一致`,
    );
  }
  const all = loadSpeakers();
  const prev = all[id];
  const next: SpeakerFile[string] = { name, gpt, sovits };
  if (prev?.refAudioPath && prev.promptText && prev.promptLang) {
    next.refAudioPath = prev.refAudioPath;
    next.promptText = prev.promptText;
    next.promptLang = prev.promptLang;
  }
  all[id] = next;
  writeJson(speakersPath(), all);
  return all;
}

export function deleteSpeaker(id: string) {
  const all = loadSpeakers();
  if (!all[id]) throw new Error(`没有说话人 ${id}`);
  delete all[id];
  writeJson(speakersPath(), all);
  return all;
}

export function scanWeights(): { gpt: WeightChoice[]; sovits: WeightChoice[] } {
  const gpt: WeightChoice[] = [];
  const sovits: WeightChoice[] = [];
  for (const entry of WEIGHT_DIRS) {
    const dir = path.join(PATHS.gptsovits, entry.dir);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      const ext = path.extname(name).toLowerCase();
      if (entry.kind === "gpt" && ext !== ".ckpt") continue;
      if (entry.kind === "sovits" && ext !== ".pth") continue;
      const file = path.join(dir, name);
      if (!fs.statSync(file).isFile()) continue;
      const version = weightVersion(file);
      if (!version) continue;
      const choice = { file, version, label: `${version} · ${name}` };
      if (entry.kind === "gpt") gpt.push(choice);
      else sovits.push(choice);
    }
  }
  gpt.sort((a, b) => a.label.localeCompare(b.label, "zh"));
  sovits.sort((a, b) => a.label.localeCompare(b.label, "zh"));
  return { gpt, sovits };
}

export function loadInferRef(): { ref: { refAudioPath: string; promptText: string; promptLang: string } | null; missing: string[] } {
  const file = inferConfigPath();
  if (!fs.existsSync(file)) {
    return { ref: null, missing: [`找不到推理配置：${file}`] };
  }
  const fromYaml = fs.existsSync(file) ? parseInferRef(fs.readFileSync(file, "utf8")) : null;
  const sidecarFile = path.join(path.resolve(PATHS.gptsovits, "..", ".."), "models", "gptsovits", "infer-ref.json");
  let parsed = fromYaml;
  if (!parsed || refProblems({ ...parsed, refAudioPath: parsed.refAudioPath }, () => true).length) {
    if (fs.existsSync(sidecarFile)) {
      const side = JSON.parse(fs.readFileSync(sidecarFile, "utf8")) as Record<string, unknown>;
      parsed = {
        present: { ref_audio_path: true, prompt_text: true, prompt_lang: true },
        refAudioPath: String(side.ref_audio_path ?? ""),
        promptText: String(side.prompt_text ?? ""),
        promptLang: String(side.prompt_lang ?? ""),
      };
    }
  }
  if (!parsed) return { ref: null, missing: [`找不到推理配置：${file}`] };
  let refAudioPath = parsed.refAudioPath.trim();
  if (refAudioPath && !path.isAbsolute(refAudioPath)) {
    refAudioPath = path.resolve(PATHS.gptsovits, refAudioPath);
  }
  const normalized = { ...parsed, refAudioPath };
  const missing = refProblems(normalized, (item) => fs.existsSync(item));
  if (missing.length) return { ref: null, missing };
  return {
    ref: { refAudioPath, promptText: parsed.promptText.trim(), promptLang: parsed.promptLang.trim() },
    missing: [],
  };
}

export function loadDub(project: string, run?: string | null): DubFile {
  const raw = readJson<DubFile>(dubFilePath(project, run), { lines: [] });
  const lines = Array.isArray(raw.lines) ? raw.lines : [];
  const textLang = raw.textLang === "ja" ? "ja" : undefined;
  return {
    textLang,
    lines: lines.filter(
      (line) =>
        line &&
        typeof line.panel === "string" &&
        Number.isInteger(line.index) &&
        typeof line.text === "string" &&
        typeof line.speaker === "string",
    ),
    ...(raw.bgm ? { bgm: raw.bgm } : {}),
  };
}

export function speakerStateOf(speakers: SpeakerFile, id: string) {
  const speaker = speakers[id];
  if (!speaker) return undefined;
  const missing: string[] = [];
  if (!speaker.gpt || !fs.existsSync(speaker.gpt)) missing.push("GPT 权重");
  if (!speaker.sovits || !fs.existsSync(speaker.sovits)) missing.push("SoVITS 权重");
  if (speaker.refAudioPath && !fs.existsSync(speaker.refAudioPath)) missing.push("参考音");
  return {
    speaker,
    filesReady: missing.length === 0,
    fileReason: missing.length ? `${speaker.name} 的${missing.join("、")}不见了` : "",
  };
}

export function projectView(project: string, run: string | null = null): DubProjectView {
  const { spec, specPath } = loadSpec(resolveView(project, run).specPath);
  const dir = path.dirname(specPath);
  const cues = buildCuesIn(spec, { dir, layout: loadLayout(specPath) });
  const dub = loadDub(project, run);
  const speakers = loadSpeakers();
  const byKey = new Map(dub.lines.map((line) => [bindingKey(line.panel, line.index), line]));
  const rows: DubRow[] = cues.map((cue) => {
    const image = path.join(dir, cue.imageRel);
    const binding = cue.silent ? undefined : byKey.get(bindingKey(cue.panel, cue.index));
    const state = binding ? speakerStateOf(speakers, binding.speaker) : undefined;
    const status = rowStatus(cue, binding, state, fs.existsSync(image));
    return { ...cue, ...status, tone: binding?.tone?.trim() || "" };
  });
  const ref = loadInferRef();
  const warnings = unplacedPanels(spec).map((id) => `${id} 没有放进任何一页，不会进视频`);
  const bubble = videoPath(project, "bubble", run);
  const subtitle = videoPath(project, "subtitle", run);
  return {
    name: project,
    run,
    title: spec.title?.trim() || project,
    rows,
    blockers: exportBlockers(rows, ref.missing),
    warnings,
    speakers: Object.entries(speakers).map(([id, speaker]) => {
      const state = speakerStateOf(speakers, id);
      return {
        id,
        name: speaker.name,
        version: weightVersion(speaker.gpt) ?? "",
        ready: Boolean(state?.filesReady),
        reason: state?.fileReason ?? "",
        tones: toneFolders(speaker),
      };
    }),
    weights: scanWeights(),
    videos: {
      bubble: fs.existsSync(bubble) ? fs.statSync(bubble).mtimeMs : null,
      subtitle: fs.existsSync(subtitle) ? fs.statSync(subtitle).mtimeMs : null,
    },
    refMissing: ref.missing,
  };
}

/** 这个角色参考音旁边的情绪目录，例如「无特殊感情」「欣喜」。 */
export function toneFolders(speaker: { refAudioPath?: string } | undefined): string[] {
  const file = speaker?.refAudioPath;
  if (!file) return [];
  const parent = path.dirname(path.dirname(file));
  if (!fs.existsSync(parent)) return [];
  return fs
    .readdirSync(parent, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, "zh"));
}

/** 一句台词实际使用的参考音。指定语气时，在那个目录里挑一条长度适中的。 */
export function resolvedRef(
  speaker: { refAudioPath?: string; promptText?: string; promptLang?: string },
  tone?: string,
): { refAudioPath: string; promptText: string; promptLang: string } | null {
  const lang = speaker.promptLang || "ja";
  const wanted = tone?.trim();
  if (!wanted) {
    if (!speaker.refAudioPath || !speaker.promptText) return null;
    return { refAudioPath: speaker.refAudioPath, promptText: speaker.promptText, promptLang: lang };
  }
  const parent = speaker.refAudioPath ? path.dirname(path.dirname(speaker.refAudioPath)) : "";
  const dir = parent ? path.join(parent, wanted) : "";
  if (!dir || !fs.existsSync(dir)) return null;
  const wavs = fs
    .readdirSync(dir)
    .filter((name) => name.toLowerCase().endsWith(".wav"))
    .map((name) => {
      const file = path.join(dir, name);
      return { file, text: name.replace(/\.wav$/i, ""), size: fs.statSync(file).size };
    })
    .filter((item) => item.size > 40_000)
    .sort((a, b) => Math.abs(a.size - 220_000) - Math.abs(b.size - 220_000) || a.text.localeCompare(b.text, "ja"));
  const hit = wavs[0];
  if (!hit) return null;
  return { refAudioPath: hit.file, promptText: hit.text, promptLang: lang };
}

export function setBinding(project: string, panel: string, index: number, speaker: string, tone?: string, run: string | null = null) {
  const view = projectView(project, run);
  const row = view.rows.find((item) => item.panel === panel && item.index === index && !item.silent);
  if (!row) throw new Error(`找不到 ${panel} 的第 ${index + 1} 句`);
  const speakers = loadSpeakers();
  if (!speakers[speaker]) throw new Error(`角色库里没有 ${speaker}`);
  const dub = loadDub(project, run);
  const prev = dub.lines.find((line) => bindingKey(line.panel, line.index) === bindingKey(panel, index));
  const next: DubBinding = { panel, index, text: row.text, speaker };
  const chosen = (tone !== undefined ? tone : prev?.speaker === speaker ? prev.tone ?? "" : "").trim();
  if (chosen) {
    if (!toneFolders(speakers[speaker]).includes(chosen)) throw new Error(`${speakers[speaker].name} 没有语气「${chosen}」`);
    next.tone = chosen;
  }
  const key = bindingKey(panel, index);
  const lines = dub.lines.filter((line) => bindingKey(line.panel, line.index) !== key);
  lines.push(next);
  lines.sort((a, b) => a.panel.localeCompare(b.panel) || a.index - b.index);
  saveDub(project, { ...dub, lines }, run);
  return projectView(project, run);
}

export function clearBinding(project: string, panel: string, index: number, run: string | null = null) {
  const dub = loadDub(project, run);
  const key = bindingKey(panel, index);
  saveDub(project, { ...dub, lines: dub.lines.filter((line) => bindingKey(line.panel, line.index) !== key) }, run);
  return projectView(project, run);
}

function saveDub(project: string, dub: DubFile, run?: string | null) {
  const body: DubFile = { lines: dub.lines };
  if (dub.textLang === "ja") body.textLang = "ja";
  if (dub.bgm) body.bgm = dub.bgm;
  writeJson(dubFilePath(project, run), body);
}

/** 只改背景音乐，不动绑定。传 null 表示清掉。 */
export function saveDubBgm(project: string, bgm: DubFile["bgm"] | null): DubFile["bgm"] | undefined {
  const dub = loadDub(project);
  const next: DubFile = { lines: dub.lines };
  if (dub.textLang === "ja") next.textLang = "ja";
  if (bgm) next.bgm = bgm;
  saveDub(project, next);
  return next.bgm;
}

interface CacheEntry {
  text: string;
  textLang?: "zh" | "ja";
  speaker: string;
  gpt: string;
  sovits: string;
  gptMtimeMs: number;
  sovitsMtimeMs: number;
  refAudioPath?: string;
}

function cachePath(project: string, run?: string | null): string {
  return path.join(linesDir(project, run), "index.json");
}

export function loadCache(project: string, run?: string | null): Record<string, CacheEntry> {
  return readJson(cachePath(project, run), {});
}

export function cachedWav(project: string, row: DubRow, textLang: "zh" | "ja" = "zh", run?: string | null): string | null {
  if (row.status !== "ready") return null;
  const speakers = loadSpeakers();
  const speaker = speakers[row.speaker];
  if (!speaker) return null;
  const cache = loadCache(project, run);
  const hit = cache[bindingKey(row.panel, row.index)];
  const file = path.join(linesDir(project, run), wavFileName(row.panel, row.index));
  if (!hit || !fs.existsSync(file)) return null;
  const gptMtime = fs.statSync(speaker.gpt).mtimeMs;
  const sovitsMtime = fs.statSync(speaker.sovits).mtimeMs;
  /*
   * 2026-11-26：只要「文本 + 说话人」没变、wav 还在，就沿用已有音频。
   *
   * 以前还要比对参考音路径与模型 mtime —— 结果是：
   * 换了参考音、或模型文件被重新拷过一次（mtime 变了），全片 20 句统统判定失效，
   * 于是必须重新调 TTS 合成；而 TTS 起不来时整条导出直接卡死。
   * 重新合成本来是「想听起来不一样」时才需要，默认应当复用。
   */
  if (hit.text !== row.text || hit.speaker !== row.speaker) return null;
  if ((hit.textLang ?? "zh") !== textLang) return null;
  return file;
}

export function rememberWav(project: string, row: DubRow, textLang: "zh" | "ja" = "zh", run?: string | null) {
  const speakers = loadSpeakers();
  const speaker = speakers[row.speaker];
  if (!speaker) throw new Error("说话人不见了");
  const cache = loadCache(project, run);
  cache[bindingKey(row.panel, row.index)] = {
    text: row.text,
    textLang,
    speaker: row.speaker,
    gpt: speaker.gpt,
    sovits: speaker.sovits,
    gptMtimeMs: fs.statSync(speaker.gpt).mtimeMs,
    sovitsMtimeMs: fs.statSync(speaker.sovits).mtimeMs,
    refAudioPath: resolvedRef(speaker, row.tone)?.refAudioPath ?? "",
  };
  writeJson(cachePath(project, run), cache);
}

export function findReadyRow(view: DubProjectView, panel: string, index: number): DubRow {
  const row = view.rows.find((item) => item.panel === panel && item.index === index && !item.silent);
  if (!row) throw new Error(`找不到 ${panel} 的第 ${index + 1} 句`);
  if (row.status !== "ready") throw new Error(describeRow(row));
  return row;
}

export function layoutOf(project: string, run?: string | null) {
  const { specPath } = resolveView(project, run);
  return { specPath, layout: loadLayout(specPath), dir: path.dirname(specPath) };
}

