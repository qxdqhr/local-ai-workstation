/**
 * 热点有声漫画 v2 成片后处理：片头/片尾卡、音效混入、9:16 收口。
 */

import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { localAiRoot, workstationRoot } from "../config.ts";
import { firstExistingFont } from "../comic/paths.ts";
import { soundWordOf } from "../comic/shot-plan.ts";
import { ffmpegExe } from "../services.ts";
import { resolveUserPython } from "../proc.ts";
import type { HotTopicSource } from "../comic/hot-auto.ts";
import type { ComicScript } from "../script/logic.ts";

const run = promisify(execFile);

export const HOT_CANVAS = { width: 1080, height: 1920, band: 360, imageHeight: 1560 } as const;
export const INTRO_SEC = 2;
export const OUTRO_SEC = 1.5;
export const SFX_VOLUME = 0.35;
export const SFX_PACK = "ws-sfx-v1";

export type SfxKind = "chime" | "boom" | "whoosh" | "ding" | "page";

export interface SfxCue {
  kind: SfxKind;
  at: number;
}

export interface WordStyle {
  on?: boolean;
  /** 位置档位；auto=按格序错开四角 */
  position?: 'auto' | 'tl' | 'tr' | 'bl' | 'br' | 'center';
  /** 字号占画布宽度的比例，默认 0.19 */
  scaleRatio?: number;
  color?: string;
  outline?: string;
  outlineWidth?: number;
  /** 倾斜角度（度），正数顺时针 */
  rotate?: number;
  /** 停留秒数上限，默认 1.2 */
  holdSeconds?: number;
  enter?: 'fade' | 'pop' | 'none';
}

export interface VideoTitleCard {
  enabled: boolean;
  text: string;
  seconds: number;
  fontSize: number;
  color: string;
  background: string;
  horizontal: "left" | "center" | "right";
  vertical: "top" | "center" | "bottom";
}

export interface AnimateFinishConfig {
  intro?: VideoTitleCard;
  outro?: VideoTitleCard;
  words?: WordStyle;
  sfx?: boolean;
}

export interface HotComposeInput {
  mainVideo: string;
  outVideo: string;
  script: ComicScript;
  panelDurations: number[];
  transition?: number;
  bgmFileName?: string;
  workDir?: string;
  log?: (line: string) => void;
  /** 拟声字样式（2026-11-24） */
  words?: WordStyle;
  /** 音效开关，默认开 */
  sfx?: boolean;
}

export function normalizeAnimateFinish(value: AnimateFinishConfig | undefined): AnimateFinishConfig | undefined {
  if (!value || typeof value !== "object") return undefined;
  const number = (n: unknown, fallback: number, min: number, max: number) =>
    typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  const color = (s: unknown, fallback: string) =>
    typeof s === "string" && /^#[0-9a-f]{6}$/i.test(s) ? s : fallback;
  const card = (raw: VideoTitleCard | undefined, seconds: number): VideoTitleCard | undefined => {
    if (!raw || typeof raw !== "object") return undefined;
    return {
      enabled: raw.enabled === true,
      text: typeof raw.text === "string" ? raw.text.slice(0, 500) : "",
      seconds: number(raw.seconds, seconds, 0.3, 15),
      fontSize: Math.round(number(raw.fontSize, 56, 12, 240)),
      color: color(raw.color, "#202020"),
      background: color(raw.background, "#ffffff"),
      horizontal: raw.horizontal === "left" || raw.horizontal === "right" ? raw.horizontal : "center",
      vertical: raw.vertical === "top" || raw.vertical === "bottom" ? raw.vertical : "center",
    };
  };
  const words = value.words;
  return {
    intro: card(value.intro, INTRO_SEC),
    outro: card(value.outro, OUTRO_SEC),
    sfx: value.sfx === true,
    words: words && typeof words === "object" ? {
      on: words.on === true,
      position: (["tl", "tr", "bl", "br", "center"] as const).find(position => position === words.position) ?? "auto",
      scaleRatio: number(words.scaleRatio, 0.19, 0.03, 0.4),
      color: color(words.color, "#ffffff"),
      outline: color(words.outline, "#111111"),
      outlineWidth: number(words.outlineWidth, 0.09, 0, 0.3),
      rotate: number(words.rotate, 0, -45, 45),
      holdSeconds: number(words.holdSeconds, 1.2, 0.2, 4),
      enter: words.enter === "none" || words.enter === "pop" ? words.enter : "fade",
    } : undefined,
  };
}

