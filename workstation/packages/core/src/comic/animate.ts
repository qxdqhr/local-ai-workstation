/**
 * 有声动画（2.5D 运镜）的工程侧参数。
 *
 * 单独落盘为 `animate.json`，与 `comic.json` 并列，避免污染出图规格。
 */

import fs from "node:fs";
import path from "node:path";
import { DEFAULT_INTERP, type AnimateInterpConfig } from "./animate-interp.ts";
import { DEFAULT_BGM, normalizeBgm, type BgmConfig } from "./bgm.ts";
import { SpecError } from "./spec.ts";
import { resolveView } from "./views.ts";
import { normalizeAnimateFinish, type AnimateFinishConfig } from "../schedule/hot-compose.ts";

export type AnimateAudioMode = "reuse" | "tts" | "none";
export type AnimateAudioOverflow = "trim" | "extend" | "speed";

export type AnimateMotion =
  | "push"
  | "left"
  | "right"
  | "tilt-up"
  | "tilt-down"
  | "breathe"
  | "still";
export type AnimateEase = "smooth" | "linear" | "out" | "in";

export const MOTION_MODES: AnimateMotion[] = [
  "push",
  "left",
  "right",
  "tilt-up",
  "tilt-down",
  "breathe",
  "still",
];
export const EASE_MODES: AnimateEase[] = ["smooth", "linear", "out", "in"];

export interface AnimatePanelOverride {
  seconds?: number;
  strength?: number;
  zoom?: number;
  motion?: AnimateMotion;
  ease?: AnimateEase;
  dof?: number;
  handheld?: number;
}

export interface AnimateAudioConfig {
  /** reuse=用 dub/lines 已有 wav；tts=缺则走有声漫画合成；none=无声 */
  mode: AnimateAudioMode;
  /** 同一格多句之间的间隔（秒） */
  gapSeconds: number;
  speed?: number;
  /** 音频比视频长时的处理 */
  overflow: AnimateAudioOverflow;
  /**
   * 可选：格 id → 说话人 id。tts 模式下覆盖 / 补缺绑定。
   * 说话人仍走有声漫画角色库（GPT-SoVITS），不另起 IndexTTS。
   */
  voiceOverrides?: Record<string, string>;
}

export type AnimateSubtitleMode = "dub" | "none";

export interface AnimateSubtitleConfig {
  /** dub=叠有声漫画同款字幕；none=不烧字幕 */
  mode: AnimateSubtitleMode;
  showSpeaker: boolean;
  /** 相对 layout.font_sizes.speech 的比例 */
  fontScale: number;
  bottomMargin: number;
  /** 相对画面宽度的最大行宽比例，默认 0.9 */
  maxWidth: number;
}

export interface AnimateCanvasConfig {
  width: number;
  height: number;
  band?: number;
}

export interface AnimateConfig {
  finish?: AnimateFinishConfig;
  seconds: number;
  fps: number;
  strength: number;
  zoom: number;
  transition: number;
  /** 运镜预设：push=默认推镜；left/right 平推；tilt-* 摇；breathe 呼吸；still 几乎不动 */
  motion: AnimateMotion;
  /** 缓动：smooth=smoothstep（默认）；linear / in / out */
  ease: AnimateEase;
  /** 景深 0–1：背景虚化，0=全清晰，默认 0.5≈旧 2.6px */
  dof: number;
  /** 手持微抖 0–1，默认 0 */
  handheld: number;
  panels: Record<string, AnimatePanelOverride>;
  audio: AnimateAudioConfig;
  subtitle: AnimateSubtitleConfig;
  /** 补帧：把成片插值到更高帧率 */
  interp: AnimateInterpConfig;
  /** 背景音乐 */
  bgm: BgmConfig;
  /**
   * 演出层（2026-11-23）：镜头表 / 表情差分 / 页模式 / 翻页。
   * 与一键热点流程共用 core 的 staging，UI 只存开关。
   */
  staging?: AnimateStagingConfig;
  /** 可选画布（热点成片等） */
  canvas?: AnimateCanvasConfig | null;
}

export interface AnimateStagingConfig {
  /** 导演 LLM 出镜头表（关掉只用启发式） */
  director: boolean;
  /** 用表情差分图替代表情格 */
  expressions: boolean;
  /** 页模式：整页同屏 */
  pageMode: boolean;
  /** 页间翻页秒数，0 = 不翻 */
  flipSeconds: number;
}

export const DEFAULT_STAGING: AnimateStagingConfig = {
  director: true,
  expressions: true,
  pageMode: true,
  flipSeconds: 0.35,
};

export const DEFAULT_AUDIO: AnimateAudioConfig = {
  mode: "reuse",
  gapSeconds: 0.15,
  overflow: "trim",
};

export const DEFAULT_SUBTITLE: AnimateSubtitleConfig = {
  mode: "dub",
  showSpeaker: true,
  fontScale: 1,
  bottomMargin: 24,
  maxWidth: 0.9,
};

