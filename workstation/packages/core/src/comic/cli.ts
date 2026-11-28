#!/usr/bin/env node
/**
 * 漫画流水线 · 命令行入口
 *
 *   node lib/comic/cli.ts gen     <项目> [--only p03,p06] [--force] [--dry-run]
 *   node lib/comic/cli.ts compose <项目> [--out DIR]
 *   node lib/comic/cli.ts contact <项目>
 *   node lib/comic/cli.ts fit     <项目> [--apply]
 *   node lib/comic/cli.ts validate <项目>
 *   node lib/comic/cli.ts explain  <项目>
 *   node lib/comic/cli.ts drift    <项目> [--json]
 *   node lib/comic/cli.ts all      <项目>
 *   node lib/comic/cli.ts kit      <项目>          # validate + explain + drift
 *   node lib/comic/cli.ts doctor                   # 环境自检
 *
 * <项目> 可以给项目名（projects/comic/<名字>），也可以直接给 comic.json 路径。
 *
 * 不需要任何构建步骤：Node 24 原生执行 TypeScript。
 * 退出码：0 正常，1 有错误（validate 失败 / 生成有格失败 / 参数错）。
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { PATHS } from "../paths.ts";
import { compileAll } from "./compile.ts";
import { listLoras } from "./loras.ts";
import { checkModels, currentDefaultModelVersion, hasModelManifest, listModelManifests, readModelManifest } from "./models.ts";
import { comfyAlive } from "./comfy.ts";
import { drift, formatDrift } from "./drift.ts";
import { COMIC_PATHS, panelFile, resolveSpecPath, specDir } from "./paths.ts";
import { pythonStatus, resolvePython } from "./python.ts";
import { composePages, contactSheet, fitDialogue } from "./render.ts";
import { runComic } from "./runner.ts";
import { loadFixes, loadLayout, loadPromptLib, loadSpec, writePromptLib } from "./spec.ts";
import { formatReport, validate } from "./validate.ts";
import type { PanelProgress } from "./types.ts";

// ---------------------------------------------------------------- 参数解析

interface Args {
  positionals: string[];
  flags: Map<string, string | true>;
}

function parseArgs(argv: string[]): Args {
  const positionals: string[] = [];
  const flags = new Map<string, string | true>();
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("--")) {
      positionals.push(token);
      continue;
    }
    const eq = token.indexOf("=");
    if (eq > 0) {
      flags.set(token.slice(2, eq), token.slice(eq + 1));
    } else {
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        flags.set(token.slice(2), next);
        i++;
      } else {
        flags.set(token.slice(2), true);
      }
    }
  }
  return { positionals, flags };
}

function flagBool(args: Args, name: string): boolean {
  return args.flags.get(name) === true || args.flags.get(name) === "true";
}

function flagStr(args: Args, name: string): string | undefined {
  const value = args.flags.get(name);
  return typeof value === "string" ? value : undefined;
}

/** 把项目名/路径归一成项目名，用于日志与目录显示。 */
function projectLabel(input: string): string {
  if (!input.endsWith(".json")) return input;
  const dir = specDir(resolveSpecPath(input));
  return dir.split(/[\\/]/).pop() ?? input;
}

function progressPrinter(): (event: PanelProgress) => void {
  return (event) => {
    const head = `[${event.index}/${event.total}] ${event.panelId}`;
    switch (event.phase) {
      case "start":
        console.log(`${head} 开始  seed=${event.seed}`);
        break;
      case "submitted":
        console.log(`${head}   已提交 ${event.message}`);
        break;
      case "done":
        console.log(`${head}   完成 ${event.seconds}s -> ${event.dest}`);
        break;
      case "skipped":
        console.log(`${head}   已存在，跳过`);
        break;
      case "failed":
        console.error(`${head}   !! 失败: ${event.error}`);
        break;
    }
  };
}

// ---------------------------------------------------------------- 各子命令


/**
 * 表情差分（P3）：按 dub 语气，为情绪明确的格出一张同 seed 的表情变体。
 * 输出到 panels/.expr/<格>.<语气>.png，不动原图。
 */

/**
 * 按 layout.json 的页面尺寸重新规划版式：写 pages[].layout / cells 与 panels[].canvas。
 * 改页面比例、或给老项目升级「每页一样大」时跑一次。
 */
