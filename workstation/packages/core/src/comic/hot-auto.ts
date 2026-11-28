/**
 * 热点池 → DeepSeek 剧本 → script.json / comic.json 自动交接。
 *
 * 读 work/comic-daily/hot-topics.json，选题打分，调 AI 写 4×2 格稿，
 * 把 cast 映射成 promptlib 里的单人/双人 characterTags。
 */

import fs from "node:fs";
import path from "node:path";
import { localAiRoot } from "../config.ts";
import type { ShotStyle } from "../schedule/types.ts";
import { DEFAULT_LAYOUT, writeLayoutFile, writeSpecFile } from "./project.ts";
import { loadLayout, loadPromptLib, loadSpec } from "./spec.ts";
import { listLoras } from "./loras.ts";
import { COMIC_PATHS, comicProjectDir } from "./paths.ts";
import type { CanvasConfig, PromptLibrary } from "./types.ts";
import { pickLoraPreset, type LoraChoice, type PickedLora } from "./lora-pick.ts";
import { LEGACY_FRAMING_TAIL as LEGACY_TAIL_FROM_COMPILE } from "./compile.ts";
import { confirmStep, createScript, saveDraft } from "../script/disk.ts";
import type { ComicScript } from "../script/logic.ts";
import { renumber, type ScriptStep } from "../script/logic.ts";

export class HotAutoError extends Error {}

/** 热点卡片，与 hot-topic-sync.py 写入的结构一致。 */
export interface HotTopic {
  id: string;
  source: string;
  title: string;
  url: string;
  heat?: number;
  date: string;
  state: "pending" | "used" | "expired" | string;
  collectedAt?: string;
  usedAt?: string;
}

export interface HotPool {
  schema?: number;
  updatedAt?: string;
  items: HotTopic[];
}

export interface HotTopicSource {
  kind: "hot-topic";
  title: string;
  url: string;
  source: string;
  hotId: string;
  generatedAt: string;
  /** 本次抽签使用的角色 key */
  cast?: string[];
}

export type HotComicScript = Omit<ComicScript, "source"> & {
  source?: HotTopicSource;
  /** normalize 软约束告警（不阻塞流程）。 */
  warnings?: string[];
};

export interface PickHotOpts {
  /** 基准日期，默认今天（UTC+8 日历日按 ISO date 字段比较）。 */
  now?: Date;
  maxAgeDays?: number;
}

export interface CastEntry {
  key: string;
  appearance: string;
  persona: string;
}

/** 有 GPT-SoVITS 声线的角色（明日方舟等无声线角色不参与自动出片）。 */
export const VOICE_CAST = [
  "hanami_saki",
  "fujita_kotone",
  "hanami_ume",
  "kuramoto_china",
  "himezaki_rinami",
  "shizuku_sumika",
  "tsukimura_temari",
  "arimura_mao",
  "katsuragi_lilja",
  "shinosawa_hiro",
  "juo_sena",
  "hataya_misuzu",
  "amaya_tsubame",
] as const;

export type VoiceCastKey = (typeof VOICE_CAST)[number];

const DEFAULT_TONES = ["无特殊感情", "轻快", "认真", "害羞", "惊讶", "慌张"] as const;

/** 每角色可用语气（prompt 白名单 + normalize 过滤）。 */
export const TONE_WHITELIST: Record<string, readonly string[]> = {
  hanami_saki: ["认真", "害羞", "别扭+责怪", "抓狂", "欣喜", "无特殊感情"],
  fujita_kotone: ["轻快", "敷衍", "惊讶+吐槽", "撒娇", "无特殊感情"],
  hanami_ume: ["活力", "欣喜+激动", "慌张", "委屈", "激动", "无特殊感情"],
  kuramoto_china: [...DEFAULT_TONES],
  himezaki_rinami: [...DEFAULT_TONES],
  shizuku_sumika: [...DEFAULT_TONES],
  tsukimura_temari: [...DEFAULT_TONES],
  arimura_mao: [...DEFAULT_TONES],
  katsuragi_lilja: [...DEFAULT_TONES],
  shinosawa_hiro: [...DEFAULT_TONES],
  juo_sena: [...DEFAULT_TONES],
  hataya_misuzu: [...DEFAULT_TONES],
  amaya_tsubame: [...DEFAULT_TONES],
};

/**
 * 8 格固定景别轮换（英文关键词写进 scene 开头）。
 *
 * 2026-11-21 改：原来的 `close-up` 会跟固定尾缀「no extreme close-up / 别贴脸」互相打架，
 * 模型折中成「人物缩到很小 + 上半幅填一块纯色」。统一用 medium close-up，不再自相矛盾。
 */
export const SHOT_ROTATION = [
  "wide shot",
  "medium shot",
  "medium shot",
  "medium close-up",
  "medium shot",
  "medium close-up",
  "low angle",
  "medium close-up",
] as const;

export const HOT_CANVAS: CanvasConfig = { width: 864, height: 1536, note: "9:16 hot comic" };
export const HOT_CANVAS_FALLBACK: CanvasConfig = { width: 832, height: 1472, note: "9:16 fallback" };

/**
 * 固定尾缀（2026-11-21 重写）。
 *
 * A/B 实测（同一格、同 seed、只改尾缀）：旧尾缀 `keep headroom, character occupies 40-70% of frame`
 * 出来的图上半幅是一整块纯色（单色占比 69%），去掉后降到 8%。
 * 原因：既要"别贴脸"又要"留头顶空间"，模型就把人物压小、用一个巨型物体（这里是放大的牌）填满空白。
 *
 * 新尾缀改成密度导向：**要求背景具体、人物占 60-80%**，不再提"留白"。
 */
export const SHOT_FRAMING_POSITIVE =
  "detailed background fills the frame, character occupies 60-80% of frame, medium shot";

/** 旧尾缀（定义在 compile.ts，编译时会剥掉；这里 re-export 给测试与脚本用）。 */
export { LEGACY_FRAMING_TAIL } from "./compile.ts";

export const SHOT_FRAMING_NEGATIVE = [
  "extreme close-up",
  "face filling the frame",
  "cropped head",
  "tight face shot",
  // 纯色/空白背景：正是「半张空」的元凶
  "solid color background",
  "blank background",
  "empty background",
  "plain backdrop",
  "flat background",
  "single color background",
  "oversized object",
  "giant card",
].join(", ");