export const DEFAULT_ANIMATE: AnimateConfig = {
  seconds: 2.6,
  fps: 24,
  strength: 30,
  zoom: 1.055,
  transition: 0.5,
  motion: "push",
  ease: "smooth",
  dof: 0.5,
  handheld: 0,
  panels: {},
  audio: { ...DEFAULT_AUDIO },
  subtitle: { ...DEFAULT_SUBTITLE },
  interp: { ...DEFAULT_INTERP },
  bgm: { ...DEFAULT_BGM },
};

export function animatePath(projectDir: string): string {
  return path.join(projectDir, "animate.json");
}

export function loadAnimateConfig(project: string, run?: string | null): AnimateConfig {
  const view = resolveView(project, run);
  const file = animatePath(view.dir);
  if (!fs.existsSync(file)) {
    return {
      ...DEFAULT_ANIMATE,
      panels: {},
      audio: { ...DEFAULT_AUDIO },
      subtitle: { ...DEFAULT_SUBTITLE },
      interp: { ...DEFAULT_INTERP },
      bgm: { ...DEFAULT_BGM },
      motion: DEFAULT_ANIMATE.motion,
      ease: DEFAULT_ANIMATE.ease,
      dof: DEFAULT_ANIMATE.dof,
      handheld: DEFAULT_ANIMATE.handheld,
    };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(file, "utf8")) as Partial<AnimateConfig>;
    return normalizeAnimateConfig(raw);
  } catch (err) {
    throw new SpecError(`animate.json 不是合法 JSON: ${err instanceof Error ? err.message : err}`);
  }
}

export function saveAnimateConfig(project: string, config: Partial<AnimateConfig>, run?: string | null): AnimateConfig {
  const view = resolveView(project, run);
  const prev = loadAnimateConfig(project, run);
  const merged: Partial<AnimateConfig> = { ...prev };
  if (config.seconds !== undefined) merged.seconds = config.seconds;
  if (config.fps !== undefined) merged.fps = config.fps;
  if (config.strength !== undefined) merged.strength = config.strength;
  if (config.zoom !== undefined) merged.zoom = config.zoom;
  if (config.transition !== undefined) merged.transition = config.transition;
  if (config.motion !== undefined) merged.motion = config.motion;
  if (config.ease !== undefined) merged.ease = config.ease;
  if (config.dof !== undefined) merged.dof = config.dof;
  if (config.handheld !== undefined) merged.handheld = config.handheld;
  if (config.panels !== undefined) merged.panels = config.panels;
  if (config.audio !== undefined) {
    merged.audio = { ...prev.audio, ...config.audio };
  }
  if (config.subtitle !== undefined) {
    merged.subtitle = { ...prev.subtitle, ...config.subtitle };
  }
  if (config.interp !== undefined) {
    merged.interp = { ...prev.interp, ...config.interp };
  }
  if (config.bgm !== undefined) {
    merged.bgm = { ...prev.bgm, ...config.bgm };
  }
  if (config.canvas !== undefined) merged.canvas = config.canvas;
  if (config.staging !== undefined) merged.staging = config.staging;
  if (config.finish !== undefined) merged.finish = config.finish;
  const next = normalizeAnimateConfig(merged);
  fs.writeFileSync(animatePath(view.dir), `${JSON.stringify(next, null, 2)}\n`, "utf8");
  return next;
}

