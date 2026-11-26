/**
 * 一致性契约校验 —— 把「靠人眼盯 JSON」换成代码检查。
 *
 * 核心判据只有一条：**人设段与风格段的取值数必须是 1**。
 * 一致性靠逐字相同，不靠语义相近；少写一个 `double bun` 就换发型，
 * 多一个空格也会让提示词变成另一个条件。人眼盯不住，所以让代码挡。
 *
 * 纯 CPU、秒级、无副作用，可以直接在 Next.js 的 API 里跑，
 * 也可以当 CI 检查（有 errors 就返回 ok:false）。
 *
 * 关于 `[id] ` 前缀：
 *   条目仍以字符串形式对外（CLI、CI 都在用），但凡是能定位到某一格的，
 *   都写成 `[p03] 原因`。这样界面可以把它渲染成「[p03] 原因 → [跳到这一格]」，
 *   而不是只给一行文字让用户自己去 8 格里找（critique 启发式 #9：错误恢复只拿了 1 分）。
 *   解析用 splitIssue()，不要在各处手写正则。
 */

import fs from "node:fs";
import { compileAll, findDuplicates, segmentsOf } from "./compile.ts";
import { hasModelManifest } from "./models.ts";
import { panelFile } from "./paths.ts";
import { loadFixes, loadPromptLib, loadSpec } from "./spec.ts";
import type { ValidationReport } from "./types.ts";

/** 剧情段里出现这些词，模型会自己开始画分格版式，破坏「一格一图」的前提。 */
const BANNED_SCENE_TERMS = [
  "panel 1",
  "panel 2",
  "2x2",
  "four panels",
  "comic page",
  "grid",
  "split screen",
];

export interface ValidateOptions {
  specPath: string;
  libPath?: string;
}

/**
 * 拆出条目的目标格 id（如果有）与纯文本。
 * `[p03] 还没填画面描述` → { panelId: "p03", text: "还没填画面描述" }
 * 没有前缀的条目 panelId 为 null。
 */
export function splitIssue(raw: string): { panelId: string | null; text: string } {
  const m = /^\[([^\]]+)\]\s*(.*)$/.exec(raw);
  if (!m) return { panelId: null, text: raw };
  return { panelId: m[1], text: m[2] };
}

/** 给一条问题加上目标格前缀。 */
function at(panelId: string | undefined, message: string): string {
  return panelId ? `[${panelId}] ${message}` : message;
}


