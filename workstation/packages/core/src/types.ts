/**
 * 服务的**唯一来源**（AUDIT-002）。
 *
 * 以前 id 联合类型、标签、端口分别写在 types.ts / services.ts / settings.ts / UI 标签表里，
 * 加一个服务要改四处，端口还可能各写一个数。现在只改这里，其它地方全部推导：
 * - `ServiceId` 由数组推导
 * - `SERVICES`（services.ts）由数组映射
 * - 设置页的默认端口/开关（settings.ts）由数组映射
 *
 * `lifecycle` 说明进程怎么活（AUDIT-003）：
 * - `child`：跟着工作站进程走，正常 spawn 即可（ComfyUI / GPT-SoVITS 这类）
 * - `detached`：必须脱离父进程，否则「Ready 之后立刻退出」（词格工具就是这种）
 */
export interface ServiceDefault {
  id: string;
  label: string;
  port: number;
  /** 有没有 Web UI；null 表示纯后台进程 */
  url: string | null;
  /** 是否需要独占显存（决定要不要申请 GPU 租约、要不要被显卡占用拦住） */
  gpu: boolean;
  lifecycle: "child" | "detached";
}

export const SERVICE_DEFAULTS = [
  { id: "comfyui", label: "ComfyUI", port: 8188, url: "http://127.0.0.1:8188", gpu: true, lifecycle: "child" },
  { id: "indextts", label: "IndexTTS 页面", port: 7860, url: "http://127.0.0.1:7860", gpu: true, lifecycle: "child" },
  { id: "indextts-worker", label: "IndexTTS 念稿", port: 7861, url: null, gpu: true, lifecycle: "child" },
  { id: "rvc", label: "RVC", port: 7865, url: "http://127.0.0.1:7865", gpu: true, lifecycle: "child" },
  { id: "uvr", label: "UVR5", port: 9873, url: "http://127.0.0.1:9873", gpu: true, lifecycle: "child" },
  { id: "gptsovits", label: "GPT-SoVITS", port: 9874, url: "http://127.0.0.1:9874", gpu: true, lifecycle: "child" },
  { id: "lyricgrid", label: "词格工具", port: 3100, url: "http://127.0.0.1:3100", gpu: false, lifecycle: "detached" },
] as const satisfies readonly ServiceDefault[];

export type ServiceId = (typeof SERVICE_DEFAULTS)[number]["id"];

export const SERVICE_IDS: readonly ServiceId[] = SERVICE_DEFAULTS.map((item) => item.id);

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
