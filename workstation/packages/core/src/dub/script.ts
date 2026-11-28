/**
 * 有声漫画的时间轴与绑定校验。纯函数，不读盘。
 *
 * 念稿顺序跟拼页一致：先这一格自己的气泡，再这一页追加到该格的气泡。
 * 绑定按「格 id + 序号」记一份，序号就是这个顺序。
 */

import fs from "node:fs";
import path from "node:path";
import { computePageCells, geometryFromLayout } from "../comic/page-geometry.ts";
import type { Layout } from "../comic/types.ts";
import type { BubbleKind, ComicSpec, Dialogue } from "../comic/types.ts";
import type { Cue, CueBubble, DubBinding, DubRow, LineStatus, Speaker } from "./types.ts";

export const GAP_SECONDS = 0.35;
export const SILENT_SECONDS = 2;
export const VIDEO_W = 1080;
export const VIDEO_H = 1920;

const KIND: Record<BubbleKind, string> = {
  speech: "对白",
  thought: "内心",
  narration: "旁白",
};

export function kindLabel(kind: BubbleKind): string {
  return KIND[kind] ?? "对白";
}

export function bindingKey(panel: string, index: number): string {
  return `${panel}:${index}`;
}

export function wavFileName(panel: string, index: number): string {
  return `${panel}_${index}.wav`;
}

/** 权重目录名 → 主版本。GPT 与 SoVITS 必须是同一个版本才能登记成一个人。 */
const VERSION_BY_DIR: Record<string, string> = {
  GPT_weights: "v1",
  SoVITS_weights: "v1",
  GPT_weights_v2: "v2",
  SoVITS_weights_v2: "v2",
  GPT_weights_v2Pro: "v2Pro",
  SoVITS_weights_v2Pro: "v2Pro",
  GPT_weights_v2ProPlus: "v2ProPlus",
  SoVITS_weights_v2ProPlus: "v2ProPlus",
  GPT_weights_v3: "v3",
  SoVITS_weights_v3: "v3",
  GPT_weights_v4: "v4",
  SoVITS_weights_v4: "v4",
};

export function weightVersion(filePath: string): string | null {
  return VERSION_BY_DIR[path.basename(path.dirname(filePath))] ?? null;
}

export function sameWeightVersion(gpt: string, sovits: string): boolean {
  const a = weightVersion(gpt);
  const b = weightVersion(sovits);
  return Boolean(a && a === b);
}

function asBubble(raw: Dialogue): CueBubble {
  const kind = raw.kind ?? "speech";
  const zh = raw.zh?.trim();
  return {
    ...raw,
    kind,
    text: raw.text ?? "",
    zh: zh || undefined,
  };
}

/** 按页码、页内格子顺序展开。没放进任何一页的格不会出现。 */
export function buildCues(spec: ComicSpec): Cue[] {
  return buildCuesIn(spec);
}

/**
 * 同上，但能指定「页图所在目录」与落版参数（2026-11-26）。
 *
 * 用户原话：「怎么又改成按图出视频了，之前我记得改过按成品页出视频」。
 * 有声漫画以前是**一格一帧**（panels/p01.png），而动画早就改成整页同屏。
 * 现在音频漫画也走成品页：优先用 `pages_video/page_NN.png`（不带气泡，气泡由本流程画），
 * 退而求其次用 `pages/page_NN.png`（已带拼好的气泡），再没有才回落到单格图。
 */
