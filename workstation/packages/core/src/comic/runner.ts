/**
 * 逐格生成（漫画的 GPU 作业）
 *
 * 设计要点，都是为了能直接挂进 Next.js 的作业队列：
 *   - **支持 AbortSignal**：排队中的作业可取消，正在跑的那格会中断
 *   - **进度回调**：每格报 start/submitted/done/skipped/failed，前端可直接画进度或推 SSE
 *   - **逐格落盘 + 断点续跑**：已存在的格默认跳过，所以中断后重跑不会白烧 GPU
 *   - **单格失败不拖垮整部**：记进 run_log.json，其余格继续
 *
 * 不做的事：不自己排队。出图前若 ComfyUI 没在听，由 ensureService 拉起；
 * 显卡被占时 GpuBusyError 原样上抛。拼页不走这里。
 */

import fs from "node:fs";
import path from "node:path";
import { compilePrompt, resolveGeneration } from "./compile.ts";
import { applyModelManifest, hasModelManifest } from "./models.ts";
import {
  comfyAlive,
  comfyDownload,
  comfyLoraNames,
  comfySubmit,
  comfyUploadImage,
  comfyWait,
} from "./comfy.ts";
import { panelsDir, panelFile, promptDumpFile, specDir } from "./paths.ts";
import { ensureService } from "../services.ts";
import { ComfyExecutionUnknown } from "../comfy-cancellation.ts";
import { archiveCurrent, sameBytes } from "./archive.ts";
import { loadFixes, loadPromptLib, loadSpec, saveFixes, stamp } from "./spec.ts";
import type { ComicSpec, PanelProgress, ProgressFn, PromptLibrary } from "./types.ts";

export interface RunPanelResult {
  panel: string;
  seed: number | string;
  file?: string;
  seconds?: number;
  skipped?: boolean;
  error?: string;
  /** dry-run 时给出实际会提交的串，方便不烧 GPU 就核对 */
  positive?: string;
  negative?: string;
  /** 旧版是否进了历史；false = 新图与旧图逐字节相同，没什么可留 */
  archived?: boolean;
}

export interface RunResult {
  spec: string;
  project: string;
  results: RunPanelResult[];
  /** 新生成的格数（不含跳过） */
  generated: number;
  failed: number;
  seconds: number;
  /** 这次作业里因底模不兼容被剔除的 LoRA */
  droppedLoras?: { name: string; reason: string }[];
}

export interface RunnerOptions {
  /** 项目名或 comic.json 路径 */
  project: string;
  /** 只跑这几格，如 ["p03", "p06"]；不传表示全部 */
  only?: string[];
  /** 已存在的格也重新生成 */
  force?: boolean;
  /**
   * 给参跑的每一格换一个新随机种子，并把结果**写回 comic.json**。
   *
   * 为什么需要它：同一个种子 + 同一个提示词必然出一样的图。
   * 种子是「采样锚点」，想多试几个样子就得换种子；
   * 但换完必须落盘，否则界面还显示旧值，你也没法复现到底用了哪个。
   */
  reshuffleSeed?: boolean;
  /** 只打印提示词，不提交作业（不占 GPU） */
  dryRun?: boolean;
  signal?: AbortSignal;
  onProgress?: ProgressFn;
  /** 传进来复用已加载的词库，避免重复读盘 */
  lib?: PromptLibrary;
  pollMs?: number;
  timeoutMs?: number;
  /** 覆盖 ComfyUI 地址，便于测试 */
  baseUrl?: string;
}

function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 48);
}

/** 把新种子落盘，返回真正生效的 spec（界面随后会重新拉到）。 */
function persistSeeds(specPath: string, spec: ComicSpec, seeds: Map<string, number>): void {
  const next: ComicSpec = structuredClone(spec);
  for (const panel of next.panels) {
    const s = seeds.get(panel.id);
    if (s !== undefined) panel.seed = s;
  }
  // 全篇种子清掉：各格已经有自己的种子了，留着只会让「留空的格」继续共用同一个
  delete next.seed;
  fs.writeFileSync(specPath, `${JSON.stringify(next, null, 1)}\n`, "utf8");
}

