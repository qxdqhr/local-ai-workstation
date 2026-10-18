/**
 * Live2D 预设、项目、抠图和 PSD 图层名。
 * 运行：node tests/live2d-project.test.ts
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { resolvePython } from "../packages/core/src/comic/python.ts";
import { exportBlocker, layerPrompt, referencePrompt } from "../packages/core/src/live2d/logic.ts";
import { getPreset, loadPresets } from "../packages/core/src/live2d/preset.ts";
import { createProject, projectView, readProject, updateProject, writeProject } from "../packages/core/src/live2d/project.ts";
import { projectDir } from "../packages/core/src/live2d/paths.ts";
import { runPythonSync } from "../packages/core/src/live2d/python.ts";
import { describeOutput, previewArgs } from "../packages/core/src/live2d/psd2live.ts";
import type { Live2dProject } from "../packages/core/src/live2d/types.ts";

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

function throws(name: string, fn: () => void, part: string) {
  try {
    fn();
    fail++;
    console.log(`  ✗ ${name}\n      期望抛出含「${part}」`);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes(part)) {
      pass++;
      console.log(`  ✓ ${name}`);
    } else {
      fail++;
      console.log(`  ✗ ${name}\n      期望含「${part}」\n      实际 ${message}`);
    }
  }
}

function readU32(buf: Buffer, offset: number) {
  return buf.readUInt32BE(offset);
}
function readU16(buf: Buffer, offset: number) {
  return buf.readUInt16BE(offset);
}
function readI16(buf: Buffer, offset: number) {
  return buf.readInt16BE(offset);
}

/** 只读图层记录里的 Pascal 名，用来核对我们写出的 PSD，不靠写入端自述。 */
function psdLayerNames(buf: Buffer): { width: number; height: number; names: string[] } {
  if (buf.toString("ascii", 0, 4) !== "8BPS") throw new Error("不是 PSD");
  const height = readU32(buf, 14);
  const width = readU32(buf, 18);
  let offset = 26;
  offset += 4 + readU32(buf, offset);
  offset += 4 + readU32(buf, offset);
  offset += 4;
  offset += 4;
  const count = readI16(buf, offset);
  offset += 2;
  const names: string[] = [];
  for (let i = 0; i < count; i++) {
    offset += 16;
    const channels = readU16(buf, offset);
    offset += 2 + channels * 6;
    offset += 8 + 4;
    const extraLen = readU32(buf, offset);
    offset += 4;
    const extra = buf.subarray(offset, offset + extraLen);
    offset += extraLen;
    let cursor = 0;
    const maskLen = extra.readUInt32BE(cursor);
    cursor += 4 + maskLen;
    const blendLen = extra.readUInt32BE(cursor);
    cursor += 4 + blendLen;
    const nameLen = extra[cursor] ?? 0;
    names.push(extra.subarray(cursor + 1, cursor + 1 + nameLen).toString("ascii"));
  }
  return { width, height, names };
}

function sampleProject(prompt = "red hair"): Live2dProject {
  return {
    name: "sample",
    title: "sample",
    preset: "chibi",
    prompt,
    negative: "",
    seed: 1,
    confirmed: false,
    denoise: {},
    updatedAt: "",
    export: null,
  };
}

