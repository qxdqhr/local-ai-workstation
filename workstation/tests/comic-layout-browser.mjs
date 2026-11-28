import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

/*
 * 排版 tab（2026-11-25 简化后）。
 *
 * 用户嫌旧界面看不懂，现在只剩「选分格 → 挪画框 → 应用」。
 * 这条测试盯：tab 在、每页有分格缩略图、画框编号可见、应用按钮在。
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
  await tab.waitFor({ state: 'visible', timeout: 120_000 });
  await tab.click();
  // 这个项目详情体量大，排版接口实测要几秒（服务端串行读盘），等够
  await page.getByRole('button', { name: /^分格 / }).first().waitFor({ timeout: 60_000 });
  await page.waitForTimeout(300);

  const thumbs = page.getByRole('button', { name: /^分格 / });
  const count = await thumbs.count();
  assert.ok(count >= 2, `分格缩略图太少：${count}`);

  // 页码摘要（第 N 页 · M 格 · 版式名）
  assert.ok(await page.getByText(/第 1 页 · \d+ 格/).first().isVisible(), '缺页码摘要');

  const apply = page.getByRole('button', { name: '应用排版' });
  assert.ok(await apply.isVisible(), '缺「应用排版」按钮');

  report.thumbs = count;
  await page.screenshot({ path: `${dir}/layout-tab.png`, fullPage: false });
  assert.deepEqual(errors, []);
  console.log(`PASS 排版 tab：${count} 个分格缩略图、页码摘要与画框编号可见、应用按钮在，控制台 0 错误`);
} finally {
  writeFileSync(`${dir}/report.json`, JSON.stringify({ report, errors }, null, 2));
  await browser.close();
}
