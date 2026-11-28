/**
 * 静帧 + ffmpeg 拼成 1080×1920。
 * 句与句之间 0.35 秒静音，画面停在刚念完的那一句。一格念完就切。
 * 没有对白的格停 2 秒。失败时不替换上一份 mp4。
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { firstExistingFont } from "../comic/paths.ts";
import { COMIC_PATHS } from "../comic/paths.ts";
import { resolvePython } from "../comic/python.ts";
import { ffmpegExe } from "../services.ts";
import { layoutOf, linesDir, loadDub, videoPath } from "./disk.ts";
import { mixBgm, normalizeBgm } from "../comic/bgm.ts";
import { GAP_SECONDS, SILENT_SECONDS, wavFileName } from "./script.ts";
import type { DubMode, DubProjectView, DubRow } from "./types.ts";

interface FrameSpec {
  file: string;
  image: string;
  caption: string;
  subtitle: string;
  active: number;
  bubbles: DubRow["bubbles"];
}

interface Segment {
  frame: string;
  duration: number;
  audio: string | null;
}

function run(command: string, args: string[], cwd?: string): Promise<void> {
  return new Promise((resolve, reject) => {
    /*
     * 2026-11-26：comic.py 会 print 「⚠ 气泡放不下」这类带 emoji 的提示，
     * 默认 GBK stdout 直接 UnicodeEncodeError 把整次渲染打断（成片出不来）。
     * 这里强制 UTF-8 输出。
     */
    const env = { ...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8", PYTHONUNBUFFERED: "1" };
    const child = spawn(command, args, { cwd, env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    child.stderr?.on("data", (chunk: Buffer) => {
      err += chunk.toString("utf8");
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${path.basename(command)} 退出码 ${code ?? "未知"}\n${err.slice(-2000)}`));
    });
  });
}

function ffprobe(): string {
  const probe = path.join(path.dirname(ffmpegExe()), "ffprobe.exe");
  return fs.existsSync(probe) ? probe : "ffprobe";
}

async function durationOf(file: string): Promise<number> {
  const out = await new Promise<string>((resolve, reject) => {
    const child = spawn(
      ffprobe(),
      ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", file],
      { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] },
    );
    let text = "";
    let err = "";
    child.stdout?.on("data", (chunk: Buffer) => {
      text += chunk.toString("utf8");
    });
    child.stderr?.on("data", (chunk: Buffer) => {
      err += chunk.toString("utf8");
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve(text.trim());
      else reject(new Error(`ffprobe 退出码 ${code ?? "未知"}：${err}`));
    });
  });
  const seconds = Number(out);
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error(`读不到音频时长：${file}`);
  return seconds;
}

function replaceFile(tmp: string, dest: string) {
  const bak = `${dest}.bak`;
  if (fs.existsSync(bak)) fs.unlinkSync(bak);
  if (fs.existsSync(dest)) fs.renameSync(dest, bak);
  try {
    fs.renameSync(tmp, dest);
    if (fs.existsSync(bak)) fs.unlinkSync(bak);
  } catch (err) {
    if (!fs.existsSync(dest) && fs.existsSync(bak)) fs.renameSync(bak, dest);
    throw err;
  }
}

function quoteConcat(file: string): string {
  return `file '${file.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`;
}

export async function renderVideo(project: string, view: DubProjectView, mode: DubMode): Promise<string> {
  const { layout, dir } = layoutOf(project, view.run);
  const work = path.join(dir, "dub", "work", mode);
  const frameDir = path.join(work, "frames");
  fs.rmSync(work, { recursive: true, force: true });
  fs.mkdirSync(frameDir, { recursive: true });

  const frames: FrameSpec[] = [];
  const segments: Segment[] = [];
  const seen = new Map<string, string>();
  const japaneseBubbles = mode === "bubble" && loadDub(project, view.run).textLang === "ja";

  /**
   * 成品页模式（2026-11-26）：气泡坐标是按「格子」记的（0~1），
   * 贴到整页图上要换算成整页比例，否则气泡会挤在左上角。
   */
  const toPageBubbles = (row: DubRow) => {
    const cell = row.cell;
    if (!cell) return row.bubbles;
    return row.bubbles.map((bubble) => ({
      ...bubble,
      at: [cell.x + (bubble.at?.[0] ?? 0.06) * cell.w, cell.y + (bubble.at?.[1] ?? 0.06) * cell.h] as [number, number],
      size: [(bubble.size?.[0] ?? 0.56) * cell.w, (bubble.size?.[1] ?? 0.24) * cell.h] as [number, number],
      ...(bubble.tail
        ? { tail: [cell.x + bubble.tail[0] * cell.w, cell.y + bubble.tail[1] * cell.h] as [number, number] }
        : {}),
      ...(bubble.tail_from
        ? { tail_from: [cell.x + bubble.tail_from[0] * cell.w, cell.y + bubble.tail_from[1] * cell.h] as [number, number] }
        : {}),
      ...(bubble.tail_width ? { tail_width: bubble.tail_width * cell.w } : {}),
    }));
  };

  const pushFrame = (row: DubRow, active: number, subtitle: string) => {
    const key = JSON.stringify({
      image: row.imageRel,
      caption: row.caption,
      active: mode === "bubble" ? active : -1,
      subtitle,
      bubbles: mode === "bubble" ? row.bubbles : [],
      cell: row.cell ?? null,
    });
    const existing = seen.get(key);
    if (existing) return existing;
    const file = `f${String(frames.length).padStart(4, "0")}.png`;
    frames.push({
      file,
      image: path.join(dir, row.imageRel),
      /*
       * 成品页模式下页图里已经有页标题（拼页时画的），再叠一次会出现「② 不承认」两行。
       * 只有退回单格图时才由这里补标题。
       */
      caption: row.cell ? "" : row.caption,
      subtitle,
      active: mode === "bubble" ? active : -1,
      bubbles: mode === "bubble" ? toPageBubbles(row) : [],
    });
    seen.set(key, file);
    return file;
  };

  let cursor = 0;
  while (cursor < view.rows.length) {
    const row = view.rows[cursor];
    const slice: DubRow[] = [];
    for (let i = cursor; i < view.rows.length; i++) {
      const item = view.rows[i];
      if (item.page !== row.page || item.panel !== row.panel) break;
      if (slice.length && item.silent !== slice[0].silent) break;
      slice.push(item);
    }
    if (slice[0].silent) {
      const file = pushFrame(slice[0], -1, "");
      segments.push({ frame: file, duration: SILENT_SECONDS, audio: null });
    } else {
      for (let i = 0; i < slice.length; i++) {
        const line = slice[i];
        const subtitle = japaneseBubbles ? (line.zh ?? "").trim() : mode === "subtitle" ? `${line.speakerName}：${line.text}` : "";
        const file = pushFrame(line, line.index, subtitle);
        const wav = path.join(linesDir(project, view.run), wavFileName(line.panel, line.index));
        if (line.lead && line.lead > 0) segments.push({ frame: file, duration: line.lead, audio: null });
        segments.push({ frame: file, duration: await durationOf(wav), audio: wav });
        if (i < slice.length - 1) segments.push({ frame: file, duration: GAP_SECONDS, audio: null });
      }
    }
    cursor += slice.length;
  }

  const plan = {
    outDir: frameDir,
    fonts: firstExistingFont(),
    background: layout.background ?? [252, 250, 246],
    panelSize: layout.panel_size,
    lineGap: layout.line_gap ?? 8,
    fontSizes: layout.font_sizes ?? {},
    captionSize: layout.caption_size ?? 30,
    mode,
    frames,
  };
  const planFile = path.join(work, "plan.json");
  fs.writeFileSync(planFile, JSON.stringify(plan), "utf8");
  await run(resolvePython(), [COMIC_PATHS.renderer, "frames", planFile]);

  const sample = segments.find((segment) => segment.audio);
  const rate = sample ? await sampleRate(sample.audio as string) : 32000;
  const silence = async (seconds: number, name: string) => {
    const file = path.join(work, name);
    await run(ffmpegExe(), [
      "-y",
      "-f",
      "lavfi",
      "-i",
      `anullsrc=r=${rate}:cl=mono`,
      "-t",
      String(seconds),
      "-c:a",
      "pcm_s16le",
      file,
    ]);
    return file;
  };

  const audioList: string[] = [];
  const videoList: string[] = [];
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    const clip = path.join(work, `v${i}.mp4`);
    await run(ffmpegExe(), [
      "-y",
      "-loop",
      "1",
      "-t",
      segment.duration.toFixed(3),
      "-i",
      path.join(frameDir, segment.frame),
      "-r",
      "30",
      "-vf",
      "format=yuv420p",
      "-c:v",
      "libx264",
      "-pix_fmt",
      "yuv420p",
      clip,
    ]);
    videoList.push(quoteConcat(clip));
    if (segment.audio) {
      const wav = path.join(work, `a${i}.wav`);
      await run(ffmpegExe(), ["-y", "-i", segment.audio, "-ar", String(rate), "-ac", "1", "-c:a", "pcm_s16le", wav]);
      audioList.push(quoteConcat(wav));
    } else {
      const wav = await silence(segment.duration, `sil${i}.wav`);
      audioList.push(quoteConcat(wav));
    }
  }

  const videoListFile = path.join(work, "video.txt");
  const audioListFile = path.join(work, "audio.txt");
  fs.writeFileSync(videoListFile, `${videoList.join("\n")}\n`, "utf8");
  fs.writeFileSync(audioListFile, `${audioList.join("\n")}\n`, "utf8");

  const silentVideo = path.join(work, "picture.mp4");
  const mixedAudio = path.join(work, "voice.wav");
  await run(ffmpegExe(), ["-y", "-f", "concat", "-safe", "0", "-i", videoListFile, "-c", "copy", silentVideo]);
  await run(ffmpegExe(), ["-y", "-f", "concat", "-safe", "0", "-i", audioListFile, "-c:a", "pcm_s16le", mixedAudio]);

  const tmp = path.join(work, "out.mp4");
  await run(ffmpegExe(), [
    "-y",
    "-i",
    silentVideo,
    "-i",
    mixedAudio,
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-shortest",
    tmp,
  ]);
  const dest = videoPath(project, mode, view.run);
  fs.mkdirSync(path.dirname(dest), { recursive: true });

  let final = tmp;
  const bgm = normalizeBgm(loadDub(project).bgm);
  if (bgm.mode === "file") {
    const totalSeconds = segments.reduce((sum, segment) => sum + segment.duration, 0);
    const bgmOut = path.join(work, "out-bgm.mp4");
    const res = await mixBgm({
      video: tmp,
      out: bgmOut,
      config: bgm,
      durationSeconds: totalSeconds,
      workDir: work,
      projectDir: dir,
      log: (msg) => console.log(`[dub] ${msg}`),
    });
    if (res.applied) final = bgmOut;
  }
  replaceFile(final, dest);
  return dest;
}

function sampleRate(file: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      ffprobe(),
      ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate", "-of", "default=noprint_wrappers=1:nokey=1", file],
      { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] },
    );
    let text = "";
    child.stdout?.on("data", (chunk: Buffer) => {
      text += chunk.toString("utf8");
    });
    child.on("error", reject);
    child.on("close", (code) => {
      const rate = Number(text.trim());
      if (code === 0 && Number.isFinite(rate) && rate > 0) resolve(rate);
      else reject(new Error(`读不到采样率：${file}`));
    });
  });
}
