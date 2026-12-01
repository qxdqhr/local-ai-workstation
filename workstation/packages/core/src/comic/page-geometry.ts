/**
 * 拼页几何（2026-11-22 修订）。
 *
 * 目标：**每一页都一样大**。页面尺寸固定（`layout.json` 的 `page`），
 * 再按「这一页几格 + 用哪种版式」把页面切成格子；每格的像素尺寸反推成
 * 这一格的出图分辨率（×2 超采样，出图后缩回格子大小）。
 *
 * 这样做的原因（用户实际遇到的问题）：
 * 以前每格都按 9:16 出图，再硬塞进版面孔位 —— 2 格左右排时每个孔位只有
 * 0.36 宽，等于把竖图压成细条，另一张根本放不下。现在由**版面**决定单格分辨率，
 * 格子的比例就是出图的比例，不再有"塞不下"。
 *
 * 版式是可扩展的：`PAGE_LAYOUTS` 里加一条即可（真实漫画那种上大下小、斜分格都行），
 * 只要给出 `cols/rows/cells` 网格坐标。
 */
import type { ComicPage, ComicSpec, Layout } from './types.ts';

export interface PageCell {
  x: number;
  y: number;
  w: number;
  h: number;
  /**
   * 不规则分格（2026-12-01）：格子实际可见区域的多边形，页面绝对像素坐标。
   * 给了它，拼页就按多边形遮罩贴图（而不是整块矩形），斜切/梯形分格都靠这个。
   * 矩形信息仍然保留 —— 气泡坐标、出图分辨率、裁剪判断都还按矩形算。
   */
  poly?: Array<[number, number]>;
  /**
   * 多边形内能放下的**最大轴对齐矩形**（页面像素，2026-12-01）。
   * 出图分辨率按它算 —— 斜切格如果按外接矩形出图，真正可见的区域只有其中一部分，
   * 生成出来的构图就会被裁得莫名其妙；按内接矩形出图，画面主体正好落在可见区里。
   */
  inset?: { x: number; y: number; w: number; h: number };
}

export interface PageLayoutDef {
  id: string;
  label: string;
  cols: number;
  rows: number;
  /** [gridX, gridY, spanW, spanH]，单位是格子 */
  cells: Array<[number, number, number, number]>;
  /**
   * 列/行权重（2026-11-24）：不给就等分。
   * 真漫画的「大格压场」靠这个 —— 比如上格占 2/3 高度，下面两小格各半。
   */
  colWeights?: number[];
  rowWeights?: number[];
  /** 页边距缩放：0.35 约等于「准出血」，默认 1 */
  marginScale?: number;
  /**
   * 不规则分格（2026-12-01）：与 cells 同序，每格给一组多边形顶点（格子内 0~1）。
   * 允许稍微越界（<0 或 >1），这样相邻斜边能互相盖住、不留白缝。
   */
  polys?: Array<Array<[number, number]> | null>;
  /**
   * 贯穿内容区的斜缝（2026-12-01）：给 x 在内容区顶 / 底两端的比例。
   * 有了它，左侧格子的多边形会被裁到这条线以内 —— 这样「最大内接矩形」算的是
   * 真正可见的区域，而不是被右主格盖住的那部分。
   */
  seam?: { top: number; bottom: number };
  /**
   * 斜缝留白（像素）。不给就用页面的 gap —— 用户要求「斜缝留白和横缝留白统一成格间距」。
   * 实际做法是缝两侧各退让 seamGap/2，合起来正好一个格间距。
   */
  seamGap?: number;
  /** 在这条缝左侧的格子（右缘被裁到 seam − seamGap/2） */
  seamClampCells?: number[];
  /** 在这条缝右侧的格子（左缘被推到 seam + seamGap/2） */
  seamStartCells?: number[];
}

