/**
 * 「这次改动会不会影响拼页」的指纹。运行：node tests/compose-fingerprint.test.ts
 *
 * 这个指纹决定「保存之后要不要自动重拼页」。它错的方向有两个，都很难看：
 *   漏字段 → 改了那个字段、成品不更新（正是「我调了台词框、成品不动」那个 bug）；
 *   多字段 → 改个剧情提示词也整页重写，成品页 mtime 乱跳。
 * 所以两个方向都要有断言。
 */
import { composeFingerprint } from "../packages/ui/src/comic/compose-fingerprint.ts";
import type { SpecLike } from "../packages/ui/src/comic/compose-fingerprint.ts";

let pass = 0;
let fail = 0;
function check(name: string, actual: unknown, expected: unknown) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    pass++;
    console.log(`  ✓ ${name}`);
  } else {
    fail++;
    console.log(`  ✗ ${name}  期望 ${e}，实际 ${a}`);
  }
}

const base = (): SpecLike => ({
  panels: [
    {
      id: "p01",
      scene: "她在门口喊人",
      dialogue: [{ kind: "speech", at: [0.1, 0.6], size: [0.5, 0.12], tail: [0.4, 0.4], text: "早上好" }],
    },
    { id: "p02", scene: "她在楼梯上", dialogue: [] },
  ],
  pages: [
    { page: 1, caption: "第1页", panels: ["p01", "p02"] },
    { page: 2, caption: "第2页", panels: ["p02", "p01"], dialogue: { p02: [{ text: "画外音", at: [0.2, 0.1], size: [0.4, 0.1] }] } },
  ],
});

const LAYOUT = { panel_size: [600, 780], font_sizes: { speech: 30 } };

console.log("会改变成品页的字段 —— 指纹必须跟着变");
const changes: [string, (spec: SpecLike) => void][] = [
  ["对白位置 at", (s) => void (s.panels![0].dialogue![0].at = [0.2, 0.6])],
  ["对白大小 size", (s) => void (s.panels![0].dialogue![0].size = [0.6, 0.2])],
  ["尾巴终点 tail", (s) => void (s.panels![0].dialogue![0].tail = [0.5, 0.5])],
  ["尾巴起点 tail_from", (s) => void (s.panels![0].dialogue![0].tail_from = [0.4, 0.5])],
  ["尾巴粗细 tail_width", (s) => void (s.panels![0].dialogue![0].tail_width = 0.08)],
  ["关掉尾巴 no_tail", (s) => void (s.panels![0].dialogue![0].no_tail = true)],
  ["关掉白底 no_fill", (s) => void (s.panels![0].dialogue![0].no_fill = true)],
  ["台词文字", (s) => void (s.panels![0].dialogue![0].text = "晚上好")],
  ["气泡类型 kind", (s) => void (s.panels![0].dialogue![0].kind = "thought")],
  ["气泡样式", (s) => void (s.panels![0].dialogue![0].bubble_style = "burst")],
  ["气泡边框粗细", (s) => void (s.panels![0].dialogue![0].border_width = 8)],
  ["气泡字体", (s) => void (s.panels![0].dialogue![0].font_family = "songti")],
  ["项目对白默认", (s) => void (s.dialogueDefaults = { font_size: 28 })],
  ["分格对白覆盖", (s) => void (s.panels![0].dialogueDefaults = { bubble_style: "ellipse" })],
  ["气泡字号", (s) => void (s.panels![0].dialogue![0].font_size = 12)],
  ["日文成片用的中文 zh", (s) => void (s.panels![0].dialogue![0].zh = "早上好")],
  ["新增一条对白", (s) => void s.panels![1].dialogue!.push({ text: "喂" })],
  ["删掉一条对白", (s) => void (s.panels![0].dialogue = [])],
  ["页标题 caption", (s) => void (s.pages![0].caption = "第 1 页 · 清晨")],
  ["分页结构（哪格在哪页）", (s) => void (s.pages![0].panels = ["p02", "p01"])],
  ["页级追加的气泡", (s) => void (s.pages![1].dialogue!.p02[0].at = [0.3, 0.1])],
  [
    "页级气泡整条删掉",
    (s) => {
      delete s.pages![1].dialogue;
    },
  ],
];
for (const [name, mutate] of changes) {
  const spec = base();
  const before = composeFingerprint(spec, LAYOUT);
  mutate(spec);
  check(name, composeFingerprint(spec, LAYOUT) !== before, true);
}

console.log("\n只有一个影响拼页的字段变了，别的没变 —— 不能误报");
check("布局参数变了", composeFingerprint(base(), { ...LAYOUT, panel_size: [640, 800] }) !== composeFingerprint(base(), LAYOUT), true);
check("同一份 spec 两次结果相同", composeFingerprint(base(), LAYOUT), composeFingerprint(base(), LAYOUT));
check("键顺序不影响结论（页级 dialogue 的键序）", (() => {
  const a = base();
  const b = base();
  b.pages![1].dialogue = {
    p02: [{ text: "画外音", at: [0.2, 0.1], size: [0.4, 0.1] }],
    p01: [{ text: "另一条", at: [0.1, 0.1], size: [0.4, 0.1] }],
  };
  a.pages![1].dialogue = {
    p01: [{ text: "另一条", at: [0.1, 0.1], size: [0.4, 0.1] }],
    p02: [{ text: "画外音", at: [0.2, 0.1], size: [0.4, 0.1] }],
  };
  return composeFingerprint(a, LAYOUT) === composeFingerprint(b, LAYOUT);
})(), true);

console.log("\n不该触发重拼的字段：指纹保持不变");
const inert: [string, (spec: SpecLike) => void][] = [
  ["剧情段 scene（只影响出图）", (s) => void (s.panels![0].scene = "换一个画面描述")],
  ["格标题 title", (s) => void (s.panels![0].title = "叫人")],
  ["全篇种子 seed", (s) => void (s.seed = 12345)],
  ["人设段 persona", (s) => void (s.persona = "red hair")],
  ["负向 negative", (s) => void (s.negative = "lowres")],
  ["LoRA 清单", (s) => void (s.loras = [{ name: "x.safetensors" }])],
];
for (const [name, mutate] of inert) {
  const spec = base();
  const before = composeFingerprint(spec, LAYOUT);
  mutate(spec);
  check(name, composeFingerprint(spec, LAYOUT), before);
}

check("空 spec 给空串（还没加载完时不该和别的状态相等）", composeFingerprint(null, LAYOUT), "");

console.log(`\n通过 ${pass}，失败 ${fail}`);
process.exit(fail ? 1 : 0);
