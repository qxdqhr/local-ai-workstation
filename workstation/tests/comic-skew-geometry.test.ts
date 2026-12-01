import assert from 'node:assert/strict';
import { computePageCells, PAGE_LAYOUTS } from '../packages/core/src/comic/page-geometry.ts';

/*
 * 斜切版式的几何守卫（2026-12-01）
 *
 * 用户连着两轮反馈「非主格还是矩形」「中间有条越来越宽的三角白缝」。
 * 两次都是几何层出问题：一次是底多边形没跨过斜缝、clamp 永不生效；
 * 一次是底多边形写成了页面像素、被当成 0~1 又乘了一遍。
 * 这条用例盯住三件事：
 *   1) 缝两侧的格子必须真的带斜边（上下边的 x 不同）；
 *   2) 相邻两格的斜边之间正好是一个格间距（seamGap）；
 *   3) 内接矩形落在格子范围里。
 */

const CONFIG = { pageW: 1240, pageH: 1754, margin: 32, gap: 18, band: 64 };

type Cell = ReturnType<typeof computePageCells>[number];

/** 四边形且上下边水平：按高度线性插值出某条边在 y 处的 x。 */
function edgeAt(cell: Cell, y: number, pick: 'min' | 'max'): number {
  const points = cell.poly!;
  const ys = points.map(([, py]) => py);
  const top = Math.min(...ys);
  const bottom = Math.max(...ys);
  const topXs = points.filter(([, py]) => py === top).map(([px]) => px);
  const bottomXs = points.filter(([, py]) => py === bottom).map(([px]) => px);
  const startX = pick === 'max' ? Math.max(...topXs) : Math.min(...topXs);
  const endX = pick === 'max' ? Math.max(...bottomXs) : Math.min(...bottomXs);
  const t = (y - top) / Math.max(1, bottom - top);
  return startX + (endX - startX) * t;
}

const skewLayouts = Object.values(PAGE_LAYOUTS).filter((layout) => layout.seam || layout.polys);
assert.ok(skewLayouts.length >= 10, `不规则/斜切版式至少要 10 套，现在 ${skewLayouts.length}`);

for (const layout of skewLayouts) {
  const cells = computePageCells(CONFIG, layout.id);
  const clampSet = new Set(layout.seamClampCells ?? []);
  const startSet = new Set(layout.seamStartCells ?? []);
  const seamGap = layout.seamGap ?? CONFIG.gap;

  cells.forEach((cell, index) => {
    assert.ok(cell.poly, `${layout.id} 格${index + 1} 缺 poly`);
    const ys = cell.poly.map(([, py]) => py);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    const topXs = cell.poly.filter(([, py]) => py === top).map(([px]) => px);
    const bottomXs = cell.poly.filter(([, py]) => py === bottom).map(([px]) => px);

    // 斜向由缝的走向决定：缝向下右移 → 侧格越往下越宽；镜像版式则相反
    const widening = layout.seam ? layout.seam.bottom > layout.seam.top : true;
    if (clampSet.has(index)) {
      const topRight = Math.max(...topXs);
      const bottomRight = Math.max(...bottomXs);
      assert.notEqual(topRight, bottomRight, `${layout.id} 格${index + 1} 右缘没斜（还是矩形）`);
      assert.equal(bottomRight > topRight, widening, `${layout.id} 格${index + 1} 斜向与缝不一致`);
      assert.equal(Math.min(...topXs), Math.min(...bottomXs), `${layout.id} 格${index + 1} 左缘不该斜`);
    } else if (startSet.has(index)) {
      const topLeft = Math.min(...topXs);
      const bottomLeft = Math.min(...bottomXs);
      assert.notEqual(topLeft, bottomLeft, `${layout.id} 格${index + 1} 左缘没斜（还是矩形）`);
      assert.equal(bottomLeft > topLeft, widening, `${layout.id} 格${index + 1} 斜向与缝不一致`);
    }

    if (cell.inset) {
      // 内接矩形要在**多边形外接框**内（老模板 polys 故意越过格子矩形，不能拿矩形当界）
      const xs = cell.poly.map(([px]) => px);
      assert.ok(cell.inset.w > 0 && cell.inset.h > 0, `${layout.id} 格${index + 1} 内接矩形为空`);
      assert.ok(cell.inset.x >= Math.min(...xs) - 1, `${layout.id} 格${index + 1} 内接矩形越出左边`);
      assert.ok(cell.inset.y >= top - 1, `${layout.id} 格${index + 1} 内接矩形越出上边`);
      assert.ok(cell.inset.x + cell.inset.w <= Math.max(...xs) + 1, `${layout.id} 格${index + 1} 内接矩形越出右边`);
      assert.ok(cell.inset.y + cell.inset.h <= bottom + 1, `${layout.id} 格${index + 1} 内接矩形越出下边`);
    }
  });

  // 留白检查：有 seam 的版式才谈「斜缝留白」；纯 poly 的版式跳过这段
  if (!layout.seam) continue;
  let checked = 0;
  for (let step = 0; step <= 10; step += 1) {
    const targetY = Math.round(96 + ((1722 - 96) * step) / 10);
    const leftCell = cells.find(
      (cell, index) => clampSet.has(index) && targetY > cell.y + 4 && targetY < cell.y + cell.h - 4,
    );
    const rightCell = cells.find(
      (cell, index) => startSet.has(index) && targetY > cell.y + 4 && targetY < cell.y + cell.h - 4,
    );
    if (!leftCell || !rightCell) continue;
    const gap = edgeAt(rightCell, targetY, 'min') - edgeAt(leftCell, targetY, 'max');
    assert.ok(
      Math.abs(gap - seamGap) <= 3,
      `${layout.id} 在 y=${targetY} 的斜缝留白是 ${gap.toFixed(1)}px，应为 ${seamGap}px`,
    );
    checked += 1;
  }
  assert.ok(checked >= 5, `${layout.id} 留白采样太少（${checked}）`);
}

console.log(`PASS 斜切版式几何：${skewLayouts.length} 套，斜边 + 留白 + 内接矩形都对`);
