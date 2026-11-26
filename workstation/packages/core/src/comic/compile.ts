/**
 * 提示词拼装 —— 全流程唯一的构造函数。
 *
 * 提交给 ComfyUI 的正向提示词永远是三段：
 *
 *     <人设段> , <这一格的剧情/画面段> , <风格段>
 *
 * 旧项目保留原人设优先级；显式启用 cast-v1 后，人设由出场角色与公共补充组成。
 * 人设允许随出场变化，角色资料本身在项目内共享。动作仍只来自剧情段。
 *
 * ⚠️ 历史坑：曾经让人设段**整段取代**剧情段和风格段，结果是全片提交
 *    完全相同的提示词，再配上同一个种子就出了 N 张一模一样的图。
 *    人设、剧情、画风始终分段；无人场景允许空人设，不省略剧情或画风。
 *    另外有 findDuplicates() 做守卫，正向+种子双双相同就报出来。
 *
 * 任何地方想拼正向提示词都必须调 compilePrompt，
 * 不许别处再拼一次字符串 —— 否则一致性契约就失效了。
 */

import { listLoras } from "./loras.ts";
import type {
  ComicSpec,
  GenerationMode,
  CompiledPrompt,
  Fixes,
  Panel,
  PanelFix,
  PromptLibrary,
  ResolvedLora,
} from "./types.ts";

export const SEGMENT_ORDER = ["persona", "scene", "style"] as const;

/**
 * 旧版「留白导向」构图尾缀（2026-11-21 起废弃）。
 *
 * 它要求「别贴脸 + 留头顶空间 + 人物只占 40-70%」，模型于是把人物压小、
 * 用一个巨型物体填满上半幅 —— 实测单色占比 69%，去掉后 8%。
 * 老项目 scene 里已经写着这串，编译时统一剥掉，避免重跑还是半张纯色。
 */
export const LEGACY_FRAMING_TAIL =
  "no extreme close-up, no face filling the frame, keep headroom, character occupies 40-70% of frame";

/** 剥掉旧尾缀（幂等，顺手清掉多余的逗号空格）。 */
export function stripLegacyFraming(scene: string): string {
  return scene
    .split(LEGACY_FRAMING_TAIL)
    .join(" ")
    .replace(/\s*,\s*(?=,|$)/g, " ")
    .replace(/\s{2,}/g, " ")
    .replace(/\s*,/g, ",")
    .replace(/,\s*$/, "")
    .trim();
}
export type SegmentName = (typeof SEGMENT_ORDER)[number];

export class SpecError extends Error {}

/** 读取 tag 指向的串，缺失就报出所有可选项，避免静默出图。 */
function pick(table: Record<string, string>, tag: string, what: string): string {
  const value = table[tag];
  if (typeof value !== "string" || !value) {
    throw new SpecError(
      `${what}="${tag}" 不在提示词库里（可选：${Object.keys(table).join(", ")}）`,
    );
  }
  return value;
}

export function resolveSeed(
  spec: ComicSpec,
  panel: Panel,
  fix?: PanelFix,
  fallback?: () => number,
): number | string {
  const raw = fix?.seed ?? panel.seed ?? spec.seed;
  if (raw === undefined || raw === null || raw === "" || raw === "random") {
    return fallback ? fallback() : "random";
  }
  return raw;
}

/**
 * 人设段的取值与来源。
 *
 * 四层回退，是因为「人设」既可能来自界面上的全篇框，也可能来自单格覆盖，
 * 最后还有词库的角色串兜底 —— 任何一层都没有时才回退到 character[tag]。
 */
export function resolvePersona(
  lib: PromptLibrary,
  spec: ComicSpec,
  panel: Panel,
): { persona: string; personaSource: CompiledPrompt["personaSource"] } {
  const panelPersona = panel.persona?.trim();
  if (panelPersona) return { persona: panelPersona, personaSource: "panel" };
  if (spec.characterMode === 'cast-v1') {
    const characters = selectedCharacters(spec, panel);
    const persona = [...characters.map(c => c.positive.trim()), spec.commonPrompt?.trim()].filter(Boolean).join(', ');
    return { persona, personaSource: 'character' };
  }

  const specPersona = spec.persona?.trim();
  if (specPersona) return { persona: specPersona, personaSource: "spec" };

  const libPersona = lib._persona?.positive?.trim();
  if (libPersona) return { persona: libPersona, personaSource: "lib" };

  return {
    persona: pick(lib.character, spec.character_tag, "character_tag"),
    personaSource: "character",
  };
}