const CAST_COLOR: Record<string, string> = {
  hanami_saki: "#d94f4f",
  fujita_kotone: "#6eb5e8",
  hanami_ume: "#e8b84a",
};

export function globalSfxDir(): string {
  return path.join(localAiRoot(), "media", "sfx");
}

export function sfxFile(kind: SfxKind): string {
  return path.join(globalSfxDir(), `${kind}.wav`);
}

/** 主片时间轴上各格起点（秒，不含片头）。 */
export function panelStarts(durations: number[], transition = 0): number[] {
  const starts: number[] = [];
  let t = 0;
  for (let i = 0; i < durations.length; i++) {
    starts.push(t);
    t += durations[i] - (i < durations.length - 1 ? transition : 0);
  }
  return starts;
}

/** 金句：第 4 页最后一格最后一句 zh。 */
export function extractGoldenQuote(script: ComicScript): string {
  const lastPage = script.pages[script.pages.length - 1];
  if (!lastPage) return script.title;
  const lastPanel = lastPage.panels[lastPage.panels.length - 1];
  if (!lastPanel?.dialogue?.length) return script.title;
  const lastLine = lastPanel.dialogue[lastPanel.dialogue.length - 1];
  return (lastLine.zh || lastLine.text || script.title).trim();
}

/** 角色代表色（cast 第一个 key，否则默认咲季红）。 */
export function resolveCastAccent(script: ComicScript): string {
  const src = script as ComicScript & { cast?: string[] };
  const keys = Array.isArray(src.cast)
    ? src.cast
    : script.characterTags.flatMap((tag) => {
        if (tag === "saki_and_kotone") return ["hanami_saki"];
        if (tag === "saki_and_ume") return ["hanami_saki"];
        if (tag === "ume_and_kotone") return ["hanami_ume"];
        return [tag];
      });
  for (const key of keys) {
    if (CAST_COLOR[key]) return CAST_COLOR[key];
  }
  return CAST_COLOR.hanami_saki;
}

/** 规划音效触发点（相对最终成片时间轴）。 */
const ACTION_WORDS = /slap|slam|throw|run|jump|raise|shout|grab|拍|扔|跑|跳|举|抓|喊|摔/i;
const SHOCK_WORDS = /shock|surprise|freeze|stare|!|！|惊|愣|瞪|呆/;

/**
 * 音效落点。
 *
 * 2026-11-22 P1：以前是固定下标（第 3/5/7 格给 whoosh），跟画面无关。
 * 现在按语义：每翻一页给 page、动作格给 whoosh、冲击格给 boom、全片最后一格给 ding。
 * 给了 `scenes` 才按语义，否则退回旧的固定下标（兼容老调用）。
 */
export function buildSfxCues(
  panelDurations: number[],
  transition = 0,
  scenes?: string[],
  timing?: { intro: number; outro: boolean; pageStarts: boolean[] },
): SfxCue[] {
  const cues: SfxCue[] = [];
  const intro = timing?.intro ?? INTRO_SEC;
  const starts = panelStarts(panelDurations, transition);
  const mainDuration = starts.length
    ? starts[starts.length - 1] + panelDurations[panelDurations.length - 1]
    : 0;

  if (intro > 0) cues.push({ kind: "chime", at: 0 });
  if (timing?.outro !== false) cues.push({ kind: "chime", at: intro + mainDuration });

  if (!scenes || scenes.length !== starts.length) {
    for (const idx of [2, 4, 6]) {
      if (starts[idx] !== undefined) cues.push({ kind: "whoosh", at: intro + starts[idx] });
    }
    if (starts[4] !== undefined) cues.push({ kind: "boom", at: intro + starts[4] });
    if (starts[7] !== undefined) cues.push({ kind: "ding", at: intro + starts[7] });
    cues.sort((a, b) => a.at - b.at);
    return cues;
  }

  scenes.forEach((scene, idx) => {
    const at = starts[idx];
    if (at === undefined) return;
    const abs = intro + at;
    // 每页第一格翻页声（每页 2 格）
    if (idx > 0 && (timing ? timing.pageStarts[idx] : idx % 2 === 0)) cues.push({ kind: "page", at: abs });
    if (ACTION_WORDS.test(scene)) cues.push({ kind: "whoosh", at: abs + 0.06 });
    if (SHOCK_WORDS.test(scene)) cues.push({ kind: "boom", at: abs + 0.04 });
  });
  if (starts.length) cues.push({ kind: "ding", at: intro + starts[starts.length - 1] });

  cues.sort((a, b) => a.at - b.at);
  return cues;
}

