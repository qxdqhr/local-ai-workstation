/** Live2D 项目与预设的纯数据类型。不要在这里读盘。 */

export type PresetId = "chibi" | "half";

export interface PresetLayer {
  id: string;
  /** PSD2Live 认的图层名，例如 "front hair" */
  name: string;
  label: string;
  denoise: number;
  positive: string;
  /** 这一层额外的负向。用来压住「把整个人再画一遍」。 */
  negative?: string;
  /**
   * 为 false 时不把用户的整段角色提示词贴上来。
   * 嘴、眼白这类小件一带上头发和衣服，模型就会把全身再画出来。
   */
  character?: boolean;
}

export interface Live2dPreset {
  id: string;
  label: string;
  available: boolean;
  note?: string;
  style?: string;
  negative?: string;
  referenceExtra?: string;
  partFrame?: string;
  layers: PresetLayer[];
}

export interface Live2dProject {
  name: string;
  title: string;
  preset: string;
  prompt: string;
  negative: string;
  seed: number;
  confirmed: boolean;
  /** 相对预设的 denoise 覆盖。没写的层用预设默认值。 */
  denoise: Record<string, number>;
  updatedAt: string;
  export: ExportInfo | null;
}

export interface ExportInfo {
  at: string;
  files: string[];
  preview: string | null;
  /** 没有可播放的待机文件时，告诉人去哪看。 */
  note: string;
}

export interface LayerView {
  id: string;
  name: string;
  label: string;
  denoise: number;
  ready: boolean;
  /** 抠完的透明件。 */
  url: string | null;
  /** ComfyUI 落盘、尚未抠图的原图。 */
  rawUrl: string | null;
  prompt: string;
  negative: string;
}

export interface ProjectSummary {
  name: string;
  title: string;
  preset: string;
  ready: number;
  total: number;
  exported: boolean;
  updatedAt: string;
  canvas: { width: number; height: number };
  /** 已有图层的地址，从底到顶，列表卡片用来叠一张缩略图。 */
  thumbs: string[];
}

export interface ProjectView {
  project: Live2dProject;
  preset: { id: string; label: string; note?: string };
  canvas: { width: number; height: number };
  referenceUrl: string | null;
  layers: LayerView[];
  exportBlocker: string | null;
  jobId: string | null;
}