export const PAGE_LAYOUTS: Record<string, PageLayoutDef> = {
  '1': { id: '1', label: '满版一格', cols: 1, rows: 1, cells: [[0, 0, 1, 1]] },
  splash: { id: 'splash', label: '满版出血（窄边距）', cols: 1, rows: 1, cells: [[0, 0, 1, 1]], marginScale: 0.35 },
  '2-v': { id: '2-v', label: '上下两格', cols: 1, rows: 2, cells: [[0, 0, 1, 1], [0, 1, 1, 1]] },
  '2-h': { id: '2-h', label: '左右两格', cols: 2, rows: 1, cells: [[0, 0, 1, 1], [1, 0, 1, 1]] },
  /** 上大下小：上格占 2/3 高度 */
  '2-hero': {
    id: '2-hero',
    label: '上大下小',
    cols: 1,
    rows: 2,
    rowWeights: [2, 1],
    cells: [[0, 0, 1, 1], [0, 1, 1, 1]],
  },
  /** 上小下大：落点格在下（适合「最后一格金句」） */
  '2-hero-down': {
    id: '2-hero-down',
    label: '上小下大',
    cols: 1,
    rows: 2,
    rowWeights: [1, 2],
    cells: [[0, 0, 1, 1], [0, 1, 1, 1]],
  },
  '3-v': { id: '3-v', label: '竖排三格', cols: 1, rows: 3, cells: [[0, 0, 1, 1], [0, 1, 1, 1], [0, 2, 1, 1]] },
  '3-h': { id: '3-h', label: '横排三格', cols: 3, rows: 1, cells: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1]] },
  '3-hero-top': {
    id: '3-hero-top',
    label: '上大格 + 下两格',
    cols: 2,
    rows: 2,
    cells: [[0, 0, 2, 1], [0, 1, 1, 1], [1, 1, 1, 1]],
  },
  /** 左大竖条 + 右两格：动作页常用 */
  '3-hero-left': {
    id: '3-hero-left',
    label: '左大条 + 右两格',
    cols: 3,
    rows: 1,
    colWeights: [2, 1, 1],
    cells: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1]],
  },
  '3-hero-right': {
    id: '3-hero-right',
    label: '右大条 + 左两格',
    cols: 3,
    rows: 1,
    colWeights: [1, 1, 2],
    cells: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1]],
  },
  '3-big-middle': {
    id: '3-big-middle',
    label: '中间大格（上下切）',
    cols: 1,
    rows: 3,
    rowWeights: [1, 2, 1],
    cells: [[0, 0, 1, 1], [0, 1, 1, 1], [0, 2, 1, 1]],
  },
  '4': { id: '4', label: '田字四格', cols: 2, rows: 2, cells: [[0, 0, 1, 1], [1, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1]] },
  /** 上排两格扁、下排两格高 */
  '4-top-flat': {
    id: '4-top-flat',
    label: '上扁下高四格',
    cols: 2,
    rows: 2,
    rowWeights: [1, 1.6],
    cells: [[0, 0, 1, 1], [1, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1]],
  },
  '4-hero-top': {
    id: '4-hero-top',
    label: '上宽一格 + 下三格',
    cols: 3,
    rows: 2,
    cells: [[0, 0, 3, 1], [0, 1, 1, 1], [1, 1, 1, 1], [2, 1, 1, 1]],
  },
  hero4: {
    id: 'hero4',
    label: '大格 + 三小格（田字变体）',
    cols: 2,
    rows: 2,
    rowWeights: [1.5, 1],
    cells: [[0, 0, 2, 1], [0, 1, 1, 1], [1, 1, 1, 1]],
  },
  '6': {
    id: '6',
    label: '六格（三列两行）',
    cols: 3,
    rows: 2,
    cells: [
      [0, 0, 1, 1],
      [1, 0, 1, 1],
      [2, 0, 1, 1],
      [0, 1, 1, 1],
      [1, 1, 1, 1],
      [2, 1, 1, 1],
    ],
  },
  /**
   * 漫画单页「右主格 + 左四小格」（2026-12-01，按参考页实测重做）。
   *
   * 参考页（苍月草汉化组 / X:@zen45013760）的真实结构：
   *   右主格从页顶一路贯到页底（x≈0.50→0.955），左列被分成 4 段：
   *   0.05–0.40 人物 / 0.40–0.55 手部特写 / 0.55–0.82 双人近景 / 0.82–0.96 空镜条。
   * 注意：**底部的空镜条只在左列**，不是横贯整页 —— 右主格在它右边继续到底。
   */
  'hero-right-strip': {
    id: 'hero-right-strip',
    label: '右主格 + 左四格（含底部空镜）',
    cols: 2,
    rows: 4,
    colWeights: [1, 1.1],
    rowWeights: [0.35, 0.15, 0.27, 0.14],
    cells: [
      [0, 0, 1, 1],
      [0, 1, 1, 1],
      [0, 2, 1, 1],
      [0, 3, 1, 1],
      [1, 0, 1, 4],
    ],
  },
  /**
   * 不规则版（2026-12-01）：与上面同一套分格，但左右之间的分隔线是**整页大斜线**。
   *
   * 实测参考页：左列右缘随高度从 x≈0.50 一路偏到 x≈0.60（页宽 10% 的漂移），
   * 不是每格各斜一点点。做法：左四格右缘统一外扩到 1.35（会被主格盖住），
   * 主格左缘从 (0, 0) 斜到 (0.22, 1) —— 一条斜线贯穿全页，就是参考页那条缝。
   */
  'skew-hero-strip': {
    id: 'skew-hero-strip',
    label: '不规则 · 右主格 + 左四格（整页斜缝）',
    cols: 2,
    rows: 4,
    colWeights: [1, 1.1],
    rowWeights: [0.35, 0.15, 0.27, 0.14],
    seam: { top: 0.485, bottom: 0.593 },
    seamClampCells: [0, 1, 2, 3],
    seamStartCells: [4],
    cells: [
      [0, 0, 1, 1],
      [0, 1, 1, 1],
      [0, 2, 1, 1],
      [0, 3, 1, 1],
      [1, 0, 1, 4],
    ],
    polys: [
      [[0, 0], [1.35, 0], [1.35, 1], [0, 1]],
      [[0, 0], [1.35, 0], [1.35, 1], [0, 1]],
      [[0, 0], [1.35, 0], [1.35, 1], [0, 1]],
      [[0, 0], [1.35, 0], [1.35, 1], [0, 1]],
      // 主格：左缘整页斜线，右/上/下贴页面边缘
      [[0.017, 0], [1, 0], [1, 1], [0.236, 1]],
    ],
  },
  /*
   * 不规则分格系列（2026-12-01，用户要求至少 5 套）。
   * 统一约定：
   *   - 2 列、列权重 0.42 : 0.58 —— 保证主格左缘落在斜缝起点左侧，裁剪才有意义；
   *   - 每格 cells 仍给完整矩形，梯形由 seam + seamClampCells/seamStartCells 裁出来；
   *   - seamGap 缺省 = 页面 gap（斜缝留白与横缝一致），可单独配。
   */
  'skew-hero-split-2': {
    id: 'skew-hero-split-2',
    label: '不规则 · 左格 + 右主格（两格斜分）',
    cols: 2,
    rows: 1,
    colWeights: [0.46, 0.54],
    rowWeights: [1],
    seam: { top: 0.46, bottom: 0.56 },
    seamClampCells: [0],
    seamStartCells: [1],
    cells: [
      [0, 0, 1, 1],
      [1, 0, 1, 1],
    ],
  },
  'skew-hero-right-2': {
    id: 'skew-hero-right-2',
    label: '不规则 · 右主格 + 左上下两格',
    cols: 2,
    rows: 2,
    colWeights: [0.42, 0.58],
    rowWeights: [0.62, 0.38],
    seam: { top: 0.44, bottom: 0.60 },
    seamClampCells: [0, 1],
    seamStartCells: [2],
    cells: [
      [0, 0, 1, 1],
      [0, 1, 1, 1],
      [1, 0, 1, 2],
    ],
  },
  'skew-hero-right-3': {
    id: 'skew-hero-right-3',
    label: '不规则 · 右主格 + 左三格',
    cols: 2,
    rows: 3,
    colWeights: [0.42, 0.58],
    rowWeights: [0.40, 0.26, 0.34],
    seam: { top: 0.44, bottom: 0.60 },
    seamClampCells: [0, 1, 2],
    seamStartCells: [3],
    cells: [
      [0, 0, 1, 1],
      [0, 1, 1, 1],
      [0, 2, 1, 1],
      [1, 0, 1, 3],
    ],
  },
  'skew-hero-left-3': {
    id: 'skew-hero-left-3',
    label: '不规则 · 左主格 + 右三格（镜像）',
    cols: 2,
    rows: 3,
    colWeights: [0.58, 0.42],
    rowWeights: [0.40, 0.26, 0.34],
    seam: { top: 0.56, bottom: 0.40 },
    seamClampCells: [0],
    seamStartCells: [1, 2, 3],
    cells: [
      [0, 0, 1, 3],
      [1, 0, 1, 1],
      [1, 1, 1, 1],
      [1, 2, 1, 1],
    ],
  },
  'skew-hero-right-steep': {
    id: 'skew-hero-right-steep',
    label: '不规则 · 右主格 + 左四格（陡斜缝）',
    cols: 2,
    rows: 4,
    colWeights: [0.42, 0.58],
    rowWeights: [0.35, 0.15, 0.27, 0.14],
    seam: { top: 0.40, bottom: 0.62 },
    seamClampCells: [0, 1, 2, 3],
    seamStartCells: [4],
    cells: [
      [0, 0, 1, 1],
      [0, 1, 1, 1],
      [0, 2, 1, 1],
      [0, 3, 1, 1],
      [1, 0, 1, 4],
    ],
  },
  'skew-hero-right-strip-thin': {
    id: 'skew-hero-right-strip-thin',
    label: '不规则 · 右主格 + 左三格 + 细底条',
    cols: 2,
    rows: 4,
    colWeights: [0.42, 0.58],
    rowWeights: [0.40, 0.18, 0.32, 0.10],
    seam: { top: 0.45, bottom: 0.58 },
    seamClampCells: [0, 1, 2, 3],
    seamStartCells: [4],
    cells: [
      [0, 0, 1, 1],
      [0, 1, 1, 1],
      [0, 2, 1, 1],
      [0, 3, 1, 1],
      [1, 0, 1, 4],
    ],
  },
  /*
   * 第二批版式（2026-12-01，按漫画分格常见类型补）：
   *   网格型 / 横带型 / 竖栏型 / 楔形 / 交叉 / 蛇行 / 环状 / 塔型 / 侧栏
   * 约定：cells 一律给矩形；要斜切的写 polys（格子内 0~1，可越界盖住相邻格）。
   */

  // ── 网格型 ──────────────────────────────────────────────
  'grid-3x2': {
    id: 'grid-3x2',
    label: '网格 · 2 列 3 行',
    cols: 2,
    rows: 3,
    cells: [
      [0, 0, 1, 1], [1, 0, 1, 1],
      [0, 1, 1, 1], [1, 1, 1, 1],
      [0, 2, 1, 1], [1, 2, 1, 1],
    ],
  },
  'grid-3x3': {
    id: 'grid-3x3',
    label: '网格 · 3 列 3 行',
    cols: 3,
    rows: 3,
    cells: [
      [0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1],
      [0, 1, 1, 1], [1, 1, 1, 1], [2, 1, 1, 1],
      [0, 2, 1, 1], [1, 2, 1, 1], [2, 2, 1, 1],
    ],
  },
  'tower-4x2': {
    id: 'tower-4x2',
    label: '塔型 · 2 列 4 行（竖排节奏）',
    cols: 2,
    rows: 4,
    rowWeights: [1, 0.9, 1, 0.9],
    cells: [
      [0, 0, 1, 1], [1, 0, 1, 1],
      [0, 1, 1, 1], [1, 1, 1, 1],
      [0, 2, 1, 1], [1, 2, 1, 1],
      [0, 3, 1, 1], [1, 3, 1, 1],
    ],
  },

  // ── 横带型 ──────────────────────────────────────────────
  'bands-4': {
    id: 'bands-4',
    label: '横带 · 4 条（等宽）',
    cols: 1,
    rows: 4,
    cells: [[0, 0, 1, 1], [0, 1, 1, 1], [0, 2, 1, 1], [0, 3, 1, 1]],
  },
  'bands-5-tight': {
    id: 'bands-5-tight',
    label: '横带 · 5 条（中段收紧）',
    cols: 1,
    rows: 5,
    rowWeights: [1.2, 0.8, 1.1, 0.8, 1.2],
    cells: [[0, 0, 1, 1], [0, 1, 1, 1], [0, 2, 1, 1], [0, 3, 1, 1], [0, 4, 1, 1]],
  },

  // ── 侧栏型 ──────────────────────────────────────────────
  'sidebar-5': {
    id: 'sidebar-5',
    label: '侧栏 · 左侧长条 + 右侧 2×2',
    cols: 3,
    rows: 2,
    colWeights: [0.34, 0.33, 0.33],
    cells: [
      [0, 0, 1, 2],
      [1, 0, 1, 1], [2, 0, 1, 1],
      [1, 1, 1, 1], [2, 1, 1, 1],
    ],
  },

  // ── 不规则：楔形 / 交叉 / 蛇行 / 环状 ────────────────────
  'skew-wedge-top': {
    id: 'skew-wedge-top',
    label: '不规则 · 斜纹三栏（整页斜切）',
    cols: 3,
    rows: 1,
    colWeights: [0.30, 0.40, 0.30],
    cells: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1]],
    // 三栏同一个剪切量：共享斜边、拼起来铺满整页（旧版楔形上下错行，角上必然露白）
    polys: [
      [[0.16, 0], [1, 0], [0.84, 1], [0, 1]],
      [[0.16, 0], [1, 0], [0.84, 1], [0, 1]],
      [[0.16, 0], [1, 0], [0.84, 1], [0, 1]],
    ],
  },
  'skew-cross-4': {
    id: 'skew-cross-4',
    label: '不规则 · 斜纹 2×2（整页斜切）',
    cols: 2,
    rows: 2,
    cells: [
      [0, 0, 1, 1], [1, 0, 1, 1],
      [0, 1, 1, 1], [1, 1, 1, 1],
    ],
    /*
     * 四格用**同一个剪切量**：相邻格共享同一条斜边，所以整页严丝合缝铺满。
     * 旧版想画 X 形（四块三角形），但格子是矩形、一格只能给一个多边形，
     * 三角形对不上象限，中间会空出一个菱形 —— 已改成斜纹。
     */
    polys: [
      [[0.12, 0], [1, 0], [0.88, 1], [0, 1]],
      [[0.12, 0], [1, 0], [0.88, 1], [0, 1]],
      [[0.12, 0], [1, 0], [0.88, 1], [0, 1]],
      [[0.12, 0], [1, 0], [0.88, 1], [0, 1]],
    ],
  },
  'skew-zflow-4': {
    id: 'skew-zflow-4',
    label: '不规则 · 蛇行 Z 字（两条斜缝）',
    cols: 2,
    rows: 2,
    colWeights: [0.46, 0.54],
    rowWeights: [0.5, 0.5],
    cells: [
      [0, 0, 1, 1], [1, 0, 1, 1],
      [0, 1, 1, 1], [1, 1, 1, 1],
    ],
    polys: [
      [[0, 0], [1.06, 0], [0.96, 1], [0, 1]],
      [[0, 0], [1, 0], [1, 1], [0.02, 1]],
      [[0, 0], [1.02, 0], [1.0, 1], [0, 1]],
      [[0, 0], [1, 0], [1, 1], [-0.02, 1]],
    ],
  },
  'skew-ring-5': {
    id: 'skew-ring-5',
    label: '不规则 · 环状（中间主格 + 四周）',
    cols: 3,
    rows: 3,
    cells: [
      [0, 0, 3, 1],       // 上横条
      [0, 1, 1, 1],       // 左
      [1, 1, 1, 1],       // 中（主）
      [2, 1, 1, 1],       // 右
      [0, 2, 3, 1],       // 下横条
    ],
    polys: [
      [[0, 0], [1, 0], [1, 1], [0, 1]],
      [[0, 0], [1, 0], [1, 1], [0, 1]],
      [[0.06, 0], [0.94, 0], [0.94, 1], [0.06, 1]],
      [[0, 0], [1, 0], [1, 1], [0, 1]],
      [[0, 0], [1, 0], [1, 1], [0, 1]],
    ],
  },
  'skew-strips-3': {
    id: 'skew-strips-3',
    label: '不规则 · 三条平行斜带',
    cols: 3,
    rows: 1,
    cells: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1]],
    polys: [
      [[0, 0], [1, 0], [0.82, 1], [0, 1]],
      [[0.10, 0], [1.02, 0], [0.92, 1], [0, 1]],
      [[0.14, 0], [1, 0], [1, 1], [0.06, 1]],
    ],
  },
  'skew-hero-left-strip-thin': {
    id: 'skew-hero-left-strip-thin',
    label: '不规则 · 左主格 + 右三格 + 细底条',
    cols: 2,
    rows: 4,
    colWeights: [0.58, 0.42],
    rowWeights: [0.40, 0.18, 0.32, 0.10],
    seam: { top: 0.55, bottom: 0.42 },
    seamClampCells: [0],
    seamStartCells: [1, 2, 3, 4],
    cells: [
      [0, 0, 1, 4],
      [1, 0, 1, 1],
      [1, 1, 1, 1],
      [1, 2, 1, 1],
      [1, 3, 1, 1],
    ],
  },
  'skew-hero-bottom': {
    id: 'skew-hero-bottom',
    label: '不规则 · 上两格 + 主格 + 底条（横斜）',
    cols: 2,
    rows: 4,
    rowWeights: [0.30, 0.40, 0.22, 0.08],
    cells: [
      [0, 0, 1, 1], [1, 0, 1, 1],
      [0, 1, 2, 1],
      [0, 2, 1, 1], [1, 2, 1, 1],
      [0, 3, 2, 1],
    ],
    polys: [
      [[0, 0], [1, 0], [1, 1], [0, 1]],
      [[0, 0], [1, 0], [1, 1], [0, 1]],
      [[0, 0.10], [1, 0], [1, 1], [0, 0.92]],
      [[0, 0], [1, 0], [1, 1], [0, 1]],
      [[0, 0], [1, 0], [1, 1], [0, 1]],
      [[0, 0], [1, 0], [1, 1], [0, 1]],
    ],
  },
  '5': {
    id: '5',
    label: '五格（上三 + 下跨二）',
    cols: 3,
    rows: 2,
    cells: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1], [0, 1, 1, 1], [1, 1, 2, 1]],
  },
};

