/**
 * 漫画模块的类型定义。规格见 docs/角色漫画生成流程.md。
 *
 * 这些类型是「提示词即声明式代码」的契约：
 *   PromptLibrary  是类型定义（角色/画风/负向/模型参数）
 *   ComicSpec      是实例数据（这一部漫画的分格与对白）
 *   compilePrompt  是唯一的构造函数
 * 所以校验、度量、出图、拼页全都围着这几个类型转，不会各写一套。
 */

// ---------------------------------------------------------------- 提示词库

/**
 * 一条 LoRA。
 *
 * ⚠️ 必须是与 Anima 同架构（pixeldit / qwen 文本编码器）训出来的 LoRA。
 * SDXL / Illustrious / Pony 的 LoRA 与 Anima 不通用 —— 权重形状对不上，
 * 加载会在 ComfyUI 侧直接失败，而不是「效果差一点」。
 */
export interface LoraSpec {
  trigger?: string;
  enabled?: boolean;
  /** 文件名，须位于 ComfyUI 枚举到的 loras 目录（本机是 models/comfyui/loras/） */
  name: string;
  /** 0 = 不生效。角色 LoRA 常用 0.6~0.9 */
  strength_model: number;
  /** 与 strength_model 同值通常最稳 */
  strength_clip: number;
}

/**
 * 可选清单里的一条 LoRA。与 LoraSpec（实际生效的那条）分开：
 * 这一层是「有什么可选」，界面照它列；LoraSpec 才是「用了什么、多用力」。
 */
export interface LoraOption {
  name: string;
  label?: string;
  /** 画风 / 角色 / 其他，界面用来分组或加提示 */
  kind?: "style" | "character" | "action" | "scene" | "clothing" | "quality" | "slider" | "other";
  kindPending?: boolean;
  /**
   * 触发词。caption 是 trigger 式训练的 LoRA，提示词里不写触发词基本不生效，
   * 所以由 resolveLoras 自动注入人设段 —— 不指望人记得手写。
   */
  trigger?: string;
  note?: string;
}

/** 库里的 LoRA 配置：可选清单 */
/**
 * 解析后的、真正提交给 ComfyUI 的 LoRA（强度已乘上逐格缩放）。
 * 定义在 types 而不是 compile：CompiledPrompt 要引用它，放 compile 会绕成循环。
 */
export interface ResolvedLora {
  name: string;
  strength_model: number;
  strength_clip: number;
  label?: string;
  trigger?: string;
}

export interface LoraLibrary {
  _note?: string;
  available?: LoraOption[];
  /**
   * 角色专用 LoRA（2026-11-21，第 4 项优化）：
   * 键是角色 key（hanami_saki / kuramoto_china…），值是这条 LoRA。
   * 挂上之后，凡是用到这个角色的格都会带它，脸更像本人。
   * 文件缺失或底模不兼容时自动跳过（不阻塞出图）。
   */
  characters?: Record<string, LoraSpec[]>;
}

/**
 * 「角色设定图」：外部图片拷进项目后登记成可复用参考。
 *
 * 存在的理由：img2img 默认只能参考**项目里已出图的格**，
 * 于是新项目第一格无处可参考、全篇也没法锚同一张设定图。
 * 有了它，第一格也能图生图，且整部漫画可以锚同一张脸。
 */
export interface ReferenceImage {
  /** 引用名，写成 "ref:<id>"；只用字母数字下划线短横 */
  id: string;
  /** 项目内相对路径，固定落在 references/ 下 */
  file: string;
  label?: string;
  note?: string;
}

/**
 * 「角色设定图」：外部图片拷进项目后登记成可复用参考。
 *
 * 存在的理由：img2img 默认只能参考**项目里已出图的格**，
 * 于是新项目第一格无处可参考、全篇也没法锚同一张设定图。
 * 有了它，第一格也能图生图，且整部漫画可以锚同一张脸。
 */
export interface ReferenceImage {
  /** 引用名，写成 "ref:<id>"；只用字母数字下划线短横 */
  id: string;
  /** 项目内相对路径，固定落在 references/ 下 */
  file: string;
  label?: string;
  note?: string;
}

