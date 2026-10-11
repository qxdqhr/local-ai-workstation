/**
 * 对白落点的拖动换算 —— 纯函数，不依赖 React/DOM。
 *
 * 单独成文件的原因：
 *   1. 能在 node 里直接跑测试（气泡坐标错一位看不出来，但写错了整块对白会跑到格子外）；
 *   2. 这些值最终会原样交给 scripts/comic/comic.py 当比例用，
 *      所以「输出的坐标一定合法」这条必须能验证，而不是靠肉眼拖一拖。
 *
 * 坐标约定与落版脚本一致：格子内 0~1 的比例。
 *   at   = 气泡区域左上角
 *   size = 气泡区域宽高
 *   tail = 尾巴尖位置
 */

export type Point = [number, number];

/**
 * 鼠标像素位置 -> 0~1 比例坐标。
 *
 * 传进来的必须是**相对图片显示矩形**的偏移，不是相对容器：
 * 图片用 object-fit: contain，容器上下会留边，拿容器尺寸算就偏了。
 */
export function normFromLocal(localX: number, localY: number, width: number, height: number): Point {
  if (!(width > 0) || !(height > 0)) return [0, 0];
  return [clamp01(localX / width), clamp01(localY / height)];
}

/** 拖气泡本体：按左上角跟手，并夹回格子内。 */
export function clampAt(point: Point, size: Point): Point {
  // 先过一遍 clamp01：Math.max(0, NaN) 是 NaN，不加这步 NaN 会一路写进 comic.json，
  // 落版脚本拿到 NaN 直接算不出位置（这个 bug 是 bubble_probe 测出来的）。
  const x = clamp01(point[0]);
  const y = clamp01(point[1]);
  const w = Number.isFinite(size[0]) ? size[0] : 0;
  const h = Number.isFinite(size[1]) ? size[1] : 0;
  // 气泡比格子还大时 1-w 为负，用 max(0, …) 兜住，避免出现负上限
  return [round2(Math.min(Math.max(0, 1 - w), x)), round2(Math.min(Math.max(0, 1 - h), y))];
}

/** 拖尾巴尖：只夹到 0~1，允许它压在气泡上（尾巴本来就该指向说话的人）。 */
export function clampPoint(point: Point): Point {
  return [round2(clamp01(point[0])), round2(clamp01(point[1]))];
}

/** 按拖动类型分派：拖框改 at，拖圆点改 tail。 */
export function dragResult(kind: "box" | "tail", point: Point, size: Point): Point {
  return kind === "tail" ? clampPoint(point) : clampAt(point, size);
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