async function cmdPlanPages(args: Args): Promise<number> {
  const project = args.positionals[0];
  if (!project) throw new Error("用法: cli.ts plan-pages <项目>");
  const { spec, specPath } = loadSpec(project);
  const layout = loadLayout(specPath);
  const { planProjectPages } = await import("./page-geometry.ts");
  const planned = planProjectPages(spec, layout);
  fs.writeFileSync(specPath, `${JSON.stringify(planned, null, 1)}
`, "utf8");
  const byId = new Map(planned.panels.map((panel) => [panel.id, panel]));
  for (const page of planned.pages) {
    const cells = page.cells ?? [];
    const sizes = cells.map((cell) => `${cell.w}x${cell.h}`);
    const canvases = page.panels.map((id) => {
      const canvas = byId.get(id)?.canvas;
      return canvas ? `${canvas.width}x${canvas.height}` : "?";
    });
    console.log(`第${page.page}页 ${page.panels.length}格 版式=${page.layout ?? "-"} 格子=${sizes.join(",")} 出图=${canvases.join(",")}`);
  }
  console.log("版式已写入 comic.json（重出图后拼页即为统一页尺寸）");
  return 0;
}

async function cmdExpressions(args: Args): Promise<number> {
  const project = args.positionals[0];
  if (!project) throw new Error("用法: cli.ts expressions <项目> [--only p01,p02]");
  const { spec, specPath } = loadSpec(project);
  const lib = loadPromptLib();
  const { loadScript } = await import("../script/disk.ts");
  const { pickExpressionPanels, expressionWords, expressionPath } = await import("./expression.ts");
  const script = loadScript(project).script;
  const rows = script.pages.flatMap((page) =>
    page.panels.flatMap((panel) => (panel.dialogue ?? []).map((line) => ({ panel: panel.id, tone: line.tone ?? "" }))),
  );
  let picked = pickExpressionPanels(rows);
  const only = flagStr(args, "only")?.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
  if (only?.length) picked = Object.fromEntries(Object.entries(picked).filter(([id]) => only.includes(id)));
  const ids = Object.keys(picked);
  if (!ids.length) {
    console.log("没有需要做表情差分的格（语气都为空/无特殊感情）");
    return 0;
  }
  console.log(`表情差分 ${ids.length} 格：${ids.map((id) => `${id}(${picked[id]})`).join("、")}`);

  // 临时 spec：把这些格的 scene 追加上表情词，其余不动
  const exprDir = path.join(path.dirname(specPath), "panels", ".expr");
  fs.mkdirSync(exprDir, { recursive: true });
  const tempSpecPath = path.join(exprDir, "spec.json");
  const temp = {
    ...spec,
    panels: spec.panels.map((panel) => {
      const tone = picked[panel.id];
      if (!tone) return panel;
      const words = expressionWords(tone);
      return words ? { ...panel, scene: `${panel.scene ?? ""}, ${words}` } : panel;
    }),
  };
  fs.writeFileSync(tempSpecPath, `${JSON.stringify(temp, null, 1)}
`, "utf8");
  const result = await runComic({
    project: tempSpecPath,
    only: ids,
    force: true,
    dryRun: false,
    lib,
    onProgress: progressPrinter(),
  });
  // 挪到正式位置
  let moved = 0;
  for (const id of ids) {
    const produced = panelFile(tempSpecPath, id);
    if (!fs.existsSync(produced)) continue;
    fs.copyFileSync(produced, expressionPath(specPath, id, picked[id]));
    moved += 1;
  }
  fs.rmSync(path.join(exprDir, "panels"), { recursive: true, force: true });
  fs.rmSync(tempSpecPath, { force: true });
  console.log(`完成 ${result.generated} 格，落盘 ${moved} 张表情差分`);
  return result.failed ? 1 : 0;
}

/**
 * `comic bubbles <project> [--only p01,p02] [--dry]`
 *
 * 一键脚本（2026-11-26）：按画面把整项目的对白气泡重排一遍。
 * 只改 at/size，不动文字与图片。
 */
