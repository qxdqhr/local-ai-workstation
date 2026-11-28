/**
 * 背景音乐：两个工作流（有声漫画 / 有声动画）共用。
 *
 * 素材目录：`<Local_AI>/media/bgm`，扫描常见音频后缀。
 * 合轨只重编音频（`-c:v copy`），所以不会把视频再压一遍。
 */

import fs from "node:fs";
import path from "node:path";


import { ffmpegExe } from "../services.ts";
import { runCommand } from "../proc.ts";

export type BgmMode = "none" | "file";

export interface BgmConfig {
  mode: BgmMode;
  file: string;
  /** 0–1 */
  volume: number;
  loop: boolean;
  fadeIn: number;
  fadeOut: number;
  /** 有人声时压低音乐 */
  duck: boolean;
}

export const DEFAULT_BGM: BgmConfig = {
  mode: "none",
  file: "",
  volume: 0.25,
  loop: true,
  fadeIn: 1,
  fadeOut: 2,
  duck: true,
};

const AUDIO_EXT = [".mp3", ".wav", ".m4a", ".flac", ".ogg", ".aac"];

/**
 * 背景音乐目录。
 *
 * 只有项目级：`projects/comic/<项目>/media/bgm`。
 * 没有全局共用库——不同片子配不同音乐，混在一起反而容易选错。
 */
export function bgmDirs(projectDir?: string | null): string[] {
  if (!projectDir) return [];
  return [path.join(projectDir, "media", "bgm")];
}

export function bgmDir(projectDir?: string | null): string {
  return bgmDirs(projectDir)[0] ?? "";
}

export interface BgmFile {
  name: string;
  bytes: number;
  /** 固定为 project（已取消全局库） */
  scope: "project";
}