export function buildCuesIn(spec: ComicSpec, opts?: { dir?: string; layout?: Layout | null }): Cue[] {
  const byId = new Map(spec.panels.map((panel) => [panel.id, panel]));
  const pages = [...spec.pages].sort((a, b) => a.page - b.page);
  const dir = opts?.dir ?? "";
  const geometry = opts?.layout ? geometryFromLayout(opts.layout) : null;
  const pageSize = opts?.layout?.page?.width && opts.layout.page.height
    ? { w: opts.layout.page.width, h: opts.layout.page.height }
    : { w: geometry?.pageW ?? 1240, h: geometry?.pageH ?? 1754 };
  const cues: Cue[] = [];
  for (const page of pages) {
    const caption = page.caption?.trim() ?? "";
    const pageFile = (name: string) => path.posix.join(name, `page_${String(page.page).padStart(2, "0")}.png`);
    const hasPageImage =
      dir.length > 0 &&
      (fs.existsSync(path.join(dir, pageFile("pages_video"))) || fs.existsSync(path.join(dir, pageFile("pages"))));
    const pageImageRel = fs.existsSync(path.join(dir, pageFile("pages_video")))
      ? pageFile("pages_video")
      : pageFile("pages");
    let cells: Array<{ x: number; y: number; w: number; h: number }> = [];
    if (hasPageImage && geometry) {
      try {
        cells = computePageCells(geometry, page.layout ?? "").map((cell) => ({
          x: cell.x / pageSize.w,
          y: cell.y / pageSize.h,
          w: cell.w / pageSize.w,
          h: cell.h / pageSize.h,
        }));
      } catch {
        cells = [];
      }
    }
    for (const [slot, panelId] of page.panels.entries()) {
      const panel = byId.get(panelId);
      const sources = [...(panel?.dialogue ?? []), ...(page.dialogue?.[panelId] ?? [])];
      const bubbles = sources.map(source => asBubble({ ...spec.dialogueDefaults, ...panel?.dialogueDefaults, ...source }));
      const cell = cells[slot];
      const usePage = hasPageImage && Boolean(cell);
      const imageRel = usePage ? pageImageRel : path.posix.join("panels", `${panelId}.png`);
      if (!bubbles.length) {
        cues.push({
          page: page.page,
          panel: panelId,
          silent: true,
          index: -1,
          kind: "narration",
          text: "",
          caption,
          imageRel,
          ...(usePage && cell ? { cell } : {}),
          bubbles: [],
        });
        continue;
      }
      bubbles.forEach((bubble, index) => {
        const raw = sources[index];
        const lead = raw && typeof raw.lead === "number" && raw.lead > 0 ? raw.lead : undefined;
        cues.push({
          page: page.page,
          panel: panelId,
          silent: false,
          index,
          kind: bubble.kind,
          text: bubble.text,
          zh: bubble.zh,
          lead,
          caption,
          imageRel,
          ...(usePage && cell ? { cell } : {}),
          bubbles,
        });
      });
    }
  }
  return cues;
}

export function unplacedPanels(spec: ComicSpec): string[] {
  const used = new Set(spec.pages.flatMap((page) => page.panels));
  return spec.panels.map((panel) => panel.id).filter((id) => !used.has(id));
}

export interface SpeakerState {
  speaker?: Speaker;
  /** 两个权重文件都在 */
  filesReady: boolean;
  fileReason: string;
}

export function rowStatus(
  cue: Cue,
  binding: DubBinding | undefined,
  speakerState: SpeakerState | undefined,
  imageExists: boolean,
): { status: LineStatus; reason: string; speaker: string; speakerName: string } {
  if (!imageExists) {
    return { status: "missing-image", reason: `缺单格图 ${cue.imageRel}`, speaker: binding?.speaker ?? "", speakerName: "" };
  }
  if (cue.silent) {
    return { status: "silent", reason: "这一格没有对白，成片停 2 秒", speaker: "", speakerName: "" };
  }
  if (!binding) {
    return { status: "unbound", reason: "没选说话人", speaker: "", speakerName: "" };
  }
  if (binding.text !== cue.text) {
    return {
      status: "stale",
      reason: "台词已改，需要重新确认说话人",
      speaker: "",
      speakerName: "",
    };
  }
  if (!speakerState?.speaker) {
    return {
      status: "missing-speaker",
      reason: `说话人 ${binding.speaker} 已不在角色库`,
      speaker: binding.speaker,
      speakerName: "",
    };
  }
  if (!speakerState.filesReady) {
    return {
      status: "missing-weights",
      reason: speakerState.fileReason || `说话人 ${speakerState.speaker.name} 的权重文件不见了`,
      speaker: binding.speaker,
      speakerName: speakerState.speaker.name,
    };
  }
  return {
    status: "ready",
    reason: "",
    speaker: binding.speaker,
    speakerName: speakerState.speaker.name,
  };
}

export function describeRow(row: DubRow): string {
  const where = `第 ${row.page} 页 · ${row.panel}`;
  if (row.silent) return `${where}：${row.reason}`;
  const head = `${where} 第 ${row.index + 1} 句（${kindLabel(row.kind)}）`;
  return row.reason ? `${head}：${row.reason}` : head;
}

/** 能导出的条件：每一句都是 ready 或 silent，且推理参考音齐全。 */
export function exportBlockers(rows: DubRow[], refMissing: string[]): string[] {
  const blockers = [...refMissing];
  for (const row of rows) {
    if (row.status === "ready" || row.status === "silent") continue;
    blockers.push(describeRow(row));
  }
  return blockers;
}
