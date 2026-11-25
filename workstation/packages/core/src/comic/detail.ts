import fs from "node:fs";
import path from "node:path";
import { compileAll, resolveGeneration } from "./compile.ts";
import { readCharacterRegistry } from './character-registry.ts';
import { comfyAlive } from "./comfy.ts";
import { runningJob } from "./jobs.ts";
import { panelFile } from "./paths.ts";
import { readPngInfo } from "./png.ts";
import { pagesStale } from "./render.ts";
import { loadFixes, loadLayout, loadPromptLib, loadSpec } from "./spec.ts";
import { listTakes } from "./takes.ts";
import { validate } from "./validate.ts";
import { countSpecDir, listRuns, resolveView } from "./views.ts";
import { createLogger } from "../log.ts";
const log = createLogger("detail");

/** 概览网格和侧栏用的缩略图宽度 */
const THUMB_W = 420;

/**
 * 界面需要的全部数据，一次给齐。
 *
 * `assetBase` 决定图片 URL 的前缀：Next 壳是 `/api/comic`，
 * 插件壳是 `/dsh-local/ws/comic`。两边共用这一份拼装，避免前缀漏改。
 */
/** PNG 尺寸（读头部，不解像素）；坏文件回 null 而不是抛，详情页不该因此打不开 */
function readPngSize(file: string): { width: number; height: number } | null {
  try {
    return readPngInfo(file);
  } catch {
    return null;
  }
}

/**
 * 一格图与排版要求是否相符：
 * - 比例差 > 2% → aspect（拼页一定被裁）
 * - 尺寸差 > 10% → size（会被放大变糊）
 */
function sizeIssueOf(
  panel: { canvas?: { width?: number; height?: number } },
  actual: { width: number; height: number } | null,
): { kind: "aspect" | "size"; expected: { width: number; height: number }; actual: { width: number; height: number } } | null {
  if (!actual || !panel.canvas?.width || !panel.canvas?.height) return null;
  const expected = { width: panel.canvas.width as number, height: panel.canvas.height as number };
  const wantAspect = expected.width / expected.height;
  const gotAspect = actual.width / actual.height;
  if (Math.abs(gotAspect - wantAspect) / wantAspect > 0.02) return { kind: "aspect", expected, actual };
  const delta = Math.max(
    Math.abs(actual.width - expected.width) / expected.width,
    Math.abs(actual.height - expected.height) / expected.height,
  );
  return delta > 0.1 ? { kind: "size", expected, actual } : null;
}

