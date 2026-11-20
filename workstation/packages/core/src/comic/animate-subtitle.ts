/**
 * 有声动画字幕：调用 comic.py subtitle（与 frames 同一套 `_fit_block`），
 * 再按成片时间轴 ffmpeg overlay。
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { loadLayout } from "./spec.ts";
import { COMIC_PATHS, firstExistingFont } from "./paths.ts";
import { resolvePython } from "./python.ts";
import { ffmpegExe } from "../services.ts";
import type { AnimateSubtitleConfig } from "./animate.ts";
import {
  absoluteSubtitleCues,
  probeDuration,
  type PanelAudioPlan,
  type PanelLineCue,
} from "./animate-audio.ts";

export interface BurnedSubtitle {
  file: string;
  absStart: number;
  absEnd: number;
  text: string;
}

function run(command: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    child.stderr?.on("data", (chunk: Buffer) => {
      err += chunk.toString("utf8");
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${path.basename(command)} 退出 ${code}\n${err.slice(-1500)}`));
    });
  });
}

const PUNCT_BREAK = /([，。！？、；：,.!?])/;
const ZH_LONG_THRESHOLD = 16;

/** 按标点断行，禁孤字行，最多 maxLines 行。 */
export function formatSubtitleLines(text: string, maxLines = 2): string {
  const raw = text.trim();
  if (!raw) return "";
  if (raw.includes("\n")) return enforceOrphanRule(raw.split("\n").slice(0, maxLines).join("\n"));
  const segments: string[] = [];
  let buf = "";
  for (const ch of raw) {
    buf += ch;
    if (PUNCT_BREAK.test(ch)) {
      segments.push(buf);
      buf = "";
    }
  }
  if (buf) segments.push(buf);
  if (!segments.length) return raw;

  const lines: string[] = [""];
  for (const seg of segments) {
    const candidate = lines[lines.length - 1] + seg;
    if (lines.length < maxLines && candidate.length > Math.ceil(raw.length / maxLines) && lines[lines.length - 1]) {
      lines.push(seg);
    } else {
      lines[lines.length - 1] = candidate;
    }
  }
  return enforceOrphanRule(lines.join("\n"));
}

function enforceOrphanRule(block: string): string {
  const lines = block.split("\n").filter(Boolean);
  if (lines.length < 2) return block;
  const last = lines[lines.length - 1].trim();
  const orphan = last.length === 1 || /^[，。！？、；：,.!?]+$/.test(last);
  if (!orphan) return lines.join("\n");
  const prev = lines[lines.length - 2];
  if (prev.length <= 1) return lines.join("\n");
  const moved = prev.slice(-1);
  lines[lines.length - 2] = prev.slice(0, -1);
  lines[lines.length - 1] = moved + last;
  return lines.join("\n");
}

function displayText(cue: PanelLineCue, showSpeaker: boolean): string {
  const body = (cue.zh || cue.text || "").trim();
  if (!body) return "";
  const composed = showSpeaker && cue.speakerName ? `${cue.speakerName}：${body}` : body;
  return formatSubtitleLines(composed);
}

function probeVideoSize(file: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const probe = path.join(path.dirname(ffmpegExe()), "ffprobe.exe");
    const bin = fs.existsSync(probe) ? probe : "ffprobe";
    const child = spawn(
      bin,
      [
        "-v",
        "error",
        "-select_streams",
        "v:0",
        "-show_entries",
        "stream=width,height",
        "-of",
        "csv=p=0:s=x",
        file,
      ],
      { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] },
    );
    let text = "";
    child.stdout?.on("data", (chunk: Buffer) => {
      text += chunk.toString("utf8");
    });
    child.on("error", reject);
    child.on("close", (code) => {
      const [w, h] = text
        .trim()
        .split("x")
        .map((n) => Number(n));
      if (code === 0 && Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) resolve({ w, h });
      else reject(new Error(`读不到视频尺寸：${file}`));
    });
  });
}

/**
 * 渲染字幕 PNG 并烧进成片。视频 libx264 重编码，音频 `-c:a copy`。
 * 单条失败只记日志并跳过。
 */