/** Resolve IDs strictly: deleting/renaming an assigned character must not silently change a prompt. */
function selectedCharacters(spec: ComicSpec, panel: Panel) {
  const characters = spec.characters ?? [];
  const ids = characters.map(c => c.id);
  if (new Set(ids).size !== ids.length || ids.some(id => !id?.trim())) throw new SpecError('项目角色 ID 为空或重复');
  return [...new Set(panel.cast ?? [])].map(id => {
    const character = characters.find(c => c.id === id);
    if (!character) throw new SpecError(`[${panel.id}] 出场角色 ${id} 不存在`);
    if (!character.name?.trim() || !character.positive?.trim()) throw new SpecError(`[${panel.id}] 角色 ${character.name || id} 缺名称或外貌提示词`);
    return character;
  });
}

/**
 * 这一格实际要挂的 LoRA。
 *
 * 两条规则：
 *   1. **强度缩放**：panel.lora_scale 乘在库级 strength 上。逐格只能缩放不能换 ——
 *      换哪条 LoRA 是全局决策。
 *   2. **触发词**：清单里填了 trigger 的，自动加进人设段最前面。
 *      理由：caption 是 trigger 式训练时（把角色特征绑到触发词上），
 *      提示词里不写触发词 LoRA 基本不生效。这是最容易踩的静默坑 ——
 *      人会以为「LoRA 挂了但没效果」，实际是没写触发词。
 */
function loraLookup() {
  return new Map(listLoras(false).map((entry) => [entry.name, entry]));
}

export function resolveLoras(
  lib: PromptLibrary,
  spec: ComicSpec,
  panel: Panel,
  modelVersion?: string,
  byName = loraLookup(),
): { loras: ResolvedLora[]; triggers: string[]; dropped: { name: string; reason: string }[] } {
  // 篇 > 库：项目自己选了就用项目的，没选才退回库级兜底
  const base = spec.loras ?? lib.model?.lora ?? [];
  const sources = [
    { label: '公共组合快照', loras: base },
    ...(spec.characterMode === 'cast-v1' && spec.loraPolicy !== 'group-only' ? selectedCharacters(spec, panel).map(c => ({ label: `角色 ${c.name}`, loras: c.loras ?? [] })) : []),
  ];
  const scale = spec.loraPolicy === 'group-only' ? 1 : panel.lora_scale ?? 1;
  const version = modelVersion ?? spec.modelVersion ?? lib.model.version ?? "";

  const loras: ResolvedLora[] = [];
  const triggers: string[] = [];
  const dropped: { name: string; reason: string }[] = [];
  const seen = new Map<string, { signature: string; source: string }>();
  for (const source of sources) for (const l of source.loras) {
    if (l.enabled === false) continue;
    if (!l.name?.trim() || !Number.isFinite(l.strength_model) || !Number.isFinite(l.strength_clip)) throw new SpecError(`[${panel.id}] ${source.label} 的 LoRA 名称或强度无效`);
    const opt = byName.get(l.name);
    if (version && opt && !opt.compatibleWith(version)) {
      const bases = opt.baseModels.length ? opt.baseModels.join(", ") : "空";
      if (spec.characterMode === 'cast-v1') throw new SpecError(`[${panel.id}] ${source.label} 的 LoRA ${l.name} 与底模 ${version} 不兼容`);
      dropped.push({ name: l.name, reason: `与模型版本 ${version} 不兼容（baseModels: ${bases}）` });
      continue;
    }
    const trigger = l.trigger ?? opt?.trigger ?? lib.lora?.available?.find((item) => item.name === l.name)?.trigger;
    if (spec.characterMode === 'cast-v1') {
      const signature = JSON.stringify([l.strength_model, l.strength_clip, trigger?.trim() ?? '']);
      const previous = seen.get(l.name);
      if (previous) {
        if (previous.signature !== signature) throw new SpecError(`[${panel.id}] LoRA ${l.name} 配置冲突：${previous.source} / ${source.label}`);
        continue;
      }
      seen.set(l.name, { signature, source: source.label });
    }
    loras.push({
      name: l.name,
      // 四舍五入到 3 位：滑块给的是 0.05 步进，浮点乘完会留 0.30000000000000004
      strength_model: Math.round(l.strength_model * scale * 1000) / 1000,
      strength_clip: Math.round(l.strength_clip * scale * 1000) / 1000,
      label: opt?.label,
      trigger,
    });
    const t = trigger?.trim();
    if (t) triggers.push(t);
  }
  return { loras, triggers, dropped };
}

