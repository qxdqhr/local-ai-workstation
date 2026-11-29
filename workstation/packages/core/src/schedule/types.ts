export interface SharedWindowTiming {
  intervalMinutes?: number;
  windowStart?: string;
  windowEnd?: string;
  offsetMinutes?: number;
}

/** 生图定时计划 */
export interface ImageSchedulePlan {
  id: string;
  kind: 'image';
  enabled: boolean;
  intervalMinutes: number;
  windowStart: string;
  windowEnd: string;
  image: { width: number; height: number; modelVersion?: string; negative?: string };
  loraCount: 2 | 3;
  /** 「立即跑」一次提交几个随机作业（自动定时仍然一次一个） */
  runCount: number;
  retention: { days: number; deleteImages: boolean };
  lastRunAt?: string;
  lastJobId?: string;
  nextDueAt?: string;
}

/** 拉取模型计划 */
export interface LoraPullSchedulePlan extends SharedWindowTiming {
  id: string;
  kind: 'lora-pull';
  enabled: boolean;
  dailyAt: string;
  maxDownloads: number;
  minMB: number;
  maxMB: number;
  autoImport: boolean;
  syncManifest: boolean;
  lastRunAt?: string;
  nextDueAt?: string;
}

/** 素材搜集计划 */
export interface ComicResearchPlan extends SharedWindowTiming {
  id: string;
  kind: 'comic-research';
  enabled: boolean;
  intervalHours: number;
  sources: string[];
  lastRunAt?: string;
  nextDueAt?: string;
}

export type ShotStyle = 'wide' | 'balanced' | 'closeup';

/** 热点自动出漫画计划 */
export interface HotComicPlan extends SharedWindowTiming {
  profileName?: string;
  custom?: HotVideoPlan['custom'];
  id: string;
  kind: 'hot-comic';
  enabled: boolean;
  intervalHours: number;
  /** 漫画页数（每页 2 格） */
  pages: number;
  /** 镜头风格：少贴脸 / 均衡 / 特写多 */
  shotStyle?: ShotStyle;
  lastRunAt?: string;
  nextDueAt?: string;
}

export type HotVideoSize = 'vertical' | 'horizontal';

/** 热点漫画 → 有声成片 */
export interface HotVideoPlan extends SharedWindowTiming {
  profileName?: string;
  id: string;
  kind: 'hot-video';
  enabled: boolean;
  intervalHours: number;
  videoSize: HotVideoSize;
  /** 漫画页数（每页 1~maxPanels 格） */
  pages: number;
  shotStyle?: ShotStyle;
  /**
   * 演出导演（2026-11-22）：默认开，用 LLM 出镜头表；关掉就只用启发式。
   * 导演失败会自动降级，不影响出片。
   */
  director?: boolean;
  /** 单页分镜数上限（1~4，默认 4）。传 2 即回到每页固定 2 格。 */
  maxPanels?: number;
  /** 换页翻页时长（秒），0=不翻。默认 0.35。 */
  flipSeconds?: number;
  /** 页模式（默认 true）：视频按整页播，一页的几格同屏，镜头在页内推拉 */
  pageMode?: boolean;
  /**
   * BGM（2026-11-24）：默认 auto＝按选题主题挑一首；选 file 就锁定这一首，
   * 文件丢了自动回退 auto 并记日志（不会因为删了曲就出哑片）。
   */
  bgm?: {
    mode?: 'auto' | 'file';
    file?: string;
    /** 0~1 */
    volume?: number;
    duck?: boolean;
    loop?: boolean;
  };
  /** 字幕：字号与底边距都存「占画布高度的比例」，换横竖版不跑位 */
  subtitle?: {
    scaleRatio?: number;
    bottomMarginRatio?: number;
    showSpeaker?: boolean;
  };
  /**
   * 拟声字（画面内的「ドン」「パンッ」这类）。
   * position=auto 时按格序错开四角，避免连续同位置。
   */
  words?: {
    on?: boolean;
    position?: 'auto' | 'tl' | 'tr' | 'bl' | 'br' | 'center';
    scaleRatio?: number;
    color?: string;
    outline?: string;
    outlineWidth?: number;
    rotate?: number;
    holdSeconds?: number;
    enter?: 'fade' | 'pop' | 'none';
  };
  /** 音效（片头 chime / 翻页 whoosh / 冲击 boom / 金句 ding） */
  sfx?: { on?: boolean };
  /** 出图自检：定时运行最多重出 maxRetry 格，防拖长 */
  genChecks?: { flat?: boolean; drift?: boolean; maxRetry?: number };
  /** 配音：句间间隔（秒）；语速倍率本轮不做（会影响字幕对齐） */
  dub?: { gapSeconds?: number };
  /** 成片帧率，默认 24 */
  fps?: number;
  /**
   * 自定义一条（2026-11-23）：填了标题就**跳过热点池**，直接用这份题目/设定/角色/LoRA。
   * 与热点出片走完全相同的管线，只是选题不从池子里抽。
   */
  custom?: {
    title: string;
    /** 故事设定补充，会拼进选题摘要 */
    note?: string;
    /** 角色 key 列表；留空＝照旧抽签 */
    cast?: string[];
    /** LoRA 策略：random（默认）/ none / 组合 id 或名称 */
    lora?: string;
  };
  lastRunAt?: string;
  nextDueAt?: string;
}

