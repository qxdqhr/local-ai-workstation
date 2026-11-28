import type { ComicSpec, ComicCharacter, ValidationReport } from '@ws/core/comic';
import type { CompiledState, PanelState } from './comic-panels';
import type { PageState } from './comic-pages';
import type { RunSummary } from './comic-runs';
export interface PackageOption {
  characters: string[];
  styles: string[];
  /** 风格 tag -> 风格串原文。界面用它做保存前的实时预览 */
  styleStrings: Record<string, string>;
  characterStrings?: Record<string, string>;
  projectCharacters?: { revision: number; characters: ComicCharacter[] } | null;
  negatives: string[];
  canvas: { width: number; height: number };
  sampling: { steps: number; cfg: number; sampler_name: string; scheduler: string };
  persona: { positive: string; negative: string; source: string };
  lora: {
    available: { name: string; label?: string; kind?: string; trigger?: string; note?: string }[];
    active: { name: string; strength_model: number; strength_clip: number }[];
  };
}

export interface JobEvent {
  at: string;
  phase: string;
  panelId?: string;
  index?: number;
  total?: number;
  message?: string;
  seconds?: number;
  error?: string;
}

export interface Job {
  id: string;
  project: string;
  /** 这一次作业实际作用的那一份 spec（基准目录，或某一组自己的目录）。
   *  用来判断作业属不属于当前视图 —— 各分组的格 id 是同名的，不能只看 id。 */
  specPath: string;
  action: string;
  status: "running" | "cancelling" | "unknown" | "succeeded" | "failed" | "cancelled";
  progress: { done: number; total: number };
  events: JobEvent[];
  error?: string;
  result?: {
    generated?: number;
    failed?: number;
    seconds?: number;
    pages?: number;
    failedPanels?: { panel: string; error?: string }[];
  };
}

export interface DriftPanel {
  panel: string;
  seed: string;
  hairPct: number;
  hue: number | null;
  concentration: number;
}

export interface DriftReport {
  panels: DriftPanel[];
  compared: string[];
  hairHueCircularSd: number | null;
  concentration: number | null;
  distinctSeeds: number;
  verdict: string;
  thresholdDeg: number;
}

export interface Detail {
  defaultRun?: string | null;
  project: string;
  /** 当前视图：run=null 表示基准项目 */
  view: { project: string; run: string | null; label: string; dir: string };
  runs: RunView[];
  /** 跨组矩阵：每格在每组里的图（只含有图的）。空串 runId = 基准 */
  matrix?: { panelId: string; runId: string; image: string; thumb: string; mtimeMs: number }[];
  /** 基准确认用的封面（基准不在 runs 里，服务端单独给） */
  baseCover?: { image: string; thumb: string } | null;
  /** 基准项目的真实计数，独立于 ?run=。界面用它渲染「基准」那张卡。 */
  base?: {
    title: string;
    styleTag: string;
    panelCount: number;
    generated: number;
    /** 出过图的具体格 id —— 待办队列说「还差哪几格」靠它 */
    generatedIds?: string[];
    composed: number;
  } | null;
  spec: ComicSpec;
  /** 落版参数（layout.json）。只被「保存后要不要自动拼页」的指纹用 */
  layout?: unknown;
  validation: ValidationReport;
  compiled: CompiledState[];
  options: PackageOption;
  panels: PanelState[];
  pages: PageState[];
  /**
   * 成品页是否过期 —— **服务端算的**，界面不要自己比 mtime。
   * kind="panels" 是分格图更新过（重跑）；kind="spec" 是 comic.json 改过
   * （对白框位置/大小、页标题、分页），后者只影响拼页，不碰分格图。
   */
  pagesStale?: boolean;
  pagesStaleReason?: string | null;
  pagesStaleKind?: "panels" | "spec" | null;
  contactSheet: string | null;
  contactSheetThumb: string | null;
  env?: { comfyOnline: boolean };
  runningJob: Job | null;
}

export type RunView = RunSummary;