function escDrawtext(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\\'")
    .replace(/%/g, "\\%");
}

function fontArg(): string {
  const fonts = firstExistingFont();
  const file = fonts[0];
  if (!file || !fs.existsSync(file)) return "";
  const p = file.replace(/\\/g, "/").replace(/:/g, "\\:");
  return `:fontfile='${p}'`;
}

export interface MediaProbe {
  fps: number;
  width: number;
  height: number;
  sampleRate: number;
  channels: number;
  /** 有没有音频流（2026-11-23：配音失败降级出的无声片就是没有） */
  hasAudio?: boolean;
  /** 时长（秒），拼静音兜底要用 */
  duration?: number;
}

/**
 * 探测主片的帧率/尺寸/音频格式（2026-11-19）。
 *
 * 「图片闪来闪去」的真因：片头/片尾卡用 lavfi 默认 **25fps + 44100 立体声** 渲染，
 * 主片却是 **24fps**、音频采样率也不一定一致，再用 `-c copy` 直接拼，
 * 时间基与 SPS 对不上 → 交界处闪，AAC 还会报
 * 「Number of scalefactor bands in group exceeds limit」。
 * 所以卡片必须按主片参数渲染，拼接改成滤镜重编码。
 */
export async function probeMedia(file: string): Promise<MediaProbe> {
  const probe = path.join(path.dirname(ffmpegExe()), "ffprobe.exe");
  const { stdout } = await run(
    probe,
    ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", file],
    { timeout: 30_000, windowsHide: true },
  );
  const data = JSON.parse(String(stdout || "{}")) as {
    streams?: {
      codec_type?: string;
      avg_frame_rate?: string;
      r_frame_rate?: string;
      width?: number;
      height?: number;
      sample_rate?: string;
      channels?: number;
    }[];
    format?: { duration?: string };
  };
  const v = (data.streams ?? []).find((s) => s.codec_type === "video");
  const a = (data.streams ?? []).find((s) => s.codec_type === "audio");
  const parseRate = (text?: string): number => {
    const [num, den] = String(text ?? "24/1").split("/").map((part) => Number(part));
    const value = den ? num / den : num;
    return Number.isFinite(value) && value > 1 ? Math.round(value * 1000) / 1000 : 24;
  };
  const format = data.format as { duration?: string } | undefined;
  return {
    fps: parseRate(v?.avg_frame_rate ?? v?.r_frame_rate),
    width: Number(v?.width ?? HOT_CANVAS.width),
    height: Number(v?.height ?? HOT_CANVAS.height),
    sampleRate: Number(a?.sample_rate ?? 44100),
    channels: Number(a?.channels ?? 2),
    hasAudio: Boolean(a),
    duration: Number(format?.duration ?? 0) || undefined,
  };
}

async function renderColorCard(
  out: string,
  duration: number,
  filters: string,
  log: (line: string) => void,
  probe?: MediaProbe,
  card?: { background: string; cwd: string },
): Promise<void> {
  const { width, height } = card && probe ? probe : HOT_CANVAS;
  const fps = probe?.fps ?? 24;
  const sampleRate = probe?.sampleRate ?? 44100;
  const layout = (probe?.channels ?? 2) >= 2 ? "stereo" : "mono";
  await run(
    ffmpegExe(),
    [
      "-y",
      "-v",
      "error",
      "-f",
      "lavfi",
      "-i",
      `color=c=${card?.background ?? "white"}:s=${width}x${height}:r=${fps}:d=${duration}`,
      "-f",
      "lavfi",
      "-i",
      `anullsrc=r=${sampleRate}:cl=${layout}:d=${duration}`,
      "-vf",
      filters,
      "-r",
      String(fps),
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-ar",
      String(sampleRate),
      "-ac",
      String(probe?.channels ?? 2),
      "-b:a",
      "128k",
      "-shortest",
      out,
    ],
    { timeout: 120_000, windowsHide: true, cwd: card?.cwd },
  );
  log(`卡片 ${path.basename(out)} ${duration}s`);
}

