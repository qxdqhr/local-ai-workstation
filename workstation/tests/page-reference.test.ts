/**
 * 验证「本页统一参考」与「ref: 设定图」的解析 —— 不烧 GPU，直接调用真实函数。
 *
 * 这是关键路径：参考值可能是格 id（"p01"）、设定图（"ref:saki"）或空（本格自己的图）。
 * 三种都要落到正确的路径，且**页级只在逐格没填时生效**。
 */
import { resolveGeneration } from "../packages/core/src/comic/compile.ts";
import type { PromptLibrary } from "../packages/core/src/comic/types.ts";

let pass = 0;
let fail = 0;
const check = (name: string, actual: unknown, expected: unknown) => {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name}\n      期望 ${e}\n      实际 ${a}`); }
};

const lib = {
  model: {},
  sampling: {},
  canvas: {},
  character: {},
  style: {},
  negative: {},
} as unknown as PromptLibrary;

const mkSpec = (over: Record<string, unknown> = {}) => ({
  character_tag: "x",
  style_tag: "y",
  negative_tag: "z",
  panels: [
    { id: "p01", scene: "a" },
    { id: "p02", scene: "b" },
    { id: "p03", scene: "c" },
    { id: "p04", scene: "d" },
  ],
  pages: [{ page: 1, panels: ["p01", "p02"] }, { page: 2, panels: ["p03", "p04"] }],
  ...over,
});

console.log("A) 页级参考：逐格没填时，本页所有格都拿到同一个值");
{
  const spec = mkSpec({ generation: { mode: "img2img" }, pages: [
    { page: 1, panels: ["p01", "p02"], reference: "p01" },
    { page: 2, panels: ["p03", "p04"], reference: "ref:sheet" },
  ]});
  const r1 = resolveGeneration(lib, spec as never, spec.panels[0]); // p01
  const r2 = resolveGeneration(lib, spec as never, spec.panels[1]); // p02
  check("p01 拿到页级参考 p01", r1.referencePanel, "p01");
  check("p02 也拿到同一个（这就是省掉三次填写的地方）", r2.referencePanel, "p01");
  const r3 = resolveGeneration(lib, spec as never, spec.panels[2]); // p03 在第 2 页
  check("第 2 页拿到设定图 ref:sheet", r3.referencePanel, "ref:sheet");
}

console.log("\nB) 逐格覆盖优先于页级");
{
  const spec = mkSpec({ generation: { mode: "img2img" }, pages: [
    { page: 1, panels: ["p01", "p02"], reference: "p01" },
  ]});
  (spec.panels[1] as { reference_panel?: string }).reference_panel = "ref:mine"; // p02 自己点名
  const r = resolveGeneration(lib, spec as never, spec.panels[1]);
  check("p02 用逐格的 ref:mine，而不是页级的 p01", r.referencePanel, "ref:mine");
}

console.log("\nC) 没设页级也没设逐格 → undefined（= 用本格自己的当前图）");
{
  const spec = mkSpec({ generation: { mode: "img2img" }, pages: [{ page: 1, panels: ["p01", "p02"] }] });
  const r = resolveGeneration(lib, spec as never, spec.panels[0]);
  check("referencePanel 为 undefined", r.referencePanel, undefined);
}

console.log("\nD) 不在任何页里的格也不能炸");
{
  const spec = mkSpec({ generation: { mode: "img2img" }, panels: [{ id: "p99", scene: "x" }], pages: [] });
  const r = resolveGeneration(lib, spec as never, spec.panels[0]);
  check("仍返回 undefined 而不是抛错", r.referencePanel, undefined);
  check("mode 仍是 img2img", r.mode, "img2img");
}

console.log("\nE) 空字符串的页级参考视为「没设」");
{
  const spec = mkSpec({ generation: { mode: "img2img" }, pages: [{ page: 1, panels: ["p01", "p02"], reference: "  " }] });
  const r = resolveGeneration(lib, spec as never, spec.panels[0]);
  check("空白参考不生效", r.referencePanel, undefined);
}

console.log("\nF) t2i 下参考值无害（不参与出图）");
{
  const spec = mkSpec({ pages: [{ page: 1, panels: ["p01", "p02"], reference: "p01" }] });
  const r = resolveGeneration(lib, spec as never, spec.panels[0]);
  check("mode 仍是 t2i（默认）", r.mode, "t2i");
}

console.log(`\n通过 ${pass}，失败 ${fail}`);
if (fail) process.exit(1);