const SHOT_KEYWORDS = /\b(wide shot|medium shot|close[- ]?up|low angle|wide angle)\b/i;

const ZH_MAX_LEN = 14;
const TEXT_MAX_LEN = 16;

const CAST_PERSONA: Record<string, string> = {
  hanami_saki: "花海咲季：要强、体面、怕被看穿，家事全能",
  fujita_kotone: "藤田ことね：精打细算、嘴上不饶人、其实温柔",
  hanami_ume: "花海佑芽：想被认可、跟着姐姐、笨拙的努力",
  kuramoto_china: "仓本千奈：天然、认真还债、偶尔脱线",
  himezaki_rinami: "姬崎莉波：温柔大姐姐、照顾人、稳得住场",
  shizuku_sumika: "篠泽广：冷淡寡言、洞察力强、偶尔毒舌",
  tsukimura_temari: "月村手毬：好胜、自律、对身材很在意",
  arimura_mao: "有村麻央：酷帅反差、舞台感强、嘴硬",
  katsuragi_lilja: "葛城リーリヤ：努力家、略怯场、真诚",
  shinosawa_hiro: "篠泽広系练习生：认真、礼貌、带点拘谨",
  juo_sena: "十王诗央：自信从容、领导力、爱开玩笑",
  hataya_misuzu: "叶山翠：利落干脆、行动派、护短",
  amaya_tsubame: "天谷燕：热心肠、嗓门大、讲义气",
};

const CAST_LABEL: Record<string, string> = {
  hanami_saki: "咲季",
  fujita_kotone: "ことね",
  hanami_ume: "佑芽",
  kuramoto_china: "千奈",
  himezaki_rinami: "莉波",
  shizuku_sumika: "広",
  tsukimura_temari: "手毬",
  arimura_mao: "麻央",
  katsuragi_lilja: "リーリヤ",
  shinosawa_hiro: "広",
  juo_sena: "诗央",
  hataya_misuzu: "翠",
  amaya_tsubame: "燕",
};

const DUO_TAGS: Record<string, string> = {
  "hanami_saki+fujita_kotone": "saki_and_kotone",
  "fujita_kotone+hanami_saki": "saki_and_kotone",
  "hanami_saki+hanami_ume": "saki_and_ume",
  "hanami_ume+hanami_saki": "saki_and_ume",
  "hanami_ume+fujita_kotone": "ume_and_kotone",
  "fujita_kotone+hanami_ume": "ume_and_kotone",
};

const DEEPSEEK_API = "https://api.deepseek.com/chat/completions";
const DEEPSEEK_MODEL = "deepseek-chat";
const DEFAULT_CREDENTIALS = path.join(
  process.env.USERPROFILE ?? process.env.HOME ?? "",
  ".dsh",
  ".credentials.yaml",
);

const SCORE_BOOST = ["为什么", "如何", "怎么", "该不该", "争议", "女子", "男子", "老人", "孩子"];
const SCORE_PENALTY = ["会晤", "峰会", "元首", "总统", "外交"];

export function hotTopicsFile(custom?: string): string {
  return custom ?? path.join(localAiRoot(), "work", "comic-daily", "hot-topics.json");
}

export function readHotPool(file?: string): HotPool {
  const target = file ?? hotTopicsFile();
  if (!fs.existsSync(target)) {
    throw new HotAutoError(`没有热点池：${target}（先跑 hot-topic-sync.py）`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(target, "utf8"));
  } catch (err) {
    throw new HotAutoError(`热点池不是合法 JSON (${target}): ${err instanceof Error ? err.message : err}`);
  }
  const body = parsed as Record<string, unknown>;
  const items = Array.isArray(body.items) ? body.items : [];
  return {
    schema: typeof body.schema === "number" ? body.schema : undefined,
    updatedAt: typeof body.updatedAt === "string" ? body.updatedAt : undefined,
    items: items.filter(isHotTopic),
  };
}

export interface HotPoolSnapshot {
  updatedAt?: string;
  pending: number;
  total: number;
  recent: HotTopic[];
}

/** 读热点池快照（只读，文件缺失时返回空池）。 */
export function readHotPoolSnapshot(): HotPoolSnapshot {
  try {
    const pool = readHotPool();
    const pending = pool.items.filter((item) => item.state === "pending");
    return {
      updatedAt: pool.updatedAt,
      pending: pending.length,
      total: pool.items.length,
      recent: pending.slice(0, 5),
    };
  } catch {
    return { pending: 0, total: 0, recent: [] };
  }
}

function isHotTopic(raw: unknown): raw is HotTopic {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
  const row = raw as Record<string, unknown>;
  return (
    typeof row.id === "string" &&
    typeof row.source === "string" &&
    typeof row.title === "string" &&
    typeof row.url === "string" &&
    typeof row.date === "string" &&
    typeof row.state === "string"
  );
}

function parseIsoDate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function calendarAgeDays(date: string, now: Date): number | null {
  const start = parseIsoDate(date);
  if (!start) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const itemDay = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  return Math.floor((today.getTime() - itemDay.getTime()) / 86_400_000);
}

/** 热点标题打分：生活冲突类加分，时政外交减分，有 heat 再加一分。 */
export function scoreHotTopic(title: string, heat?: number): number {
  let score = 0;
  if (SCORE_BOOST.some((k) => title.includes(k))) score += 2;
  if (SCORE_PENALTY.some((k) => title.includes(k))) score -= 3;
  if (typeof heat === "number" && heat > 0) score += 1;
  return score;
}

export function pickHotTopic(pool: HotPool, opts: PickHotOpts = {}): HotTopic | null {
  const now = opts.now ?? new Date();
  const maxAge = opts.maxAgeDays ?? 7;
  const candidates = pool.items.filter((item) => {
    if (item.state !== "pending") return false;
    const age = calendarAgeDays(item.date, now);
    if (age === null || age < 0 || age > maxAge) return false;
    return true;
  });
  if (!candidates.length) return null;
  candidates.sort((a, b) => {
    const diff = scoreHotTopic(b.title, b.heat) - scoreHotTopic(a.title, a.heat);
    return diff !== 0 ? diff : a.collectedAt?.localeCompare(b.collectedAt ?? "") ?? 0;
  });
  return candidates[0];
}