const chibi = getPreset("chibi");
check(
  "Q 版图层名",
  chibi.layers.map((layer) => layer.name),
  ["back hair", "legwear", "neck", "topwear", "face", "mouth", "eyewhite", "irides", "eyelash", "eyebrow", "front hair"],
);
check("标准半身不可用", loadPresets().find((preset) => preset.id === "half")?.available, false);
check(
  "参考图提示词带上角色和正立",
  referencePrompt(sampleProject(), chibi).includes("red hair") &&
    referencePrompt(sampleProject(), chibi).includes("upright pose"),
  true,
);
check("嘴层要求张到最大", layerPrompt(sampleProject(), chibi, "mouth").includes("opened to the maximum"), true);
check("嘴层不贴整段角色", layerPrompt(sampleProject(), chibi, "mouth").includes("red hair"), false);
check("前发保留角色", layerPrompt(sampleProject(), chibi, "front_hair").includes("red hair"), true);
check("分件要求其余涂成绿", layerPrompt(sampleProject(), chibi, "mouth").includes("pure green"), true);
check("睫毛只要上睫毛", layerPrompt(sampleProject(), chibi, "eyelash").includes("upper eyelashes only"), true);
check("未确认不能导出", exportBlocker({ confirmed: false, missingLabels: [] }), "先勾选「叠图已确认」，再导出");
check("缺层不能导出", exportBlocker({ confirmed: true, missingLabels: ["嘴"] }), "还缺图层：嘴");

const root = fs.mkdtempSync(path.join(os.tmpdir(), "live2d-"));
process.env.LIVE2D_PROJECTS_DIR = root;
try {
  throws("拒绝穿越项目名", () => createProject({ name: "../nope", prompt: "girl" }), "项目名");
  throws("拒绝下一期预设", () => createProject({ name: "later", prompt: "girl", preset: "half" }), "下一期");
  const created = createProject({ name: "chibi_tmp", prompt: "1girl, blue eyes", seed: 7 });
  check("新建后未确认", projectView(created.name).exportBlocker, "先勾选「叠图已确认」，再导出");
  updateProject(created.name, { confirmed: true, denoise: { mouth: 0.9 } });
  const view = projectView(created.name);
  check("确认后仍缺层", view.exportBlocker?.startsWith("还缺图层"), true);
  check("嘴的 denoise 被盖掉", view.layers.find((layer) => layer.id === "mouth")?.denoise, 0.9);
} finally {
  delete process.env.LIVE2D_PROJECTS_DIR;
}

const art = fs.mkdtempSync(path.join(os.tmpdir(), "live2d-art-"));
runPythonSync(["fixture", "--dir", art, "--width", "32", "--height", "40", "--ids", "back_hair,face"]);
const manifest = path.join(art, "manifest.json");
fs.writeFileSync(
  manifest,
  JSON.stringify({
    layers: [
      { name: "back hair", file: path.join(art, "layers", "back_hair.png") },
      { name: "face", file: path.join(art, "layers", "face.png") },
    ],
  }),
);
const psd = path.join(art, "character.psd");
runPythonSync(["pack", "--manifest", manifest, "--output", psd]);
check("PSD 图层名从底到顶", psdLayerNames(fs.readFileSync(psd)), {
  width: 32,
  height: 40,
  names: ["back hair", "face"],
});

const py = resolvePython();
const raw = path.join(art, "green.png");
const matted = path.join(art, "green-out.png");
const pyEnv = { ...process.env, RAW: raw, MATTED: matted, PYTHONUTF8: "1" };
const made = spawnSync(
  py,
  ["-c", "import os; from PIL import Image; im=Image.new('RGB',(16,16),(0,255,0)); im.putpixel((8,8),(200,20,20)); im.save(os.environ['RAW'])"],
  { encoding: "utf8", env: pyEnv },
);
if (made.status !== 0) throw new Error(made.stderr || "做不出测试图");
runPythonSync(["matte", "--input", raw, "--output", matted]);
const probed = spawnSync(
  py,
  ["-c", "import os; from PIL import Image; im=Image.open(os.environ['MATTED']); print(im.getpixel((0,0))[3], im.getpixel((8,8))[3])"],
  { encoding: "utf8", env: pyEnv },
);
check("绿底抠掉、红点留下", (probed.stdout || "").trim(), "0 255");