/**
 * 漫画分格生成方式；界面与 runner 共用统一文生图的答案。
 *
 * 放在 compile 旁边是因为它和人设/场景一样属于「这格怎么拼」，而不是「怎么提交」。
 */
export interface ResolvedGeneration {
  mode: GenerationMode;
  denoise: number;
  /** 参考图取自哪一格；undefined = t2i，或 img2img 用这一格自己的当前图 */
  referencePanel?: string;
}

export function resolveGeneration(
  lib: PromptLibrary,
  spec: ComicSpec,
  panel: Panel,
): ResolvedGeneration {
  // 漫画分格统一文生图；保留旧配置与参考文件，不再参与生成。
  return { mode: "t2i", denoise: 1 };
}

/**
 * 拼一格。
 *
 * 正向 = 人设段 + 剧情段 + 风格段，三段都拼：
 *   人设段：panel.persona > spec.persona > 词库 _persona.positive > 词库 character[tag]
 *   剧情段：fix.scene > panel.scene
 *   风格段：词库 style[tag]
 *
 * 负向：panel.negative > spec.negative > 词库 _persona.negative > 词库 negative_tag
 */
export function compilePrompt(
  lib: PromptLibrary,
  spec: ComicSpec,
  panel: Panel,
  fix?: PanelFix,
  fallbackSeed?: () => number,
  lorasByName?: ReturnType<typeof loraLookup>,
): CompiledPrompt {
  const style = styleForSpec(lib, spec);
  /*
   * 剧情段的来源，从高到低：
   *   1. fix.scene            —— 界面上手动改过这一格，优先级最高
   *   2. scene 表 + panel.scene —— 地点取自词库（同页共享），后面接本格动作
   *   3. panel.scene          —— 没填 scene_tag，整段都写在格子里（旧行为）
   */
  const sceneTag = panel.scene_tag?.trim();
  const place = sceneTag ? pick(lib.scene ?? {}, sceneTag, "scene_tag") : "";
  const action = (panel.scene ?? "").trim();
  const scene = [place, action].filter(Boolean).join(", ");
  const sceneFinal = stripLegacyFraming((fix?.scene ?? scene)?.trim() ?? '');
  if (!sceneFinal) throw new SpecError(`${panel.id} 缺 scene`);

  const { persona: personaRaw, personaSource } = resolvePersona(lib, spec, panel);

  /*
   * 触发词接在人设段最前面。
   *
   * 放最前面而不是段尾：Anima 这类模型对靠前的 token 权重更高，
   * 而触发词必须是「最显眼的那一个」。同时候触发词去重，
   * 免得人设里本来就有又加一遍。
   */
  const version = spec.modelVersion ?? lib.model.version;
  const { loras, triggers, dropped } = resolveLoras(lib, spec, panel, version, lorasByName);
  const missing = triggers.filter(
    (t) => !personaRaw.toLowerCase().includes(t.toLowerCase()),
  );
  const persona = spec.characterMode === 'cast-v1' ? [...missing, personaRaw].filter(Boolean).join(', ') : missing.length ? `${missing.join(', ')}, ${personaRaw}` : personaRaw;

  const panelNegative = panel.negative?.trim();
  const specNegative = spec.negative?.trim();
  const negative =
    panelNegative ||
    specNegative ||
    lib._persona?.negative?.trim() ||
    pick(lib.negative, spec.negative_tag, "negative_tag");

  return {
    persona,
    personaSource,
    loras,
    dropped,
    scene: sceneFinal,
    style,
    positive: spec.characterMode === 'cast-v1' ? [persona, sceneFinal, style].filter(Boolean).join(', ') : `${persona}, ${sceneFinal}, ${style}`,
    negative,
    seed: resolveSeed(spec, panel, fix, fallbackSeed),
  };
}