async function renderIntroCard(
  out: string,
  quote: string,
  title: string,
  accent: string,
  log: (line: string) => void,
  probe?: MediaProbe,
): Promise<void> {
  const { width, height } = HOT_CANVAS;
  const font = fontArg();
  const q = escDrawtext(quote.slice(0, 28));
  const t = escDrawtext(title.slice(0, 16));
  const hex = accent.replace("#", "");
  const lineY = Math.round(height * 0.62);
  const filters = [
    `drawtext=text='${q}'${font}:fontsize=56:fontcolor=black:x=(w-text_w)/2:y=h*0.38`,
    `drawtext=text='${t}'${font}:fontsize=32:fontcolor=0x666666:x=(w-text_w)/2:y=h*0.52`,
    `drawbox=x=(w-480)/2:y=${lineY}:w=480:h=6:color=0x${hex}:t=fill`,
  ].join(",");
  await renderColorCard(out, INTRO_SEC, filters, log, probe);
}

async function renderOutroCard(
  out: string,
  source: HotTopicSource | undefined,
  bgmFileName: string | undefined,
  log: (line: string) => void,
  probe?: MediaProbe,
): Promise<void> {
  const font = fontArg();
  const hotLine = source ? `${source.title} · ${source.source}` : "热点来源（自动）";
  const bgmLine = bgmFileName ?? "（无 BGM）";
  const lines = [
    escDrawtext(hotLine.slice(0, 36)),
    escDrawtext(`BGM: ${bgmLine.slice(0, 40)}`),
    escDrawtext(`音效: ${SFX_PACK}`),
    escDrawtext("明日继续 · 見てね"),
  ];
  const filters = lines
    .map((text, i) => {
      const y = i < 3 ? 0.36 + i * 0.1 : 0.72;
      const size = i < 3 ? 28 : 36;
      const color = i < 3 ? "0x333333" : "black";
      return `drawtext=text='${text}'${font}:fontsize=${size}:fontcolor=${color}:x=(w-text_w)/2:y=h*${y}`;
    })
    .join(",");
  await renderColorCard(out, OUTRO_SEC, filters, log, probe);
}

async function concatVideos(parts: string[], out: string, probe: MediaProbe, canvas = { width: HOT_CANVAS.width as number, height: HOT_CANVAS.height as number }): Promise<void> {
  // 2026-11-19：原来用 `-c copy` 拼，片头/片尾是 25fps、主片是 24fps，时间基不一致 →
  // 播放器在交界处闪、AAC 解码报错。这里改成滤镜拼接 + 统一重编码。
  const args: string[] = ["-y", "-v", "error"];
  for (const part of parts) args.push("-i", part);
  /*
   * 2026-11-23：配音降级时主片是**没有音轨**的，`[1:a]` 直接让整条拼接失败
   * （成片保住但少了片头片尾）。没有音轨的输入补一条等长静音，拼接永远成立。
   */
  const audioLabels: string[] = [];
  let nextInput = parts.length;
  for (const [i, part] of parts.entries()) {
    const info = await probeMedia(part);
    if (info.hasAudio !== false) {
      audioLabels.push(`[${i}:a]`);
      continue;
    }
    const seconds = Math.max(0.2, info.duration ?? probe.duration ?? 1);
    args.push("-f", "lavfi", "-i", `anullsrc=r=${probe.sampleRate}:cl=stereo:d=${seconds}`);
    audioLabels.push(`[${nextInput}:a]`);
    nextInput += 1;
  }
  const vLabels = parts.map((_, i) => `[v${i}]`).join("");
  const aLabels = audioLabels.join("");
  const filters = [
    ...parts.map((_, i) => `[${i}:v]scale=${canvas.width}:${canvas.height}:force_original_aspect_ratio=decrease,pad=${canvas.width}:${canvas.height}:(ow-iw)/2:(oh-ih)/2:color=white,setsar=1,fps=${probe.fps},format=yuv420p[v${i}]`),
    `${vLabels}concat=n=${parts.length}:v=1:a=0[vout]`,
    `${aLabels}concat=n=${parts.length}:v=0:a=1,aresample=${probe.sampleRate}[aout]`,
  ];
  await run(
    ffmpegExe(),
    [
      ...args,
      "-filter_complex",
      filters.join(";"),
      "-map",
      "[vout]",
      "-map",
      "[aout]",
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "20",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-ar",
      String(probe.sampleRate),
      "-ac",
      String(probe.channels),
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      out,
    ],
    { timeout: 600_000, windowsHide: true },
  );
}