/** 角色库每日刷新（safebooru 词频 → promptlib.character） */
export interface CharacterLibPlan extends SharedWindowTiming {
  id: string;
  kind: 'character-lib';
  enabled: boolean;
  /** 本地时间 HH:mm */
  dailyAt: string;
  lastRunAt?: string;
  nextDueAt?: string;
}

export type HotProductionPlan = HotComicPlan | HotVideoPlan;

export type SchedulePlan =
  | ImageSchedulePlan
  | LoraPullSchedulePlan
  | ComicResearchPlan
  | HotComicPlan
  | HotVideoPlan
  | CharacterLibPlan;

export const DEFAULT_IMAGE_PLAN: ImageSchedulePlan = {
  id: 'image-main',
  kind: 'image',
  enabled: true,
  intervalMinutes: 30,
  windowStart: '01:00',
  windowEnd: '18:00',
  image: { width: 896, height: 1152 },
  loraCount: 2,
  runCount: 1,
  retention: { days: 30, deleteImages: false },
};

export const DEFAULT_LORA_PULL_PLAN: LoraPullSchedulePlan = {
  id: 'lora-pull',
  kind: 'lora-pull',
  enabled: true,
  dailyAt: '11:00',
  maxDownloads: 5,
  minMB: 3,
  maxMB: 400,
  autoImport: true,
  syncManifest: true,
};

export const DEFAULT_COMIC_RESEARCH_PLAN: ComicResearchPlan = {
  id: 'comic-research',
  kind: 'comic-research',
  enabled: true,
  intervalHours: 6,
  sources: ['official', 'bilibili', 'github'],
};

export const DEFAULT_HOT_COMIC_PLAN: HotComicPlan = {
  id: 'hot-comic',
  kind: 'hot-comic',
  enabled: true,
  intervalHours: 6,
  pages: 16,
  shotStyle: 'balanced',
};

export const DEFAULT_HOT_VIDEO_PLAN: HotVideoPlan = {
  id: 'hot-video',
  kind: 'hot-video',
  enabled: true,
  intervalHours: 12,
  videoSize: 'vertical',
  pages: 16,
  shotStyle: 'balanced',
};

/** @deprecated 用 DEFAULT_IMAGE_PLAN；保留给尚未迁移的调用方 */
export const DEFAULT_SCHEDULE_PLAN: ImageSchedulePlan = DEFAULT_IMAGE_PLAN;

export const DEFAULT_CHARACTER_LIB_PLAN: CharacterLibPlan = {
  id: 'character-lib',
  kind: 'character-lib',
  enabled: true,
  dailyAt: '04:00',
};

export const DEFAULT_PLANS: SchedulePlan[] = [
  DEFAULT_IMAGE_PLAN,
  DEFAULT_LORA_PULL_PLAN,
  DEFAULT_COMIC_RESEARCH_PLAN,
  DEFAULT_HOT_COMIC_PLAN,
  DEFAULT_HOT_VIDEO_PLAN,
  DEFAULT_CHARACTER_LIB_PLAN,
];

export function isCharacterLibPlan(plan: SchedulePlan): plan is CharacterLibPlan {
  return plan.kind === 'character-lib';
}

export function isImagePlan(plan: SchedulePlan): plan is ImageSchedulePlan {
  return plan.kind === 'image';
}

export function isLoraPullPlan(plan: SchedulePlan): plan is LoraPullSchedulePlan {
  return plan.kind === 'lora-pull';
}

export function isComicResearchPlan(plan: SchedulePlan): plan is ComicResearchPlan {
  return plan.kind === 'comic-research';
}

export function isHotComicPlan(plan: SchedulePlan): plan is HotComicPlan {
  return plan.kind === 'hot-comic';
}

export function isHotVideoPlan(plan: SchedulePlan): plan is HotVideoPlan {
  return plan.kind === 'hot-video';
}