export function validate(options: ValidateOptions, compile = compileAll): ValidationReport {
  const { spec, specPath } = loadSpec(options.specPath);
  const lib = loadPromptLib(options.libPath);
  const fixes = loadFixes(specPath);

  const errors: string[] = [];
  const warnings: string[] = [];

  if (spec.modelVersion && !hasModelManifest(spec.modelVersion)) {
    errors.push(`项目钉的模型版本 ${spec.modelVersion} 不存在`);
  } else if (spec.modelVersion && lib.model.version && spec.modelVersion !== lib.model.version) {
    warnings.push(`项目钉的模型版本 ${spec.modelVersion} 与当前默认 ${lib.model.version} 不同`);
  }

  // 1) tag 必须存在于词库
  for (const [key, table, label] of [
    ["character_tag", lib.character, "角色"],
    ["style_tag", lib.style, "画风"],
    ["negative_tag", lib.negative, "负向"],
  ] as const) {
    if (key === 'character_tag' && spec.characterMode === 'cast-v1') continue;
    const tag = spec[key];
    if (!tag) errors.push(`漫画定义缺字段 ${key}`);
    else if (!table[tag]) {
      errors.push(`${key}="${tag}" 不在提示词库的「${label}」里（可选：${Object.keys(table).join(", ")}）`);
    }
  }

  // 2) 格子字段与 id 唯一性
  const ids = spec.panels.map((p) => p.id);
  for (const panel of spec.panels) {
    if (!panel.id) errors.push("有一格缺 id");
    if (!panel.scene) errors.push(at(panel.id, "缺 scene"));
    // scene_tag 是场景表的键；拼错要在这里挡住，否则 buildPrompt 才抛，
    // 那是出图时才失败 —— 白等一轮
    // LoRA 强度缩放：0 有意义（临时关掉），负数会让权重反向 —— 那几乎一定是写错了
    if (panel.lora_scale != null) {
      const sc = panel.lora_scale;
      if (typeof sc !== "number" || Number.isNaN(sc) || sc < 0 || sc > 2) {
        errors.push(
          at(panel.id, `lora_scale=${sc} 越界，应在 0 ~ 2 之间（1 = 按库级强度原样用）`),
        );
      }
    }
    const placeTag = panel.scene_tag?.trim();
    if (placeTag && !(lib.scene ?? {})[placeTag]) {
      const opts = Object.keys(lib.scene ?? {}).filter((k) => !k.startsWith("_"));
      errors.push(
        at(panel.id, `scene_tag="${placeTag}" 不在词库场景表里（可选：${opts.join(", ")}）`),
      );
    }
    // 占位文字不能拿去出图，否则白烧 GPU
    if (panel.unfilled) errors.push(at(panel.id, "还没填画面描述（占位文字不能出图）"));
    /*
     * 空对白要用 error 挡住，不能当 warning。
     *
     * 为什么：`＋ 加对白` 原本会插入字面的「台词」二字，而那是**真内容** ——
     * 落版时会被画进漫画里。用户加了一条对白、忘了填，成品上就出现「台词」。
     * 改成插入空串之后，风险从「画出错字」变成「画出一个空气泡」，
     * 仍然不该默默落版，所以在这里挡住（和「占位文字不能出图」同一类）。
     */
    (panel.dialogue ?? []).forEach((d, i) => {
      if (!(d.text ?? "").trim()) {
        errors.push(at(panel.id, `第 ${i + 1} 条对白是空的（要么填字，要么删掉它）`));
      }
    });
  }
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) errors.push(at(id, "panel id 重复"));
    seen.add(id);
  }

  // 3) pages 引用的 id 必须存在
  const known = new Set(ids);
  for (const page of spec.pages) {
    if (!Array.isArray(page.panels) || !page.panels.length) {
      errors.push(`第${page.page}页没有指定 panels`);
      continue;
    }
    for (const pid of page.panels) {
      if (!known.has(pid)) errors.push(`第${page.page}页引用了不存在的格 ${pid}`);
    }
  }

  // 4) 一致性契约：人设段与风格段必须逐字唯一。
  //    剧情段（scene）逐格不同是**设计如此** —— 出图的差异全靠它。
  let compiled: ReturnType<typeof compileAll> = [];
  try {
    compiled = compile(lib, spec, fixes);
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  }

  const distinct = {
    persona: new Set(compiled.map((c) => c.compiled.persona)).size,
    style: new Set(compiled.map((c) => c.compiled.style)).size,
    scene: new Set(compiled.map((c) => c.compiled.scene)).size,
    seed: new Set(compiled.map((c) => String(c.compiled.seed))).size,
  };
  const dropped = new Map<string, string>();
  for (const item of compiled) {
    for (const entry of item.compiled.dropped ?? []) dropped.set(entry.name, entry.reason);
  }
  for (const [name, reason] of dropped) warnings.push(`LoRA ${name} 已剔除：${reason}`);

  if (compiled.length) {
    if (spec.characterMode !== 'cast-v1' && distinct.persona !== 1) {
      errors.push(
        `人设段不一致（${distinct.persona} 种）。一致性靠逐字相同，不是靠语义相近 —— ` +
          `检查是不是某格填了「本格人设」`,
      );
    }
    if (distinct.style !== 1) errors.push(`风格段不一致（${distinct.style} 种）`);
    const negs = new Set(compiled.map((c) => c.compiled.negative)).size;
    if (negs !== 1) warnings.push(`负向段有 ${negs} 种。通常应统一，少数格可单独覆盖`);
    if (distinct.scene !== compiled.length) {
      // 剧情段重复意味着两格画的是同一件事，出图很可能撞车
      warnings.push(
        `剧情段只有 ${distinct.scene} 种（共 ${compiled.length} 格），有格子写了同样的画面描述`,
      );
    }
  }

  // 5) **重复出图守卫**：正向与种子双双相同 → 必然出一样的图。
  //    这是「全部重跑却出几张一模一样的图」那个 bug 的哨兵。
  const duplicates = findDuplicates(compiled);
  for (const d of duplicates) {
    errors.push(
      // 一组重复可能牵涉多格，用第一格当跳转目标，正文里列全
      at(
        d.panels[0],
        `这些格的正向提示词与种子完全相同，重跑会出一样的图：${d.panels.join(", ")}` +
          `（seed=${d.seed}）。给它们各自不同的剧情段或种子。`,
      ),
    );
  }

  // 6) 拼装可逆性
  for (const item of compiled) {
    if (!segmentsOf(item.compiled.positive, lib, spec, item.compiled.persona)) {
      errors.push(at(item.panel.id, `拼装串无法反解，说明段里含歧义的 ", "`));
    }
  }

  // 6) 种子：这里**不再**对「独立种子」报警告。
  //    早先会对「用了独立种子但 fixes.json 没记录」的格报警，
  //    但「全部重跑（换种子）」本来就是给每一格发独立种子 —— 那是正常且推荐的做法，
  //    再报就是纯噪音（一部 8 格的漫画会刷 8 条）。
  //    真正的风险是「正向 + 种子双双相同」，那已经在第 5 条里当**错误**挡下了。

  // 7) 剧情段不许含分格词
  for (const item of compiled) {
    const low = item.compiled.scene.toLowerCase();
    const hit = BANNED_SCENE_TERMS.filter((term) => low.includes(term));
    if (hit.length) {
      errors.push(
        at(
          item.panel.id,
          `剧情段含分格词 [${hit.join(", ")}] —— 模型会自己去画格，破坏一格一图的前提`,
        ),
      );
    }
  }

  // 8) 气泡不越出格子
  for (const panel of spec.panels) {
    for (const bubble of panel.dialogue ?? []) {
      const [gx, gy] = bubble.at ?? [0, 0];
      const [gw, gh] = bubble.size ?? [1, 1];
      if (gx < 0 || gy < 0 || gx + gw > 1.001 || gy + gh > 1.001) {
        warnings.push(
          at(
            panel.id,
            `对话框越出格子: at=[${gx}, ${gy}] size=[${gw}, ${gh}]（落版后会被裁掉）`,
          ),
        );
      }
      if (bubble.tail) {
        const [tx, ty] = bubble.tail;
        if (tx < 0 || tx > 1 || ty < 0 || ty > 1) {
          warnings.push(at(panel.id, `尾巴尖 [${tx}, ${ty}] 不在格子内`));
        }
      }
      if (bubble.tail_from) {
        const [fx, fy] = bubble.tail_from;
        if (fx < 0 || fx > 1 || fy < 0 || fy > 1) {
          warnings.push(at(panel.id, `尾巴起点 [${fx}, ${fy}] 不在格子内`));
        }
      }
      if (bubble.tail_width != null) {
        const tw = bubble.tail_width;
        if (!(tw >= 0.004 && tw <= 0.5)) {
          warnings.push(at(panel.id, `尾巴粗细 ${tw} 越界，应在 0.004 ~ 0.5 之间（占格子宽度的比例）`));
        }
      }
    }
  }

  // 9) 缺图提醒（还没生成过的新项目很正常，所以只是警告）
  for (const item of compiled) {
    if (!fs.existsSync(panelFile(specPath, item.panel.id))) {
      warnings.push(at(item.panel.id, "还没有出图"));
    }
  }

  return {
    spec: specPath,
    panelCount: spec.panels.length,
    pageCount: spec.pages.length,
    distinctSegments: distinct,
    duplicateGroups: duplicates,
    errors,
    warnings,
    ok: errors.length === 0,
  };
}

/** 命令行/界面用的可读输出。 */
export function formatReport(report: ValidationReport): string {
  const lines: string[] = [];
  lines.push(`=== validate ${report.spec} ===`);
  lines.push(`格数 ${report.panelCount} | 页数 ${report.pageCount}`);
  lines.push(
    `人设段取值数 ${report.distinctSegments.persona} | 风格段取值数 ${report.distinctSegments.style}` +
      ` | 剧情段取值数 ${report.distinctSegments.scene} | 种子取值数 ${report.distinctSegments.seed}`,
  );
  lines.push("-".repeat(70));
  // 存的是机器可读的 `[p03] 原因`；命令行输出换成更好读的 `p03: 原因`
  const render = (raw: string) => {
    const { panelId, text } = splitIssue(raw);
    return panelId ? `${panelId}: ${text}` : text;
  };
  for (const w of report.warnings) lines.push(`  [警告] ${render(w)}`);
  for (const e of report.errors) lines.push(`  [错误] ${render(e)}`);
  if (report.ok && !report.warnings.length) lines.push("  全部通过：一致性契约成立。");
  else if (report.ok) lines.push(`  无错误，${report.warnings.length} 条警告。`);
  return lines.join("\n");
}