async function hasAudioStream(file: string): Promise<boolean> {
  try {
    const { stdout } = await run(
      path.join(path.dirname(ffmpegExe()), "ffprobe.exe"),
      ["-v", "error", "-select_streams", "a", "-show_entries", "stream=index", "-of", "csv=p=0", file],
      { timeout: 30_000, windowsHide: true },
    );
    return Boolean(String(stdout).trim());
  } catch {
    return false;
  }
}

async function mixSfx(
  video: string,
  out: string,
  cues: SfxCue[],
  log: (line: string) => void,
): Promise<void> {
  const usable = cues.filter((c) => fs.existsSync(sfxFile(c.kind)));
  if (!usable.length) {
    fs.copyFileSync(video, out);
    return;
  }

  const inputs = ["-i", video];
  const filters: string[] = [];
  const withAudio = await hasAudioStream(video);
  if (!withAudio) {
    /*
     * 2026-11-24：以前 anullsrc 没给时长 —— 它是无限流，amix 用 duration=first 时
     * 永远等不到结尾，ffmpeg 一直跑直到超时被杀（成片只剩半截、moov 都没写完）。
     * 这里按主片时长补一条等长静音。
     */
    const seconds = Math.max(1, Number((await probeMedia(video)).duration ?? 0) || 1);
    inputs.push("-f", "lavfi", "-t", seconds.toFixed(2), "-i", "anullsrc=r=44100:cl=stereo");
    filters.push(`[1:a]asetpts=PTS-STARTPTS[base]`);
  }
  const baseLabel = withAudio ? "[0:a]" : "[base]";
  const labels: string[] = [baseLabel];

  for (let i = 0; i < usable.length; i++) {
    const cue = usable[i];
    inputs.push("-i", sfxFile(cue.kind));
    const streamIdx = withAudio ? i + 1 : i + 2;
    const delayMs = Math.round(cue.at * 1000);
    const label = `s${i}`;
    // 音效素材是单声道；混进 2ch 主片时先统一成 stereo，否则整条音轨被 downmix 成单声道
    filters.push(
      `[${streamIdx}:a]aformat=channel_layouts=stereo,adelay=${delayMs}|${delayMs},volume=${SFX_VOLUME}[${label}]`,
    );
    labels.push(`[${label}]`);
  }

  const amix = `${labels.join("")}amix=inputs=${labels.length}:duration=first:dropout_transition=0,aformat=channel_layouts=stereo,aresample=44100[aout]`;
  filters.push(amix);

  await run(
    ffmpegExe(),
    [
      "-y",
      "-v",
      "error",
      ...inputs,
      "-filter_complex",
      filters.join(";"),
      "-map",
      "0:v",
      "-map",
      "[aout]",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      out,
    ],
    { timeout: 300_000, windowsHide: true },
  );
  log(`音效混入 ${usable.length} 条`);
}

/**
 * 片头 + 主片 + 片尾，再叠音效。
 */
export async function finishAnimateVideo(input: {
  mainVideo: string;
  outVideo: string;
  workDir: string;
  title: string;
  config: AnimateFinishConfig;
  durations: number[];
  scenes: string[];
  pageStarts: boolean[];
  transition: number;
  log: (line: string) => void;
}): Promise<number> {
  const { config, workDir, log } = input;
  fs.mkdirSync(workDir, { recursive: true });
  const probe = await probeMedia(input.mainVideo);
  const parts = [input.mainVideo];
  const render = async (key: "intro" | "outro", card: VideoTitleCard) => {
    const textFile = `${key}.txt`;
    fs.writeFileSync(path.join(workDir, textFile), card.text.trim() || (key === "intro" ? input.title : "完"), "utf8");
    const x = { left: "w*0.06", center: "(w-text_w)/2", right: "w-text_w-w*0.06" }[card.horizontal];
    const y = { top: "h*0.10", center: "(h-text_h)/2", bottom: "h-text_h-h*0.10" }[card.vertical];
    const out = path.resolve(workDir, `${key}.mp4`);
    const filter = `drawtext=textfile=${textFile}:expansion=none${fontArg()}:fontsize=${card.fontSize}:fontcolor=0x${card.color.slice(1)}:x=${x}:y=${y}`;
    await renderColorCard(out, card.seconds, filter, log, probe, { background: `0x${card.background.slice(1)}`, cwd: workDir });
    return out;
  };
  if (config.intro?.enabled) parts.unshift(await render("intro", config.intro));
  if (config.outro?.enabled) parts.push(await render("outro", config.outro));
  let body = input.mainVideo;
  if (parts.length > 1) {
    body = path.join(workDir, "body.mp4");
    await concatVideos(parts, body, probe, probe);
  }
  const intro = config.intro?.enabled ? config.intro.seconds : 0;
  const outro = config.outro?.enabled ? config.outro.seconds : 0;
  if (config.words?.on) {
    body = await overlaySoundWords(body, workDir, input.scenes, input.durations, input.transition, probe, log, config.words, intro) ?? body;
  }
  const cues = config.sfx ? buildSfxCues(input.durations, input.transition, input.scenes, {
    intro, outro: outro > 0, pageStarts: input.pageStarts,
  }) : [];
  await mixSfx(body, input.outVideo, cues, log);
  return intro + outro;
}