export function readDeepSeekKey(credentialsPath = DEFAULT_CREDENTIALS): string {
  if (!credentialsPath) {
    throw new HotAutoError("未指定凭证文件路径");
  }
  if (!fs.existsSync(credentialsPath)) {
    throw new HotAutoError(`找不到凭证文件：${credentialsPath}`);
  }
  const text = fs.readFileSync(credentialsPath, "utf8");
  const m = /^\s*DEEPSEEK_API_KEY:\s*(\S+)\s*$/m.exec(text);
  if (!m) {
    throw new HotAutoError("凭证文件里没有 DEEPSEEK_API_KEY");
  }
  return m[1].trim();
}

function seededUnit(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

/** 从有声线角色池抽签：主推 1 人 + 30% 概率加第二人。 */
export function pickCastPicked(seed: number): VoiceCastKey[] {
  const pool = [...VOICE_CAST];
  const primaryIdx = Math.floor(seededUnit(seed) * pool.length);
  const primary = pool.splice(primaryIdx, 1)[0];
  if (seededUnit(seed + 1) < 0.3 && pool.length) {
    const duoIdx = Math.floor(seededUnit(seed + 2) * pool.length);
    return [primary, pool[duoIdx]];
  }
  return [primary];
}

export function loadHotCast(castKeys: string[], lib?: PromptLibrary): CastEntry[] {
  const promptLib = lib ?? loadPromptLib();
  return castKeys
    .filter((key) => (VOICE_CAST as readonly string[]).includes(key))
    .map((key) => ({
      key,
      appearance: promptLib.character[key] ?? "",
      persona: CAST_PERSONA[key] ?? key,
    }))
    .filter((entry) => entry.appearance);
}

const VARIETY_SHOTS = ["medium shot", "wide shot", "low angle", "wide angle"] as const;

/** 按镜头风格生成逐格景别序列。 */
export function buildShotRotation(style: ShotStyle, panelCount: number): string[] {
  if (style === "closeup") {
    return Array.from({ length: panelCount }, (_, i) => SHOT_ROTATION[i % SHOT_ROTATION.length]);
  }
  const maxClose = style === "wide" ? 1 : 2;
  const slots = Array.from({ length: panelCount }, () => "medium shot");
  if (panelCount > 0) slots[0] = "wide shot";
  const positions =
    maxClose === 1
      ? [Math.min(panelCount - 1, Math.max(1, Math.floor(panelCount * 0.4)))]
      : [
          Math.min(panelCount - 1, Math.max(1, Math.floor(panelCount * 0.35))),
          Math.min(panelCount - 1, Math.max(2, Math.floor(panelCount * 0.65))),
        ];
  for (const pos of positions.slice(0, maxClose)) {
    if (pos > 0 && pos < panelCount) slots[pos] = "close-up";
  }
  for (let i = 1; i < panelCount; i++) {
    if (slots[i] === "close-up") continue;
    slots[i] = VARIETY_SHOTS[i % VARIETY_SHOTS.length];
  }
  return slots;
}

function toneOptionsBlock(castKeys: string[]): string {
  return castKeys
    .map((key) => {
      const label = CAST_LABEL[key] ?? key;
      const tones = (TONE_WHITELIST[key] ?? DEFAULT_TONES).join(" / ");
      return `  - ${key}（${label}）：${tones}`;
    })
    .join("\n");
}

function comedyRolesBlock(cast: CastEntry[]): string {
  if (cast.length < 2) {
    return `本片为单人主线。让 ${cast[0]?.key ?? "主角"} 在认真/天然之间自己制造反差即可。`;
  }
  const a = cast[0];
  const b = cast[1];
  return `角色喜剧分工（ボケ/ツッコミ，必须遵守）：
- ${a.key}（${CAST_LABEL[a.key] ?? a.key}）= **ボケ**：把小事做成仪式感或理解偏一格
- ${b.key}（${CAST_LABEL[b.key] ?? b.key}）= **ツッコミ**：冷脸戳破、吐槽句短
全片至少 **2 个「装傻→吐槽」回合**，每个回合必须由ツッコミ收尾。`;
}

const ACT_NAMES = ["起", "承", "转", "合"] as const;

const ACT_PAGE_HINTS: Record<(typeof ACT_NAMES)[number], readonly string[]> = {
  起: ["钩子与反常开场", "立住处境", "抛出核心矛盾", "情绪基调"],
  承: ["日常铺垫露情绪", "摩擦升级", "埋小伏笔", "笑点回合"],
  转: ["认知/关系翻面", "说破或靠近", "小高潮", "张力拉满"],
  合: ["金句收尾", "兑现钩子", "情绪落点", "留白或余韵"],
};

/** 四幕页数分配：4 页各 1；8 页及以上按约 25% 四舍五入。 */
export function distributeActPageCounts(pages: number): number[] {
  if (pages === 4) return [1, 1, 1, 1];
  const q = Math.round(pages * 0.25);
  return [q, q, q, pages - 3 * q];
}

/** 逐页职责说明（供 prompt 与测试）。 */
export function buildPageResponsibilities(pages: number): string[] {
  const counts = distributeActPageCounts(pages);
  const lines: string[] = [];
  let pageNum = 1;
  for (let actIdx = 0; actIdx < ACT_NAMES.length; actIdx++) {
    const act = ACT_NAMES[actIdx];
    const hints = ACT_PAGE_HINTS[act];
    for (let seg = 0; seg < counts[actIdx]; seg++) {
      const hint = hints[seg % hints.length];
      const segNote = counts[actIdx] > 1 ? `，${act}·第 ${seg + 1} 段` : "";
      lines.push(`第 ${pageNum} 页：${act}·${hint}${segNote}`);
      pageNum += 1;
    }
  }
  return lines;
}

function shotListForPanels(panelCount: number, shotStyle: ShotStyle): string {
  const rotation = buildShotRotation(shotStyle, panelCount);
  return rotation
    .map((s, i) => `p${String(i + 1).padStart(2, "0")} ${s}`)
  .join(" / ");
}

function pageStructureBlock(pages: number, maxPanels = 2): string {
  const cap = Math.max(2, Math.min(4, Math.round(maxPanels) || 2));
  const panelCount = pages * cap;
  const responsibilities = buildPageResponsibilities(pages);
  const perPage = responsibilities.map((line) => `   - ${line}`).join("\n");
  if (pages === 4) {
    return `3. ${pages} 页结构：起（钩子）→ 承（日常铺垫露情绪）→ 转（说破/靠近）→ 合（金句收尾，兑现第 1 页钩子）。
   逐页职责：
${perPage}`;
  }
  const counts = distributeActPageCounts(pages);
  const actSummary = ACT_NAMES.map((act, i) => `${act}×${counts[i]}`).join(" → ");
  let block = `3. ${pages} 页（每页 1~${cap} 格，上限 ${panelCount} 格）结构：四幕分配 ${actSummary}（各幕约 25%）。
   逐页职责（\`beat\` 须体现该页职责关键词）：
${perPage}`;
  if (pages > 8) {
    const twistPage = distributeActPageCounts(pages).slice(0, 3).reduce((a, b) => a + b, 0) + 1;
    block += `
   **长篇节奏**：每 4 页须安排一个小高潮（小翻面）；全片有一次大翻面，落在第 ${twistPage} 页附近（承/转交界）。`;
  }
  return block;
}

export function buildDraftPrompt(
  hot: HotTopic,
  cast: CastEntry[],
  pages = 4,
  shotStyle: ShotStyle = "balanced",
  maxPanels = 2,
): string {
  const panelLimit = Math.max(2, Math.min(4, Math.round(maxPanels) || 2));
  const panelCount = pages * panelLimit;
  const perPageRule =
    panelLimit > 2
      ? `每页 ${1}~${panelLimit} 格（**格数由你按节奏决定**，不必每页一样）：
   - 对话密、节奏快的页给 3~4 格；金句/情绪落点用 1 格满版；普通叙述 2 格
   - 全片总格数控制在 ${pages * 2}~${pages * panelLimit} 之间
   - 格 id 全片连续编号 p01、p02…，跨页不要重复`
      : "每页 2 格（前后页合起来推进，共 " + panelCount + " 格）";
  const castBlock = cast
    .map((c) => `- ${c.key}（${c.persona}）\n  官方外貌串（scene 里必须沿用）：${c.appearance}`)
    .join("\n");
  const whitelist = cast.map((c) => c.key).join(" / ");
  const shotList = shotListForPanels(panelCount, shotStyle);
  const structureBlock = pageStructureBlock(pages, maxPanels);
  return `你是一名擅长四格短漫的编剧。请把下面这条真实热点，改写成一部 ${pages} 页的日常小漫画剧本。

${perPageRule}

热点标题：${hot.title}
热点来源：${hot.source}
热点链接：${hot.url}

可用角色（必须从中选 1~2 人，不要新增角色）：
${castBlock}

${comedyRolesBlock(cast)}

硬性要求：
1. 不要写成新闻播报，也不要复述热点；只借用它的**处境或情绪**，落到角色之间的日常摩擦上。
2. 第 1 格必须是反常画面或一句反常台词（钩子），不能平铺直叙。
${structureBlock}
4. 中文写 \`beat\`（一句话节拍）、\`plot\`（这页发生什么）。
5. 英文写 \`panels[].scene\`（给生图模型的画面描述；发色瞳色必须与上面「官方外貌串」一致，写清构图/光线，不要写文字内容）。
   **禁止出现分格词**：grid / split screen / comic page / panel 1 / four panels / 2x2 —— 一格就是一张图，写进去模型会自己画格子。
   **一格只能有一个角色**（2026-11-22）：scene 里只能出现 \`cast\` 里那**一个**角色的名字和他/她的外貌串，
   绝对不能顺带描述别人（写「A beside her in pink cardigan」这种也不行——模型会把两人的特征揉成一个人）。
   要表现两人同框，就写 \`2girls\` 并**同时**写两人的完整外貌串，另起一格再拍单人。
6. 字段 \`cast\` 必须从白名单选 1~2 个角色 key：${whitelist}。
7. **对白是「中字日音」**：每一句 \`dialogue\` 对象必须同时给
   - \`speaker\`：说话角色的 key（只能是 ${whitelist} 里的）
   - \`text\`：**日文**念稿（自然的口语日语，不要敬语堆砌，短句）
   - \`zh\`：这句的**中文**翻译（成片底部字幕用，不念出来）
   - \`tone\`：语气标记，**只能**从该说话人对应白名单里选一个：
${toneOptionsBlock(cast.map((c) => c.key))}
   中文 \`zh\` 每句 ≤ ${ZH_MAX_LEN} 字；日文 \`text\` 每句 ≤ ${TEXT_MAX_LEN} 字符（含假名）。
   全片目标 ≥2 格 \`dialogue: []\`（沉默格）；其余格每格 1~2 句。
   第 ${panelCount} 格（金句）只留一句对白。
9. 景别固定轮换（\`scene\` 开头用英文景别词，按格序）：
   ${shotList}
   每格 scene 末尾必须带上：${SHOT_FRAMING_POSITIVE}
10. 只输出 JSON，不要任何解释、不要 markdown 代码块。

输出格式（严格按这个结构）：
{
  "title": "不超过 12 字的中文标题",
  "theme": "一句话说明这部漫画讲什么",
  "cast": ["hanami_saki"],
  "pages": [
    {
      "beat": "起：...",
      "plot": "...",
      "panels": [
        {"id": "p01", "scene": "English prompt...", "dialogue": [{"speaker": "hanami_saki", "text": "この切符、あげるわ。", "zh": "这张票，给你吧。", "tone": "别扭"}]},
        {"id": "p02", "scene": "English prompt...", "dialogue": []}
      ]
    }
  ]
}`;
}

export interface CallDeepSeekOpts {
  apiUrl?: string;
  model?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export async function callDeepSeek(
  key: string,
  prompt: string,
  opts: CallDeepSeekOpts = {},
): Promise<Record<string, unknown>> {
  const api = opts.apiUrl ?? DEEPSEEK_API;
  const model = opts.model ?? DEEPSEEK_MODEL;
  const timeoutMs = opts.timeoutMs ?? 180_000;
  const fetchFn = opts.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response: Response;
  try {
    response = await fetchFn(api, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: "你是严谨的漫画编剧，只输出合法 JSON。" },
          { role: "user", content: prompt },
        ],
        temperature: 1.0,
        max_tokens: 16000,
        response_format: { type: "json_object" },
      }),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === "AbortError") {
      throw new HotAutoError(`DeepSeek 请求超时（>${timeoutMs}ms）`);
    }
    throw new HotAutoError(`DeepSeek 请求失败: ${err instanceof Error ? err.message : err}`);
  } finally {
    clearTimeout(timer);
  }

  const bodyText = await response.text();
  if (!response.ok) {
    const snippet = bodyText.slice(0, 400);
    throw new HotAutoError(`DeepSeek HTTP ${response.status}: ${snippet}`);
  }

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(bodyText) as Record<string, unknown>;
  } catch {
    throw new HotAutoError(`DeepSeek 响应不是 JSON: ${bodyText.slice(0, 200)}`);
  }

  const choices = data.choices;
  if (!Array.isArray(choices) || !choices.length) {
    throw new HotAutoError(`DeepSeek 响应缺 choices: ${bodyText.slice(0, 200)}`);
  }
  const message = (choices[0] as Record<string, unknown>).message as Record<string, unknown> | undefined;
  const content = message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new HotAutoError("DeepSeek 响应里没有 message.content");
  }
  try {
    return JSON.parse(content) as Record<string, unknown>;
  } catch (err) {
    throw new HotAutoError(`AI 内容不是合法 JSON: ${err instanceof Error ? err.message : err}`);
  }
}