/**
 * 生成方式。
 *   t2i      纯文生图
 *   img2img  带参考图重画（构图会被继承，靠 denoise 放松）
 *   inpaint  局部重画（遮罩外的像素原样保留）
 *   edit     参考编辑（只继承人物/画风，构图由文字决定）
 */
export type GenerationMode = "t2i" | "img2img" | "inpaint" | "edit";

export interface GenerationConfig {
  mode?: GenerationMode;
  /** img2img 的改动幅度。低 = 保守（继承原图瑕疵），高 = 趋近文生图 */
  denoise?: number;
  _note?: string;
}

export interface ModelConfig {
  /** 规范化之后带上清单 id。磁盘上的新格式只有 version。 */
  version?: string;
  /**
   * 架构标记（2026-11-27）：决定走哪条工作流主干。
   * - `anima`：CheckpointLoaderSimple（anima 1.x）
   * - `qwen-image-2.1`：UNETLoader + SD3 潜变量
   * - `anima-3.8b`：需要 comfyui-anima-3-8B 自定义节点（还没接）
   */
  base?: string;
  checkpoint: string;
  clip_name: string;
  clip_type: string;
  clip_device?: string;
  vae: string;
  /** 叠加的 LoRA，按顺序应用。空数组 = 不挂 LoRA */
  lora?: LoraSpec[];
}

/**
 * 磁盘上 promptlib.model 的两种写法。
 * loadPromptLib 读入后会规范成 ModelConfig（带 checkpoint 等字段）。
 */
export type PromptModelFile =
  | { version: string; _note?: string; lora?: LoraSpec[] }
  | ModelConfig;

export interface SamplingConfig {
  steps: number;
  cfg: number;
  sampler_name: string;
  scheduler: string;
  denoise: number;
}

export interface CanvasConfig {
  width: number;
  height: number;
  note?: string;
}

/** promptlib.json 的形状。character/style/negative 都是 tag -> 提示词串。 */
export interface PromptLibrary {
  /**
   * 磁盘上是 PromptModelFile（`{ version }` 或旧的 inline checkpoint）。
   * 从 loadPromptLib 出来之后一定是规范化的 ModelConfig。
   */
  model: ModelConfig;
  sampling: SamplingConfig;
  canvas: CanvasConfig;
  character: Record<string, string>;
  /**
   * 地点/场景预设（可选）。
   *
   * 为什么单独一层：剧情段 panel.scene 是**唯一逐格不同**的段，出图差异全靠它；
   * 但「这一格在哪」在同一页里往往是共享的。背景各画各的，根因就是地点
   * 被写进了逐格段、每格重新描述一遍。给它一层全篇/整页不变量，背景才稳。
   */
  scene?: Record<string, string>;
  /** 生成方式的库级默认（t2i / img2img 与 denoise） */
  generation?: GenerationConfig;
  /** LoRA 可选清单（实际生效的是 model.lora） */
  lora?: LoraLibrary;
  style: Record<string, string>;
  negative: Record<string, string>;
  /**
   * 人设提示词的默认值（可选）。
   *
   * 界面在 spec.positive / spec.negative 留空时，把这里的原文显示在输入框里
   * 供直接编辑 —— 用户的心智是「这里应该就是当前在用的提示词」，而不是一个空框。
   * 一改就变成 override 写进 spec；清空即回到这里。
   */
  _persona?: { positive?: string; negative?: string; _note?: string; _source?: string };
}

// ---------------------------------------------------------------- 漫画定义

export type BubbleKind = "speech" | "thought" | "narration";
export const BUBBLE_FONTS = ["yahei", "heiti", "songti", "kaiti", "fangsong"] as const;
export const BUBBLE_STYLES = ["rounded", "ellipse", "box", "cloud", "burst"] as const;

/**
 * 一个对话框。
 * at/size 是**格子内 0~1 归一化坐标**，所以改 layout 的格子尺寸不用动对白。
 *
 * ⚠️ `at`/`size` 就是**成品里气泡本身**的位置与大小（圆角、尾巴、文字排版都以此为准），
 *    不是「气泡可以占的区域」。界面上那个能拖能缩的框画的就是它。
 *    早先这里按「可用区域」实现（气泡缩到文字大小、再居中放在框里），
 *    于是「拖了框、成品里的气泡既不在那个位置、也不是那个大小」—— 不要退回那种语义。
 */
