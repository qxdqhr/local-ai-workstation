/**
 * 对白落点拖动换算的边界行为。运行：node tests/dialogue-drag.test.ts
 *
 * 这些函数决定「拖出来的坐标」是否始终合法，
 * 因为落版脚本 scripts/comic/comic.py 会直接拿 at/size/tail 当比例用。
 */
import { clampAt, clampPoint, dragResult, normFromLocal } from "../components/dialogue-drag.ts";
import type { Point } from "../components/dialogue-drag.ts";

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

console.log(`\n通过 ${pass}，失败 ${fail}`);
process.exit(fail ? 1 : 0);
