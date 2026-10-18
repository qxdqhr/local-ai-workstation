/**
 * 对白落点拖动换算的边界行为。运行：node tests/dialogue-drag.test.ts
 *
 * 这些函数决定「拖出来的坐标」是否始终合法，
 * 因为落版脚本 scripts/comic/comic.py 会直接拿 at/size/tail 当比例用。
 */
import { atFromCenter, clampAt, clampPoint, dragResult, followOrigin, followTransform, normFromLocal, resizeAboutCenter, resizeBox } from "../packages/ui/src/comic/dialogue-drag.ts";
import type { Point } from "../packages/ui/src/comic/dialogue-drag.ts";

let pass = 0;
let fail = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    pass++;
    console.log(`  ✓ ${name}  -> ${a}`);
  } else {
    fail++;
    console.log(`  ✗ ${name}  期望 ${e}，实际 ${a}`);
  }
}

console.log("normFromLocal（相对图片显示矩形的像素 -> 0~1 比例）");
check("正中", normFromLocal(300, 400, 600, 800), [0.5, 0.5]);
check("左上角", normFromLocal(0, 0, 600, 800), [0, 0]);
check("右下角", normFromLocal(600, 800, 600, 800), [1, 1]);
check("超出右边被夹住", normFromLocal(900, 400, 600, 800), [1, 0.5]);
check("负偏移被夹住", normFromLocal(-50, -50, 600, 800), [0, 0]);
check("尺寸为 0 时返回 0（不会除出 NaN）", normFromLocal(100, 100, 0, 0), [0, 0]);
// normFromLocal 不取整（取整由 clampAt/clampPoint 负责），所以这里保留原始精度
check("NaN 被夹成 0，Y 保留原始精度", normFromLocal(NaN, 100, 600, 800), [0, 0.125]);
// 注：100/800 = 0.125，round2 后是 0.13（四舍五入到两位）

console.log("\nclampAt（拖气泡本体：按左上角跟手 + 夹回格内）");
check("中间自由移动", clampAt([0.3, 0.4], [0.5, 0.2]), [0.3, 0.4]);
check("拖到右下：右上角不越界", clampAt([0.95, 0.95], [0.5, 0.2]), [0.5, 0.8]);
check("拖到左上：夹到 0", clampAt([-0.2, -0.1], [0.5, 0.2]), [0, 0]);
check("气泡比格子还宽时取 0（不出现负上限）", clampAt([0.5, 0.5], [1.4, 0.2]), [0, 0.5]);
check("四舍五入到两位", clampAt([0.123456, 0.987654], [0.1, 0.1]), [0.12, 0.9]);

console.log("\nclampPoint（拖尾巴尖：只夹 0~1，允许压在气泡上）");
check("格内自由", clampPoint([0.7, 0.6]), [0.7, 0.6]);
check("超出右下被夹到 1", clampPoint([1.5, 2]), [1, 1]);
check("负值被夹到 0", clampPoint([-1, -1]), [0, 0]);
check("NA 处理", clampPoint([NaN, 0.5]), [0, 0.5]);

console.log("\ndragResult（按拖动类型分派）");
check("box 走 clampAt", dragResult("box", [0.9, 0.9], [0.5, 0.2]), [0.5, 0.8]);
check("tail 走 clampPoint", dragResult("tail", [0.9, 0.9], [0.5, 0.2]), [0.9, 0.9]);

console.log("\n键盘微调（P0-3：方向键走的是同一套钳制）");
// comic-panels.tsx 的 nudge() 就是「先加步长，再交给 dragResult」，这里复现同一算式
const nudge = (kind: "box" | "tail", p: Point, d: Point, size: Point): Point =>
  dragResult(kind, [p[0] + d[0], p[1] + d[1]], size);
const SIZE: Point = [0.58, 0.18];
check("tail → 右移一步 0.01", nudge("tail", [0.5, 0.5], [0.01, 0], SIZE), [0.51, 0.5]);
check("tail → 上移一步", nudge("tail", [0.5, 0.5], [0, -0.01], SIZE), [0.5, 0.49]);
check("Shift 步长 0.05", nudge("tail", [0.5, 0.5], [0.05, 0], SIZE), [0.55, 0.5]);
check("box → 右移不越界（at.x + w <= 1）", nudge("box", [0.42, 0.8], [0.01, 0], SIZE), [0.42, 0.8]);
check("box → 左移夹到 0", nudge("box", [0.02, 0.5], [-0.05, 0], SIZE), [0, 0.5]);
check("tail 越界仍夹回 1", nudge("tail", [0.99, 0.5], [0.05, 0], SIZE), [1, 0.5]);
check("连续两次不越界", nudge("box", nudge("box", [0.40, 0.79], [0.01, 0.01], SIZE), [0.01, 0.01], SIZE), [0.42, 0.81]);

console.log("\natFromCenter（拖框：中心跟手，写回的仍是左上角）");
const SIZE_C: Point = [0.4, 0.2];
check("中心在 0.5,0.5 → 左上角 0.3,0.4", atFromCenter([0.5, 0.5], SIZE_C), [0.3, 0.4]);
check("从框内偏上抓起：位移加在中心上，左上角同步平移", atFromCenter([0.5 + 0.1, 0.5 + 0.05], SIZE_C), [0.4, 0.45]);
check("中心拖到右下：整框夹在格内", atFromCenter([0.95, 0.95], SIZE_C), [0.6, 0.8]);
check("中心拖到左上：夹到 0", atFromCenter([-0.2, -0.2], SIZE_C), [0, 0]);
check("中心是 NaN 时不会写出 NaN", atFromCenter([NaN, 0.5], SIZE_C), [0, 0.4]);

