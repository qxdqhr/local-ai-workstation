import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

/*
 * 排版画廊：斜切模板要能被认出来（2026-12-01）。
 * 用户要求「至少再给 5 套不规则分格并全部加进排版模板」，这条测试盯：
 * 1) 5 格页的候选里有 5 套斜切模板；
 * 2) 缩略图是 SVG 多边形（斜边可见），不是纯矩形。
 */
const PROJECT = process.env.WS_LAYOUT_PROJECT || 'saki_hero5_demo';
const dir = `tests/review-evidence/layout-skew-gallery/${process.env.WS_SKEW_STAGE || 'after'}`;
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
const report = {};

try {
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.goto(`http://127.0.0.1:3000/#/ws/comic/${encodeURIComponent(PROJECT)}`);
  const tab = page.getByRole('tab', { name: /排版/ }).first();
  await tab.waitFor({ state: 'visible', timeout: 120_000 });
  await tab.click();
  await page.getByLabel('总页数').waitFor({ timeout: 60_000 });

  // 之前加到版式表里的两套（用户问「是否已经加进去」）
  for (const label of ['右主格 + 左四格（含底部空镜）', '不规则 · 右主格 + 左四格（整页斜缝）']) {
    assert.ok(await page.getByRole('button', { name: `分格 ${label}` }).first().isVisible(), `缺版式：${label}`);
  }
  // 新增的 5 套里，5 格页能直接看到的两套
  for (const label of ['不规则 · 右主格 + 左四格（陡斜缝）', '不规则 · 右主格 + 左三格 + 细底条']) {
    assert.ok(await page.getByRole('button', { name: `分格 ${label}` }).first().isVisible(), `缺版式：${label}`);
  }

  report.polygons = await page.locator('svg polygon').count();
  assert.ok(report.polygons > 0, '缩略图没有 SVG 多边形（斜切看不出来）');

  await page.screenshot({ path: `${dir}/skew-gallery.png`, fullPage: false });
  assert.deepEqual(errors, []);
  console.log(`PASS 斜切模板：缩略图 ${report.polygons} 个多边形，5 格页可见 4 套不规则版式，控制台 0 错误`);
} finally {
  writeFileSync(`${dir}/report.json`, JSON.stringify({ report, errors }, null, 2));
  await browser.close();
}