/** 把 AI 给出的 cast key 映射成 promptlib 的 characterTags（单人串或双人串）。 */
export function mapCastToCharacterTags(
  cast: string[],
  lib: Pick<PromptLibrary, "character">,
): string[] {
  const valid = cast.map((k) => k.trim()).filter((k) => (VOICE_CAST as readonly string[]).includes(k));
  if (!valid.length) {
    return lib.character.hanami_saki ? ["hanami_saki"] : ["hanami_saki"];
  }
  if (valid.length === 1) return [valid[0]];
  const duoKey = `${valid[0]}+${valid[1]}`;
  const duo = DUO_TAGS[duoKey];
  if (duo && lib.character[duo]) return [duo];
  /*
   * 2026-11-21 修：没有预置双人串时，以前直接 `return [valid[0]]` —— 第二个角色被静默丢掉，
   * 于是全篇人设锁成第一个人（金发），每格的另一个人也被画成她（「两个人长得一样」）。
   * 现在把两人都记下来；人设段由 handoff 决定用通用串（见 script/disk.ts），
   * 具体谁出场交给每格 scene（写稿时已按格只写一个角色）。
   */
  return [...new Set(valid)];
}

function asRecord(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new HotAutoError("稿的格式不对");
  }
  return raw as Record<string, unknown>;
}

