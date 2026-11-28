import assert from 'node:assert/strict';
import { inkMap, placeBubbles, estimateBox } from '../packages/core/src/comic/bubble-layout.ts';

/*
 * 气泡自动排布（2026-11-26）：气泡要落在画面安静的地方，别压人物。
 * 造一张「上亮下暗、下半部全是线条」的图，气泡应该跑到上半部。
 */
const W = 160;
const H = 160;
const data = new Uint8Array(W * H * 3);
for (let y = 0; y < H; y += 1) {
  for (let x = 0; x < W; x += 1) {
    const i = (y * W + x) * 3;
    if (y < H / 2) {
      // 上半：平坦的浅色（天空/墙）
      data[i] = 245;
      data[i + 1] = 245;
      data[i + 2] = 245;
    } else {
      // 下半：黑白相间的密集线条（人物/头发）
      const v = (x + y) % 8 < 4 ? 20 : 235;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
    }
  }
}

const map = inkMap({ width: W, height: H, data });
assert.ok(map.density.length === map.cols * map.rows, '密度图尺寸不对');

const [bubble] = placeBubbles(map, [{ text: 'お菓子禁止。数字は、私が戻す', kind: 'speech' }]);
assert.ok(bubble.at[1] + bubble.size[1] <= 0.55, `气泡应落在上半部，实际 y=${bubble.at[1]} h=${bubble.size[1]}`);
assert.ok(bubble.at[0] >= 0.0 && bubble.at[0] + bubble.size[0] <= 1.0, '气泡越界');

// 两个气泡不能互相压住
const two = placeBubbles(map, [
  { text: 'トレーニング、私に任せて！', kind: 'speech' },
  { text: 'はい', kind: 'speech' },
]);
const [a, b] = two;
const ix = Math.max(0, Math.min(a.at[0] + a.size[0], b.at[0] + b.size[0]) - Math.max(a.at[0], b.at[0]));
const iy = Math.max(0, Math.min(a.at[1] + a.size[1], b.at[1] + b.size[1]) - Math.max(a.at[1], b.at[1]));
assert.ok(ix * iy < 0.02, `两个气泡重叠太多：${(ix * iy).toFixed(3)}`);

// 字越多，估的框越大
const small = estimateBox('はい', 'speech');
const big = estimateBox('お菓子禁止。数字は、私が戻す。今日から本気でやるから覚悟して', 'speech');
assert.ok(big.w >= small.w && big.h > small.h, '长台词的气泡没有变大');

console.log(
  `PASS 气泡排布：安静区落点 y=${bubble.at[1]}（上半部）、双气泡不重叠、长台词框 ${big.w.toFixed(2)}×${big.h.toFixed(2)}`,
);