/** 某种格数下可用的版式（顺序即默认优先级）。 */
export function layoutsForCount(count: number): string[] {
  const ids = Object.keys(PAGE_LAYOUTS).filter((id) => PAGE_LAYOUTS[id].cells.length === count);
  // 默认优先：2 格上下（竖屏视频里横图更好看），3 格竖排，4 格田字
  const preferred: Record<number, string[]> = {
    1: ['1', 'splash'],
    2: ['2-v', '2-h', '2-hero', '2-hero-down', 'skew-hero-split-2'],
    3: ['skew-wedge-top', 'skew-strips-3', '3-v', '3-h', '3-hero-top', '3-hero-left', '3-hero-right', '3-big-middle'],
    4: ['bands-4', 'skew-cross-4', 'skew-zflow-4', '4', '4-top-flat', '4-hero-top', 'hero4', 'hero-right-strip', 'skew-hero-right-3', 'skew-hero-left-3', 'skew-hero-right-2'],
    5: ['bands-5-tight', 'sidebar-5', 'skew-ring-5', 'skew-hero-left-strip-thin', '5', 'hero-right-strip', 'skew-hero-strip', 'skew-hero-right-steep', 'skew-hero-right-strip-thin'],
    6: ['grid-3x2', 'skew-hero-bottom', '6'],
  };
  const order = preferred[count] ?? [];
  return [...order.filter((id) => ids.includes(id)), ...ids.filter((id) => !order.includes(id))];
}