export async function composeHotVideo(input: HotComposeInput): Promise<string> {
  const log = input.log ?? (() => undefined);
  const workDir = input.workDir ?? path.join(path.dirname(input.outVideo), "hot-compose");
  fs.mkdirSync(workDir, { recursive: true });

  if (!fs.existsSync(input.mainVideo)) throw new Error(`主片不存在：${input.mainVideo}`);

  const quote = extractGoldenQuote(input.script);
  const accent = resolveCastAccent(input.script);
  const probe = await probeMedia(input.mainVideo);
  log(`主片参数 ${probe.fps}fps · ${probe.sampleRate}Hz · ${probe.channels}ch`);
  const introPath = path.join(workDir, "intro.mp4");
  const outroPath = path.join(workDir, "outro.mp4");
  const bodyPath = path.join(workDir, "body.mp4");
  await renderIntroCard(introPath, quote, input.script.title, accent, log, probe);
  const src =
    input.script.source && typeof input.script.source === "object" && "kind" in input.script.source
      ? (input.script.source as HotTopicSource)
      : undefined;
  await renderOutroCard(outroPath, src, input.bgmFileName, log, probe);

  await concatVideos([introPath, input.mainVideo, outroPath], bodyPath, probe);
  const transition = input.transition ?? 0;

  /*
   * P2（2026-11-22）：画面内拟声字。
   * 只给真正有声响的格贴（拍桌/扔牌/跑），位置按格序错开，避免每格都贴在同一处。
   */
  const worded = await overlaySoundWords(
    bodyPath,
    workDir,
    input.script.pages.flatMap((page) => page.panels.map((panel) => panel.scene ?? '')),
    input.panelDurations,
    transition,
    probe,
    log,
    input.words ?? {},
  );
  const bodyForMix = worded ?? bodyPath;

  const scenes = input.script.pages.flatMap((page) => page.panels.map((panel) => panel.scene ?? ''));
  const cues = input.sfx === false ? [] : buildSfxCues(input.panelDurations, transition, scenes);
  if (input.sfx === false) log('音效已关闭');
  await mixSfx(bodyForMix, input.outVideo, cues, log);

  log(`成片 → ${input.outVideo}`);
  return input.outVideo;
}
/**
 * 把拟声字画到画面上（漫画感的来源之一）。
 * 用 drawtext 而不是 PIL：成片已经是 1080x1920，直接按比例写字更省事。
 * 失败不阻塞成片（返回 null，调用方用原视频）。
 */
