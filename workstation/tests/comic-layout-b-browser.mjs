import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

/*
 * 排版 tab 的 B 档功能（2026-11-23）：
 * - 排版排在分区第一个
 * - 每页有「格数/版式」两个下拉
 * - 每一格有 ◀ ▶ 可以跨页挪
 * - 每页有「拆分 / 并入下页」
 * 只操作本地草稿（不点应用），不动磁盘。
 */
const PROJECT = process.env.WS_LAYOUT_PROJECT || 'hot-1123-对-t52d';
const dir = `tests/review-evidence/comic-layout-b/${process.env.WS_LAYOUT_STAGE || 'after'}`;
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });

try {
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.goto(`http://127.0.0.1:3000/#/ws/comic/${encodeURIComponent(PROJECT)}`);
  const tab = page.getByRole('tab', { name: /排版/ }).first();
  await tab.waitFor({ state: 'visible', timeout: 120_000 });

  // 1) 排版必须是分区里的第一个 tab
  const zone = page.getByRole('tablist').filter({ has: page.getByRole('tab', { name: /排版/ }) }).first();
  const labels = (await zone.getByRole('tab').allInnerTexts()).map((text) => text.split('\n')[0]);
  assert.equal(labels[0], '排版', `排版不在第一位，实际顺序：${labels.join(' > ')}`);

  await tab.click();
  await page.getByLabel('第 1 页格数').waitFor({ timeout: 60_000 });

  // 2) 跨页挪动：第一页第一格的 ▶ 应可用，点一下后格数变化
  const firstPageCount = page.getByLabel('第 1 页格数');
  const before = await firstPageCount.inputValue();
  // 第 1 页只有 1 格（挪走会空页），所以拿第 2 页的 p02 往左挪到第 1 页
  const moveLeft = page.getByRole('button', { name: /把 p02 挪到上一页/ }).first();
  assert.ok(await moveLeft.isVisible(), '缺「把 p02 挪到上一页」按钮');
  await moveLeft.click();
  await page.waitForTimeout(400);
  const after = await firstPageCount.inputValue();
  assert.notEqual(after, before, `挪动后第 1 页格数应变化（${before} → ${after}）`);

  // 3) 拆分 / 并入下页按钮在
  assert.ok(await page.getByRole('button', { name: '拆分' }).first().isVisible(), '缺「拆分」按钮');
  assert.ok(await page.getByRole('button', { name: '并入下页' }).first().isVisible(), '缺「并入下页」按钮');

  await page.screenshot({ path: `${dir}/layout-b.png`, fullPage: false });
  assert.deepEqual(errors, []);
  console.log(`PASS 排版 B 档：第一位是「排版」(${labels.join(' > ')})，跨页挪格 ${before}→${after}，拆分/合并按钮都在`);
} finally {
  writeFileSync(`${dir}/report.json`, JSON.stringify({ errors }, null, 2));
  await browser.close();
}