async function cmdBubbles(args: Args): Promise<number> {
  const project = args.positionals[0];
  if (!project) {
    console.error('用法: comic bubbles <项目> [--only p01,p02] [--dry]');
    return 1;
  }
  const { resolveView } = await import('./views.ts');
  const { autoPlaceBubbles } = await import('./bubble-auto.ts');
  const view = resolveView(project, null);
  const only = (flagStr(args, 'only') ?? '')
    .split(/[,，\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
  const dry = flagBool(args, 'dry');
  const result = autoPlaceBubbles(view.specPath, { only: only.length ? only : undefined, dryRun: dry });
  const total = result.changed.reduce((sum, item) => sum + item.count, 0);
  console.log(`${dry ? '[dry] ' : ''}已排 ${result.changed.length} 格 ${total} 个气泡`);
  for (const item of result.changed) console.log(`  ${item.panel}  ${item.count} 个`);
  for (const item of result.skipped) console.log(`  跳过 ${item.panel}：${item.reason}`);
  return 0;
}

async function cmdGen(args: Args): Promise<number> {
  const project = args.positionals[0];
  if (!project) throw new Error("用法: cli.ts gen <项目> [--only p03] [--force] [--dry-run] [--drift-retry] [--flat-retry]");
  const only = flagStr(args, "only")
    ?.split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean);
  const dryRun = flagBool(args, "dry-run");

  const { spec, specPath } = loadSpec(project);
  const lib = loadPromptLib();
  console.log(`漫画: ${spec.title ?? projectLabel(project)}`);
  console.log(
    `角色 ${spec.character_tag} | 风格 ${spec.style_tag} | 画布 ${lib.canvas.width}x${lib.canvas.height}`,
  );
  console.log(`输出: ${COMIC_PATHS.projects}\\${projectLabel(project)}\\panels`);
  console.log(`共 ${spec.panels.length} 格`);
  console.log("-".repeat(74));

  const { runGenWithChecks } = await import('./gen-pipeline.ts');

  /**
   * 出图期间必须占住 GPU 租约（2026-11-24）。
   *
   * 之前 CLI 出图不拿租约，于是任何别的作业一结束都会触发 releaseIdle()，
   * 把「服务管理器自己起的、没锁定的」ComfyUI 停掉 —— 30 分钟的批量出图跑到一半就断。
   * 拿租约之后：releaseIdle 会直接让路，其它 GPU 作业也抢不进来。
   */
  const runOnce = async () => {
    if (!dryRun) {
      const alive = await comfyAlive();
      if (!alive) {
        // 自己把 ComfyUI 拉起来，不再要求用户先手动跑脚本
        console.log("ComfyUI 没在听，先拉起服务…");
        try {
          const { ensureService } = await import('../services.ts');
          await ensureService('comfyui');
        } catch (err) {
          console.error(`!! 拉起 ComfyUI 失败：${err instanceof Error ? err.message : String(err)}`);
          throw err;
        }
      }
    }
    return runGenWithChecks({
      specPath,
      only,
      force: flagBool(args, 'force'),
      reshuffleSeed: flagBool(args, 'reshuffle'),
      // dry-run 只看提示词，不做自检（自检会真的重跑格子）
      flatRetry: !dryRun && flagBool(args, 'flat-retry'),
      driftRetry: !dryRun && flagBool(args, 'drift-retry'),
      driftMax: Number(flagStr(args, 'drift-max') ?? 3) || 3,
      log: (line) => console.log(line),
      onProgress: progressPrinter(),
    });
  };

  let checked: Awaited<ReturnType<typeof runGenWithChecks>>;
  if (dryRun) {
    checked = await runOnce();
  } else {
    const { withGpuLease } = await import('../services.ts');
    checked = await withGpuLease({ owner: 'comic', task: `cli:${project}`, phase: 'generate' }, runOnce);
  }
  const result = checked.result;

  if (dryRun) {
    for (const item of result.results) {
      console.log(`[${item.panel}] seed=${item.seed}`);
      console.log(`     POS: ${item.positive?.slice(0, 300)}`);
    }
  }
  console.log("-".repeat(74));
  console.log(`完成 ${result.results.length} 格，新生成 ${result.generated} 格，失败 ${result.failed} 格（${result.seconds}s）`);
  return result.failed ? 1 : 0;
}

function composeTo(project: string, out?: string): number {
  console.log(`拼页: ${projectLabel(project)}`);
  const result = composePages({ project, out });
  for (const line of result.lines) console.log(line);
  console.log(`共 ${result.pages.length} 页`);
  return 0;
}

function cmdCompose(args: Args): number {
  const project = args.positionals[0];
  if (!project) throw new Error("用法: cli.ts compose <项目> [--out DIR]");
  return composeTo(project, flagStr(args, "out"));
}

function cmdContact(args: Args): number {
  const project = args.positionals[0];
  if (!project) throw new Error("用法: cli.ts contact <项目>");
  const result = contactSheet({ project });
  for (const line of result.lines) console.log(line);
  return 0;
}

/**
 * 把对白框撑到刚好装下台词。
 *
 * `at`/`size` 早先是「可用区域」语义（气泡按文字自己缩身），所以老项目里
 * 拖出来的框普遍比台词矮。现在框就是气泡，那些框会裁字 —— 这条命令一次性迁移。
 * 默认只试算，`--apply` 才写回（并留 comic.json.bak 便于回退）。
 */
function cmdFit(args: Args): number {
  const project = args.positionals[0];
  if (!project) throw new Error("用法: cli.ts fit <项目> [--apply]");
  console.log(`对白框适配: ${projectLabel(project)}${flagBool(args, "apply") ? "（写回）" : "（试算）"}`);
  const result = fitDialogue({ project, apply: flagBool(args, "apply") });
  for (const line of result.lines) console.log(line);
  return 0;
}

function cmdValidate(args: Args): number {
  const project = args.positionals[0];
  if (!project) throw new Error("用法: cli.ts validate <项目>");
  const report = validate({ specPath: resolveSpecPath(project), libPath: flagStr(args, "lib") });
  console.log(formatReport(report));
  // 生成/落版都还没跑过的新项目，缺图警告不算错；只有真错误才给非 0
  return report.ok ? 0 : 1;
}

function cmdExplain(args: Args): number {
  const project = args.positionals[0];
  if (!project) throw new Error("用法: cli.ts explain <项目>");
  const { spec, specPath } = loadSpec(project);
  const lib = loadPromptLib();
  const fixes = loadFixes(specPath);

  console.log(`=== explain ${projectLabel(project)} ===`);
  console.log("拼装契约：  人设段 + 剧情段 + 风格段（三段都拼，没有分支）");
  console.log(`词库来源：  ${COMIC_PATHS.promptLib}`);
  console.log("");
  for (const { panel, fix, compiled } of compileAll(lib, spec, fixes)) {
    const mark = fix ? "  [fixes.json 覆盖]" : "";
    console.log(`── ${panel.id}  ${panel.title ?? ""}${mark}`);
    console.log(`   seed        : ${compiled.seed}`);
    console.log(`   人设段(${compiled.personaSource === "panel" ? "本格" : compiled.personaSource === "spec" ? "全篇" : "词库默认"}) : ${compiled.persona}`);
    console.log(`   剧情段(逐格唯一): ${compiled.scene}`);
    console.log(`   风格段(不变): ${compiled.style}`);
    console.log(`   → 提交串长度 ${compiled.positive.length} 字符`);
  }
  console.log("");
  console.log("正向 = 人设段 + 剧情段 + 风格段，三段都拼。");
  console.log("人设段由词库/全篇框统一下发，所以不可能出现「这格忘了写 red hair」这种漂移；");
  console.log("出图的差异全部来自每格自己的「剧情段」。");
  return 0;
}

function cmdDrift(args: Args): number {
  const project = args.positionals[0];
  if (!project) throw new Error("用法: cli.ts drift <项目> [--json]");
  const minPct = Number(flagStr(args, "min-pct") ?? 5);
  const report = drift(resolveSpecPath(project), { minPct });
  if (flagBool(args, "json")) {
    console.log(JSON.stringify(report, null, 1));
    return 0;
  }
  console.log(formatDrift(report));
  return 0;
}

async function cmdAll(args: Args): Promise<number> {
  const genCode = await cmdGen(args);
  if (genCode === 2) return genCode;
  console.log("");
  // 落版只认输出目录，生成相关的开关（--only/--force/--dry-run）不该传下去
  const composeCode = composeTo(args.positionals[0], flagStr(args, "out"));
  return genCode || composeCode;
}

async function cmdKit(args: Args): Promise<number> {
  const project = args.positionals[0];
  if (!project) throw new Error("用法: cli.ts kit <项目>");
  const validateCode = cmdValidate(args);
  console.log("");
  cmdExplain(args);
  console.log("");
  cmdDrift(args);
  return validateCode;
}

function cmdModels(args: Args): number {
  const sub = args.positionals[0];
  if (sub === "use") {
    const id = args.positionals[1];
    if (!id) throw new Error("用法: cli.ts models use <id>");
    readModelManifest(id);
    const raw = JSON.parse(fs.readFileSync(COMIC_PATHS.promptLib, "utf8")) as {
      model?: { _note?: unknown; version?: string };
    };
    const note = typeof raw.model?._note === "string" ? raw.model._note : undefined;
    raw.model = note ? { version: id, _note: note } : { version: id };
    writePromptLib(raw);
    console.log(`默认模型版本已设为 ${id}`);
    return 0;
  }
  if (sub === "migrate") {
    const version = currentDefaultModelVersion();
    if (!version || !hasModelManifest(version)) throw new Error(`当前默认模型版本不可用: ${version || "（空）"}`);
    const changed: string[] = [];
    const root = COMIC_PATHS.projects;
    const files: string[] = [];
    if (fs.existsSync(root)) {
      for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const spec = path.join(root, entry.name, "comic.json");
        if (fs.existsSync(spec)) files.push(spec);
        const runs = path.join(root, entry.name, "runs");
        if (!fs.existsSync(runs)) continue;
        for (const run of fs.readdirSync(runs, { withFileTypes: true })) {
          if (!run.isDirectory()) continue;
          const nested = path.join(runs, run.name, "comic.json");
          if (fs.existsSync(nested)) files.push(nested);
        }
      }
    }
    for (const file of files) {
      const spec = JSON.parse(fs.readFileSync(file, "utf8")) as { modelVersion?: unknown };
      if (typeof spec.modelVersion === "string" && spec.modelVersion) continue;
      spec.modelVersion = version;
      fs.writeFileSync(file, `${JSON.stringify(spec, null, 1)}\n`, "utf8");
      changed.push(file);
    }
    if (!changed.length) console.log("没有需要迁移的 comic.json");
    else {
      console.log(`已补上 modelVersion=${version}：`);
      for (const file of changed) console.log(`  ${file}`);
    }
    return 0;
  }
  if (sub) throw new Error(`未知子命令: models ${sub}`);

  const current = currentDefaultModelVersion();
  console.log("模型清单:");
  for (const item of listModelManifests()) {
    const mark = item.id === current ? "*" : " ";
    console.log(`${mark} ${item.id}  ${item.label}  ${item.checkpoint}`);
  }
  if (!listModelManifests().length) console.log("  （空）");
  const issues = checkModels();
  console.log(issues.length ? "issues:" : "issues: （无）");
  for (const issue of issues) console.log(`  [${issue.level}] ${issue.id}: ${issue.message}`);
  return issues.some((issue) => issue.level === "error") ? 1 : 0;
}