/**
 * 把这一轮换掉的种子记进 fixes.json —— 留痕。
 *
 * 文档 §4.4 把「单格换种子必须记录」写成硬要求，
 * 否则事后没人分得清哪一格是**有意重跑**、哪一格是手滑改的。
 * 在此之前界面按钮完全绕过这张表（critique 的 P2-9）。
 *
 * ⚠️ 优先级提醒：compile.ts 里 `fixes[panel.id].seed` **优先于** `panel.seed`
 *    （`resolveSeed`: fix?.seed ?? panel.seed ?? spec.seed）。
 *    所以这一条一旦写下，之后想改这一格的种子必须改 fixes.json，
 *    直接改 comic.json 会被静默忽略。这是设计如此（fixes.json 就是「覆盖表」），
 *    但界面上要让人知道 —— 文档 §5.0.13 记了这条。
 *
 * 只记 seed，不碰 scene：覆盖掉用户手写在 fixes.json 里的 scene 就坏了。
 * 已有的其它字段原样保留。
 */
function recordSeedFixes(specPath: string, seeds: Map<string, number>, reason: string): void {
  const fixes = loadFixes(specPath);
  for (const [panelId, seed] of seeds) {
    fixes[panelId] = { ...(fixes[panelId] ?? {}), seed };
  }
  saveFixes(
    specPath,
    fixes,
    `由界面的「换新种子 / 单格重跑」自动记录（${reason}）。gen 时读这里覆盖 comic.json 的 seed / scene；原脚本保持不动，方便回退。`,
  );
}

/** 写一份「当次真正用的正/负向 + 种子」存档——复现的唯一凭据。 */
function dumpPrompt(specPath: string, panelId: string, positive: string, negative: string, seed: number | string) {
  const body = `seed=${seed}\n\n[POSITIVE]\n${positive}\n\n[NEGATIVE]\n${negative}\n`;
  fs.writeFileSync(promptDumpFile(specPath, panelId), body, "utf8");
}

/**
 * 把底层错误翻译成能照着做的说法。
 *
 * Node 的 fetch 在连不上时只说 `fetch failed` —— 这一句话既没说是谁连不上，
 * 也没说下一步干嘛。跑完 8 格就看到 8 条 `fetch failed`，是这个界面里
 * 最难排查的一种失败（critique 启发式 #9）。
 */
function explainPanelError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  // Node fetch 的连接失败在 message 上是 `fetch failed`，真正的原因在 cause 里
  const cause = err instanceof Error && err.cause instanceof Error ? err.cause.message : "";
  const blob = `${raw} ${cause}`;
  if (/fetch failed|ECONNREFUSED|socket hang up|other side closed|terminated/i.test(blob)) {
    return "连不上 ComfyUI（127.0.0.1:8188）—— 它可能中途退出了。去「服务监听」看一眼再重跑这一格。";
  }
  if (/超时|timeout/i.test(raw)) {
    return `${raw}（ComfyUI 还在跑但太久没回。可以先看它的控制台，或重跑这一格）`;
  }
  return raw;
}

/*
 * 归档相关的原语（archiveCurrent / readSeedFromDump / pruneTakes / sameBytes / MAX_TAKES）
 * 已经搬到 ./archive.ts —— 因为「采用某一版」也要归档，两个入口必须共用同一套行为。
 *
 * 这里保留 sameBytes 与 MAX_TAKES 的转出，是为了不动既有 import（含测试）。
 */
export { MAX_TAKES, sameBytes } from "./archive.ts";

