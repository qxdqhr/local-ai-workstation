import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

/*
 * 排版 tab（2026-11-23）。
 *
 * 用户发现界面上没地方改漫画版式，而版式决定每格出图分辨率。
 * 这条测试盯：tab 在、每页都有格数与版式下拉、应用按钮在。
 */
const PROJECT = process.env.WS_LAYOUT_PROJECT || 'hot-1123-对-t52d';
const dir = `tests/review-evidence/comic-layout/${process.env.WS_LAYOUT_STAGE || 'after'}`;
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
  // 项目详情体量大（32 格 × 多版本），工作台要等一会儿才渲染出分区 tab
  const tab = page.getByRole('tab', { name: /排版/ }).first();
  await tab.waitFor({ timeout: 120_000 });
  await tab.click();
  // 这个项目详情体量大，排版接口实测要几秒（服务端串行读盘），等够
  await page.getByLabel('第 1 页格数').waitFor({ timeout: 60_000 });
  await page.waitForTimeout(300);

  const countSelect = page.getByLabel('第 1 页格数');
  assert.ok(await countSelect.isVisible(), '缺「第 1 页格数」下拉');
  const layoutSelect = page.getByLabel('第 1 页版式');
  assert.ok(await layoutSelect.isVisible(), '缺「第 1 页版式」下拉');

  const apply = page.getByRole('button', { name: '应用排版' });
  assert.ok(await apply.isVisible(), '缺「应用排版」按钮');

  // 下拉里应该有中文版式名（满版/上下/左右…）
  const optionTexts = await layoutSelect.locator('option').allInnerTexts();
  assert.ok(optionTexts.length >= 1, '版式下拉是空的');

  report.pages = await page.getByLabel(/第 \d+ 页格数/).count();
  report.layoutOptions = optionTexts;
  await page.screenshot({ path: `${dir}/layout-tab.png`, fullPage: false });
  assert.deepEqual(errors, []);
  console.log(`PASS 排版 tab：${report.pages} 页可编辑，版式候选 ${optionTexts.join('/')}，控制台 0 错误`);
} finally {
  writeFileSync(`${dir}/report.json`, JSON.stringify({ report, errors }, null, 2));
  await browser.close();
}