/**
 * 反向：把拼好的串拆回三段。
 * validator 用它检查「拼装是否可逆」——段尾若含歧义的 ", " 就拆不回来。
 */
/**
 * 风格段与 LoRA 的联动（2026-11-21，第 3 项优化）。
 *
 * 词库的风格段是「一句话说清画风」，而 LoRA 自己会带画风。两边方向冲突时
 * 提示词会互相稀释：挂了平涂画风 LoRA 又强调 `cel shading`，出来就是半吊子。
 * 所以这里按挂载的 LoRA 名字做减法，只动可能打架的那几个词。
 */
const FLAT_LORA = /flat|habeli|鬼针草|asou|cyoroama|xinzoruo|kanna|m8style/i;
const PAINTERLY_LORA = /rutkowski|painterly|oil|thick.?paint|impasto/i;

/** 挂的 LoRA 里有平涂/厚涂画风时，把互相打架的风格词去掉。 */
export function adjustStyleForLoras(style: string, loraNames: string[]): string {
  const names = loraNames.join(' ');
  const flat = FLAT_LORA.test(names);
  const painterly = PAINTERLY_LORA.test(names);
  if (!flat && !painterly) return style;
  const drop = painterly
    ? ['flat anime lineart', 'cel shading', 'clean bold outlines']
    : ['cel shading'];
  const kept = style
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part && !drop.some((word) => part.toLowerCase() === word));
  return kept.join(', ');
}

/** 风格段（含 LoRA 联动）。compile 与 segmentsOf 必须用同一份，否则反解会失败。 */
export function styleForSpec(lib: PromptLibrary, spec: ComicSpec): string {
  const base = pick(lib.style, spec.style_tag, "style_tag");
  const loras = spec.loras ?? lib.model?.lora ?? [];
  return adjustStyleForLoras(base, loras.map((item) => item.name));
}

export function segmentsOf(
  positive: string,
  lib: PromptLibrary,
  spec: ComicSpec,
  persona: string,
): Record<SegmentName, string> | null {
  const style = styleForSpec(lib, spec);
  const prefix = spec.characterMode === 'cast-v1' && !persona ? '' : `${persona}, `;
  const suffix = `, ${style}`;
  if (!positive.startsWith(prefix) || !positive.endsWith(suffix)) return null;
  const scene = positive.slice(prefix.length, positive.length - suffix.length);
  if (!scene || scene.includes(`${suffix}, `)) return null;
  return { persona, scene, style };
}

/** 一部漫画的所有格，已套用 fixes.json。runner / validate / drift 共用。 */
export function compileAll(
  lib: PromptLibrary,
  spec: ComicSpec,
  fixes: Fixes = {},
  fallbackSeed?: () => number,
) {
  if (!spec.panels.length) return [];
  const lorasByName = loraLookup();
  return spec.panels.map((panel) => ({
    panel,
    fix: fixes[panel.id],
    compiled: compilePrompt(lib, spec, panel, fixes[panel.id], fallbackSeed, lorasByName),
  }));
}

export interface DuplicateGroup {
  seed: string;
  panels: string[];
  /** 重复的正向串（截断展示用） */
  positive: string;
}

/**
 * 找出「正向与种子都一样」的格。
 *
 * 这是「全部重跑却出几张一模一样的图」那个 bug 的守卫：
 * 提示词与种子同时相同，出图必然重复。
 * 正常状态下每格的剧情段不同，所以不会命中；命中就说明哪一步把它抹平了。
 */
export function findDuplicates(
  compiled: { panel: { id: string }; compiled: CompiledPrompt }[],
): DuplicateGroup[] {
  const groups = new Map<string, { seed: string; positive: string; panels: string[] }>();
  for (const { panel, compiled: c } of compiled) {
    const key = `${c.positive}\u0000${c.seed}`;
    const found = groups.get(key);
    if (found) found.panels.push(panel.id);
    else groups.set(key, { seed: String(c.seed), positive: c.positive, panels: [panel.id] });
  }
  return [...groups.values()]
    .filter((g) => g.panels.length > 1)
    .map((g) => ({ ...g, positive: g.positive.slice(0, 120) }));
}
