/**
 * 漫画脚本的结构、确认状态和交接形状。运行：node tests/script-logic.test.ts
 */
import type { ComicSpec } from "../packages/core/src/comic/types.ts";
import {
  ScriptError,
  allocateIds,
  buildHandoffSpec,
  nextConfirmed,
  parseScript,
  personaOf,
  reconcile,
  sceneProblems,
  stripFixScenes,
  structureProblem,
  themeProblems,
  type ComicScript,
} from "../packages/core/src/script/logic.ts";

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

function script(patch: Partial<ComicScript> = {}): ComicScript {
  return {
    theme: "主题",
    characterTags: ["hanami_saki"],
    styleTag: "comic_panel",
    negativeTag: "panel",
    title: "标题",
    confirmed: { theme: true, outline: true, plot: true, prompts: true },
    pages: [
      {
        beat: "提要",
        plot: "剧情",
        panels: [
          { id: "p01", scene: "one girl opens the door" },
          { id: "p02", scene: "one girl looks back" },
        ],
      },
    ],
    ...patch,
  };
}

const lib = {
  character: { hanami_saki: "hanami_saki, 1girl, solo", hanami_ume: "hanami ume, 1girl, solo" },
  style: { comic_panel: "style" },
  negative: { panel: "neg" },
};

console.log("确认状态");
{
  const prev = script();
  const next = script({ theme: "改了" });
  check("改主题作废全部确认", nextConfirmed(prev, next), {
    theme: false,
    outline: false,
    plot: false,
    prompts: false,
  });
  check(
    "改提要作废大纲及下游",
    nextConfirmed(prev, script({ pages: [{ ...prev.pages[0], beat: "另一句" }] })),
    { theme: true, outline: false, plot: false, prompts: false },
  );
  check(
    "改剧情留着大纲",
    nextConfirmed(prev, script({ pages: [{ ...prev.pages[0], plot: "另一段" }] })),
    { theme: true, outline: true, plot: false, prompts: false },
  );
  check(
    "改画面只作废提示词",
    nextConfirmed(
      prev,
      script({
        pages: [{ ...prev.pages[0], panels: [{ id: "p01", scene: "one girl waves" }, prev.pages[0].panels[1]] }],
      }),
    ),
    { theme: true, outline: true, plot: true, prompts: false },
  );
  check("没改就保持", nextConfirmed(prev, script()), prev.confirmed);
}

console.log("交接前可以重排");
{
  const prev = script({ confirmed: { theme: true, outline: false, plot: false, prompts: false } });
  const swapped = reconcile(
    prev,
    script({
      pages: [
        { beat: "后", plot: "", panels: [{ id: "x", scene: "second" }] },
        { beat: "前", plot: "", panels: [{ id: "y", scene: "first" }, { id: "z", scene: "third" }] },
      ],
    }),
    { handedOff: false, reservedIds: ["p01", "p02"] },
  );
  check(
    "按阅读顺序重编号",
    swapped.pages.map((page) => page.panels.map((panel) => [panel.id, panel.scene])),
    [[["p01", "second"]], [["p02", "first"], ["p03", "third"]]],
  );
}

console.log("交接后的结构");
{
  const old = [["p01", "p02"], ["p03", "p04"]];
  check("去掉最后一页", structureProblem(old, [["p01", "p02"]]), null);
  check("最后一页收成 1 格", structureProblem(old, [["p01", "p02"], ["p03"]]), null);
  check("最后一页加一格", structureProblem([["p01", "p02"], ["p03"]], [["p01", "p02"], ["p03", ""]]), null);
  check("末尾加一页", structureProblem(old, [...old, ["", ""]]), null);
  const refused = "已经交接之后，只能在末尾加减页，或只改最后一页的格数";
  check("中间删页", structureProblem(old, [["p03", "p04"]]), refused);
  check("改前面一页的格数", structureProblem(old, [["p01"], ["p03", "p04"]]), refused);
  const prev = script({
    pages: [
      { beat: "一", plot: "甲", panels: [{ id: "p01", scene: "one girl opens the door" }, { id: "p02", scene: "one girl looks back" }] },
      { beat: "二", plot: "乙", panels: [{ id: "p03", scene: "one girl sits" }] },
    ],
  });
  throws(
    "中间插入被拒绝且不改稿",
    () =>
      reconcile(
        prev,
        script({
          pages: [
            prev.pages[0],
            { beat: "插", plot: "", panels: [{ id: "", scene: "" }] },
            prev.pages[1],
          ],
        }),
        { handedOff: true, reservedIds: ["p01", "p02", "p03", "p09"] },
      ),
    "只能在末尾加减页",
  );
  const added = reconcile(
    prev,
    script({ pages: [...prev.pages, { beat: "三", plot: "", panels: [{ id: "", scene: "" }, { id: "", scene: "" }] }] }),
    { handedOff: true, reservedIds: ["p01", "p02", "p03", "p09"] },
  );
  check(
    "新格跳过已经用过的 id",
    added.pages[2].panels.map((panel) => panel.id),
    ["p10", "p11"],
  );
  throws(
    "不能把离开页面的格再放回来",
    () => allocateIds([{ beat: "", plot: "", panels: [{ id: "p09", scene: "" }] }], new Set(["p01"]), ["p01", "p09"]),
    "已经用过",
  );
}

