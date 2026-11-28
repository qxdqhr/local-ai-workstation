import fs from 'node:fs';
import { decodePng } from './png.ts';
import { panelFile } from './paths.ts';
import { loadSpec } from './spec.ts';
import { inkMap, placeBubbles } from './bubble-layout.ts';
import type { ComicSpec } from './types.ts';

/**
 * 「把这些格的对白气泡按画面自动排一遍」（2026-11-26）。
 *
 * 用户要的是：气泡别压人物，按标准漫画的落点排，并且能一键应用到项目里。
 * 只改 `dialogue[].at / size`，不动文字、不动页结构、不动图。
 */

export interface AutoBubbleResult {
  ok: boolean;
  changed: Array<{ panel: string; count: number }>;
  skipped: Array<{ panel: string; reason: string }>;
}

export function autoPlaceBubbles(specPath: string, opts?: { only?: string[]; dryRun?: boolean }): AutoBubbleResult {
  const { spec } = loadSpec(specPath);
  const only = opts?.only?.length ? new Set(opts.only) : null;
  const changed: Array<{ panel: string; count: number }> = [];
  const skipped: Array<{ panel: string; reason: string }> = [];
  const next: ComicSpec = JSON.parse(JSON.stringify(spec)) as ComicSpec;

  for (const panel of next.panels) {
    if (only && !only.has(panel.id)) continue;
    const own = panel.dialogue ?? [];
    if (!own.length) continue;

    const file = panelFile(specPath, panel.id);
    if (!fs.existsSync(file)) {
      skipped.push({ panel: panel.id, reason: '还没出图' });
      continue;
    }
    let image;
    try {
      image = decodePng(file);
    } catch (err) {
      skipped.push({ panel: panel.id, reason: `读图失败：${err instanceof Error ? err.message : String(err)}` });
      continue;
    }

    const map = inkMap(image);
    const boxes = placeBubbles(
      map,
      own.map((item) => ({ text: item.text ?? '', kind: item.kind ?? 'speech' })),
    );

    own.forEach((item, index) => {
      const box = boxes[index];
      if (!box) return;
      item.at = [Number(box.at[0].toFixed(3)), Number(box.at[1].toFixed(3))];
      item.size = [Number(box.size[0].toFixed(3)), Number(box.size[1].toFixed(3))];
      // 尾巴也跟着挪到气泡下方的画面中央，指回人物
      if (item.kind !== 'narration' && !item.no_tail) {
        const tailX = Math.min(0.92, Math.max(0.08, box.at[0] + box.size[0] * 0.5));
        const tailY = box.at[1] + box.size[1] > 0.55 ? 0.92 : 0.5;
        item.tail = [Number(tailX.toFixed(3)), Number(tailY.toFixed(3))];
        delete item.tail_from;
      }
    });
    changed.push({ panel: panel.id, count: own.length });
  }

  if (!opts?.dryRun && changed.length) {
    fs.writeFileSync(specPath, `${JSON.stringify(next, null, 1)}\n`, 'utf8');
  }
  return { ok: true, changed, skipped };
}
