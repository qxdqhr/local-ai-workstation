import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

/*
 * 页内排序（2026-11-25）：这一页的图片顺序 = 格子顺序。
 * 用户要求：不要「删了重加」，直接拖拽调整；这里同时验证左右箭头兜底。
 */
const PROJECT = process.env.WS_LAYOUT_PROJECT || 'temari_diet_10p';
const dir = `tests/review-evidence/layout-reorder/${process.env.WS_REORDER_STAGE || 'after'}`;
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

  // 找一页有多张图的（aria-label 是「第 N 页」，可见文字是「第 N 页 M 张图」）
  const multi = page
    .getByRole('button', { name: /^第 \d+ 页$/ })
    .filter({ hasText: /[2-9] 张图/ })
    .first();
  await multi.click();
  await page.waitForTimeout(300);

  const labels = async () =>
    (await page.locator('span[draggable="true"]').allInnerTexts()).map((text) => text.replace(/[⠿◀▶✕\s]/g, ''));
  const before = await labels();
  assert.ok(before.length >= 2, `这一页只有 ${before.length} 张图，测不了排序`);
  report.before = before;

  // ① 拖拽：把第 2 张拖到第 1 张的位置
  const chips = page.locator('span[draggable="true"]');
  await chips.nth(1).dragTo(chips.nth(0));
  await page.waitForTimeout(400);
  const afterDrag = await labels();
  report.afterDrag = afterDrag;
  assert.deepEqual(afterDrag, [before[1], before[0], ...before.slice(2)], `拖拽没生效：${before} → ${afterDrag}`);

  // ② 箭头：把第 1 张往后挪一位，回到原顺序
  await page.getByRole('button', { name: `把 ${afterDrag[0]} 在本页后置一位` }).click();
  await page.waitForTimeout(300);
  const afterArrow = await labels();
  report.afterArrow = afterArrow;
  assert.deepEqual(afterArrow, before, `箭头没生效：${afterDrag} → ${afterArrow}`);

  await page.screenshot({ path: `${dir}/reorder.png`, fullPage: false });
  assert.deepEqual(errors, []);
  console.log(`PASS 页内排序：${before.join('/')} → 拖拽 ${afterDrag.join('/')} → 箭头复原 ${afterArrow.join('/')}，控制台 0 错误`);
} finally {
  writeFileSync(`${dir}/report.json`, JSON.stringify({ report, errors }, null, 2));
  await browser.close();
}