export function normalizeAnimateConfig(raw: Partial<AnimateConfig> | null | undefined): AnimateConfig {
  const panels: Record<string, AnimatePanelOverride> = {};
  const src = raw?.panels && typeof raw.panels === "object" ? raw.panels : {};
  for (const [id, over] of Object.entries(src)) {
    if (!over || typeof over !== "object") continue;
    const item: AnimatePanelOverride = {};
    if (over.seconds != null && Number.isFinite(Number(over.seconds))) item.seconds = Number(over.seconds);
    if (over.strength != null && Number.isFinite(Number(over.strength))) item.strength = Number(over.strength);
    if (over.zoom != null && Number.isFinite(Number(over.zoom))) item.zoom = Number(over.zoom);
    if (over.motion && MOTION_MODES.includes(over.motion as AnimateMotion)) {
      item.motion = over.motion as AnimateMotion;
    }
    if (over.ease && EASE_MODES.includes(over.ease as AnimateEase)) {
      item.ease = over.ease as AnimateEase;
    }
    if (over.dof != null && Number.isFinite(Number(over.dof))) {
      item.dof = clamp01(Number(over.dof));
    }
    if (over.handheld != null && Number.isFinite(Number(over.handheld))) {
      item.handheld = clamp01(Number(over.handheld));
    }
    if (Object.keys(item).length) panels[id] = item;
  }
  let staging: AnimateStagingConfig | undefined;
  const rawStaging = raw?.staging;
  if (rawStaging && typeof rawStaging === "object") {
    staging = {
      director: Boolean((rawStaging as AnimateStagingConfig).director ?? DEFAULT_STAGING.director),
      expressions: Boolean((rawStaging as AnimateStagingConfig).expressions ?? DEFAULT_STAGING.expressions),
      pageMode: Boolean((rawStaging as AnimateStagingConfig).pageMode ?? DEFAULT_STAGING.pageMode),
      flipSeconds: Math.max(0, finiteOr((rawStaging as AnimateStagingConfig).flipSeconds, DEFAULT_STAGING.flipSeconds)),
    };
  }

  let canvas: AnimateCanvasConfig | undefined;
  const rawCanvas = raw?.canvas;
  if (rawCanvas && typeof rawCanvas === "object") {
    const w = Number((rawCanvas as AnimateCanvasConfig).width);
    const h = Number((rawCanvas as AnimateCanvasConfig).height);
    const band = (rawCanvas as AnimateCanvasConfig).band;
    if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
      canvas = { width: Math.round(w), height: Math.round(h), ...(Number.isFinite(band) ? { band: Math.round(Number(band)) } : {}) };
    }
  }
  return {
    seconds: finiteOr(raw?.seconds, DEFAULT_ANIMATE.seconds),
    fps: Math.max(1, Math.round(finiteOr(raw?.fps, DEFAULT_ANIMATE.fps))),
    strength: finiteOr(raw?.strength, DEFAULT_ANIMATE.strength),
    zoom: finiteOr(raw?.zoom, DEFAULT_ANIMATE.zoom),
    transition: Math.max(0, finiteOr(raw?.transition, DEFAULT_ANIMATE.transition)),
    motion: normalizeMotion(raw?.motion),
    ease: normalizeEase(raw?.ease),
    dof: clamp01(finiteOr(raw?.dof, DEFAULT_ANIMATE.dof)),
    handheld: clamp01(finiteOr(raw?.handheld, DEFAULT_ANIMATE.handheld)),
    panels,
    audio: normalizeAudioConfig(raw?.audio),
    subtitle: normalizeSubtitleConfig(raw?.subtitle),
    interp: normalizeInterpConfig(raw?.interp),
    bgm: normalizeBgm(raw?.bgm),
    finish: normalizeAnimateFinish(raw?.finish),
    ...(staging ? { staging } : {}),
    ...(canvas ? { canvas } : {}),
  };
}

export function normalizeMotion(raw: unknown): AnimateMotion {
  return typeof raw === "string" && MOTION_MODES.includes(raw as AnimateMotion)
    ? (raw as AnimateMotion)
    : DEFAULT_ANIMATE.motion;
}

export function normalizeEase(raw: unknown): AnimateEase {
  return typeof raw === "string" && EASE_MODES.includes(raw as AnimateEase)
    ? (raw as AnimateEase)
    : DEFAULT_ANIMATE.ease;
}

export function normalizeInterpConfig(raw: Partial<AnimateInterpConfig> | null | undefined): AnimateInterpConfig {
  const mode =
    raw?.mode === "mci" || raw?.mode === "blend" || raw?.mode === "none" ? raw.mode : DEFAULT_INTERP.mode;
  return {
    mode,
    fps: Math.max(24, Math.min(120, Math.round(finiteOr(raw?.fps, DEFAULT_INTERP.fps)))),
  };
}

export function normalizeSubtitleConfig(raw: Partial<AnimateSubtitleConfig> | null | undefined): AnimateSubtitleConfig {
  const mode = raw?.mode === "none" || raw?.mode === "dub" ? raw.mode : DEFAULT_SUBTITLE.mode;
  return {
    mode,
    showSpeaker: raw?.showSpeaker === undefined ? DEFAULT_SUBTITLE.showSpeaker : Boolean(raw.showSpeaker),
    fontScale: Math.max(0.5, Math.min(2, finiteOr(raw?.fontScale, DEFAULT_SUBTITLE.fontScale))),
    bottomMargin: Math.max(0, finiteOr(raw?.bottomMargin, DEFAULT_SUBTITLE.bottomMargin)),
    maxWidth: Math.max(0.4, Math.min(1, finiteOr(raw?.maxWidth, DEFAULT_SUBTITLE.maxWidth))),
  };
}

export function normalizeAudioConfig(raw: Partial<AnimateAudioConfig> | null | undefined): AnimateAudioConfig {
  const mode = raw?.mode === "tts" || raw?.mode === "none" || raw?.mode === "reuse" ? raw.mode : DEFAULT_AUDIO.mode;
  const overflow =
    raw?.overflow === "extend" || raw?.overflow === "speed" || raw?.overflow === "trim"
      ? raw.overflow
      : DEFAULT_AUDIO.overflow;
  const voiceOverrides: Record<string, string> = {};
  if (raw?.voiceOverrides && typeof raw.voiceOverrides === "object") {
    for (const [key, value] of Object.entries(raw.voiceOverrides)) {
      if (typeof value === "string" && value.trim()) voiceOverrides[key] = value.trim();
    }
  }
  return {
    mode,
    gapSeconds: Math.max(0, finiteOr(raw?.gapSeconds, DEFAULT_AUDIO.gapSeconds)),
    overflow,
    ...(raw?.speed !== undefined ? { speed: Math.min(2, Math.max(0.5, finiteOr(raw.speed, 1))) } : {}),
    ...(Object.keys(voiceOverrides).length ? { voiceOverrides } : {}),
  };
}

function finiteOr(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}