async function overlaySoundWords(
  video: string,
  workDir: string,
  scenes: string[],
  panelDurations: number[],
  transition: number,
  probe: MediaProbe,
  log: (line: string) => void,
  style: WordStyle = {},
  introSeconds = INTRO_SEC,
): Promise<string | null> {
  if (style.on === false) {
    log('[words] 拟声字已关闭');
    return null;
  }
  const starts = panelStarts(panelDurations, transition);
  const entries: { text: string; at: number; end: number; slot: number }[] = [];
  scenes.forEach((scene, idx) => {
    const word = soundWordOf(scene);
    const at = starts[idx];
    if (!word || at === undefined) return;
    const duration = panelDurations[idx] ?? 3;
    const hold = Math.min(style.holdSeconds ?? 1.2, Math.max(0.4, duration * 0.6));
    entries.push({ text: word, at: introSeconds + at + 0.1, end: introSeconds + at + 0.1 + hold, slot: idx });
  });
  if (!entries.length) return null;

  const script = path.join(workstationRoot(), 'tools', 'word-card', 'make_word.py');
  if (!fs.existsSync(script)) {
    log('[words] 找不到拟声字渲染脚本，跳过');
    return null;
  }
  const python = await resolveUserPython();
  const size = Math.round(probe.width * (style.scaleRatio ?? 0.19));
  const rotate = Math.min(45, Math.max(-45, Number(style.rotate ?? 0)));

  const images: string[] = [];
  for (const entry of entries) {
    const outPng = path.join(workDir, `word-${entry.slot}.png`);
    try {
      await run(
        python,
        [
          script,
          '--text', entry.text,
          '--out', outPng,
          '--size', String(size),
          '--color', style.color ?? '#ffffff',
          '--outline', style.outline ?? '#111111',
          '--outline-width', String(style.outlineWidth ?? 0.09),
          '--font', firstExistingFont()[0] ?? '',
        ],
        { timeout: 60_000, windowsHide: true },
      );
    } catch (err) {
      log(`[words] 渲染「${entry.text}」失败，跳过拟声字：${err instanceof Error ? err.message : String(err)}`);
      return null;
    }
    if (!fs.existsSync(outPng)) return null;
    images.push(outPng);
  }

  const corners = ['tl', 'tr', 'bl', 'br'] as const;
  const place = (slot: number): { x: string; y: string } => {
    const position = style.position ?? 'auto';
    const key = position === 'auto' ? corners[slot % corners.length] : position;
    switch (key) {
      case 'tl':
        return { x: 'W*0.05', y: 'H*0.05' };
      case 'tr':
        return { x: 'W-w-W*0.05', y: 'H*0.05' };
      case 'bl':
        return { x: 'W*0.05', y: 'H-h-H*0.05' };
      case 'br':
        return { x: 'W-w-W*0.05', y: 'H-h-H*0.05' };
      default:
        return { x: '(W-w)/2', y: '(H-h)/2' };
    }
  };

  const args: string[] = ['-y', '-v', 'error', '-i', video];
  for (const [index, image] of images.entries()) {
    const hold = Math.max(0.3, entries[index].end - entries[index].at);
    args.push('-loop', '1', '-t', hold.toFixed(2), '-i', image);
  }

  const filters: string[] = [];
  let last = '0:v';
  entries.forEach((entry, index) => {
    const inputIndex = index + 1;
    const { x, y } = place(entry.slot);
    const fade = style.enter === 'none' ? 0 : style.enter === 'pop' ? 0.1 : 0.18;
    const rotateFilter =
      rotate === 0 ? '' : `rotate=${((rotate * Math.PI) / 180).toFixed(4)}:ow=rotw(iw):oh=roth(ih):c=none,`;
    filters.push(
      `[${inputIndex}:v]setpts=PTS+${entry.at.toFixed(2)}/TB,${rotateFilter}format=rgba` +
        (fade > 0 ? `,fade=t=in:st=${entry.at.toFixed(2)}:d=${fade.toFixed(2)}:alpha=1` : '') +
        `[w${index}]`,
    );
    const outLabel = index === entries.length - 1 ? 'vout' : `wv${index}`;
    filters.push(`[${last}][w${index}]overlay=x=${x}:y=${y}:eof_action=pass:shortest=0[${outLabel}]`);
    last = outLabel;
  });

  const out = path.join(workDir, 'body-words.mp4');
  try {
    await run(
      ffmpegExe(),
      [
        ...args,
        '-filter_complex',
        filters.join(';'),
        '-map',
        '[vout]',
        '-c:v',
        'libx264',
        '-crf',
        '18',
        '-pix_fmt',
        'yuv420p',
        '-c:a',
        'copy',
        '-movflags',
        '+faststart',
        out,
      ],
      { timeout: 900_000, windowsHide: true },
    );
    log(
      `拟声字 ${entries.length} 处（位置 ${style.position ?? 'auto'}，字号 ${(style.scaleRatio ?? 0.19).toFixed(2)}×宽，旋转 ${rotate}°）`,
    );
    return out;
  } catch (err) {
    log(`WARN: 拟声字叠加失败，跳过：${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
}