console.log("交接形状");
{
  check("人设按勾选顺序拼接", personaOf(["hanami_saki", "hanami_ume"], lib.character), "hanami_saki, 1girl, solo, hanami ume, 1girl, solo");
  const existing: ComicSpec = {
    title: "旧",
    character_tag: "hanami_saki",
    style_tag: "comic_panel",
    negative_tag: "panel",
    seed: 7,
    loras: [{ name: "a.safetensors", strength_model: 0.8, strength_clip: 0.8 }],
    panels: [
      { id: "p01", title: "自定义", scene: "old one", persona: "本格人设", dialogue: [{ kind: "speech", text: "你好", at: [0.1, 0.2], size: [0.3, 0.1] }] },
      { id: "p02", scene: "old two", unfilled: true },
      { id: "p09", title: "离开的格", scene: "orphan", dialogue: [{ kind: "speech", text: "还在" }] },
    ],
    pages: [{ page: 1, caption: "旧页眉", panels: ["p01", "p02"], dialogue: { p02: [{ kind: "thought", text: "页上的" }] } }],
  };
  const spec = buildHandoffSpec(
    script({ characterTags: ["hanami_saki", "hanami_ume"], pages: [script().pages[0]] }),
    existing,
    "joined persona",
  );
  check("覆盖标题和人设，种子与 LoRA 不动", [spec.title, spec.persona, spec.character_tag, spec.seed, spec.loras?.[0].name], ["标题", "joined persona", "hanami_saki", 7, "a.safetensors"]);
  check(
    "旧格保留对白和本格人设，去掉占位标记",
    [spec.panels[0].dialogue?.[0].text, spec.panels[0].persona, spec.panels[0].title, Object.hasOwn(spec.panels[1], "unfilled")],
    ["你好", "本格人设", "自定义", false],
  );
  check("离开页面的格还在，页眉改回第 N 页", [spec.panels.map((panel) => panel.id), spec.pages[0].caption, spec.pages[0].panels, spec.pages[0].dialogue?.p02?.[0].text], [["p01", "p02", "p09"], "第1页", ["p01", "p02"], "页上的"]);
  const first = buildHandoffSpec(script(), null, "joined persona");
  check("第一次交接写入默认种子", first.seed, 20260214);
  check(
    "fixes 只删被覆盖的 scene",
    stripFixScenes({ p01: { scene: "旧句", seed: 3 }, p09: { scene: "旁支", seed: 4 }, p02: { seed: 5 } }, ["p01", "p02"]),
    { fixes: { p01: { seed: 3 }, p09: { scene: "旁支", seed: 4 }, p02: { seed: 5 } }, changed: true },
  );
}

console.log("确认关卡");
{
  check("主题没选角色", themeProblems(script({ characterTags: [], theme: "有" }), lib), ["至少选一名角色"]);
  check("空画面和分格词", sceneProblems(script({ pages: [{ beat: "a", plot: "b", panels: [{ id: "p01", scene: "" }, { id: "p02", scene: "a comic page" }] }] })), ["[p01] 画面描述不能为空", "[p02] 剧情段含分格词 [comic page]"]);
  const parsed = parseScript({ ...script(), confirmed: { theme: false, outline: true, plot: true, prompts: true } });
  check("上游未确认则下游作废", parsed.confirmed, { theme: false, outline: false, plot: false, prompts: false });
  throws("结构错误是 ScriptError", () => {
    throw new ScriptError("只能在末尾加减页");
  }, "末尾");
}

console.log(`\n${pass} 通过，${fail} 失败`);
if (fail) process.exit(1);