/**
 * scene 开头补景别词（已有则跳过），末尾补「密度导向」的构图约束。
 *
 * 老项目 scene 里写着旧尾缀（keep headroom / 40-70%）时先替换掉 ——
 * 否则重跑出来的还是半张纯色背景。
 */
export function prefixShotType(
  scene: string,
  panelIndex: number,
  rotation: readonly string[] = SHOT_ROTATION,
): string {
  const shot = rotation[panelIndex] ?? rotation[0] ?? "medium shot";
  let base = scene.replace(LEGACY_TAIL_FROM_COMPILE, '').replace(/,\s*(?=,|$)/g, ' ').trim();
  base = base.replace(/,\s*$/, '').trim();
  const out = SHOT_KEYWORDS.test(base) ? base : `${shot}, ${base}`;
  if (out.includes('occupies 60-80%')) return out;
  return `${out}, ${SHOT_FRAMING_POSITIVE}`;
}

/** 过滤 tone：白名单外清空。 */
export function filterTone(
  speaker: string,
  tone: string,
): { tone?: string; cleared: boolean } {
  if (!tone) return { cleared: false };
  const allowed = TONE_WHITELIST[speaker] ?? DEFAULT_TONES;
  if (allowed.includes(tone)) return { tone, cleared: false };
  return { cleared: true };
}

/** 截断对白长度；返回新值与是否截断。 */
export function truncateDialogue(zh: string, text: string): { zh: string; text: string; zhTrimmed: boolean; textTrimmed: boolean } {
  let zhTrimmed = false;
  let textTrimmed = false;
  let outZh = zh;
  let outText = text;
  if (outZh.length > ZH_MAX_LEN) {
    outZh = outZh.slice(0, ZH_MAX_LEN);
    zhTrimmed = true;
  }
  if (outText.length > TEXT_MAX_LEN) {
    outText = outText.slice(0, TEXT_MAX_LEN);
    textTrimmed = true;
  }
  return { zh: outZh, text: outText, zhTrimmed, textTrimmed };
}

/**
 * 去掉画面描述里的「分格词」（2026-11-21）。
 *
 * 模型偶尔会在 scene 里写 `[grid]`、`split screen`、`comic page` 这类词——
 * 生图模型看到就会自己画分格，破坏「一格一图」。validate 会把它当错误挡下，
 * 但整部片子因为几个方括号就失败太亏，所以在归一化阶段先清掉。
 */
const GRID_WORDS = [
  /\[\s*(grid|panel\s*\d*|split\s*screen|comic\s*page)\s*\]/gi,
  /\b(grid|split\s*screen|comic\s*page|four\s+panels|2x2)\b/gi,
];

export function stripGridWords(scene: string): string {
  let out = scene;
  for (const pattern of GRID_WORDS) out = out.replace(pattern, " ");
  return out.replace(/\s{2,}/g, " ").replace(/\s+,/g, ",").trim();
}

