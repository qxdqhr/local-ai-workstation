import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  buildDraftPrompt,
  buildPageResponsibilities,
  buildShotRotation,
  filterTone,
  HotAutoError,
  mapCastToCharacterTags,
  normalizeDraft,
  pickCastPicked,
  pickHotTopic,
  prefixShotType,
  readDeepSeekKey,
  readHotPool,
  scoreHotTopic,
  SHOT_ROTATION,
  truncateDialogue,
  type HotPool,
  type HotTopic,
} from "../packages/core/src/comic/hot-auto.ts";
import {
  validateHotComicSchedulePatch,
  validateHotVideoSchedulePatch,
} from "../packages/core/src/schedule/validate.ts";
import type { PromptLibrary } from "../packages/core/src/comic/types.ts";

const miniLib = (): Pick<PromptLibrary, "character"> => ({
  character: {
    hanami_saki: "hanami_saki, red hair, blue eyes",
    fujita_kotone: "fujita kotone, light blue hair",
    hanami_ume: "hanami ume, brown hair",
    saki_and_ume: "saki and ume duo",
    saki_and_kotone: "saki and kotone duo",
    ume_and_kotone: "ume and kotone duo",
  },
});

const fullLib = (): PromptLibrary =>
  ({
    character: miniLib().character,
    style: { comic_panel: "style" },
    negative: { panel_duo: "neg" },
    model: {},
    sampling: {},
    canvas: {},
    lora: {},
  }) as unknown as PromptLibrary;

const sampleHot = (patch: Partial<HotTopic> = {}): HotTopic => ({
  id: "hot-abc1234567",
  source: "test",
  title: "测试热点",
  url: "https://example.com",
  date: "2026-11-18",
  state: "pending",
  ...patch,
});

test("scoreHotTopic: 生活冲突加分、时政外交减分", () => {
  assert.ok(scoreHotTopic("为什么登机口要抛硬币") > scoreHotTopic("中俄美元首会晤"));
  assert.ok(scoreHotTopic("女子登机口道歉", 100) > scoreHotTopic("女子登机口道歉", 0));
  assert.equal(scoreHotTopic("外交峰会元首会晤"), -3);
});

test("pickHotTopic: 政治类排后、生活类优先", () => {
  const pool: HotPool = {
    items: [
      sampleHot({ id: "hot-pol", title: "中俄美三国元首会晤", date: "2026-11-18" }),
      sampleHot({ id: "hot-life", title: "登机口抛硬币女子道歉", date: "2026-11-18" }),
    ],
  };
  const picked = pickHotTopic(pool, { now: new Date(2026, 10, 18) });
  assert.equal(picked?.id, "hot-life");
});

test("pickHotTopic: 7 天外与已 used 不选", () => {
  const pool: HotPool = {
    items: [
      sampleHot({ id: "hot-old", date: "2026-11-01", title: "女子怎么了" }),
      sampleHot({ id: "hot-used", state: "used", title: "为什么这样" }),
    ],
  };
  assert.equal(pickHotTopic(pool, { now: new Date(2026, 10, 18) }), null);
});

test("mapCastToCharacterTags", () => {
  const lib = miniLib();
  assert.deepEqual(mapCastToCharacterTags(["hanami_saki"], lib), ["hanami_saki"]);
  assert.deepEqual(mapCastToCharacterTags(["hanami_saki", "hanami_ume"], lib), ["saki_and_ume"]);
  assert.deepEqual(mapCastToCharacterTags(["hanami_ume", "hanami_saki"], lib), ["saki_and_ume"]);
  assert.deepEqual(mapCastToCharacterTags(["unknown_hero"], lib), ["hanami_saki"]);
});