export async function burnAnimateSubtitles(options: {
  projectSpecPath: string;
  videoPath: string;
  outPath: string;
  plans: PanelAudioPlan[];
  durations: number[];
  transition: number;
  subtitle: AnimateSubtitleConfig;
  workDir: string;
  log: (msg: string) => void;
}): Promise<{ burned: BurnedSubtitle[]; skipped: number }> {
  const { videoPath, outPath, plans, durations, transition, subtitle, workDir, log, projectSpecPath } = options;
  fs.mkdirSync(workDir, { recursive: true });

  if (subtitle.mode === "none") {
    if (videoPath !== outPath) fs.copyFileSync(videoPath, outPath);
    return { burned: [], skipped: 0 };
  }

  const abs = absoluteSubtitleCues(plans, durations, transition);
  if (!abs.length) {
    log("没有可叠的字幕句");
    if (videoPath !== outPath) fs.copyFileSync(videoPath, outPath);
    return { burned: [], skipped: 0 };
  }

  const { w, h } = await probeVideoSize(videoPath);
  const layout = loadLayout(projectSpecPath);
  const panelW = Number((layout.panel_size ?? [600, 780])[0]) || 600;
  const scale = w / panelW;
  const speech = Number(layout.font_sizes?.speech ?? 30) || 30;
  const lineGap = Math.max(2, Math.round((Number(layout.line_gap ?? 8) || 8) / 2));
  const maxWidth = Math.max(40, Math.round(w * subtitle.maxWidth));
  const bg = layout.background ?? [252, 250, 246];

  const items: { file: string; text: string; absStart: number; absEnd: number }[] = [];
  let skipped = 0;
  for (const [i, cue] of abs.entries()) {
    const text = displayText(cue, subtitle.showSpeaker);
    if (!text) {
      skipped++;
      continue;
    }
    items.push({
      file: `sub_${String(i).padStart(3, "0")}.png`,
      text,
      absStart: cue.absStart,
      absEnd: cue.absEnd,
    });
  }

  let fontSize = Math.max(16, Math.round(speech * scale * subtitle.fontScale));
  const needsSmaller = items.some((item) => item.text.replace(/\n/g, "").length > ZH_LONG_THRESHOLD);
  if (needsSmaller) fontSize = Math.max(16, fontSize - 2);

  if (!items.length) {
    log("字幕文本全空，跳过烧录");
    if (videoPath !== outPath) fs.copyFileSync(videoPath, outPath);
    return { burned: [], skipped };
  }

  const planFile = path.join(workDir, "subtitle-plan.json");
  const plan = {
    outDir: workDir,
    fonts: firstExistingFont(),
    width: w,
    height: h,
    fontSize,
    lineGap,
    maxWidth,
    maxLines: 2,
    smartWrap: true,
    bottomMargin: subtitle.bottomMargin,
    align: "center",
    background: bg,
    items: items.map(({ file, text }) => ({ file, text })),
  };
  fs.writeFileSync(planFile, JSON.stringify(plan), "utf8");

  try {
    await run(resolvePython(), [COMIC_PATHS.renderer, "subtitle", planFile]);
  } catch (err) {
    log(`字幕渲染失败，成片不加字幕：${err instanceof Error ? err.message : err}`);
    if (videoPath !== outPath) fs.copyFileSync(videoPath, outPath);
    return { burned: [], skipped: skipped + items.length };
  }

  const burned: BurnedSubtitle[] = [];
  const overlays: { png: string; start: number; end: number; text: string }[] = [];
  for (const item of items) {
    const png = path.join(workDir, item.file);
    if (!fs.existsSync(png)) {
      log(`字幕图缺失 ${item.file}，跳过`);
      skipped++;
      continue;
    }
    overlays.push({ png, start: item.absStart, end: item.absEnd, text: item.text });
    burned.push({ file: item.file, absStart: item.absStart, absEnd: item.absEnd, text: item.text });
  }

  if (!overlays.length) {
    if (videoPath !== outPath) fs.copyFileSync(videoPath, outPath);
    return { burned: [], skipped };
  }

  // filter: [0:v][1:v]overlay=...:enable='between(t,s,e)'[v1];[v1][2:v]overlay=...
  const inputs = ["-i", videoPath, ...overlays.flatMap((o) => ["-i", o.png])];
  const filters: string[] = [];
  let last = "0:v";
  for (let i = 0; i < overlays.length; i++) {
    const o = overlays[i];
    const outLabel = i === overlays.length - 1 ? "vout" : `v${i + 1}`;
    const enable = `between(t\\,${o.start.toFixed(3)}\\,${o.end.toFixed(3)})`;
    filters.push(`[${last}][${i + 1}:v]overlay=0:0:enable='${enable}'[${outLabel}]`);
    last = outLabel;
  }

  const tmp = path.join(workDir, "with-subs.mp4");
  try {
    await run(ffmpegExe(), [
      "-y",
      ...inputs,
      "-filter_complex",
      filters.join(";"),
      "-map",
      "[vout]",
      "-map",
      "0:a?",
      "-c:v",
      "libx264",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "copy",
      "-shortest",
      "-movflags",
      "+faststart",
      tmp,
    ]);
    fs.copyFileSync(tmp, outPath);
    log(`已烧录 ${overlays.length} 条字幕`);
  } catch (err) {
    log(`字幕合入失败，保留无字幕成片：${err instanceof Error ? err.message : err}`);
    if (videoPath !== outPath) fs.copyFileSync(videoPath, outPath);
    return { burned: [], skipped: skipped + overlays.length };
  }

  return { burned, skipped };
}

/** 从成片抽一帧到 output（验收用）。 */
export async function extractFrame(video: string, atSec: number, outPng: string): Promise<void> {
  await run(ffmpegExe(), [
    "-y",
    "-ss",
    Math.max(0, atSec).toFixed(3),
    "-i",
    video,
    "-frames:v",
    "1",
    "-q:v",
    "2",
    outPng,
  ]);
}

export async function videoDuration(file: string): Promise<number> {
  return probeDuration(file);
}