export interface PageGeometryConfig {
  pageW: number;
  pageH: number;
  margin: number;
  gap: number;
  band: number;
  /** 每种格数的默认版式；缺省用 layoutsForCount 的第一项 */
  defaults?: Record<string, string>;
  /** 单格出图超采样倍数（默认 2） */
  scale?: number;
}

export const DEFAULT_PAGE_GEOMETRY: PageGeometryConfig = {
  pageW: 1240,
  pageH: 1754,
  margin: 32,
  gap: 18,
  band: 64,
  scale: 2,
};

function even(value: number): number {
  return Math.max(2, Math.round(value / 2) * 2);
}

/** 网格坐标 → 页面像素矩形（页内可用区域 = 页面减去 margin 与顶部标题带）。 */
/**
 * 多边形内最大的轴对齐矩形（页面上用来定出图分辨率）。
 *
 * 为什么不用简单「内缩一圈」：斜切边的格子，内缩量在四角差异很大，
 * 固定内缩要么浪费大量画面、要么仍有角被切。这里直接搜索：
 * 枚举左右边界，算出该 x 区间内多边形覆盖的 y 区间，取面积最大的一组。
 */
export function maxInscribedRect(poly: Array<[number, number]>): { x: number; y: number; w: number; h: number } {
  const xs = poly.map((point) => point[0]);
  const ys = poly.map((point) => point[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  if (maxX - minX < 2 || maxY - minY < 2) return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };

  // 某条竖线 x 与多边形的交段（可能有多个，取并集后的总跨度）
  const spanAt = (x: number): { top: number; bottom: number } | null => {
    const hits: number[] = [];
    for (let i = 0; i < poly.length; i += 1) {
      const [x1, y1] = poly[i];
      const [x2, y2] = poly[(i + 1) % poly.length];
      if ((x1 <= x && x2 >= x) || (x2 <= x && x1 >= x)) {
        if (Math.abs(x2 - x1) < 1e-9) {
          hits.push(y1, y2);
        } else {
          const t = (x - x1) / (x2 - x1);
          hits.push(y1 + t * (y2 - y1));
        }
      }
    }
    if (hits.length < 2) return null;
    return { top: Math.min(...hits), bottom: Math.max(...hits) };
  };

  const STEPS = 160;
  let best = { x: minX, y: minY, w: 0, h: 0, area: 0 };
  for (let i = 0; i <= STEPS; i += 1) {
    const left = minX + ((maxX - minX) * i) / STEPS;
    for (let j = i + 1; j <= STEPS; j += 1) {
      const right = minX + ((maxX - minX) * j) / STEPS;
      if ((right - left) * (maxY - minY) <= best.area) continue;
      const spanLeft = spanAt(left);
      const spanRight = spanAt(right);
      if (!spanLeft || !spanRight) continue;
      const top = Math.max(spanLeft.top, spanRight.top);
      const bottom = Math.min(spanLeft.bottom, spanRight.bottom);
      if (bottom <= top) continue;
      const area = (right - left) * (bottom - top);
      if (area > best.area) best = { x: left, y: top, w: right - left, h: bottom - top, area };
    }
  }
  return { x: Math.round(best.x), y: Math.round(best.y), w: Math.round(best.w), h: Math.round(best.h) };
}

export function computePageCells(config: PageGeometryConfig, layoutId: string): PageCell[] {
  const layout = PAGE_LAYOUTS[layoutId];
  if (!layout) throw new Error(`未知版式 ${layoutId}`);

  // 2026-11-24：支持列/行权重（大格压场）与「准出血」边距
  const margin = Math.max(0, Math.round(config.margin * (layout.marginScale ?? 1)));
  const areaW = config.pageW - margin * 2;
  const areaH = config.pageH - config.band - margin * 2;

  const sized = (total: number, count: number, weights?: number[]) => {
    const usable = total - config.gap * (count - 1);
    const list = weights && weights.length === count ? weights : Array(count).fill(1);
    const sum = list.reduce((acc, value) => acc + value, 0) || count;
    return list.map((weight) => (usable * weight) / sum);
  };

  const cols = sized(areaW, layout.cols, layout.colWeights);
  const rows = sized(areaH, layout.rows, layout.rowWeights);
  const colOffsets = cols.map((_, index) => cols.slice(0, index).reduce((acc, w) => acc + w, 0) + config.gap * index);
  const rowOffsets = rows.map((_, index) => rows.slice(0, index).reduce((acc, h) => acc + h, 0) + config.gap * index);

  return layout.cells.map(([gx, gy, gw, gh], index) => {
    const w = cols.slice(gx, gx + gw).reduce((acc, value) => acc + value, 0) + config.gap * (gw - 1);
    const h = rows.slice(gy, gy + gh).reduce((acc, value) => acc + value, 0) + config.gap * (gh - 1);
    const x = Math.round(margin + colOffsets[gx]);
    const y = Math.round(config.band + margin + rowOffsets[gy]);
    const cellW = Math.round(w);
    const cellH = Math.round(h);
    const seamClip = layout.seamClampCells?.includes(index) ?? false;
    const seamStart = layout.seamStartCells?.includes(index) ?? false;

    /*
     * 不规则格子：顶点是「格子内 0~1」，转成页面绝对像素。
     * 只写了 seam（没写 polys）的版式，默认用整块矩形当底 —— 斜边由下面的 seam 裁剪推出来，
     * 这样新增斜切模板时不用手抄一堆顶点。
     */
    /*
     * 斜缝版式的底多边形（2026-12-01 修正）：
     * 左侧格必须**一直画到斜缝右边**才裁得出斜边 —— 早前用「格子自己的矩形」当底，
     * 矩形右缘本来就落在缝左边（28+491=519 < 缝≈545），clamp 永不生效，
     * 于是非主格看着还是方角、缝里留一条越来越宽的空白。
     * 所以这里把缝左侧格的右缘拉到页面右边、缝右侧格的左缘拉到页面左边，再交给 seam 裁。
     */
    let polyRaw = layout.polys?.[index] ?? null;
    if (!polyRaw && layout.seam && (seamClip || seamStart)) {
      // 注意：这里要写「格子内 0~1」的相对坐标（下面统一乘 cellW/cellH），不是页面像素
      if (seamClip) {
        const farRight = (config.pageW - margin - x) / cellW;
        polyRaw = [[0, 0], [farRight, 0], [farRight, 1], [0, 1]];
      } else {
        const farLeft = (margin - x) / cellW;
        polyRaw = [[farLeft, 0], [1, 0], [1, 1], [farLeft, 1]];
      }
    }
    let poly = Array.isArray(polyRaw)
      ? polyRaw.map(([u, v]) => [Math.round(x + u * cellW), Math.round(y + v * cellH)] as [number, number])
      : undefined;
    if (poly && layout.seam && (seamClip || seamStart)) {
      const contentTop = config.band + margin;
      const contentBottom = config.band + config.pageH - config.band - margin;
      const spanPx = Math.max(1, contentBottom - contentTop);
      const atSeam = (yy: number) => {
        const t = Math.min(1, Math.max(0, (yy - contentTop) / spanPx));
        return config.pageW * (layout.seam!.top + (layout.seam!.bottom - layout.seam!.top) * t);
      };
      /*
       * 斜缝留白 = 格间距（可配）：两侧各退让 seamGap/2，合起来就是一个 gutter。
       * seamClampCells（缝左侧）用 min 裁右缘；seamStartCells（缝右侧）用 max 推左缘。
       */
      const seamGap = layout.seamGap ?? config.gap;
      const half = seamGap / 2;
      poly = poly.map(([px, py]) => {
        const edge = atSeam(py);
        const x = seamClip ? Math.min(px, Math.round(edge - half)) : Math.max(px, Math.round(edge + half));
        return [x, py] as [number, number];
      });
    }
    const inset = poly ? maxInscribedRect(poly) : undefined;
    return { x, y, w: cellW, h: cellH, ...(poly ? { poly } : {}), ...(inset ? { inset } : {}) };
  });
}

/**
 * 这一格该用什么分辨率出图。
 *
 * 规则：格子像素 × scale 超采样，但要**夹住**——否则 1 格满版会算出 2368×3292（7.8MP），
 * 8GB 显存直接 OOM，出图时间也翻倍。约束：
 * - 长边 ≤ 1536（够 1080 宽的成片用，再大是浪费）
 * - 短边 ≥ 640（小格也不能糊）
 * - 偶数（libx264 要求）
 */
export function panelCanvasFor(cell: PageCell, scale = 2): [number, number] {
  const MAX_LONG = 1536;
  const MIN_SHORT = 640;
  /*
   * 斜切格（2026-12-01）：按**多边形内最大矩形**算出图分辨率。
   * 按外接矩形算的话，画面会按整块画布构图，但可见区只占其中一部分，
   * 打出来的图在页面上就被裁掉一角（左列的格子尤其明显）。
   */
  const basis = cell.inset && cell.inset.w > 8 && cell.inset.h > 8 ? cell.inset : cell;
  let w = even(basis.w * scale);
  let h = even(basis.h * scale);
  const long = Math.max(w, h);
  if (long > MAX_LONG) {
    const k = MAX_LONG / long;
    w = even(w * k);
    h = even(h * k);
  }
  const short = Math.min(w, h);
  if (short < MIN_SHORT) {
    const k = MIN_SHORT / short;
    w = even(w * k);
    h = even(h * k);
  }
  return [w, h];
}

export interface PlannedPage {
  page: number;
  layout: string;
  cells: PageCell[];
  /** 每格出图分辨率（按 cells 顺序对应 pages[].panels） */
  canvases: Array<[number, number]>;
}

/**
 * 为一组页规划版式与单格画布。
 *
 * 规则：
 * - 页上显式写了 `layout` 且格数匹配 → 用它
 * - 否则用 `defaults[格数]`，再否则 `layoutsForCount` 第一项
 * - 格子数必须等于面板数，否则报错（不静默糊）
 */
export function planPages(
  pages: ComicPage[],
  config: PageGeometryConfig = DEFAULT_PAGE_GEOMETRY,
): PlannedPage[] {
  return pages.map((page) => {
    const count = page.panels.length;
    const wanted = (page as { layout?: string }).layout?.trim();
    const candidates = layoutsForCount(count);
    let layoutId = '';
    if (wanted && PAGE_LAYOUTS[wanted] && PAGE_LAYOUTS[wanted].cells.length === count) layoutId = wanted;
    else if (config.defaults?.[String(count)]) layoutId = config.defaults[String(count)];
    else layoutId = candidates[0];
    if (!PAGE_LAYOUTS[layoutId]) {
      throw new Error(`第 ${page.page} 页 ${count} 格没有可用版式（可用：${candidates.join(', ') || '无'}）`);
    }
    const cells = computePageCells(config, layoutId);
    return {
      page: page.page,
      layout: layoutId,
      cells,
      canvases: cells.map((cell) => panelCanvasFor(cell, config.scale ?? 2)),
    };
  });
}

/** 把规划结果写回 spec：pages[].layout / pages[].cells + panels[].canvas。 */
export function applyPagePlan(spec: ComicSpec, plans: PlannedPage[]): ComicSpec {
  const canvasById = new Map<string, [number, number]>();
  const pages = spec.pages.map((page) => {
    const plan = plans.find((item) => item.page === page.page);
    if (!plan) return page;
    page.panels.forEach((id, index) => {
      const canvas = plan.canvases[index];
      if (canvas) canvasById.set(id, canvas);
    });
    return { ...page, layout: plan.layout, cells: plan.cells } as ComicPage;
  });
  const panels = spec.panels.map((panel) => {
    const canvas = canvasById.get(panel.id);
    if (!canvas) return panel;
    return { ...panel, canvas: { width: canvas[0], height: canvas[1] } };
  });
  return { ...spec, pages, panels };
}


/** 从项目的 layout.json 取页面几何配置（缺字段走默认）。 */
export function geometryFromLayout(layout: Layout | null | undefined): PageGeometryConfig {
  const page = layout?.page;
  return {
    pageW: page?.width ?? DEFAULT_PAGE_GEOMETRY.pageW,
    pageH: page?.height ?? DEFAULT_PAGE_GEOMETRY.pageH,
    margin: layout?.margin ?? DEFAULT_PAGE_GEOMETRY.margin,
    gap: layout?.gap ?? DEFAULT_PAGE_GEOMETRY.gap,
    band: layout?.caption_band ?? DEFAULT_PAGE_GEOMETRY.band,
    defaults: layout?.defaults ?? DEFAULT_PAGE_GEOMETRY.defaults,
    scale: DEFAULT_PAGE_GEOMETRY.scale,
  };
}

/** 一步到位：读 spec.pages + layout → 写回 pages[].layout/cells 与 panels[].canvas。 */
export function planProjectPages(spec: ComicSpec, layout: Layout | null | undefined): ComicSpec {
  const config = geometryFromLayout(layout);
  return applyPagePlan(spec, planPages(spec.pages, config));
}