export function listBgmFiles(projectDir?: string | null): BgmFile[] {
  const seen = new Map<string, BgmFile>();
  const dirs = bgmDirs(projectDir);
  for (const [index, dir] of dirs.entries()) {
    if (!fs.existsSync(dir)) continue;
    const scope: BgmFile["scope"] = "project";
    for (const name of fs.readdirSync(dir)) {
      if (!AUDIO_EXT.includes(path.extname(name).toLowerCase())) continue;
      // 同名时项目优先
      if (seen.has(name)) continue;
      seen.set(name, { name, bytes: fs.statSync(path.join(dir, name)).size, scope });
    }
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function finiteOr(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function normalizeBgm(raw: Partial<BgmConfig> | null | undefined): BgmConfig {
  const mode = raw?.mode === "file" ? "file" : "none";
  return {
    mode,
    file: typeof raw?.file === "string" ? raw.file.trim() : "",
    volume: Math.max(0, Math.min(1, finiteOr(raw?.volume, DEFAULT_BGM.volume))),
    loop: raw?.loop === undefined ? DEFAULT_BGM.loop : Boolean(raw.loop),
    fadeIn: Math.max(0, finiteOr(raw?.fadeIn, DEFAULT_BGM.fadeIn)),
    fadeOut: Math.max(0, finiteOr(raw?.fadeOut, DEFAULT_BGM.fadeOut)),
    duck: raw?.duck === undefined ? DEFAULT_BGM.duck : Boolean(raw.duck),
  };
}

/** 解析成绝对路径；项目目录优先，其次全局库；都没有返回 null。 */
export function resolveBgmFile(config: BgmConfig, projectDir?: string | null): string | null {
  if (config.mode !== "file" || !config.file) return null;
  const base = path.basename(config.file);
  for (const dir of bgmDirs(projectDir)) {
    const full = path.join(dir, base);
    if (fs.existsSync(full)) return full;
  }
  return null;
}

/**
 * 已并入 proc.ts 的 runCommand（AUDIT-015）。这个薄包装只保留「把 stderr 当结果」的老语义：
 * ffmpeg 的进度与错误都写在 stderr 上。
 */
async function run(command: string, args: string[]): Promise<string> {
  const { stderr } = await runCommand(command, args);
  return stderr;
}

export interface BgmMixResult {
  ok: boolean;
  applied: boolean;
  message: string;
  fellBack?: boolean;
}

function filterGraph(config: BgmConfig, duration: number, voiceLabel = "0:a"): string {
  const vol = config.volume.toFixed(3);
  const fadeIn = Math.min(config.fadeIn, Math.max(0, duration / 2));
  const fadeOut = Math.min(config.fadeOut, Math.max(0, duration / 2));
  /*
   * 2026-11-22 P1：以前整条音轨是单声道（听感"扁"）。
   * 现在人声居中（dup 成双声道），BGM 用 extrastereo 轻微加宽，输出统一 stereo。
   */
  const parts = [`[1:a]aformat=channel_layouts=stereo,extrastereo=m=1.3,volume=${vol}`];
  if (fadeIn > 0) parts.push(`afade=t=in:st=0:d=${fadeIn.toFixed(2)}`);
  if (fadeOut > 0 && duration > fadeOut) {
    parts.push(`afade=t=out:st=${Math.max(0, duration - fadeOut).toFixed(2)}:d=${fadeOut.toFixed(2)}`);
  }
  const music = `${parts.join(",")}[bgm]`;

  if (!config.duck) {
    return `${music};[${voiceLabel}]aformat=channel_layouts=stereo[voice];[voice][bgm]amix=inputs=2:duration=first:normalize=0,aformat=channel_layouts=stereo[aout]`;
  }
  // 人声当侧链：有人说话时把音乐压下去。参数刻意温和——压太狠音乐会听不见。
  return [
    music,
    `[${voiceLabel}]aformat=channel_layouts=stereo,asplit=2[voice][sc]`,
    `[bgm][sc]sidechaincompress=threshold=0.12:ratio=1.8:attack=35:release=600[ducked]`,
    `[voice][ducked]amix=inputs=2:duration=first:normalize=0,aformat=channel_layouts=stereo[aout]`,
  ].join(";");
}

/** 视频里有没有音频流（ffprobe）；探测失败按「有」处理，保持旧行为。 */
async function videoHasAudio(file: string): Promise<boolean> {
  try {
    const probe = ffmpegExe().replace(/ffmpeg(\.exe)?$/i, "ffprobe$1");
    const target = fs.existsSync(probe) ? probe : "ffprobe";
    const out = await runCommand(target, ["-v", "error", "-select_streams", "a", "-show_entries", "stream=codec_type", "-of", "csv=p=0", file]);
    return String(out ?? "").trim().length > 0;
  } catch {
    return true;
  }
}

/**
 * 给成片混入背景音乐。失败时不抛错，保留原片。
 */
export async function mixBgm(options: {
  video: string;
  out: string;
  config: BgmConfig;
  durationSeconds: number;
  log: (msg: string) => void;
  workDir: string;
  /** 工程目录：优先从这里找曲目（<工程>/media/bgm） */
  projectDir?: string | null;
}): Promise<BgmMixResult> {
  const { video, out, config, durationSeconds, log, workDir, projectDir } = options;
  if (config.mode !== "file") return { ok: true, applied: false, message: "没有背景音乐" };
  const music = resolveBgmFile(config, projectDir);
  if (!music) {
    log(`背景音乐找不到：${config.file}（找过 ${bgmDirs(projectDir).join(" 和 ")}）`);
    return { ok: false, applied: false, message: `找不到背景音乐 ${config.file}` };
  }
  fs.mkdirSync(workDir, { recursive: true });
  const tmp = path.join(workDir, `bgm-${Date.now()}.mp4`);
  const duration = Math.max(0.1, durationSeconds);

  /*
   * 2026-11-23：配音降级会产出**没有音轨**的主片，`[0:a]` 直接让混音失败（成片没 BGM）。
   * 没音轨就补一条等长静音当人声，BGM 照样能混进去。
   */
  const hasAudio = await videoHasAudio(video);
  const voiceLabel = hasAudio ? "0:a" : "2:a";
  const attempt = async (duck: boolean) => {
    const cfg = { ...config, duck };
    const args = ["-y", "-i", video];
    if (config.loop) args.push("-stream_loop", "-1");
    args.push("-i", music);
    if (!hasAudio) args.push("-f", "lavfi", "-i", `anullsrc=r=44100:cl=stereo:d=${duration.toFixed(2)}`);
    args.push("-filter_complex", filterGraph(cfg, duration, voiceLabel), "-map", "0:v:0", "-map", "[aout]");
    args.push("-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", tmp);
    await run(ffmpegExe(), args);
  };

  log(`混入背景音乐：${config.file}（音量 ${config.volume}，循环 ${config.loop ? "开" : "关"}，duck ${config.duck ? "开" : "关"}）`);
  try {
    await attempt(config.duck);
    if (!fs.existsSync(tmp)) throw new Error("产物没生成");
    fs.copyFileSync(tmp, out);
    fs.unlinkSync(tmp);
    return { ok: true, applied: true, message: "已混入背景音乐" };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (config.duck) {
      log(`带 duck 的合轨失败，降级成固定音量：${message}`);
      try {
        await attempt(false);
        if (fs.existsSync(tmp)) {
          fs.copyFileSync(tmp, out);
          fs.unlinkSync(tmp);
          return { ok: true, applied: true, message: "已混入背景音乐（duck 降级）", fellBack: true };
        }
      } catch (second) {
        const msg2 = second instanceof Error ? second.message : String(second);
        log(`背景音乐合轨失败，保留原片：${msg2}`);
        return { ok: false, applied: false, message: msg2 };
      }
    }
    log(`背景音乐合轨失败，保留原片：${message}`);
    try {
      if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
    } catch {
      /* 忽略 */
    }
    return { ok: false, applied: false, message };
  }
}

/**
 * 按主题自动挑一首 BGM 并放进项目（2026-11-23）。
 *
 * 一键热点流程一直有这个能力，UI 只能手选文件。现在 UI 也是点一下就挑：
 * 主题词取自漫画/动画标题，挑完复制进 `<项目>/media/bgm`，界面的曲目列表立刻能看到。
 */
export async function autoPickBgmForProject(project: string): Promise<{ file: string; staged: boolean; themeHint: string } | null> {
  const { pickGlobalBgm, stageBgmForProject } = await import("../schedule/hot-bgm.ts");
  const projectDir = path.join(path.resolve(process.env.LOCAL_AI_HOME ?? path.resolve(process.cwd(), "..")), "projects", "comic", project);
  if (!fs.existsSync(projectDir)) return null;
  let themeHint = project;
  try {
    const spec = JSON.parse(fs.readFileSync(path.join(projectDir, "comic.json"), "utf8")) as { title?: string };
    if (spec.title) themeHint = spec.title;
  } catch {
    /* 读不到标题就用项目名当主题词 */
  }
  const file = pickGlobalBgm(themeHint);
  if (!file) return null;
  const staged = stageBgmForProject(projectDir, file);
  return { file, staged, themeHint };
}
