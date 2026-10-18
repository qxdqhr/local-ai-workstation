/**
 * 对白落点的拖动换算 —— 纯函数，不依赖 React/DOM。
 *
 * 单独成文件的原因：
 *   1. 能在 node 里直接跑测试（气泡坐标错一位看不出来，但写错了整块对白会跑到格子外）；
 *   2. 这些值最终会原样交给 scripts/comic/comic.py 当比例用，
 *      所以「输出的坐标一定合法」这条必须能验证，而不是靠肉眼拖一拖。
 *
 * 坐标约定与落版脚本一致：格子内 0~1 的比例。
 *   at   = 气泡左上角（**就是成品里气泡本身的位置**，不是「可用区域」）
 *   size = 气泡宽高（同上，落版严格照它画）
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

/** 框的最小宽高（相对格子）。再小就点不中边，也夹不住文字。 */
export const MIN_BUBBLE = 0.06;

/** 拖气泡本体：按左上角跟手，并夹回格子内。键盘方向键仍走这条。 */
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

/** 按拖动类型分派：拖框（键盘）改 at，拖圆点改 tail。 */
export function dragResult(kind: "box" | "tail", point: Point, size: Point): Point {
  return kind === "tail" ? clampPoint(point) : clampAt(point, size);
}

/**
 * 指针拖框：跟手的是中心，不是左上角。
 * 传入的 center 是「起始中心 + 指针位移」，这样从框内任意一点抓起都不会跳。
 * 靠近格子边缘时中心会离开指针，换来整框仍留在格内。
 */
export function atFromCenter(center: Point, size: Point): Point {
  const w = Number.isFinite(size[0]) ? size[0] : 0;
  const h = Number.isFinite(size[1]) ? size[1] : 0;
  return clampAt([center[0] - w / 2, center[1] - h / 2], [w, h]);
}

export type ResizeEdge = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";

/**
 * 拖某一条边或一个角。对边钉住，被拖的边跟指针走。
 * 宽高不小于 MIN_BUBBLE，也不伸出格子。
 */
export function resizeBox(edge: ResizeEdge, pointer: Point, at: Point, size: Point): { at: Point; size: Point } {
  let x = clamp01(at[0]);
  let y = clamp01(at[1]);
  let w = Number.isFinite(size[0]) && size[0] > 0 ? size[0] : MIN_BUBBLE;
  let h = Number.isFinite(size[1]) && size[1] > 0 ? size[1] : MIN_BUBBLE;
  if (x + w > 1) w = Math.max(0, 1 - x);
  if (y + h > 1) h = Math.max(0, 1 - y);
  const right = x + w;
  const bottom = y + h;
  const px = clamp01(pointer[0]);
  const py = clamp01(pointer[1]);

  if (edge.includes("e")) w = clampSpan(px - x, 1 - x);
  if (edge.includes("w")) {
    const left = Math.max(0, Math.min(px, right - Math.min(MIN_BUBBLE, right)));
    x = left;
    w = right - left;
  }
  if (edge.includes("s")) h = clampSpan(py - y, 1 - y);
  if (edge.includes("n")) {
    const top = Math.max(0, Math.min(py, bottom - Math.min(MIN_BUBBLE, bottom)));
    y = top;
    h = bottom - top;
  }
  return { at: [round2(x), round2(y)], size: [round2(w), round2(h)] };
}

/**
 * 键盘改大小：以当前中心为锚放大或缩小。
 * 格子边缘放不下时，先把尺寸收到中心两侧还容得下的范围，再夹回格内。
 */
export function resizeAboutCenter(at: Point, size: Point, dw: number, dh: number): { at: Point; size: Point } {
  const w0 = Number.isFinite(size[0]) && size[0] > 0 ? size[0] : MIN_BUBBLE;
  const h0 = Number.isFinite(size[1]) && size[1] > 0 ? size[1] : MIN_BUBBLE;
  const cx = (Number.isFinite(at[0]) ? at[0] : 0) + w0 / 2;
  const cy = (Number.isFinite(at[1]) ? at[1] : 0) + h0 / 2;
  const w = clampSpan(w0 + (Number.isFinite(dw) ? dw : 0), Math.min(1, axisRoom(cx)));
  const h = clampSpan(h0 + (Number.isFinite(dh) ? dh : 0), Math.min(1, axisRoom(cy)));
  return { at: atFromCenter([cx, cy], [w, h]), size: [round2(w), round2(h)] };
}

/** 某一维上，中心两侧都能放下的最大长度。中心贴边时为 0。 */
function axisRoom(center: number): number {
  if (!Number.isFinite(center)) return 1;
  return 2 * Math.min(Math.max(0, center), Math.max(0, 1 - center));
}

/** proposed 夹到 [min(MIN_BUBBLE, room), room]。room 比最小值还小时，宁可缩小也不伸出格子。 */
function clampSpan(proposed: number, room: number): number {
  const cap = Number.isFinite(room) ? Math.max(0, room) : 0;
  const lo = Math.min(MIN_BUBBLE, cap);
  const p = Number.isFinite(proposed) ? proposed : lo;
  return Math.min(cap, Math.max(lo, p));
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * 真气泡预览图「还没跟上」时，先把它按「旧矩形 → 新矩形」做几何变换跟着指针走。
 *
 * 为什么需要：预览是服务端 PIL 画的（和成品同一份代码，所以不会分叉），
 * 但一次要起一个 Python 进程（约 300ms），拖动时不可能每帧都请求。
 * 于是拖动期间先把上一张真图按新矩形平移/缩放 —— 移动是精确的，
 * 缩放会把文字略微拉伸，松手后立刻换成真图。
 *
 * 返回 CSS transform 字符串（配合 `transform-origin: 旧左上角`），
 * 或者 undefined 表示「已经对齐，不用变换」。
 *
 * 单独放在这个文件里是因为它是纯几何：`transform` 写错一位看不出来，
 * 但整条气泡会飞出去 —— 必须有测试兜住（见 tests/dialogue-drag.test.ts）。
 */
export function followTransform(
  prev: { at: Point; size: Point },
  next: { at: Point; size: Point },
  box: { width: number; height: number },
): string | undefined {
  const [ox, oy] = prev.at;
  const [ow, oh] = prev.size;
  const [nx, ny] = next.at;
  const [nw, nh] = next.size;
  if (!(ow > 0) || !(oh > 0)) return undefined;
  const dx = (nx - ox) * box.width;
  const dy = (ny - oy) * box.height;
  // 极端缩放（从 1px 的框开始拖）会把整张图拉成噪点，夹一下
  const sx = Math.min(20, Math.max(0.05, nw / ow));
  const sy = Math.min(20, Math.max(0.05, nh / oh));
  if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.002 && Math.abs(sy - 1) < 0.002) {
    return undefined;
  }
  // 取整到两位：0.1*600 会算出 59.999999999999986，写进 CSS 又长又难看（也没必要）
  return `translate(${round2(dx)}px, ${round2(dy)}px) scale(${round2(sx)}, ${round2(sy)})`;
}

/** 变换的缩放要绕「旧矩形的左上角」，这个函数给出 transform-origin 的两个分量（显示像素）。 */
export function followOrigin(prev: { at: Point }, box: { width: number; height: number }): string {
  return `${prev.at[0] * box.width}px ${prev.at[1] * box.height}px`;
}