console.log("\nresizeBox（拖边：对边钉住）");
const AT: Point = [0.2, 0.3];
const SZ: Point = [0.4, 0.2];
check("右边拉到 0.8，左边不动", resizeBox("e", [0.8, 0.4], AT, SZ), { at: [0.2, 0.3], size: [0.6, 0.2] });
check("右边不能伸出格子", resizeBox("e", [1.4, 0.4], AT, SZ), { at: [0.2, 0.3], size: [0.8, 0.2] });
check("右边不能缩到最小宽度以内", resizeBox("e", [0.21, 0.4], AT, SZ), { at: [0.2, 0.3], size: [0.06, 0.2] });
check("左边往左拉，右边钉在 0.6", resizeBox("w", [0.1, 0.4], AT, SZ), { at: [0.1, 0.3], size: [0.5, 0.2] });
check("上边往上拉，下边钉在 0.5", resizeBox("n", [0.3, 0.1], AT, SZ), { at: [0.2, 0.1], size: [0.4, 0.4] });
check("右下角同时改宽和高", resizeBox("se", [0.9, 0.7], AT, SZ), { at: [0.2, 0.3], size: [0.7, 0.4] });
check("指针是 NaN 时夹到 0，不写出 NaN", resizeBox("nw", [NaN, NaN], AT, SZ), { at: [0, 0], size: [0.6, 0.5] });

console.log("\nresizeAboutCenter（Alt+方向键：以中心为锚改大小）");
check("加宽 0.1，中心仍在 0.4,0.4", resizeAboutCenter(AT, SZ, 0.1, 0), { at: [0.15, 0.3], size: [0.5, 0.2] });
check("缩到最小宽度，中心不变", resizeAboutCenter(AT, SZ, -1, 0), { at: [0.37, 0.3], size: [0.06, 0.2] });
check("贴右边缘时加宽被中心两侧的空间挡住", resizeAboutCenter([0.8, 0.3], [0.2, 0.2], 0.2, 0), { at: [0.8, 0.3], size: [0.2, 0.2] });

console.log("\n与落版脚本的一致性：坐标必须落在 [0,1] 且 at+size 不越界");
const cases: [number, number][] = [
  [0, 0],
  [1, 1],
  [0.5, 0.5],
  [-3, 7],
  [NaN, 0.5],
];
for (const point of cases) {
  const size: [number, number] = [0.58, 0.18];
  const at = clampAt(point, size);
  const ok = at[0] >= 0 && at[1] >= 0 && at[0] + size[0] <= 1.0001 && at[1] + size[1] <= 1.0001;
  check(`输入 [${point}] -> at=[${at}] 且 at+size 在格内`, ok, true);
}

/*
 * 真气泡预览图的「跟随变换」。
 *
 * 这张图是服务端画的（和成品同一份代码），拖动期间来不及重画，就先把它按
 * 旧矩形→新矩形做仿射变换跟着指针走。写错一位看不出，但整条气泡会飞出去，
 * 所以这里把几组典型值钉住。
 */
console.log("\nfollowTransform（真图跟着指针走）");
const BOX = { width: 600, height: 780 };
check("已经对齐 → 不变换", followTransform({ at: [0.2, 0.6], size: [0.5, 0.16] }, { at: [0.2, 0.6], size: [0.5, 0.16] }, BOX), undefined);
check("纯平移 0.1/0.1 → 60px/78px", followTransform({ at: [0.2, 0.6], size: [0.5, 0.16] }, { at: [0.3, 0.7], size: [0.5, 0.16] }, BOX), "translate(60px, 78px) scale(1, 1)");
check("宽高加倍 → scale(2,2)", followTransform({ at: [0.2, 0.6], size: [0.2, 0.1] }, { at: [0.2, 0.6], size: [0.4, 0.2] }, BOX), "translate(0px, 0px) scale(2, 2)");
check("边移动边缩放", followTransform({ at: [0.2, 0.6], size: [0.2, 0.1] }, { at: [0.3, 0.6], size: [0.4, 0.1] }, BOX), "translate(60px, 0px) scale(2, 1)");
check("旧宽度为 0 → 不冒险变换", followTransform({ at: [0.2, 0.6], size: [0, 0.1] }, { at: [0.3, 0.6], size: [0.4, 0.1] }, BOX), undefined);
check("极端放大被夹到 20 倍", followTransform({ at: [0, 0], size: [0.001, 0.1] }, { at: [0, 0], size: [0.9, 0.1] }, BOX)?.includes("scale(20, 1)"), true);
check("极小位移（不足 1px）不产生变换", followTransform({ at: [0.2, 0.6], size: [0.5, 0.16] }, { at: [0.2005, 0.6], size: [0.5, 0.16] }, BOX), undefined);
check("transform-origin 落在旧左上角（显示像素）", followOrigin({ at: [0.25, 0.5] }, BOX), "150px 390px");

console.log(`\n通过 ${pass}，失败 ${fail}`);
process.exit(fail ? 1 : 0);
