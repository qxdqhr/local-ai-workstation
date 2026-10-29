/**
 * 有声动画的音轨：复用 dub/lines 的 wav，或走有声漫画同一套 GPT-SoVITS 合成。
 *
 * 对齐：每格音频对齐到该格视频时长；多格再用 acrossfade 与视频 xfade 同节奏叠。
 */

import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { linesDir, loadDub, loadSpeakers, projectView, rememberWav, resolvedRef } from "../dub/disk.ts";
import { releaseDubApi, resetLoadedWeights, synthesizeLine } from "../dub/engine.ts";
import { bindingKey, wavFileName } from "../dub/script.ts";
import type { DubRow } from "../dub/types.ts";
import { ffmpegExe } from "../services.ts";
import type { AnimateAudioConfig, AnimateAudioOverflow } from "./animate.ts";

/** 一格内一条台词在「该格时间轴」上的起止（对齐/截断之后）。 */
export interface PanelLineCue {
  panelId: string;
  index: number;
  text: string;
  speakerName: string;
  zh?: string;
  /** 相对该格起点的秒 */
  start: number;
  end: number;
}

export interface PanelAudioPlan {
  panelId: string;
  /** 对齐后的 wav（长度 ≈ videoSeconds） */
  wav: string;
  speechSeconds: number;
  videoSeconds: number;
  lineCount: number;
  hasSpeech: boolean;
  trimmed: boolean;
  extended: boolean;
  sped: boolean;
  notes: string[];
  /** 该格内各句起止（已按 overflow 变换） */
  lines: PanelLineCue[];
}

function ffprobeBin(): string {
  const probe = path.join(path.dirname(ffmpegExe()), "ffprobe.exe");
  return fs.existsSync(probe) ? probe : "ffprobe";
}

export async function probeDuration(file: string): Promise<number> {
  const out = await new Promise<string>((resolve, reject) => {
    const child = spawn(
      ffprobeBin(),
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
      else reject(new Error(`ffprobe 失败：${err || code}`));
    });
  });
  const seconds = Number(out);
  if (!Number.isFinite(seconds) || seconds < 0) throw new Error(`读不到时长：${file}`);
  return seconds;
}

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegExe(), args, { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let err = "";
    child.stderr?.on("data", (chunk: Buffer) => {
      err += chunk.toString("utf8");
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg 退出 ${code}\n${err.slice(-1500)}`));
    });
  });
}

function quoteConcat(file: string): string {
  return `file '${file.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`;
}

async function sampleRateOf(file: string): Promise<number> {
  const out = await new Promise<string>((resolve, reject) => {
    const child = spawn(
      ffprobeBin(),
      ["-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate", "-of", "default=nw=1:nk=1", file],
      { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] },
    );
    let text = "";
    child.stdout?.on("data", (chunk: Buffer) => {
      text += chunk.toString("utf8");
    });
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(text.trim()) : resolve("32000")));
  });
  const n = Number(out);
  return Number.isFinite(n) && n > 0 ? n : 32000;
}

async function makeSilence(out: string, seconds: number, rate = 32000): Promise<void> {
  const dur = Math.max(0.05, seconds);
  await runFfmpeg([
    "-y",
    "-f",
    "lavfi",
    "-i",
    `anullsrc=r=${rate}:cl=mono`,
    "-t",
    dur.toFixed(3),
    "-c:a",
    "pcm_s16le",
    out,
  ]);
}