test("normalizeDraft: 页格不对抛错、panel id 重排", () => {
  const hot = sampleHot();
  const badPages = { cast: ["hanami_saki"], pages: [{ panels: [{ scene: "a" }] }] };
  assert.throws(() => normalizeDraft(badPages, hot, fullLib()), HotAutoError);

  const raw = {
    title: "标题",
    theme: "主题",
    cast: ["hanami_saki", "hanami_ume"],
    pages: Array.from({ length: 4 }, (_, i) => ({
      beat: `节拍${i + 1}`,
      plot: `剧情${i + 1}`,
      panels: [
        { id: "x", scene: `scene ${i * 2 + 1}` },
        { id: "y", scene: `scene ${i * 2 + 2}` },
      ],
    })),
  };
  const script = normalizeDraft(raw, hot, fullLib());
  assert.deepEqual(
    script.pages.flatMap((p) => p.panels.map((panel) => panel.id)),
    ["p01", "p02", "p03", "p04", "p05", "p06", "p07", "p08"],
  );
  assert.deepEqual(script.characterTags, ["saki_and_ume"]);
  assert.equal(script.styleTag, "comic_panel");
  assert.equal(script.negativeTag, "panel_duo");
  assert.equal(script.source?.hotId, hot.id);
});

test("readDeepSeekKey: 缺失报错", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hot-key-"));
  const missing = path.join(dir, "nope.yaml");
  assert.throws(() => readDeepSeekKey(missing), /找不到凭证/);

  const empty = path.join(dir, "empty.yaml");
  fs.writeFileSync(empty, "# no key\n", "utf8");
  assert.throws(() => readDeepSeekKey(empty), /DEEPSEEK_API_KEY/);

  const ok = path.join(dir, "ok.yaml");
  fs.writeFileSync(ok, "DEEPSEEK_API_KEY: sk-test-abc\n", "utf8");
  assert.equal(readDeepSeekKey(ok), "sk-test-abc");

  fs.rmSync(dir, { recursive: true, force: true });
});

test("buildDraftPrompt: 注入官方外貌串", () => {
  const cast = [
    {
      key: "hanami_saki",
      appearance: "hanami_saki, red hair, blue eyes",
      persona: "花海咲季",
    },
  ];
  const prompt = buildDraftPrompt(sampleHot(), cast);
  assert.match(prompt, /red hair, blue eyes/);
  assert.match(prompt, /"cast":/);
});

test("prefixShotType: 景别补齐与不重复", () => {
  const rotation = buildShotRotation("closeup", 8);
  assert.match(prefixShotType("girl standing", 0, rotation), /^wide shot,/);
  assert.match(prefixShotType("medium shot, cafe", 1, rotation), /40-70%/);
  assert.match(prefixShotType("room", 3, rotation), /^close-up,/);
  assert.equal(SHOT_ROTATION[6], "low angle");
});

test("buildShotRotation: balanced 8 格最多 2 个 close-up", () => {
  const shots = buildShotRotation("balanced", 8);
  const close = shots.filter((s) => /close-up/i.test(s)).length;
  assert.ok(close <= 2, `close-up count ${close}`);
});

test("pickCastPicked: 固定种子可复现", () => {
  assert.deepEqual(pickCastPicked(42), pickCastPicked(42));
});

test("truncateDialogue: 超长截断", () => {
  const r = truncateDialogue("这是一句超过十四个字的中文台词呀", "あいうえおかきくけこさしすせそたち");
  assert.equal(r.zh.length, 14);
  assert.equal(r.text.length, 16);
  assert.ok(r.zhTrimmed);
  assert.ok(r.textTrimmed);
});

test("filterTone: 白名单外清空", () => {
  assert.deepEqual(filterTone("hanami_saki", "认真"), { tone: "认真", cleared: false });
  assert.deepEqual(filterTone("hanami_saki", "疑惑"), { cleared: true });
  assert.deepEqual(filterTone("fujita_kotone", "惊讶+吐槽"), { tone: "惊讶+吐槽", cleared: false });
});