export function normalizeDraft(
  raw: Record<string, unknown>,
  hot: HotTopic,
  lib: PromptLibrary,
  expectedPages = 4,
  shotStyle: ShotStyle = "balanced",
  castPicked?: string[],
  maxPanels = 2,
): HotComicScript {
  const warnings: string[] = [];
  let silentCount = 0;
  const rawPages = raw.pages;
  if (!Array.isArray(rawPages) || rawPages.length === 0) {
    throw new HotAutoError("没有分页（pages 为空）");
  }
  const panelLimit = Math.max(1, Math.min(4, Math.round(maxPanels) || 2));
  const panelCount = expectedPages * panelLimit;
  /*
   * 2026-11-22：允许页数浮动。多分镜之后模型偶尔多切一页（17 页 vs 要求 16 页），
   * 以前直接抛错让整片失败。现在把多出来的格并进前面的页（受每页上限约束），
   * 放不下的丢弃并告警；页数少于要求也照出（页数略少不影响成片）。
   */
  const pagesRaw = rawPages.slice(0, expectedPages);
  if (rawPages.length > expectedPages) {
    const spare = rawPages.slice(expectedPages).flatMap((page) => {
      const row = page && typeof page === "object" ? (page as Record<string, unknown>) : null;
      return row && Array.isArray(row.panels) ? (row.panels as unknown[]) : [];
    });
    if (spare.length) {
      let merged = 0;
      for (const page of pagesRaw) {
        const row = page && typeof page === "object" ? (page as Record<string, unknown>) : null;
        if (!row || !Array.isArray(row.panels)) continue;
        const panels = row.panels as unknown[];
        const room = Math.max(0, panelLimit - panels.length);
        if (!room) continue;
        const take = spare.splice(0, room);
        if (take.length) {
          row.panels = [...panels, ...take];
          merged += take.length;
        }
      }
      warnings.push(
        merged
          ? `页数 ${rawPages.length} 超过要求 ${expectedPages}，已把 ${merged} 格并进前面页`
          : `页数 ${rawPages.length} 超过要求，多余 ${spare.length} 格已丢弃`,
      );
    }
  } else if (rawPages.length < expectedPages) {
    warnings.push(`页数 ${rawPages.length} 少于要求 ${expectedPages}，按实际页数出片`);
  }
  const shotRotation = buildShotRotation(shotStyle, panelCount);
  let globalPanelIndex = 0;
  const scriptPages = pagesRaw.map((pageRaw, pageIndex) => {
    const page = asRecord(pageRaw);
    const panelsRaw = page.panels;
    const count = Array.isArray(panelsRaw) ? panelsRaw.length : 0;
    // 2026-11-22：允许每页 1~panelLimit 格（多分镜）；仍不接受 0 格或超上限
    if (!Array.isArray(panelsRaw) || count < 1 || count > panelLimit) {
      throw new HotAutoError(`第 ${pageIndex + 1} 页格数是 ${count}，要求 1~${panelLimit}`);
    }
    const panels = panelsRaw.map((panelRaw) => {
      const panel = asRecord(panelRaw);
      const sceneRaw = stripGridWords(String(panel.scene ?? "").trim());
      if (!sceneRaw) throw new HotAutoError("有一格 scene 为空");
      const scene = prefixShotType(sceneRaw, globalPanelIndex, shotRotation);
      globalPanelIndex += 1;
      const dialogueRaw = panel.dialogue;
      const dialogue = Array.isArray(dialogueRaw)
        ? dialogueRaw
            .map((lineRaw) => {
              const line = asRecord(lineRaw);
              const speaker = String(line.speaker ?? "").trim();
              const textRaw = String(line.text ?? "").trim();
              if (!textRaw) return null;
              const zhRaw = String(line.zh ?? "").trim();
              const toneRaw = String(line.tone ?? "").trim();
              const { zh, text, zhTrimmed, textTrimmed } = truncateDialogue(zhRaw, textRaw);
              if (zhTrimmed) warnings.push(`台词 zh 超长已截断（${panel.id ?? globalPanelIndex}）`);
              if (textTrimmed) warnings.push(`台词 text 超长已截断（${panel.id ?? globalPanelIndex}）`);
              const toneResult = filterTone(speaker, toneRaw);
              if (toneResult.cleared) warnings.push(`tone 不在白名单已清空（${panel.id ?? globalPanelIndex}：${toneRaw}）`);
              return {
                speaker,
                text,
                ...(zh ? { zh } : {}),
                ...(toneResult.tone ? { tone: toneResult.tone } : {}),
              };
            })
            .filter((line): line is { speaker: string; text: string; zh?: string; tone?: string } => Boolean(line))
        : [];
      if (!dialogue.length) silentCount += 1;
      return { id: String(panel.id ?? ""), scene, dialogue };
    });
    return {
      beat: String(page.beat ?? ""),
      plot: String(page.plot ?? ""),
      panels,
    };
  });

  if (silentCount < 2) {
    warnings.push(`沉默格只有 ${silentCount} 个`);
  }

  const castRaw = raw.cast ?? raw.characterTags;
  const castList = Array.isArray(castRaw)
    ? castRaw.map((c) => String(c).trim()).filter(Boolean)
    : [];

  const renumbered = renumber(scriptPages);
  const characterTags = mapCastToCharacterTags(castList, lib);

  const picked = castPicked?.length ? castPicked : castList;
  return {
    theme: String(raw.theme ?? hot.title),
    characterTags,
    styleTag: "comic_panel",
    negativeTag: "panel_duo",
    title: String(raw.title ?? hot.title).slice(0, 20),
    confirmed: { theme: false, outline: false, plot: false, prompts: false },
    pages: renumbered,
    ...(warnings.length ? { warnings } : {}),
    source: {
      kind: "hot-topic",
      title: hot.title,
      url: hot.url,
      source: hot.source,
      hotId: hot.id,
      generatedAt: new Date().toISOString(),
      cast: picked,
    },
  };
}

function projectName(hot: HotTopic, now = new Date()): string {
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const suffix = hot.id.slice(-6);
  return `hot-${mm}${dd}-${suffix}`;
}

