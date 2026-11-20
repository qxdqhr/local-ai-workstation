export type ServiceId =
  | "comfyui"
  | "indextts"
  | "indextts-worker"
  | "rvc"
  | "uvr"
  | "gptsovits"
  | "lyricgrid";

export type JobType = "image" | "model" | "tts" | "character" | "animate";

export type JobStatus =
  | "cancelling"
  | "unknown"
  | "queued"
  | "running"
  | "awaiting_review"
  | "succeeded"
  | "failed"
  | "cancelled";

export type Lang = "ZH" | "JA";

export interface SliceClip {
  name: string;
  seconds: number;
  f0: number | null;
  bytes: number;
}

export interface SliceManifest {
  passed: SliceClip[];
  rejectedPitch: SliceClip[];
  skippedShort: number;
  skippedSilent: number;
  existingCount: number;
  existingSec: number;
}

export interface Job {
  id: string;
  type: JobType;
  status: JobStatus;
  phase?: "prepare" | "review" | "train";
  title: string;
  createdAt: string;
  updatedAt: string;
  waitReason?: string;
  error?: string;
  input: Record<string, unknown>;
  output?: Record<string, unknown>;
}

export interface ServiceView {
  id: ServiceId;
  label: string;
  port: number;
  url: string | null;
  gpu: boolean;
  enabled: boolean;
  listening: boolean;
  ready: boolean;
  owned: boolean;
  pinned: boolean;
}