export async function runComic(options: RunnerOptions): Promise<RunResult> {
  const started = Date.now();
  const { spec, specPath } = loadSpec(options.project);
  const lib = options.lib ?? loadPromptLib();
  if (spec.modelVersion) {
    if (!hasModelManifest(spec.modelVersion)) {
      throw new Error(`项目钉的模型版本 ${spec.modelVersion} 不存在`);
    }
    if (spec.modelVersion !== lib.model.version) applyModelManifest(lib, spec.modelVersion);
  }
  const fixes = loadFixes(specPath);
  const dir = panelsDir(specPath);
  fs.mkdirSync(dir, { recursive: true });

  const only = options.only?.length ? new Set(options.only) : null;
  const total = spec.panels.filter((p) => !only || only.has(p.id)).length;
  const results: RunPanelResult[] = [];
  const droppedLoras = new Map<string, string>();
  let index = 0;

  /*
   * 出图前先探一次 ComfyUI。
   *
   * 之前完全没有这道闸，ComfyUI 没起来时是每一格各失败一次，报的是
   * Node fetch 的原话 `fetch failed` —— 8 格就刷 8 条，而且看不出是
   * 「服务没开」还是「提示词有问题」。critique 把这种表现归为
   * 「错误不说问题和恢复方式」（启发式 #9 只给 1 分）。
   *
   * 现在**一格都不提交**就失败，并且直接告诉你下一步做什么。
   * 放在换种子之前：探活失败不该顺手把你的种子改掉。
   */
  if (!options.dryRun && !(await comfyAlive())) {
    // GpuBusyError 不在这里接住，交给调用方映射成 gpu_busy。
    await ensureService("comfyui");
  }

  // 换种子：先算好、落盘，再进主循环。
  // 落盘是必须的 —— 否则界面还显示旧种子，用户也没法复现这次用的是哪个。
  let effective = spec;
  if (options.reshuffleSeed && !options.dryRun) {
    const seeds = new Map<string, number>();
    for (const panel of spec.panels) {
      if (only && !only.has(panel.id)) continue;
      seeds.set(panel.id, randomSeed());
    }
    persistSeeds(specPath, spec, seeds);
    // 留痕：这批种子是有意换的，记进 fixes.json 以便事后区分
    recordSeedFixes(specPath, seeds, only ? `只重跑 ${[...only].join(", ")}` : "全部重跑");
    effective = { ...spec, seed: undefined, panels: spec.panels.map((p) => ({ ...p, seed: seeds.get(p.id) ?? p.seed })) };
  }

  /*
   * ComfyUI 可加载的 LoRA 清单，整个作业只查一次（null = 还没查）。
   * 查一次就够：作业期间不会有人往 loras 目录里丢文件。
   */
  let loraNames: string[] | null = null;

  for (const panel of effective.panels) {
    if (only && !only.has(panel.id)) continue;
    index += 1;

    const dest = panelFile(specPath, panel.id);
    const compiled = compilePrompt(lib, effective, panel, fixes[panel.id], randomSeed);
    for (const item of compiled.dropped ?? []) droppedLoras.set(item.name, item.reason);
    const seed = compiled.seed;
    const emit = (event: Omit<PanelProgress, "kind" | "panelId" | "index" | "total">) =>
      options.onProgress?.({ kind: "panel", panelId: panel.id, index, total, ...event });

    // 干跑优先：不烧 GPU 也要能看到真正会提交的串（哪怕图已经出过）
    if (options.dryRun) {
      emit({ phase: "start", seed, message: `[dry-run] ${panel.id}` });
      results.push({
        panel: panel.id,
        seed,
        positive: compiled.positive,
        negative: compiled.negative,
      });
      continue;
    }

    // 断点续跑：已出过的格默认跳过
    if (fs.existsSync(dest) && !options.force) {
      emit({ phase: "skipped", dest, seed });
      results.push({ panel: panel.id, seed, file: dest, skipped: true });
      continue;
    }

    if (options.signal?.aborted) throw new Error("已取消");

    const dropNote = compiled.dropped?.length
      ? `；剔除 LoRA ${compiled.dropped.map((item) => `${item.name}（${item.reason}）`).join("、")}`
      : "";
    emit({ phase: "start", seed, message: `${stamp()} [${panel.id}] ${panel.title ?? ""}${dropNote}` });

    try {
      /*
       * 生成方式：t2i 直接提交；img2img 先把参考图送进 ComfyUI 的 input/。
       *
       * 参考图默认取「这一格自己的当前图」—— 也就是「把这张重画一遍」。
       * 指定了 reference_panel 就用那一格的图（例如 p02 锚 p01 保连贯）。
       * 两者都不存在就报错，而不是悄悄退化成文生图：那会让人以为
       * 「图生图没效果」，实际是根本没走图生图。
       */
      const gen = resolveGeneration(lib, effective, panel);

      /*
       * LoRA 存在性检查：只查一次（缓存），但要在提交之前。
       *
       * 为什么必须查：ComfyUI 的 LoraLoader 是按文件名枚举的，
       * 文件没放对目录时它看不到 —— 提交不会报错，只是**LoRA 静默不生效**。
       * 那种失败最费时间：烧完一轮 GPU，图没变，还得从「是不是强度太低」查起。
       */
      if (compiled.loras?.length && !loraNames) {
        try {
          loraNames = await comfyLoraNames({ baseUrl: options.baseUrl, signal: options.signal });
        } catch {
          loraNames = [];
        }
      }
      if (compiled.loras?.length && loraNames) {
        // 取成局部常量：闭包里 TS 收不住 loraNames 的 null 判定
        const loadable: string[] = loraNames;
        const missing = compiled.loras
          .map((l) => l.name)
          .filter((n) => !loadable.includes(n));
        if (missing.length) {
          throw new Error(
            `这些 LoRA 不在 ComfyUI 的可加载清单里：${missing.join("、")}。` +
              `文件要放在 models/comfyui/loras/（由 extra_model_paths.yaml 决定），` +
              `且文件名要逐字一致。当前可加载：${
                loadable.length ? loadable.join("、") : "（一条都没有）"
              }`,
          );
        }
      }
      const graphOpts: {
        mode: "t2i" | "img2img" | "inpaint" | "edit";
        inputImage?: string;
        maskImage?: string;
        denoise?: number;
        loras?: typeof compiled.loras;
      } = {
        mode: gen.mode,
        denoise: gen.denoise,
        // 解析好的 LoRA（含逐格强度缩放与触发词）—— 不传就会退回库级配置，
        // 于是逐格缩放静默失效
        loras: compiled.loras,
      };
      if (gen.mode === "img2img" || gen.mode === "inpaint" || gen.mode === "edit") {
        /*
         * 参考值可能是格 id（"p01"）或角色设定图（"ref:saki"）。
         * 后者是外部图片拷进项目后登记的，所以第一格也能图生图 ——
         * 没有它的话，新项目第一格永远无图可参考。
         */
        const refVal = gen.referencePanel;
        let refPath: string;
        if (refVal?.startsWith("ref:")) {
          const id = refVal.slice(4);
          const reg = (effective.references ?? []).find((x) => x.id === id);
          if (!reg) {
            throw new Error(
              `找不到设定图 "${id}"。已登记的：${
                (effective.references ?? []).map((x) => x.id).join("、") || "（无）"
              }`,
            );
          }
          refPath = path.join(specDir(specPath), reg.file);
        } else {
          refPath = refVal ? panelFile(specPath, refVal) : dest;
        }
        if (!fs.existsSync(refPath)) {
          throw new Error(
            refVal
              ? `参考 ${refVal} 还没有图，先把它出了或换一张设定图`
              : `${panel.id} 还没有图，img2img 需要一张参考图（可指定 reference_panel 或先上传设定图）`,
          );
        }
        graphOpts.inputImage = await comfyUploadImage(refPath, {
          baseUrl: options.baseUrl,
          signal: options.signal,
        });
      }

      /*
       * 局部重画：遮罩必须是这一格自己那张（白=重画）。
       * 缺了直接报错，不退回 img2img —— 否则用户以为「只改了一块」，
       * 实际整张都重画了，而且看日志也看不出来。
       */
      if (gen.mode === "inpaint") {
        const maskRel = (panel as { mask?: string }).mask?.trim();
        if (!maskRel) {
          throw new Error(`${panel.id} 选了局部重画，但没有遮罩（comic.json 里 panel.mask 为空）`);
        }
        const maskPath = path.isAbsolute(maskRel) ? maskRel : path.join(specDir(specPath), maskRel);
        if (!fs.existsSync(maskPath)) {
          throw new Error(`${panel.id} 的遮罩不存在：${maskRel}`);
        }
        graphOpts.maskImage = await comfyUploadImage(maskPath, {
          baseUrl: options.baseUrl,
          signal: options.signal,
        });
      }

      const promptId = await comfySubmit(
        lib,
        compiled.positive,
        compiled.negative,
        Number(seed),
        { baseUrl: options.baseUrl, signal: options.signal },
        graphOpts,
      );
      emit({ phase: "submitted", seed, message: promptId });
      const { files, seconds } = await comfyWait(promptId, {
        baseUrl: options.baseUrl,
        signal: options.signal,
        pollMs: options.pollMs,
        timeoutMs: options.timeoutMs,
      });
      /*
       * 下载到**临时文件**，再决定要不要归档旧版。
       *
       * 早先是「先归档旧版，再下载覆盖」。那样有个被 e2e 验证抓到的真问题：
       * 重跑时如果种子和提示词都没变，生成是**确定性的**，新图与旧图逐字节相同 ——
       * 于是归档下来一份和当前版一模一样的文件。反复重跑（或反复「强制重跑」
       * 而不换种子）就会堆一串毫无信息量的重复版本，白占磁盘、也让历史条里
       * 全是看不出差别的缩略图。
       *
       * 实测依据：同种子重跑，p01.png 前后 sha256 完全相同（fetch 出来的字节一致）。
       *
       * 所以顺序改成：先下到 .new，比一下，**不同**才把旧版归档并保留新图；
       * 相同就直接用新图覆盖，不留归档（没有信息就没必要留痕）。
       */
      const tmp = `${dest}.new`;
      await comfyDownload(files[0], tmp, { baseUrl: options.baseUrl, signal: options.signal });

      let archived = false;
      if (fs.existsSync(dest)) {
        if (sameBytes(dest, tmp)) {
          // 逐字节相同：这次重跑没有产生新信息，旧版不值得进历史
          fs.rmSync(tmp, { force: true });
        } else {
          try {
            archiveCurrent(specPath, panel.id, dest);
            archived = true;
          } catch {
            /* 归档失败不该让出图失败 —— 宁可少一份历史，也不能丢这一版新图 */
          }
          fs.renameSync(tmp, dest);
        }
      } else {
        // 第一次出图，没有旧版可归档
        fs.renameSync(tmp, dest);
      }

      dumpPrompt(specPath, panel.id, compiled.positive, compiled.negative, seed);
      emit({ phase: "done", seed, dest, archived, seconds: Math.round(seconds * 10) / 10 });
      results.push({ panel: panel.id, seed, file: dest, archived, seconds: Math.round(seconds * 10) / 10 });
    } catch (err) {
      // 取消要向上传播，其余错误只记这一格
      if (options.signal?.aborted || err instanceof ComfyExecutionUnknown) throw err;
      emit({ phase: "failed", seed, error: explainPanelError(err) });
      results.push({ panel: panel.id, seed, error: explainPanelError(err) });
    }
  }
  const summary: RunResult = {
    spec: specPath,
    project: options.project,
    results,
    generated: results.filter((r) => !r.skipped && !r.error && !options.dryRun).length,
    failed: results.filter((r) => r.error).length,
    seconds: Math.round((Date.now() - started) / 100) / 10,
    ...(droppedLoras.size
      ? { droppedLoras: [...droppedLoras].map(([name, reason]) => ({ name, reason })) }
      : {}),
  };

  if (!options.dryRun) {
    fs.writeFileSync(
      path.join(dir, "run_log.json"),
      JSON.stringify(summary, null, 1),
      "utf8",
    );
  }
  return summary;
}

/** 读回上次的生成记录，给界面显示「哪几格出过、用了什么种子」。 */
export function readRunLog(specPath: string): RunResult | null {
  const file = path.join(panelsDir(specPath), "run_log.json");
  if (!fs.existsSync(file)) return null;
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")) as RunResult;
  } catch {
    return null;
  }
}

/** 哪几格还没有图。界面用来决定「继续生成」还是「全部重跑」。 */
export function missingPanels(specPath: string, panelIds: string[]): string[] {
  return panelIds.filter((id) => !fs.existsSync(panelFile(specPath, id)));
}