function cmdLoras(args: Args): number {
  const check = flagBool(args, "check");
  const items = listLoras();
  if (check) {
    const missing = items.filter((item) => item.catalogued && !item.present);
    const empty = items.filter((item) => item.catalogued && item.baseModels.length === 0);
    const broken = items.filter((item) => item.usedBy.length > 0 && !item.present);
    const print = (title: string, rows: typeof items, line: (item: (typeof items)[number]) => string) => {
      console.log(`${title}:`);
      if (!rows.length) console.log("  （无）");
      for (const item of rows) console.log(`  ${line(item)}`);
    };
    print("文件缺失", missing, (item) => item.name);
    print("兼容为空", empty, (item) => item.name);
    print("被引用但不可用", broken, (item) => `${item.name} ← ${item.usedBy.join(", ")}`);
    return missing.length || empty.length || broken.length ? 1 : 0;
  }
  console.log("名称\t类型\t触发词\t兼容底模\t文件\t项目");
  for (const item of items) {
    console.log(
      [
        item.name,
        item.kind ?? "",
        item.trigger ?? "",
        item.baseModels.join(","),
        item.present ? "在" : "缺",
        item.usedBy.join(",") || "-",
      ].join("\t"),
    );
  }
  return 0;
}

async function cmdDoctor(): Promise<number> {
  console.log("=== doctor ===");
  console.log(`Node            : ${process.version}`);
  console.log(`模块根          : ${COMIC_PATHS.scripts}`);
  console.log(`提示词库        : ${COMIC_PATHS.promptLib}`);
  console.log(`渲染器          : ${COMIC_PATHS.renderer}`);
  console.log(`漫画项目目录    : ${COMIC_PATHS.projects}`);
  console.log(`Python 助手     : ${PATHS.pythonDir}`);
  console.log("");

  let bad = 0;
  if (!fs.existsSync(path.join(PATHS.pythonDir, "tts_worker.py"))) {
    bad++;
    console.log("  -> Python 助手目录里找不到 tts_worker.py");
  }
  console.log("Python（拼页/联络表用，需 Pillow）：");
  for (const item of pythonStatus()) {
    console.log(`  ${item.ok ? "OK  " : "--  "} ${item.exe}`);
    if (item.ok) {
      try {
        resolvePython();
      } catch {
        /* 已经在上面报过 */
      }
    }
  }
  try {
    console.log(`  -> 选用: ${resolvePython()}`);
  } catch (err) {
    bad++;
    console.log(`  -> ${err instanceof Error ? err.message : err}`);
  }

  console.log("");
  const alive = await comfyAlive();
  console.log(`ComfyUI (:8188) : ${alive ? "在听" : "没在听 —— 生成前需要启动 scripts\\start_comfyui_anima.ps1"}`);
  if (!alive) bad++;

  console.log("");
  console.log(bad ? `自检发现 ${bad} 项待处理。` : "自检通过。");
  return bad ? 1 : 0;
}