function markHotUsed(hotId: string, file?: string): void {
  const target = file ?? hotTopicsFile();
  const pool = readHotPool(target);
  const item = pool.items.find((c) => c.id === hotId);
  if (!item) return;
  item.state = "used";
  item.usedAt = new Date().toISOString();
  const out = {
    schema: pool.schema ?? 1,
    updatedAt: new Date().toISOString(),
    items: pool.items,
  };
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(out, null, 1)}\n`, "utf8");
}

export interface CreateHotComicOpts {
  dryRun?: boolean;
  /** 漫画页数（每页 2 格） */
  pages?: number;
  shotStyle?: ShotStyle;
  /** 抽签种子（默认用当前时间） */
  castSeed?: number;
  /** 选题基准日 */
  now?: Date;
  hotPoolFile?: string;
  credentialsPath?: string;
  promptLibPath?: string;
  fetchImpl?: typeof fetch;
  /**
   * 指定选题（2026-11-21 新增）：不读热点池，直接用这一条。
   * 给「用户自己给主题」的场景用——主题当标题、来源标记 custom，
   * 流程与热点出片完全一致（出图/拼页/配音/成片都不变）。
   */
  hot?: HotTopic;
  /** 指定角色 key（不抽签）。必须能在提示词库里找到外貌串，否则报错。 */
  castKeys?: string[];
  /**
   * 公用 LoRA 组合（2026-11-21）：'random'（默认，按种子从预设里随机挑一组）
   * / 'none' / 具体组合 id 或名称。挑中的组合会写进 comic.json 的 loras，
   * compile 时挂到每一格上。
   */
  loraPreset?: LoraChoice;
  /**
   * 单页分镜数上限（2026-11-22）：1~4。LLM 逐页决定这一页几格，
   * 版面由代码按格数套模板（1 满版 / 2 左右 / 3 上大下二 / 4 2×2）。
   * 传 2 等于回到旧的「每页固定 2 格」。
   */
  maxPanels?: number;
  /** 换页翻页时长（秒），0=不翻。默认 0.35。 */
  flipSeconds?: number;
}

export interface CreateHotComicDryResult {
  dryRun: true;
  hot: HotTopic;
  script: HotComicScript;
  projectName: string;
  castPicked: string[];
  shotStyle: ShotStyle;
  warnings?: string[];
}

export interface CreateHotComicResult {
  dryRun: false;
  name: string;
  scriptPath: string;
  specPath: string;
  castPicked: string[];
  shotStyle: ShotStyle;
  /** 这部片子挂的公用 LoRA 组合（没挂时 loras 为空） */
  lora?: PickedLora;
}

async function applyHotProjectCanvas(name: string, lib: PromptLibrary, loraChoice: LoraChoice = 'random', seed = 0, hint = ''): Promise<PickedLora> {
  const dir = comicProjectDir(name);
  const specPath = path.join(dir, "comic.json");
  const { spec } = loadSpec(name);
  const canvas = HOT_CANVAS;
  const negBase = lib.negative[spec.negative_tag] ?? "";
  const negative = [negBase, SHOT_FRAMING_NEGATIVE].filter(Boolean).join(", ");
  /*
   * 2026-11-21：整片公用 LoRA 组合。
   * 以前这里只写 canvas/negative，loras 一个字不写 → 出图跑的是裸底模（细节、风格都差一截）。
   * 现在按种子从 scripts/comic/lora-presets.json 里挑一组，写进 spec.loras + spec.loraPreset，
   * compile 会把它们挂到**每一格**上（含触发词），整部片风格一致。
   */
  const modelVersion = spec.modelVersion ?? lib.model?.version ?? "";
  const seedForLora = Number(seed) || Number(spec.seed) || Date.now();
  const picked = pickLoraPreset({ choice: loraChoice, seed: seedForLora, modelVersion, hint: `${hint} ${spec.title ?? ''}` });
  /*
   * 第 4 项优化（2026-11-21）：角色专用 LoRA。
   * 词库 lora.characters[角色 key] 里登记了的，合进公共组合一起挂；
   * 文件缺失/底模不兼容就跳过（不阻塞出图，但要留痕）。
   */
  const characterLoras = (lib.lora?.characters?.[spec.character_tag ?? ''] ?? []).filter((entry) => {
    const asset = listLoras().find((item) => item.name === entry.name);
    if (!asset || !asset.present) return false;
    return !modelVersion || asset.compatibleWith(modelVersion);
  });
  const nextSpec = { ...spec, canvas, negative } as typeof spec;
  const allLoras = [...picked.loras, ...characterLoras];
  if (allLoras.length) {
    nextSpec.loras = allLoras;
    if (picked.preset) nextSpec.loraPreset = picked.preset;
  }
  /*
   * 2026-11-22：写完 spec 后按 layout.json 的页面尺寸规划版式，
   * 把 pages[].layout/cells 与 panels[].canvas 一起写进去 —— 一键流程出来的项目
   * 也是「每页一样大 + 每格按版面出图」，不需要人工再跑 plan-pages。
   */
  const { planProjectPages } = await import("./page-geometry.ts");
  const planned = planProjectPages(nextSpec, loadLayout(specPath));
  writeSpecFile(specPath, planned);
  /*
   * 2026-11-22：版面格子与出图画布同比例（9:16）。
   * 之前格子是 3:4、出图是 9:16，拼页时上下留白条 —— 也是"多分镜"看起来糊的原因之一。
   */
  const layoutPath = path.join(dir, "layout.json");
  const w = Math.round(canvas.width * 0.625);
  const h = Math.round(canvas.height * 0.625);
  writeLayoutFile(layoutPath, { ...DEFAULT_LAYOUT, panel_size: [w, h] });
  return picked;
}

/** 编辑批注：让第二个 AI 调用先挑毛病（2026-11-19 加，治「剧情意义不明」；2026-11-21 加「必须有趣」）。 */
export function buildCritiquePrompt(hot: HotTopic, draft: Record<string, unknown>, pages = 4): string {
  const panelCount = pages * 2;
  const twistPage = distributeActPageCounts(pages).slice(0, 3).reduce((a, b) => a + b, 0) + 1;
  return `你是严厉的漫画编辑，专门毙掉「看不懂在讲什么」和「无聊」的短漫稿子。

原始热点：${hot.title}
篇幅：${pages} 页、${panelCount} 格
待审剧本（JSON）：
${JSON.stringify(draft)}

逐条检查，只挑真问题，不要客气也不要凑数：
1. **意义**：读完能不能用一句话说清「这部漫画讲了谁的什么事、最后落在什么情绪」？说不清就是致命伤。
2. **转折**：第 ${twistPage} 页附近有没有真正的翻面（认知/立场/关系变化）？如果只是「又说了一遍」，就是没有转。
3. **因果**：${pages} 页之间有没有推进关系？把任意一页抽掉，故事是否立刻断了？断不了说明这页是废页。
4. **台词**：有没有台词在「解说画面」（比如画面已经在哭，还说「我好难过」）？有没有可以删掉一半而更狠的？
5. **钩子**：第 1 格是否反常到让人想往下翻？还是平淡开场？
6. **收尾**：第 ${pages} 页最后一句是否兑现了第 1 页的钩子，且是一句可以单拎出来的金句？${pages > 8 ? "长篇是否每 4 页有小高潮？" : ""}

