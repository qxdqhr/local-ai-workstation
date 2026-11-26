import type { BubbleKind } from "../comic/types.ts";

export type DubMode = "bubble" | "subtitle";

export type LineStatus =
  | "ready"
  | "silent"
  | "unbound"
  | "stale"
  | "missing-speaker"
  | "missing-weights"
  | "missing-image";

export interface Speaker {
  name: string;
  gpt: string;
  sovits: string;
  /** 这个角色自己的参考音。有的话合成时用它，不再用全局那一条。 */
  refAudioPath?: string;
  promptText?: string;
  promptLang?: string;
}

export interface SpeakerFile {
  [id: string]: Speaker;
}

export interface DubBinding {
  panel: string;
  index: number;
  text: string;
  speaker: string;
  /** 参考音情绪目录名。空着就用这个角色登记的那条默认参考音。 */
  tone?: string;
}

export interface DubFile {
  /** 台词语言。缺省是中文。日文版写 ja，合成时交给 GPT-SoVITS。 */
  textLang?: "zh" | "ja";
  lines: DubBinding[];
  /** 背景音乐（可选，老文件没有这一段） */
  bgm?: import("../comic/bgm.ts").BgmConfig;
}

export interface WeightChoice {
  file: string;
  version: string;
  label: string;
}

export interface CueBubble {
  kind: BubbleKind;
  text: string;
  at?: [number, number];
  size?: [number, number];
  tail?: [number, number];
  zh?: string;
}

/** 成片时间轴上的一次出现。同一格可以在不同页各出现一次。 */
export interface Cue {
  page: number;
  panel: string;
  /** 没有对白的格。index 为 -1。 */
  silent: boolean;
  index: number;
  kind: BubbleKind;
  text: string;
  /** 这一句的中文。日文气泡成片用它做底部字幕。 */
  zh?: string;
  /** 念这句之前先停的秒数。 */
  lead?: number;
  caption: string;
  /**
   * 画面来源：
   * - 成品页模式（2026-11-26）：`pages_video/page_NN.png`，一页一帧
   * - 老的单格模式：`panels/<id>.png`
   */
  imageRel: string;
  /**
   * 这一格在成品页里的位置（0~1 的比例）。有它就说明画面是整页，
   * 气泡坐标要从「格子相对」换算成「整页相对」。
   */
  cell?: { x: number; y: number; w: number; h: number };
  bubbles: CueBubble[];
}

export interface DubRow extends Cue {
  speaker: string;
  speakerName: string;
  /** 这一句选用的语气目录。空着是角色默认参考音。 */
  tone: string;
  status: LineStatus;
  reason: string;
}

export interface InferRef {
  refAudioPath: string;
  promptText: string;
  promptLang: string;
}

export interface DubProjectView {
  run?: string | null;
  name: string;
  title: string;
  rows: DubRow[];
  blockers: string[];
  warnings: string[];
  speakers: { id: string; name: string; version: string; ready: boolean; reason: string; tones: string[] }[];
  weights: { gpt: WeightChoice[]; sovits: WeightChoice[] };
  videos: { bubble: number | null; subtitle: number | null };
  refMissing: string[];
}

export type DubJobKind = "preview" | "export";
export type DubJobStatus = "running" | "succeeded" | "failed" | "cancelled";

export interface DubJob {
  id: string;
  project: string;
  kind: DubJobKind;
  mode?: DubMode;
  status: DubJobStatus;
  createdAt: string;
  updatedAt: string;
  finishedAt?: string;
  error?: string;
  logs: string[];
  /** 试听成功后的相对路径，例如 lines/p02_0.wav */
  audio?: string;
  video?: string;
  /**
   * 失败是因为**显卡被别的服务占着**（不是代码坏了）：
   * 界面据此在用户点击的地方给出「停掉它再来」的按钮，而不是把这句话丢在别处。
   */
  blocker?: { id: string; label: string };
}
