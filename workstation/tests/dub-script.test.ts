/**
 * 有声漫画的时间轴和参考音配置。运行：node tests/dub-script.test.ts
 */
import { buildCues, exportBlockers, rowStatus, sameWeightVersion, unplacedPanels, weightVersion } from "../packages/core/src/dub/script.ts";
import { parseInferRef, refProblems } from "../packages/core/src/dub/ref.ts";
import type { ComicSpec } from "../packages/core/src/comic/types.ts";
import type { Cue, DubBinding } from "../packages/core/src/dub/types.ts";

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
    console.log(`  ✗ ${name}\n      期望 ${e}\n      实际 ${a}`);
  }
}

const spec: ComicSpec = {
  character_tag: "ume",
  style_tag: "comic_panel",
  negative_tag: "panel",
  panels: [
    { id: "p01", scene: "a", dialogue: [{ kind: "narration", text: "旁白" }] },
    { id: "p02", scene: "b", dialogue: [{ kind: "speech", text: "原句" }] },
    { id: "p03", scene: "c" },
    { id: "p99", scene: "unused" },
  ],
  pages: [
    { page: 2, caption: "后", panels: ["p02"], dialogue: { p02: [{ kind: "thought", text: "追加" }] } },
    { page: 1, caption: "前", panels: ["p01", "p03"] },
  ],
};

console.log("buildCues");
const cues = buildCues(spec);
check(
  "页码在前，格内先自己的气泡再追加",
  cues.map((cue) => [cue.page, cue.panel, cue.index, cue.text, cue.silent]),
  [
    [1, "p01", 0, "旁白", false],
    [1, "p03", -1, "", true],
    [2, "p02", 0, "原句", false],
    [2, "p02", 1, "追加", false],
  ],
);
check("没入页的格", unplacedPanels(spec), ["p99"]);
const styled = structuredClone(spec);
styled.dialogueDefaults = { font_size: 28, font_family: "songti", bubble_style: "ellipse" };
styled.panels[1].dialogueDefaults = { font_size: 20, bubble_style: "box" };
styled.panels[1].dialogue![0].bubble_style = "burst";
check("配音气泡优先级：单句 > 分格 > 全局，页内追加对白同样继承",
  buildCues(styled).filter(cue => cue.panel === "p02")[0].bubbles.map(b => [b.bubble_style, b.font_size, b.font_family]),
  [["burst", 20, "songti"], ["box", 20, "songti"]]);

const spoken = cues.find((cue) => cue.panel === "p02" && cue.index === 0) as Cue;
const binding: DubBinding = { panel: "p02", index: 0, text: "原句", speaker: "ume" };
check(
  "原文一致且权重在",
  rowStatus(spoken, binding, { speaker: { name: "佑芽", gpt: "a", sovits: "b" }, filesReady: true, fileReason: "" }, true).status,
  "ready",
);
check(
  "台词改了视为没绑定",
  rowStatus(
    { ...spoken, text: "新句" },
    binding,
    { speaker: { name: "佑芽", gpt: "a", sovits: "b" }, filesReady: true, fileReason: "" },
    true,
  ).status,
  "stale",
);
check("没选人", rowStatus(spoken, undefined, undefined, true).status, "unbound");
check("缺图", rowStatus(spoken, binding, undefined, false).status, "missing-image");

const silent = cues.find((cue) => cue.silent) as Cue;
const rows = [
  { ...silent, speaker: "", speakerName: "", status: "silent" as const, reason: "", tone: "" },
  {
    ...spoken,
    speaker: "",
    speakerName: "",
    status: "unbound" as const,
    reason: "没选说话人",
    tone: "",
  },
];
check("导出拦住缺绑定，无对白不拦", exportBlockers(rows, []).length, 1);

console.log("weights");
check("v2 对得上", sameWeightVersion("D:/GPT_weights_v2/a.ckpt", "D:/SoVITS_weights_v2/a.pth"), true);
check("v2 和 v4 对不上", sameWeightVersion("D:/GPT_weights_v2/a.ckpt", "D:/SoVITS_weights_v4/a.pth"), false);
check("目录版本", weightVersion("D:/GPT_weights_v2ProPlus/a.ckpt"), "v2ProPlus");

console.log("ref");
const parsed = parseInferRef(`
custom:
  ref_audio_path: D:/voices/ref.wav
  prompt_text: "你好"
  prompt_lang: zh
v2:
  device: cpu
`);
check("读到参考音", parsed.refAudioPath, "D:/voices/ref.wav");
check("读到参考文本", parsed.promptText, "你好");
check("缺文件", refProblems(parsed, () => false)[0].includes("不存在"), true);
check(
  "缺字段",
  refProblems(parseInferRef("custom:\n  device: cuda\n"), () => true).length,
  3,
);

console.log(`\n${pass} 通过，${fail} 失败`);
if (fail) process.exit(1);