export async function buildComicDetail(project: string, run: string | null, assetBase = "/api/comic") {
  assetBase = assetBase.replace(/\/+$/, "");
    const view = resolveView(project, run);
    const dir = view.dir;
    const specPath = view.specPath; // keep the resolved view as the single source for paths

    const { spec } = loadSpec(specPath);
    const layout = loadLayout(specPath);
    const fixes = loadFixes(specPath);
    const lib = loadPromptLib();
    const report = validate({ specPath });

    // 图片 URL 必须带 run 参数，否则变体的图会去基准目录找
    const runQuery = view.run ? `&run=${encodeURIComponent(view.run)}` : "";
    const asset = (rel: string, mtimeMs: number, variants = "") =>
      `${assetBase}/${encodeURIComponent(project)}/assets?name=${encodeURIComponent(rel)}` +
      `&v=${Math.round(mtimeMs)}${runQuery}${variants}`;

    const statOf = (file: string) => (fs.existsSync(file) ? fs.statSync(file) : null);

    const panels = spec.panels.map((panel) => {
      const file = panelFile(specPath, panel.id);
      const stat = statOf(file);
      const gen = resolveGeneration(lib, spec, panel);
      return {
        id: panel.id,
        title: panel.title ?? "",
        scene: panel.scene,
        unfilled: Boolean(panel.unfilled),
        /*
         * 只回「这一格自己的种子」，不回继承来的全篇种子。
         * 回了继承值，界面就会把它当成「本格已有独立种子」显示出来，
         * 按保存时又会写死进 spec —— 继承关系就丢了。
         * 真正生效的种子在 compiled 里给。
         */
        seed: panel.seed ?? null,
        dialogue: panel.dialogue ?? [],
        persona: panel.persona ?? "",
        cast: panel.cast ?? [],
        negative: panel.negative ?? "",
        /*
         * 生成方式：只回「这一格自己的覆盖」，继承来的值放在 resolved* 里。
         * 与上面的 seed 同一个理由 —— 回了继承值，界面会当成本格已有设置，
         * 保存时写死进 spec，「留空 = 继承」的语义就丢了。
         */
        mode: panel.mode ?? null,
        reference_panel: panel.reference_panel ?? "",
        denoise: panel.denoise ?? null,
        resolvedMode: gen.mode,
        resolvedDenoise: gen.denoise,
        generated: Boolean(stat),
        bytes: stat?.size ?? 0,
        /*
         * 尺寸对账（2026-11-25）：拼页用 fit_panel 缩放贴格，分辨率不对不会报错、
         * 只会悄悄裁掉/放大。所以把「排版要求」与「实际文件」都回给界面，
         * 让用户一眼看到哪几格要重出。
         */
        canvas: panel.canvas?.width && panel.canvas?.height
          ? { width: panel.canvas.width, height: panel.canvas.height }
          : null,
        actual: stat ? readPngSize(file) : null,
        sizeIssue: sizeIssueOf(panel, stat ? readPngSize(file) : null),
        mtime: stat ? stat.mtime.toISOString() : null,
        /* 数值型 mtime：界面要拿它跟成品页比「谁更新」，
           用来判断重跑分格后成品页是不是已经过期。字符串不便于比较大小。 */
        mtimeMs: stat ? stat.mtimeMs : null,
        image: stat ? asset(`panels/${panel.id}.png`, stat.mtimeMs) : null,
        thumb: stat ? asset(`panels/${panel.id}.png`, stat.mtimeMs, `&w=${THUMB_W}`) : null,
        fixed: fixes[panel.id] ?? null,
        /*
         * 历史版本（重跑前的旧图）。走同一个 assets 接口取图，
         * 相对路径就在项目目录内，assets 已有 resolve+startsWith 复核。
         */
        takes: listTakes(specPath, panel.id).map((t) => ({
          id: t.id,
          seed: t.seed,
          at: t.at,
          bytes: t.bytes,
          full: asset(`panels/.takes/${panel.id}/${t.id}`, 0),
          thumb: asset(`panels/.takes/${panel.id}/${t.id}`, 0, `&w=${THUMB_W}`),
        })),
      };
    });

    // 每格最终会提交的串：界面直接展示，不用去猜拼装结果
    let compiled: {
      id: string;
      persona: string;
      personaSource: "panel" | "spec" | "lib" | "character";
      loras: { name: string; strength_model: number; strength_clip: number; label?: string; trigger?: string }[];
      scene: string;
      style: string;
      positive: string;
      negative: string;
      seed: number | string;
    }[] = [];
    try {
      compiled = compileAll(lib, spec, fixes).map(({ panel, compiled: c }) => ({
        id: panel.id,
        persona: c.persona,
        personaSource: c.personaSource,
        loras: c.loras ?? [],
        scene: c.scene,
        style: c.style,
        positive: c.positive,
        negative: c.negative,
        seed: c.seed,
      }));
    } catch (error) {
      log.warn("分格三视图编译失败，按空处理", { error: String(error) });
      compiled = [];
    }

    const pages = spec.pages.map((page) => {
      const rel = `pages/page_${String(page.page).padStart(2, "0")}.png`;
      const stat = statOf(path.join(dir, rel));
      return {
        page: page.page,
        caption: page.caption ?? "",
        panels: page.panels,
        image: stat ? asset(rel, stat.mtimeMs) : null,
        thumb: stat ? asset(rel, stat.mtimeMs, `&w=${THUMB_W}`) : null,
        mtime: stat ? stat.mtime.toISOString() : null,
        mtimeMs: stat ? stat.mtimeMs : null,
      };
    });

    const contactRel = "contact_sheet.png";
    const contactStat = statOf(path.join(dir, contactRel));
    const alive = await comfyAlive();

    /*
     * 成品页过期了没 —— 服务端算，界面别自己拼。
     *
     * 判据有两条，早先界面只看第一条（分格图比成品页新）：
     * 第二条「comic.json 比成品页新」才是「我调了台词框、成品图没动」的成因 ——
     * 对白框的位置/大小、页标题、分页只影响拼页，不碰分格图。
     */
    const stale = pagesStale(specPath);

    /*
     * 给每个变体组配一张「封面」—— 取它**第一个已出图的格**。
     *
     * 为什么：分组卡片原本的视觉身份只有文字（原始时间戳 `op_art-20261010-015239`），
     * 而界面别处全是图。结果是 7 组看起来是 7 个长得一样的灰盒子，
     * 组与组的差别要**读**才知道，扫不出来。
     * 用真实生成图当封面，风格差异一眼可辨 —— 而且这个身份是别的产品偷不走的。
     *
     * 封面要按**那一组自己的目录**取，所以 URL 里的 run 是目标组、不是当前视图，
     * 这里不能用上面的 asset()（它拼的是当前视图的 run）。
     */
    /*
     * 每个变体组的封面：取该组**第一个已出图的格**。
     *
     * ⚠️ 必须从 `baseDir` 出发，不能用 `dir`。
     * `dir` 是**当前视图**的目录 —— 站在某一组里时它就是
     * `<基准>/runs/<那一组>`，于是 `path.join(dir,"runs",runId)` 会变成
     * `<基准>/runs/<那一组>/runs/<id>`，**每一组的封面都取不到**。
     * 实测：基准视图下 4/7 组有封面，切进 op_art 之后变成 0/7 ——
     * 也就是「进去挑风格」的那一刻，卡片条正好瞎掉。
     *
     * 这个 bug 和「基准卡片数字」是同一个根因（拿当前视图当基准用），
     * 当时只修了数字没修封面，所以留了下来。
     */
    const baseDir = resolveView(project, null).dir;
    const coverFor = (runId: string, panelIds: string[]): { image: string; thumb: string } | null => {
      try {
        const runDir = path.join(baseDir, "runs", runId);
        for (const pid of panelIds) {
          const file = path.join(runDir, "panels", `${pid}.png`);
          if (!fs.existsSync(file)) continue;
          const st = fs.statSync(file);
          const q = `?name=${encodeURIComponent(`panels/${pid}.png`)}&v=${Math.round(st.mtimeMs)}&run=${encodeURIComponent(runId)}`;
          return {
            image: `${assetBase}/${encodeURIComponent(project)}/assets${q}`,
            thumb: `${assetBase}/${encodeURIComponent(project)}/assets${q}&w=${THUMB_W}`,
          };
        }
      } catch {
        /* 取不到封面就返回 null，界面退回纯文字卡片 */
      }
      return null;
    };

    const panelIds = spec.panels.map((p) => p.id);

    /*
     * 「这一格在哪几组里有图」—— 跨组矩阵用。
     *
     * 用户的原话需求是「同一个项目，用每一种风格 tag 各跑一组」，而
     * 「同一格在 7 种风格下长什么样」一直没有地方能一眼看完 —— 只能来回切组、靠记忆比。
     *
     * 只返回**有图的**格子（空的不占数据量），并把组内序号带上，
     * 界面按「格 → 组」建索引，缺失的位置显示「未出图」。
     *
     * 矩阵**只用来查看**：跨组「采用」不做 —— 那会把那一格的风格段也换掉，
     * 是语义变更。要换就切到那一组去换。
     */
    const allRuns = listRuns(project);
    const matrix: { panelId: string; runId: string; thumb: string; image: string; mtimeMs: number }[] = [];
    const collect = (runId: string, root: string) => {
      for (const pid of panelIds) {
        const file = path.join(root, "panels", `${pid}.png`);
        if (!fs.existsSync(file)) continue;
        const st = fs.statSync(file);
        // 组要带自己的 run 参数，否则会去基准目录取图
        const q =
          `?name=${encodeURIComponent(`panels/${pid}.png`)}&v=${Math.round(st.mtimeMs)}` +
          (runId ? `&run=${encodeURIComponent(runId)}` : "");
        matrix.push({
          panelId: pid,
          runId,
          image: `${assetBase}/${encodeURIComponent(project)}/assets${q}`,
          thumb: `${assetBase}/${encodeURIComponent(project)}/assets${q}&w=${THUMB_W}`,
          mtimeMs: st.mtimeMs,
        });
      }
    };
    collect("", baseDir);
    for (const r of allRuns) collect(r.id, path.join(baseDir, "runs", r.id));

    /*
     * 基准项目自己的封面。基准不是 runs 里的一项（它没有 runs/<id> 目录），
     * 所以单独算 —— 否则界面上的「基准」卡会显示「未出图」，
     * 而它下面同时写着「4/4 格 · 2 页成品」，自相矛盾。
     */
    const baseCover = (() => {
      for (const pid of panelIds) {
        const file = path.join(baseDir, "panels", `${pid}.png`);
        if (!fs.existsSync(file)) continue;
        const st = fs.statSync(file);
        const q = `?name=${encodeURIComponent(`panels/${pid}.png`)}&v=${Math.round(st.mtimeMs)}`;
        return {
          image: `${assetBase}/${encodeURIComponent(project)}/assets${q}`,
          thumb: `${assetBase}/${encodeURIComponent(project)}/assets${q}&w=${THUMB_W}`,
        };
      }
      return null;
    })();

    const runs = allRuns.map((r) => ({
      ...r,
      cover: coverFor(r.id, panelIds),
    }));

    /*
     * 基准项目自己的计数 —— **独立于 `?run=`**。
     *
     * 为什么必须由服务端单独给：前端原来是拿 `detail`（当前视图）去顶基准的数字，
     * 站在变体组里时基准卡片就显示成那一组的数字。而这条卡片条是用户判断
     * 「哪一组还落后」的唯一依据，一个格子说假话就会让人多跑一次
     * 55 秒/格的生成（critique 的 P1）。
     *
     * 用 countSpecDir 与变体组**共用同一套数法**，两边口径不可能再分叉。
     */
    const baseSpec = JSON.parse(fs.readFileSync(path.join(baseDir, "comic.json"), "utf8")) as typeof spec;
    const base = {
      ...countSpecDir(baseDir, baseSpec, ""),
      cover: baseCover,
    };

    return {
      project,
      /** 当前视图：run=null 表示基准项目 */
      view: { project, run: view.run, label: view.label, dir },
      /** 这个项目的所有变体（含基准之外的组），供界面做切换 */
      runs,
      /** 基准项目的真实计数与封面（不随 ?run= 变化） */
      base,
      /** 跨组矩阵：每格在每组里的图（只含有图的）。界面用来做「行=格、列=组」的视图。 */
      matrix,
      /** 基准确认用的封面（基准不在 runs 里，单独给） */
      baseCover,
      dir,
      spec,
      layout,
      fixes,
      validation: report,
      compiled,
      options: {
        characters: Object.keys(lib.character),
        styles: Object.keys(lib.style),
        /*
         * 风格串原文表。界面需要它才能在**保存之前**把「当前风格串」显示对 ——
         * 只给键名的话，界面只能去读服务端编译结果，而那是按已保存的
         * style_tag 算的，于是改下拉框时那个串不动，看起来像坏了。
         */
        styleStrings: lib.style,
        characterStrings: lib.character,
        projectCharacters: readCharacterRegistry(specPath),
        negatives: Object.keys(lib.negative),
        canvas: lib.canvas,
        sampling: lib.sampling,
        /** 人设提示词的默认原文：界面在 spec 未覆盖时把它显示在输入框里 */
        persona: {
          positive: lib._persona?.positive ?? "",
          negative: lib._persona?.negative ?? "",
          source: lib._persona?._source ?? "",
        },
        /**
         * LoRA：available = 库里声明「有哪些可选」；active = 当前实际生效的那组。
         * 界面照 available 列勾选项，并用 active 回显强度。
         */
        lora: {
          available: lib.lora?.available ?? [],
          // 本项目生效的那组（界面勾选后存进 comic.json）
          active: spec.loras ?? lib.model.lora ?? [],
        },
      },
      panels,
      pages,
      /**
       * 成品页是否过期，以及是不是「因为改了 comic.json（对白框/标题/分页）」。
       * 界面用它决定提示语，别再自己比 mtime —— 两处判据必然分叉。
       */
      pagesStale: stale.stale,
      pagesStaleReason: stale.reason,
      pagesStaleKind: stale.stale
        ? (stale.panelsAt !== null && stale.pagesAt !== null && stale.panelsAt > stale.pagesAt + 1000
            ? "panels"
            : "spec")
        : null,
      contactSheet: contactStat ? asset(contactRel, contactStat.mtimeMs) : null,
      contactSheetThumb: contactStat ? asset(contactRel, contactStat.mtimeMs, `&w=760`) : null,
      env: { comfyOnline: alive },
      runningJob: runningJob(),
  };
}
