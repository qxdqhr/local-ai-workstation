import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { applyPageStructure, describePages } from '../packages/core/src/comic/layout-plan.ts';

/*
 * 排版 → 每格出图尺寸（2026-11-25）。
 *
 * 用户要的是：选好排版之后，每一格生成时按「该格在页面上的尺寸」出图，
 * 这样风格比例和排版对得上、拼页不会被裁。
 *
 * 这条测试盯三件事：
 *   1. 应用排版后 comic.json 里每一格都写了 canvas（= 该格像素 × 超采样，且长边/短边被夹在合法范围）
 *   2. 「上大下小」这种带权重的版式，两格的 canvas 高度确实不一样（大格更高）
 *   3. describePages 把每格尺寸带给界面（否则用户看不见它有没有生效）
 */
const dir = mkdtempSync(path.join(tmpdir(), 'ws-layout-canvas-'));
const specPath = path.join(dir, 'comic.json');

const panels = ['p01', 'p02', 'p03', 'p04'].map((id) => ({
  id,
  scene: `test scene ${id}`,
  seed: 1,
  pose: 'standing',
}));

// 落版参数：统一页尺寸 + 双栏默认
writeFileSync(
  path.join(dir, 'layout.json'),
  JSON.stringify(
    {
      panel_size: [592, 815],
      gap: 18,
      margin: 32,
      band: 64,
      bleed: 0,
      page: { width: 1240, height: 1754 },
      defaults: { '1': '1', '2': '2-v', '3': '3-v', '4': '4' },
    },
    null,
    1,
  ),
  'utf8',
);

writeFileSync(
  specPath,
  JSON.stringify(
    {
      title: 'layout canvas test',
      character_tag: 'test',
      style_tag: 'comic_panel',
      panels,
      pages: [
        { page: 1, panels: ['p01', 'p02'], layout: '2-v' },
        { page: 2, panels: ['p03', 'p04'], layout: '2-v' },
      ],
    },
    null,
    1,
  ),
  'utf8',
);

try {
  // 第 1 页换成「上大下小」（行权重 2:1），第 2 页保持上下等分
  const result = applyPageStructure(specPath, {
    pages: [
      ['p01', 'p02'],
      ['p03', 'p04'],
    ],
    layouts: ['2-hero', '2-v'],
  });
  assert.equal(result.ok, true, `应用排版失败：${result.notes.join('；')}`);

  const after = JSON.parse(readFileSync(specPath, 'utf8'));
  const byId = new Map(after.panels.map((panel) => [panel.id, panel]));

  for (const panel of after.panels) {
    assert.ok(panel.canvas?.width > 0 && panel.canvas?.height > 0, `${panel.id} 没写 canvas`);
  }

  // 上大下小：p01 是那页的大格，必须比同页的 p02 高
  const big = byId.get('p01').canvas;
  const small = byId.get('p02').canvas;
  assert.ok(big.height > small.height * 1.5, `大格高度 ${big.height} 没明显大于小格 ${small.height}`);

  // 上下等分：两格等高
  assert.equal(byId.get('p03').canvas.height, byId.get('p04').canvas.height, '等分页两格高度应相同');

  // 界面要能拿到尺寸
  const described = describePages(specPath);
  const sizes = described.pages[0].canvases;
  assert.ok(sizes?.[0]?.width > 0, 'describePages 没带每格尺寸');
  assert.equal(sizes[0].width, big.width, '界面尺寸与 comic.json 不一致');

  // 比例变化要能被识别为「需要重出」
  assert.ok(Array.isArray(result.needRegen), 'needRegen 不是数组');

  console.log(
    `PASS 排版→出图尺寸：上大下小 ${big.width}x${big.height} / ${small.width}x${small.height}，` +
      `等分 ${byId.get('p03').canvas.width}x${byId.get('p03').canvas.height}，needRegen=${result.needRegen.join(',') || '无'}`,
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