7. **人物可分辨（2026-11-22 加，同属硬指标）**：逐格看 scene —— 有没有一格同时写了两个角色的名字/外貌？
   有没有把 A 的服装写进 B 的描述？只要能把两个人画成同一个人，就列进 fatal。
8. **有趣（这一条是硬指标，不达标就算致命伤）**：
   - 全片有没有 **≥3 个能让人「噗」一下的笑点/反差**？笑点必须来自「角色性格碰撞」或「规则被认真执行到荒谬」，不是谐音梗和网络热词堆砌。
   - 有没有 **意料之外、事后合理** 的展开？如果每页都在读者的预期里，就是失败——直接列为致命问题。
   - 角色说了话能不能分辨出是谁？（把名字遮住，台词的语气/用词应该还认得出人）分不出来就要改台词，别靠气泡署名。
   - 读完有没有一处想截图发出去的名场面/名台词？没有就要求重写高潮格。
   - 检查是否「注水」：有没有整格没有信息量、只是重复上一格的情绪或动作？有就点名删掉或换掉。

只输出 JSON：
{"fatal": ["致命问题，1~3 条，每条一句话（无聊/不好笑也必须写进这里）"], "fixes": ["具体改写建议，4~8 条，每条说清改哪一页哪一格、改成什么方向；至少 2 条必须是「怎么让它更好笑/更有反差」"]}`;
}

/** 按编辑批注重写整部剧本。 */
export function buildRevisePrompt(
  hot: HotTopic,
  cast: CastEntry[],
  draft: Record<string, unknown>,
  critique: Record<string, unknown>,
  pages = 4,
  shotStyle: ShotStyle = "balanced",
  maxPanels = 2,
): string {
  const panelCount = pages * 2;
  const twistPage = distributeActPageCounts(pages).slice(0, 3).reduce((a, b) => a + b, 0) + 1;
  const base = buildDraftPrompt(hot, cast, pages, shotStyle, maxPanels);
  return `${base}

---
下列是你自己写的第一稿，以及编辑毙掉它的理由。请**按建议重写一部**，结构仍按 ${pages} 页 ${panelCount} 格：

第一稿：
${JSON.stringify(draft)}

编辑意见：
${JSON.stringify(critique)}

重写要求：
- 致命问题必须全部消除；让「用一句话说清讲了什么」成立。
- 第 ${twistPage} 页附近必须是真翻面；${pages} 页之间因果递进，抽掉任何一页故事就断。
- 台词不解说画面，能删就删；最后一格必须是能单拎出来的金句。
- 每页 1~${Math.max(2, maxPanels)} 格，格 id 全片连续（p01…）；不要为了凑格数注水。
- **必须有趣**（2026-11-21 加）：全片至少 3 个笑点/反差，且笑点来自角色性格碰撞或「规则被认真执行到荒谬」，不靠谐音梗和热词；遮住名字也要能认出是谁在说话；至少一格是能截图转发的名场面。
- 只输出新版 JSON，字段与格式与第一稿完全一致。`;
}

export async function createHotComic(
  opts: CreateHotComicOpts = {},
): Promise<CreateHotComicDryResult | CreateHotComicResult> {
  // 2026-11-21：允许直接给选题（自定义主题），不再必须从热点池里挑
  const hot = opts.hot ?? pickHotTopic(readHotPool(opts.hotPoolFile), { now: opts.now });
  if (!hot) throw new HotAutoError("没有符合条件的待用热点");

  const key = readDeepSeekKey(opts.credentialsPath);
  const lib = loadPromptLib(opts.promptLibPath);
  const pages = opts.pages ?? 4;
  const shotStyle = opts.shotStyle ?? "balanced";
  const maxPanels = Math.max(2, Math.min(4, Math.round(opts.maxPanels ?? 2)));
  const castSeed = opts.castSeed ?? Date.now();
  const castPicked = opts.castKeys?.length ? [...opts.castKeys] : pickCastPicked(castSeed);
  const cast = loadHotCast(castPicked, lib);
  if (!cast.length) throw new HotAutoError("抽签角色在提示词库里没有外貌串");

  // 两段式（2026-11-19）：先写一稿，再让「编辑」挑毛病，最后按批注重写。
  // 任何一段失败都退回上一稿，不阻塞出片。
  let raw = await callDeepSeek(key, buildDraftPrompt(hot, cast, pages, shotStyle, maxPanels), { fetchImpl: opts.fetchImpl });
  try {
    const critique = await callDeepSeek(key, buildCritiquePrompt(hot, raw, pages), { fetchImpl: opts.fetchImpl });
    const revised = await callDeepSeek(key, buildRevisePrompt(hot, cast, raw, critique, pages, shotStyle, maxPanels), {
      fetchImpl: opts.fetchImpl,
    });
    if (revised && Array.isArray((revised as Record<string, unknown>).pages)) raw = revised;
  } catch {
    // 审稿链路挂了就用初稿
  }

  const script = normalizeDraft(raw, hot, lib, pages, shotStyle, castPicked, maxPanels);
  const name = projectName(hot, opts.now);

  if (opts.dryRun) {
    return { dryRun: true, hot, script, projectName: name, castPicked, shotStyle, warnings: script.warnings };
  }

  createScript(name);
  saveDraft(name, script);
  const steps: ScriptStep[] = ["theme", "outline", "plot", "prompts"];
  let current: ComicScript = script;
  for (const step of steps) {
    current = confirmStep(name, step, current);
  }

  const lora = await applyHotProjectCanvas(name, lib, opts.loraPreset ?? 'random', castSeed, hot.title);
  markHotUsed(hot.id, opts.hotPoolFile);

  const scriptPath = path.join(COMIC_PATHS.projects, name, "script.json");
  const specPath = path.join(COMIC_PATHS.projects, name, "comic.json");
  return { dryRun: false, name, scriptPath, specPath, castPicked, shotStyle, lora };
}