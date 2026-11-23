/**
 * 演出层（2026-11-23）：把「镜头表 / 表情差分 / 页模式 / 翻页」这些演出设置收成一处。
 *
 * 为什么要有这个文件：
 * 一键热点流程（schedule/runner-hot-video）里这些能力早就有，但 UI 的「脚本 → 生成动画」
 * 得靠人一格一格填参数，于是同一部片两条路出来的效果不一样。现在两条路都调
 * `resolveStaging()`，谁都不会少东西，UI 只负责把开关传进来。
 *
 * 约定：
 * - 用户**手填**的逐格参数优先（panelOverrides 里有的格不覆盖）
 * - 导演失败 → 退回启发式，不阻塞出片
 * - 表情差分缺图 → 该格保持原图
 */
import fs from 'node:fs';
import path from 'node:path';
import { planShots } from './director.ts';
import { shotsToOverrides } from './shot-plan.ts';
import { findExpression, pickExpressionPanels } from './expression.ts';
import { loadScript } from '../script/disk.ts';
import { loadSpec } from './spec.ts';
import type { AnimatePanelOverride } from './animate.ts';

export interface StagingInput {
  /** 项目名（projects/comic 下的目录名） */
  project: string;
  specPath: string;
  panelIds: string[];
  /** 是否让导演 LLM 出镜头表（关掉就只用启发式） */
  director?: boolean;
  /** 是否用表情差分图替代表情格 */
  expressions?: boolean;
  /** 页模式：整页同屏 */
  pageMode?: boolean;
  /** 翻页秒数，0 = 不翻 */
  flipSeconds?: number;
}

export interface StagingResult {
  /** 导演 / 启发式给出的逐格参数（不覆盖用户手填的格） */
  panelOverrides: Record<string, AnimatePanelOverride>;
  transition: number;
  imageOverrides: Record<string, string>;
  /** 哪些格是新一页的第一格（页模式/翻页都看它） */
  pageStarts: boolean[];
  flipSeconds: number;
  pageMode: boolean;
  /** 给日志/界面看的说明 */
  notes: string[];
}

const EMPTY: StagingResult = {
  panelOverrides: {},
  transition: 0,
  imageOverrides: {},
  pageStarts: [],
  flipSeconds: 0,
  pageMode: false,
  notes: [],
};

/**
 * 算出这一次渲染该用哪些演出设置。
 * 任何一步失败都只记 note 并跳过该步，不抛错 —— 演出是加分项，不该让成片失败。
 */
export async function resolveStaging(
  input: StagingInput,
  options: { timeoutMs?: number } = {},
): Promise<StagingResult> {
  const result: StagingResult = { ...EMPTY, panelOverrides: {}, imageOverrides: {}, pageStarts: [], notes: [] };
  if (!input.specPath || !fs.existsSync(input.specPath)) return result;

  let spec: ReturnType<typeof loadSpec>['spec'];
  try {
    spec = loadSpec(input.specPath).spec;
  } catch (err) {
    result.notes.push(`读不到 comic.json，演出跳过：${err instanceof Error ? err.message : String(err)}`);
    return result;
  }

  // 剧本（表情差分要读台词语气；镜头表也用它的标题）
  let script: ReturnType<typeof loadScript>['script'] | null = null;
  try {
    script = loadScript(input.project).script;
  } catch (err) {
    result.notes.push(`读不到剧本：${err instanceof Error ? err.message : String(err)}`);
  }

  // ---- 页起始：每页第一格 ----
  const pageFirst = new Set<string>();
  for (const page of spec.pages) if (page.panels.length) pageFirst.add(page.panels[0]);
  result.pageStarts = input.panelIds.map((id) => pageFirst.has(id));
  result.pageMode = input.pageMode === true;
  result.flipSeconds = Math.max(0, input.flipSeconds ?? 0);

  // ---- 镜头表（导演 → 启发式兜底） ----
  const enabled = input.director !== false;
  if (enabled) {
    try {
      const pageOf = new Map<string, number>();
      for (const page of spec.pages) for (const id of page.panels) pageOf.set(id, page.page);
      const plan = await planShots(
        {
          title: script?.title ?? '',
          panels: spec.panels.map((panel) => ({
            id: panel.id,
            scene: panel.scene ?? '',
            page: pageOf.get(panel.id) ?? 1,
          })),
          dialogue: Object.fromEntries(
            spec.panels.map((panel) => [
              panel.id,
              { lines: (panel.dialogue ?? []).length, chars: (panel.dialogue ?? []).reduce((sum, line) => sum + (line.text ?? '').length, 0) },
            ]),
          ),
        },
        { enabled: true, timeoutMs: options.timeoutMs ?? 20_000 },
      );
      if (plan?.shots?.length) {
        result.panelOverrides = shotsToOverrides(plan) as Record<string, AnimatePanelOverride>;
        result.transition = plan.transition ?? 0;
        result.notes.push(`镜头表 ${plan.shots.length} 格（${plan.source === 'director' ? '导演 LLM' : '启发式'}）`);
      }
    } catch (err) {
      result.notes.push(`镜头表失败，用默认参数：${err instanceof Error ? err.message : String(err)}`);
    }
  }

  // ---- 表情差分 ----
  if (input.expressions) {
    try {
      // 语气在**剧本**里（spec 的 dialogue 不带 tone），从 script.pages 取
      const toneRows = (script?.pages ?? []).flatMap((page: { panels: Array<{ id: string; dialogue?: Array<{ tone?: string }> }> }) =>
        page.panels.flatMap((panel) => (panel.dialogue ?? []).map((line) => ({ panel: panel.id, tone: line.tone ?? '' }))),
      );
      const wanted = pickExpressionPanels(toneRows);
      for (const [panelId, tone] of Object.entries(wanted)) {
        const file = findExpression(input.specPath, panelId, tone);
        if (file) result.imageOverrides[panelId] = file;
      }
      const count = Object.keys(result.imageOverrides).length;
      if (count) result.notes.push(`表情差分 ${count} 格`);
    } catch (err) {
      result.notes.push(`表情差分跳过：${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return result;
}

/** 把演出结果合并进用户手填的参数：手填优先。 */
export function mergeStaging(
  staged: StagingResult,
  manual: Record<string, AnimatePanelOverride> | undefined,
): Record<string, AnimatePanelOverride> {
  const merged: Record<string, AnimatePanelOverride> = { ...staged.panelOverrides };
  for (const [id, override] of Object.entries(manual ?? {})) {
    merged[id] = { ...(merged[id] ?? {}), ...override };
  }
  return merged;
}

/** 页图目录：优先无气泡版（视频用），没有就退回合气泡的页。 */
export function videoPagesDir(specPath: string): string {
  const dir = path.dirname(specPath);
  const video = path.join(dir, 'pages_video');
  return fs.existsSync(path.join(video, 'page_01.png')) ? video : path.join(dir, 'pages');
}