// ---------------------------------------------------------------- 入口

const USAGE = `漫画流水线（Node）

  node lib/comic/cli.ts gen      <项目> [--only p03,p06] [--force] [--reshuffle] [--dry-run]
  node lib/comic/cli.ts compose  <项目> [--out DIR]
  node lib/comic/cli.ts contact  <项目>
  node lib/comic/cli.ts fit      <项目> [--apply]   # 把对白框撑到刚好装下台词
  node lib/comic/cli.ts validate <项目>
  node lib/comic/cli.ts explain  <项目>
  node lib/comic/cli.ts drift    <项目> [--json]
  node lib/comic/cli.ts all      <项目>
  node lib/comic/cli.ts kit      <项目>
  node lib/comic/cli.ts models                 # 列出底模版本
  node lib/comic/cli.ts models use <id>       # 把词库默认版本改成该 id
  node lib/comic/cli.ts models migrate        # 给缺 modelVersion 的 comic.json 补上当前默认
  node lib/comic/cli.ts loras [--check]
  node lib/comic/cli.ts doctor

<项目> 可以是项目名（projects/comic/<名字>），也可以是 comic.json 路径。

gen 的开关：
  --only p03,p06   只处理这几格
  --force          已出图的格也重跑
  --reshuffle      给参跑的每一格换新随机种子并写回 comic.json
                   （同种子+同提示词必然重现同一张图，想换构图就得换种子）
  --dry-run        只打印会提交的提示词，不占 GPU

fit 的开关：
  --apply          真的写回 comic.json（默认只试算对比表，会先备份 .bak）
                   用于早期项目：那时候 at/size 是「可用区域」，框普遍比台词矮，
                   现在框就是气泡本身，矮框会裁字 —— 这条命令把框撑到刚好装下`;

async function main(): Promise<number> {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === "help" || command === "--help" || command === "-h") {
    console.log(USAGE);
    return 0;
  }
  const args = parseArgs(rest);
  switch (command) {
    case "gen":
      return cmdGen(args);
    case "bubbles":
      return cmdBubbles(args);
    case "compose":
      return cmdCompose(args);
    case "contact":
      return cmdContact(args);
    case "fit":
      return cmdFit(args);
    case "validate":
      return cmdValidate(args);
    case "explain":
      return cmdExplain(args);
    case "drift":
      return cmdDrift(args);
    case "all":
      return cmdAll(args);
    case "kit":
      return cmdKit(args);
    case "models":
      return cmdModels(args);
    case "plan-pages":
    return cmdPlanPages(args);
  case "expressions":
    return cmdExpressions(args);
  case "loras":
      return cmdLoras(args);
    case "doctor":
      return cmdDoctor();
    default:
      console.error(`未知子命令: ${command}\n`);
      console.log(USAGE);
      return 1;
  }
}

main()
  .then((code) => process.exit(code))
  .catch((err: unknown) => {
    console.error(`\n错误: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  });