export interface Dialogue {
  kind?: BubbleKind;
  font_family?: (typeof BUBBLE_FONTS)[number];
  font_size?: number;
  bubble_style?: (typeof BUBBLE_STYLES)[number];
  border_width?: number;
  /** 气泡左上角 [x, y]，0~1。成品严格按这个位置画 */
  at?: [number, number];
  /** 气泡宽高 [w, h]，0~1。成品严格按这个大小画（文字放不下就裁切 + 拼页时告警） */
  size?: [number, number];
  /** 尾巴尖位置 [x, y]，0~1；speech 会自动吸附到最近的一条边 */
  tail?: [number, number];
  /**
   * 尾巴的**起点** [x, y]，0~1 —— 尾巴从气泡的哪儿出去。
   * 不给就自动贴「离尾巴尖最近的那条边」，给了就严格按这个点画
   * （起点在气泡内的那一截会被气泡盖住，露出来的就是从起点指向终点的一段）。
   */
  tail_from?: [number, number];
  /** 这一条不画尾巴。坐标保留着，勾回来就还是原来那条 */
  no_tail?: boolean;
  /**
   * 尾巴根部宽度（归一化到**格子宽度**：600px 宽的格子下 0.06 = 36px）。
   * 不填 = 自动算（跟气泡高度和尾巴长度走）。底边与「起点→终点」垂直，
   * 所以起点到终点那条线永远是三角形**正中**那条中线。
   */
  tail_width?: number;
  /**
   * 这一条不画气泡白底：文字带一圈白描边直接压在画面上
   * （和有声漫画的「字幕模式」同一路子）。框仍然决定文字的位置与换行宽度。
   */
  no_fill?: boolean;
  text: string;
  /** 气泡是日文时，成片底部居中显示的中文。不进气泡，也不念出来。 */
  zh?: string;
  /** 念这句之前，先停这么多秒。画面停在这一格。 */
  lead?: number;
}

/** 一格画面。文件名就是 panels/<id>.png。 */
export interface Panel {
  dialogueDefaults?: DialogueDefaults;
  /** Ordered project character IDs; [] explicitly represents a scene without characters. */
  cast?: string[];
  id: string;
  title?: string;
  /**
   * 这一格的剧情/画面提示词。**这是唯一逐格不同的段**，
   * 出图的差异全靠它。写英文短句，一格里只放一个镜头。
   */
  scene: string;
  /**
   * 新建项目时还没填画面描述，scene 里是占位文字。
   * 界面据此把空格标出来，validate 会把它当错误挡下 ——
   * 否则会拿占位中文去出图，白烧 GPU。
   */
  unfilled?: boolean;
  /**
   * 引用词库 `scene` 表里的地点串，拼在 panel.scene 前面。
   *
   * 填了它，本格的 scene 就只写「这一格在做什么」，地点交给词库统一 ——
   * 同一页的格子填同一个键，背景才会是同一个地方。
   */
  scene_tag?: string;
  /**
   * 只覆盖这一格的生成方式。
   * 「以上一版为参考重画」这类操作是**逐格**的，所以覆盖层必须在 Panel 上。
   */
  mode?: GenerationMode;
  /**
   * 参考图取自哪一格（img2img 用）。**只能指向本项目已出图的格**，
   * 例如 "p01"。留空则用这一格自己的当前图（= 润色/重绘同一张）。
   */
  reference_panel?: string;
  /** 只覆盖这一格的 denoise */
  denoise?: number;
  /**
   * 局部重画用的遮罩（项目内相对路径，落在 masks/<id>.png）。
   * 只有 mode = "inpaint" 时才看它：白色区域会被重画，黑色原样保留。
   * 缺遮罩时 runner 直接报错，不静默退回 img2img。
   */
  mask?: string;
  /**
   * 只缩放这一格挂的 LoRA 强度（乘在 model.lora 的 strength 上）。
   * **不提供逐格更换 LoRA** —— 换哪条 LoRA 是全局决策，逐格换会让
   * 「这一格为什么长得不一样」无从追查。这一层只解决「这格淡一点」。
   */
  lora_scale?: number;
  seed?: number | string;
  /** 只覆盖这一格的人设段；留空则用全篇/词库的人设 */
  persona?: string;
  /** 只覆盖这一格的负向；留空统一走全篇/词库 */
  negative?: string;
  /**
   * 只覆盖这一格的出图分辨率（2026-11-22）。
   * 由拼页几何反推：这一格在页面上占多大，就按那个比例 ×2 出图。
   * 这样「每页一样大」和「多格页每格也清晰」同时成立。
   */
  canvas?: Partial<CanvasConfig>;
  dialogue?: Dialogue[];
}