/** 统一成同一采样率再拼接，避免 dub wav 与静音轨不一致。 */
async function concatWavs(inputs: string[], out: string, rate = 32000): Promise<void> {
  if (inputs.length === 1) {
    await runFfmpeg(["-y", "-i", inputs[0], "-ar", String(rate), "-ac", "1", "-c:a", "pcm_s16le", out]);
    return;
  }
  const normalized: string[] = [];
  for (const [i, file] of inputs.entries()) {
    const norm = `${out}.n${i}.wav`;
    await runFfmpeg(["-y", "-i", file, "-ar", String(rate), "-ac", "1", "-c:a", "pcm_s16le", norm]);
    normalized.push(norm);
  }
  const list = `${out}.txt`;
  fs.writeFileSync(list, `${normalized.map(quoteConcat).join("\n")}\n`, "utf8");
  await runFfmpeg(["-y", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", out]);
}

async function padOrTrimAudio(
  source: string,
  out: string,
  targetSec: number,
  overflow: AnimateAudioOverflow,
  rate = 32000,
): Promise<{ speech: number; trimmed: boolean; sped: boolean; effectiveTarget: number }> {
  const speech = await probeDuration(source);
  let trimmed = false;
  let sped = false;
  let work = source;
  let audioLen = speech;
  let effectiveTarget = targetSec;

  if (speech > targetSec + 0.02) {
    if (overflow === "extend") {
      effectiveTarget = speech;
    } else if (overflow === "speed") {
      const ratio = Math.min(1.15, speech / Math.max(0.05, targetSec));
      if (ratio > 1.001) {
        const spedFile = `${out}.sped.wav`;
        await runFfmpeg(["-y", "-i", source, "-filter:a", `atempo=${ratio.toFixed(4)}`, "-c:a", "pcm_s16le", spedFile]);
        work = spedFile;
        audioLen = await probeDuration(spedFile);
        sped = true;
      }
      if (audioLen > targetSec + 0.02) {
        const cut = `${out}.cut.wav`;
        await runFfmpeg(["-y", "-i", work, "-t", targetSec.toFixed(3), "-c:a", "pcm_s16le", cut]);
        work = cut;
        audioLen = targetSec;
        trimmed = true;
      }
    } else {
      const cut = `${out}.cut.wav`;
      await runFfmpeg(["-y", "-i", source, "-t", targetSec.toFixed(3), "-c:a", "pcm_s16le", cut]);
      work = cut;
      audioLen = targetSec;
      trimmed = true;
    }
  }

  if (audioLen + 0.02 < effectiveTarget) {
    const silence = `${out}.sil.wav`;
    await makeSilence(silence, effectiveTarget - audioLen, rate);
    await concatWavs([work, silence], out, rate);
  } else {
    fs.copyFileSync(work, out);
  }
  return { speech, trimmed, sped, effectiveTarget };
}

async function extendVideo(clip: string, out: string, extraSec: number): Promise<void> {
  if (extraSec <= 0.02) {
    fs.copyFileSync(clip, out);
    return;
  }
  // tpad 克隆末帧；随后仍是 H.264，后面 xfade 会再编一次
  await runFfmpeg([
    "-y",
    "-i",
    clip,
    "-vf",
    `tpad=stop_mode=clone:stop_duration=${extraSec.toFixed(3)}`,
    "-c:v",
    "libx264",
    "-crf",
    "18",
    "-pix_fmt",
    "yuv420p",
    "-an",
    out,
  ]);
}

function lineWavPath(project: string, panel: string, index: number): string {
  return path.join(linesDir(project), wavFileName(panel, index));
}

/** 复用模式：只要磁盘上有 wav 就用（不强制 cache 命中）。 */
function existingLineWav(project: string, panel: string, index: number): string | null {
  const file = lineWavPath(project, panel, index);
  return fs.existsSync(file) ? file : null;
}

async function ensureDubLine(
  project: string,
  row: DubRow,
  log: (msg: string) => void,
): Promise<string | null> {
  const existing = existingLineWav(project, row.panel, row.index);
  if (existing) return existing;
  if (row.status !== "ready") {
    log(`${row.panel} 第 ${row.index + 1} 句：${row.reason || row.status}，跳过合成`);
    return null;
  }
  try {
    const textLang = loadDub(project).textLang === "ja" ? "ja" : "zh";
    const dest = lineWavPath(project, row.panel, row.index);
    const speaker = loadSpeakers()[row.speaker];
    const ref = speaker ? resolvedRef(speaker, row.tone) : null;
    if (row.tone && !ref) {
      log(`${row.panel} 第 ${row.index + 1} 句：语气「${row.tone}」没有参考音，跳过`);
      return null;
    }
    log(`合成 ${row.panel} 第 ${row.index + 1} 句（${row.speakerName}）`);
    await synthesizeLine(row.speaker, row.text, dest, textLang, ref);
    rememberWav(project, row, textLang);
    return dest;
  } catch (err) {
    log(`${row.panel} 第 ${row.index + 1} 句 TTS 失败：${err instanceof Error ? err.message : err}`);
    return null;
  }
}

/**
 * 为选中的格准备对齐后的音频，并在 overflow=extend 时加长对应视频。
 * 失败单格记日志并落静音，不抛整批。
 */
export async function preparePanelAudios(options: {
  project: string;
  panelIds: string[];
  videoSeconds: number[];
  videoClips: string[];
  audio: AnimateAudioConfig;
  workDir: string;
  log: (msg: string) => void;
}): Promise<{ plans: PanelAudioPlan[]; videos: string[]; durations: number[] }> {
  const { project, panelIds, audio, workDir, log } = options;
  fs.mkdirSync(workDir, { recursive: true });

  if (audio.mode === "none") {
    return {
      plans: panelIds.map((id, i) => ({
        panelId: id,
        wav: "",
        speechSeconds: 0,
        videoSeconds: options.videoSeconds[i],
        lineCount: 0,
        hasSpeech: false,
        trimmed: false,
        extended: false,
        sped: false,
        notes: ["无声模式"],
        lines: [],
      })),
      videos: options.videoClips,
      durations: options.videoSeconds,
    };
  }

  let view;
  try {
    view = projectView(project);
  } catch (err) {
    log(`读配音视图失败：${err instanceof Error ? err.message : err}，全部静音`);
    view = null;
  }

  const needTts = audio.mode === "tts";
  const plans: PanelAudioPlan[] = [];
  const videos = [...options.videoClips];
  const durations = [...options.videoSeconds];

  try {
    for (const [i, panelId] of panelIds.entries()) {
      const notes: string[] = [];
      let videoSec = options.videoSeconds[i];
      const rows = (view?.rows ?? []).filter((row) => row.panel === panelId && !row.silent);
      const wavParts: string[] = [];
      /** 拼接前的原始句时间轴（未做 overflow） */
      const rawLines: PanelLineCue[] = [];
      let cursor = 0;

      if (!rows.length) {
        notes.push("无对白，补静音");
      }

      for (const [lineNo, row] of rows.entries()) {
        const overrideSpeaker = audio.voiceOverrides?.[panelId] || audio.voiceOverrides?.[bindingKey(panelId, row.index)];
        let effective = row;
        if (overrideSpeaker && overrideSpeaker !== row.speaker) {
          const speakers = loadSpeakers();
          if (speakers[overrideSpeaker]) {
            effective = {
              ...row,
              speaker: overrideSpeaker,
              speakerName: speakers[overrideSpeaker].name,
              status: "ready",
              reason: "",
            };
          } else {
            notes.push(`第 ${row.index + 1} 句：voiceOverride ${overrideSpeaker} 不在角色库`);
          }
        }

        let wav: string | null = existingLineWav(project, effective.panel, effective.index);
        if (!wav && needTts) {
          wav = await ensureDubLine(project, effective, (msg) => {
            notes.push(msg);
            log(msg);
          });
        } else if (!wav) {
          const reason =
            effective.status === "unbound"
              ? "未绑定说话人"
              : effective.status === "ready"
                ? "还没有 wav（先在有声页试听/导出，或改用「现场生成」）"
                : effective.reason || effective.status;
          notes.push(`第 ${effective.index + 1} 句缺音频：${reason}`);
          log(`${panelId} 第 ${effective.index + 1} 句缺音频：${reason}`);
        }

        if (wav) {
          if (lineNo > 0 && audio.gapSeconds > 0) {
            const gap = path.join(workDir, `${panelId}_gap_${lineNo}.wav`);
            await makeSilence(gap, audio.gapSeconds);
            wavParts.push(gap);
            cursor += audio.gapSeconds;
          }
          const dur = await probeDuration(wav);
          rawLines.push({
            panelId,
            index: effective.index,
            text: effective.text,
            speakerName: effective.speakerName,
            zh: effective.zh,
            start: cursor,
            end: cursor + dur,
          });
          cursor += dur;
          wavParts.push(wav);
        }
      }

      const speechRaw = path.join(workDir, `${panelId}_speech.wav`);
      const aligned = path.join(workDir, `${panelId}_aligned.wav`);
      let speechSeconds = 0;
      let trimmed = false;
      let sped = false;
      let extended = false;
      let hasSpeech = wavParts.length > 0;
      let lines: PanelLineCue[] = [];
      const rate = hasSpeech
        ? await sampleRateOf(wavParts.find((p) => !p.includes("_gap_")) ?? wavParts[0])
        : 32000;

      if (!hasSpeech) {
        await makeSilence(aligned, videoSec, rate);
        notes.push(notes.length ? notes[notes.length - 1] : "整格静音");
      } else {
        await concatWavs(wavParts, speechRaw, rate);
        const alignedInfo = await padOrTrimAudio(speechRaw, aligned, videoSec, audio.overflow, rate);
        speechSeconds = alignedInfo.speech;
        trimmed = alignedInfo.trimmed;
        sped = alignedInfo.sped;
        if (alignedInfo.effectiveTarget > videoSec + 0.02) {
          const stretched = path.join(workDir, `${panelId}_ext.mp4`);
          await extendVideo(options.videoClips[i], stretched, alignedInfo.effectiveTarget - videoSec);
          videos[i] = stretched;
          videoSec = alignedInfo.effectiveTarget;
          durations[i] = videoSec;
          extended = true;
          notes.push(`视频延长到 ${videoSec.toFixed(2)}s 以容纳音频`);
        }
        if (trimmed) notes.push("音频已截断");
        if (sped) notes.push("音频已轻微加速");
        lines = transformLineCues(rawLines, speechSeconds, videoSec, audio.overflow, sped);
      }

      plans.push({
        panelId,
        wav: aligned,
        speechSeconds,
        videoSeconds: videoSec,
        lineCount: rows.length,
        hasSpeech,
        trimmed,
        extended,
        sped,
        notes,
        lines,
      });
      log(
        `${panelId} 音轨：对白 ${speechSeconds.toFixed(2)}s → 对齐 ${videoSec.toFixed(2)}s` +
          (notes.length ? `（${notes.join("；")}）` : ""),
      );
    }
  } finally {
    if (needTts) {
      try {
        await releaseDubApi();
      } catch (err) {
        log(`释放配音 API：${err instanceof Error ? err.message : err}`);
      }
      resetLoadedWeights();
    }
  }

  return { plans, videos, durations };
}

/** 把各格对齐音频按与视频相同的 transition 叠成一条，再 -c:v copy 合进成片。 */
export async function muxAnimateAudio(options: {
  silentVideo: string;
  plans: PanelAudioPlan[];
  transition: number;
  outPath: string;
  workDir: string;
}): Promise<void> {
  const { silentVideo, plans, transition, outPath, workDir } = options;
  if (!plans.length || plans.every((p) => !p.wav)) {
    fs.copyFileSync(silentVideo, outPath);
    return;
  }

  const mixed = path.join(workDir, "mixed_audio.wav");
  if (plans.length === 1) {
    fs.copyFileSync(plans[0].wav, mixed);
  } else if (transition <= 0) {
    await concatWavs(
      plans.map((p) => p.wav),
      mixed,
    );
  } else {
    const inputs = plans.flatMap((p) => ["-i", p.wav]);
    const filters: string[] = [];
    let last = "0";
    for (let i = 1; i < plans.length; i++) {
      const outLabel = i === plans.length - 1 ? "a" : `xa${i}`;
      const left = i === 1 ? "[0]" : `[${last}]`;
      filters.push(`${left}[${i}]acrossfade=d=${transition}:c1=tri:c2=tri[${outLabel}]`);
      last = outLabel;
    }
    await runFfmpeg(["-y", ...inputs, "-filter_complex", filters.join(";"), "-map", "[a]", mixed]);
  }

  await runFfmpeg([
    "-y",
    "-i",
    silentVideo,
    "-i",
    mixed,
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-shortest",
    "-movflags",
    "+faststart",
    outPath,
  ]);
}

function probeDurationSync(file: string): number {
  const res = spawnSync(
    ffprobeBin(),
    ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", file],
    { encoding: "utf8", windowsHide: true, timeout: 15_000 },
  );
  const n = Number((res.stdout || "").trim());
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * 按 overflow 把原始句时间轴映射到最终格时长。
 * speed：整段压缩到 target；trim：超出 target 的部分丢掉；extend：不改时间。
 */
function transformLineCues(
  raw: PanelLineCue[],
  speechSec: number,
  targetSec: number,
  overflow: AnimateAudioOverflow,
  sped: boolean,
): PanelLineCue[] {
  if (!raw.length) return [];
  let scale = 1;
  if (sped && speechSec > 0.01) {
    // atempo 后实际时长 ≈ min(speech/ratio, target)；用 speech→min(speech,target) 近似
    const after = Math.min(speechSec, targetSec);
    scale = after / speechSec;
  }
  const out: PanelLineCue[] = [];
  for (const line of raw) {
    let start = line.start * scale;
    let end = line.end * scale;
    if (overflow === "trim" || sped) {
      if (start >= targetSec - 0.02) continue;
      end = Math.min(end, targetSec);
    }
    if (end - start < 0.05) continue;
    out.push({ ...line, start, end });
  }
  return out;
}

/** 成片时间轴：panel i 起点 = Σd[0..i) − i·transition。转场重叠时段只保留后一句。 */
export function absoluteSubtitleCues(
  plans: PanelAudioPlan[],
  durations: number[],
  transition: number,
): Array<PanelLineCue & { absStart: number; absEnd: number }> {
  const out: Array<PanelLineCue & { absStart: number; absEnd: number }> = [];
  let t = 0;
  for (let i = 0; i < plans.length; i++) {
    const panelStart = t;
    const panelEnd = panelStart + durations[i];
    for (const line of plans[i].lines) {
      const absStart = panelStart + line.start;
      const absEnd = Math.min(panelStart + line.end, panelEnd);
      if (absEnd - absStart < 0.05) continue;
      out.push({ ...line, absStart, absEnd });
    }
    t = panelEnd - (i < plans.length - 1 ? transition : 0);
  }
  // 同一时刻只叠一条：后句优先，前句截到后句起点
  for (let i = 0; i < out.length - 1; i++) {
    if (out[i].absEnd > out[i + 1].absStart) {
      out[i].absEnd = out[i + 1].absStart;
    }
  }
  return out.filter((cue) => cue.absEnd - cue.absStart >= 0.05);
}

/** 给 UI / HTTP：每格配音概况（不合成）。 */
export function panelAudioSummary(project: string, panelId: string, videoSeconds: number) {
  try {
    const view = projectView(project);
    const rows = view.rows.filter((row) => row.panel === panelId && !row.silent);
    if (!rows.length) {
      return {
        lineCount: 0,
        hasWav: false,
        durationSec: 0,
        status: "silent" as const,
        detail: "无对白",
        mayTrim: false,
      };
    }
    let hasAll = true;
    let hasAny = false;
    let durationSec = 0;
    const missing: string[] = [];
    for (const row of rows) {
      const file = existingLineWav(project, row.panel, row.index);
      if (file) {
        hasAny = true;
        durationSec += probeDurationSync(file);
      } else {
        hasAll = false;
        missing.push(`第${row.index + 1}句`);
      }
    }
    const status = hasAll ? "ready" : hasAny ? "partial" : "missing";
    const mayTrim = durationSec > videoSeconds + 0.05;
    return {
      lineCount: rows.length,
      hasWav: hasAny,
      durationSec: Math.round(durationSec * 100) / 100,
      status,
      detail: hasAll
        ? mayTrim
          ? `${durationSec.toFixed(2)}s（长于镜头，将截断/加速/延画）`
          : `${durationSec.toFixed(2)}s`
        : `缺 ${missing.join("、")}`,
      mayTrim,
    };
  } catch {
    return {
      lineCount: 0,
      hasWav: false,
      durationSec: 0,
      status: "unknown" as const,
      detail: "读不到配音",
      mayTrim: false,
    };
  }
}