const splitRef = path.join(art, "chibi-ref.png");
const splitOut = path.join(art, "split");
const drawn = spawnSync(
  py,
  [
    "-c",
    [
      "import os",
      "from PIL import Image, ImageDraw",
      "im = Image.new('RGB', (120, 160), (0, 255, 0))",
      "d = ImageDraw.Draw(im)",
      "d.ellipse((20, 18, 100, 98), fill=(150, 50, 40))",
      "d.ellipse((36, 36, 84, 88), fill=(255, 220, 190))",
      "d.ellipse((46, 52, 58, 64), fill=(255, 255, 255))",
      "d.ellipse((62, 52, 74, 64), fill=(255, 255, 255))",
      "d.ellipse((49, 55, 55, 61), fill=(40, 80, 180))",
      "d.ellipse((65, 55, 71, 61), fill=(40, 80, 180))",
      "d.ellipse((54, 72, 66, 82), fill=(180, 60, 70))",
      "d.rectangle((40, 100, 80, 130), fill=(230, 170, 70))",
      "d.rectangle((46, 128, 74, 152), fill=(60, 90, 170))",
      "im.save(os.environ['SPLIT_REF'])",
    ].join("; "),
  ],
  { encoding: "utf8", env: { ...pyEnv, SPLIT_REF: splitRef } },
);
if (drawn.status !== 0) throw new Error(drawn.stderr || "做不出分件测试图");
runPythonSync([
  "split",
  "--input",
  splitRef,
  "--output",
  splitOut,
  "--ids",
  "back_hair,legwear,neck,topwear,face,mouth,eyewhite,irides,eyelash,eyebrow,front_hair",
]);
const counted = spawnSync(
  py,
  [
    "-c",
    [
      "import os",
      "from PIL import Image",
      "def opaque(name):",
      " im=Image.open(os.path.join(os.environ['SPLIT_OUT'], name)).convert('RGBA')",
      " return sum(1 for p in im.getdata() if p[3] > 16)",
      "print(opaque('mouth.png'), opaque('legwear.png'), opaque('back_hair.png'))",
    ].join("\n"),
  ],
  { encoding: "utf8", env: { ...pyEnv, SPLIT_OUT: splitOut } },
);
const [mouthCount, legCount, hairCount] = (counted.stdout || "").trim().split(/\s+/).map(Number);
check("嘴层只留下一小块", mouthCount > 0 && mouthCount < 400, true);
check("腿层切到了下半身", legCount > 40, true);
check("后发不是整张图", hairCount > 0 && hairCount < 120 * 160 * 0.45, true);

const out = fs.mkdtempSync(path.join(os.tmpdir(), "live2d-out-"));
fs.writeFileSync(path.join(out, "sample.moc3"), "");
fs.writeFileSync(path.join(out, "sample.cmo3"), "");
fs.writeFileSync(path.join(out, "sample.model3.json"), "{}");
check("没有视频时说明去 PSD2Live 看", describeOutput(out).preview, null);
fs.writeFileSync(path.join(out, "idle.mp4"), "");
check("有 mp4 就当成待机预览", describeOutput(out).preview, "output/idle.mp4");
check("帮助里没有导出目标就不猜参数", previewArgs("--input --output", out), null);

function seedFixture() {
  process.env.LIVE2D_PROJECTS_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "live2d-projects-"));
  const preset = getPreset("chibi");
  const dir = projectDir("chibi_fixture");
  fs.rmSync(dir, { recursive: true, force: true });
  createProject({
    name: "chibi_fixture",
    title: "夹具 Q 版",
    prompt: "1girl, chibi, red hair, blue eyes",
    seed: 1,
  });
  runPythonSync([
    "fixture",
    "--dir",
    dir,
    "--width",
    "240",
    "--height",
    "320",
    "--ids",
    preset.layers.map((layer) => layer.id).join(","),
  ]);
  const project = readProject("chibi_fixture");
  project.confirmed = true;
  writeProject(project);
  const seeded = projectView("chibi_fixture");
  check("夹具可以导出", seeded.exportBlocker, null);
  check("夹具十一层都在", seeded.layers.every((layer) => layer.ready), true);
}

seedFixture();

console.log(`\n${pass} 通过，${fail} 失败`);
if (fail) process.exit(1);