export interface ComicPage {
  page: number;
  /** 顶部标题带里的文字 */
  caption?: string;
  panels: string[];
  dialogue?: Record<string, Dialogue[]>;
  /**
   * 本页统一参考（格 id 或 "ref:<设定图 id>"）。
   * 一页四格本该是同一个场景，逐格填四次既啰嗦又容易漏一格。
   * 逐格有 panel.reference_panel 时以逐格为准。
   */
  reference?: string;
  /** 版式 id（见 comic/page-geometry.ts 的 PAGE_LAYOUTS），留空按格数取默认 */
  layout?: string;
  /** 版式计算出的格子像素矩形（由 planPages 写入，拼页直接用，不再二次推导） */
  cells?: Array<{ x: number; y: number; w: number; h: number }>;
}

export type DialogueDefaults = Pick<Dialogue, 'bubble_style' | 'font_family' | 'font_size'>;

export interface ComicSpec {
  dialogueDefaults?: DialogueDefaults;
  /** Explicit opt-in. Absent on legacy projects: their prompt behavior stays unchanged. */
  characterMode?: 'cast-v1';
  /** New simplified workflow: only the group's snapshot loads models; old values are retained. */
  loraPolicy?: 'group-only';
  characterRevision?: number;
  characters?: ComicCharacter[];
  commonPrompt?: string;
  title?: string;
  character_tag: string;
  style_tag: string;
  negative_tag: string;
  /** 缺省种子；一部漫画固定同一个，利于角色稳定 */
  seed?: number | string;
  /**
   * 人设提示词。**每一格都会把它拼在最前面**，然后才接这一格的剧情段和风格段。
   *
   * 它不是「取代整个提示词」——早先按取代实现，导致全片提交完全相同、
   * 配上同一个种子就出了 N 张一模一样的图。见 compile.ts 的说明。
   *
   * 留空时回退到词库 `_persona.positive`；界面上会把那个默认原文显示在框里，
   * 所以这一层通常不需要出现在 comic.json 里。
   *
   * spec 级 = 全篇；Panel 上同名同义 = 只覆盖那一格。
   */
  persona?: string;
  /** 负向：留空回退到词库 `_persona.negative`，再回退到 negative_tag */
  negative?: string;
  /** 全篇生成方式默认；逐格 panel.mode / panel.denoise 可覆盖 */
  generation?: GenerationConfig;
  /**
   * 这部漫画钉住的底模版本（scripts/comic/models/<id>.json）。
   * 缺省时出图用词库当前默认版本。钉了但清单里没有，作业直接失败。
   */
  modelVersion?: string;
  /**
   * 本项目实际挂的 LoRA（含强度）。**放在 spec 而不是库级 model.lora** ——
   * 界面的保存只写 comic.json，没有任何接口能保存 promptlib.json，
   * 放在库级会导致「界面勾完存不下来」。库级 model.lora 退为兜底。
   */
  loraPreset?: { id:string; name:string; revision:number };
  loras?: LoraSpec[];
  /** 角色设定图。外部图片登记在这里，供 img2img 当参考（"ref:<id>"） */
  references?: ReferenceImage[];
  panels: Panel[];
  pages: ComicPage[];
  /** 项目级出图画布（覆盖词库默认尺寸，热点 9:16 等） */
  canvas?: Partial<CanvasConfig>;
}