test("normalizeDraft: 沉默格告警", () => {
  const hot = sampleHot();
  const raw = {
    title: "标题",
    theme: "主题",
    cast: ["hanami_saki"],
    pages: Array.from({ length: 4 }, (_, i) => ({
      beat: `节拍${i + 1}`,
      plot: `剧情${i + 1}`,
      panels: [
        {
          id: `p${i * 2 + 1}`,
          scene: "cafe interior",
          dialogue: [{ speaker: "hanami_saki", text: "短", zh: "短", tone: "认真" }],
        },
        {
          id: `p${i * 2 + 2}`,
          scene: "wide street",
          dialogue: i === 0 ? [] : [{ speaker: "hanami_saki", text: "え", zh: "嗯", tone: "认真" }],
        },
      ],
    })),
  };
  const script = normalizeDraft(raw, hot, fullLib());
  assert.ok(script.warnings?.some((w) => w.includes("沉默格只有")));
  const p01 = script.pages[0].panels[0];
  assert.match(p01.scene, /^wide shot,/);
});

test("buildDraftPrompt: 含ボケ/ツッコミ与 tone 白名单", () => {
  const cast = [
    { key: "hanami_saki", appearance: "saki", persona: "咲季" },
    { key: "fujita_kotone", appearance: "kotone", persona: "琴音" },
  ];
  const prompt = buildDraftPrompt(sampleHot(), cast);
  assert.match(prompt, /ボケ/);
  assert.match(prompt, /ツッコミ/);
  assert.match(prompt, /wide shot/);
  assert.match(prompt, /惊讶\+吐槽/);
});

test("readHotPool: 从临时文件读取", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hot-pool-"));
  const file = path.join(dir, "hot-topics.json");
  fs.writeFileSync(
    file,
    JSON.stringify({
      schema: 1,
      items: [sampleHot({ id: "hot-tmp" })],
    }),
    "utf8",
  );
  const pool = readHotPool(file);
  assert.equal(pool.items.length, 1);
  assert.equal(pool.items[0].id, "hot-tmp");
  fs.rmSync(dir, { recursive: true, force: true });
});

test("buildDraftPrompt pages=16: 含 16 页与逐页职责", () => {
  const cast = [
    { key: "hanami_saki", appearance: "saki", persona: "咲季" },
    { key: "fujita_kotone", appearance: "kotone", persona: "琴音" },
  ];
  const prompt = buildDraftPrompt(sampleHot(), cast, 16);
  assert.match(prompt, /16 页/);
  assert.match(prompt, /共 32 格/);
  const responsibilities = buildPageResponsibilities(16);
  assert.equal(responsibilities.length, 16);
  for (const line of responsibilities) {
    assert.match(prompt, new RegExp(line.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
});

test("normalizeDraft: 页数与要求不符时报错", () => {
  const hot = sampleHot();
  const raw = {
    title: "标题",
    theme: "主题",
    cast: ["hanami_saki"],
    pages: Array.from({ length: 4 }, (_, i) => ({
      beat: `节拍${i + 1}`,
      plot: `剧情${i + 1}`,
      panels: [
        { id: "a", scene: `scene ${i * 2 + 1}` },
        { id: "b", scene: `scene ${i * 2 + 2}` },
      ],
    })),
  };
  assert.throws(
    () => normalizeDraft(raw, hot, fullLib(), 16),
    (err: unknown) => err instanceof HotAutoError && /页数不是 16/.test(err.message),
  );
});

test("validateHotPages: 非法与合法值", () => {
  assert.equal(validateHotComicSchedulePatch({ pages: 3 }), "页数须为 2–32 的偶数");
  assert.equal(validateHotComicSchedulePatch({ pages: 33 }), "页数须为 2–32 的偶数");
  assert.equal(validateHotComicSchedulePatch({ pages: 17 }), "页数须为 2–32 的偶数");
  assert.equal(validateHotComicSchedulePatch({ pages: 16 }), null);
  assert.equal(validateHotVideoSchedulePatch({ pages: 16 }), null);
});