export interface ComicCharacter {
  id: string;
  name: string;
  positive: string;
  referenceIds?: string[];
  loras?: LoraSpec[];
}

/** fixes.json：只重跑某几格时的覆盖。原 comic.json 保持不动，方便回退。 */
export interface PanelFix {
  seed?: number | string;
  scene?: string;
}
export type Fixes = Record<string, PanelFix>;

// ---------------------------------------------------------------- 落版参数

export interface Layout {
  panel_size: [number, number];
  gap?: number;
  margin?: number;
  background?: [number, number, number];
  line_gap?: number;
  caption_size?: number;
  /** 顶部标题带高度，caption 画在带内，不会压到画面 */
  caption_band?: number;
  font_sizes?: Partial<Record<BubbleKind, number>>;
  /** 统一页面尺寸（2026-11-22）：所有页都一样大，格子随格数变 */
  page?: { width: number; height: number };
  /** 每种格数的默认版式 id（见 comic/page-geometry.ts） */
  defaults?: Record<string, string>;
  /** 兼容旧字段：按格数直接给模板（老 layout.json 可能有） */
  templates?: Record<string, unknown>;
}

// ---------------------------------------------------------------- 拼装结果

/** 界面/日志用：把拼装结果拆开，让人一眼看出哪段变了。 */
export interface CompiledPrompt {
  /** 人设段：每一格都会带上的角色设定 */
  persona: string;
  /** 人设段是从哪一层取的 */
  personaSource: "panel" | "spec" | "lib" | "character";
  /** 这一格的剧情/画面段 —— 唯一逐格不同的段 */
  scene: string;
  style: string;
  positive: string;
  negative: string;
  seed: number | string;
  /** 这一格实际挂的 LoRA（含缩放后的强度、触发词） */
  loras?: ResolvedLora[];
  /** 与当前底模版本不兼容、被剔除的 LoRA */
  dropped?: { name: string; reason: string }[];
}

/** 生成一格的进度。带 panelId/index/total，前端可直接画进度条。 */
export interface PanelProgress {
  kind: "panel";
  panelId: string;
  index: number;
  total: number;
  phase: "start" | "submitted" | "done" | "skipped" | "failed";
  message?: string;
  seconds?: number;
  dest?: string;
  seed?: number | string;
  error?: string;
  /**
   * 这一格完成时旧版是否归档进了历史。
   * false = 新图与旧图逐字节相同（同种子确定性重跑），没有信息可留。
   */
  archived?: boolean;
}

/** 进度回调。runner 只管报，由调用方决定写日志还是推 SSE。 */
export type ProgressFn = (event: PanelProgress) => void;

// ---------------------------------------------------------------- 校验

export interface ValidationReport {
  spec: string;
  panelCount: number;
  pageCount: number;
  /** 每段有几个不同取值。一致性要求 persona/style 必须为 1；scene 应当等于格数 */
  distinctSegments: { persona: number; style: number; scene: number; seed: number };
  /** 正向与种子双双相同的格组 —— 重跑会出一样的图，属于错误 */
  duplicateGroups: { seed: string; panels: string[]; positive: string }[];
  errors: string[];
  warnings: string[];
  ok: boolean;
}

// ---------------------------------------------------------------- 一致性度量

export interface PanelDrift {
  panel: string;
  seed: string;
  /** 「红棕发」像素占全图比例（%）。口径见 drift.ts 注释 */
  hairPct: number;
  /** 这些像素的色相圆均值（度）；无像素时为 null */
  hue: number | null;
  /** 单格内的色相集中度，越接近 1 颜色越纯 */
  concentration: number;
}

export interface DriftReport {
  spec: string;
  panels: PanelDrift[];
  /** 真正参与跨格比较的格（发像素占比够高才有资格） */
  compared: string[];
  hairHueCircularMean: number | null;
  hairHueCircularSd: number | null;
  concentration: number | null;
  distinctSeeds: number;
  /** 判据：圆标准差 <= 12° 视为一致 */
  verdict: "一致" | "有漂移" | "样本不足";
  thresholdDeg: number;
}
