import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

/*
 * 排版（2026-11-25 第二版）：总页数 → 选页 → 这一页的分格与图片。
 * 盯：总页数输入在、页码 chips 能选、本页分格缩略图、可加/减图片，旧控件已移除。
 */
const PROJECT = process.env.WS_LAYOUT_PROJECT || 'temari_diet_10p';
const dir = `tests/review-evidence/layout-simple/${process.env.WS_SIMPLE_STAGE || 'after'}`;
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

  // ① 总页数输入
  const pageCount = page.getByLabel('总页数');
  report.pages = await pageCount.inputValue();
  assert.ok(Number(report.pages) > 0, `总页数不对：${report.pages}`);

  // ② 页码 chips 可点：点第 2 页后摘要应变成「第 2 页」
  await page.getByRole('button', { name: '第 2 页' }).click();
  await page.waitForTimeout(300);
  assert.ok(await page.getByText(/第 2 页 · \d+ 格/).first().isVisible(), '选第 2 页后摘要没变');

  // ③ 本页分格缩略图 + 加减图片
  const thumbs = page.getByRole('button', { name: /^分格 / });
  report.thumbs = await thumbs.count();
  assert.ok(report.thumbs >= 2, `分格缩略图太少：${report.thumbs}`);
  assert.ok(await page.getByLabel('往本页加一张图').isVisible(), '缺「加图片」下拉');
  assert.ok(await page.getByRole('button', { name: /^从本页移除 / }).first().isVisible(), '缺「移除」按钮');

  // 旧交互必须消失
  assert.equal(await page.locator('[aria-label*="页格数"]').count(), 0, '格数下拉应该已经去掉');
  assert.equal(await page.locator('button:text-is("拆分")').count(), 0, '「拆分」按钮应该已经去掉');
  assert.equal(await page.getByRole('button', { name: /挪到上一页/ }).count(), 0, '跨页挪动按钮应该已经去掉');

  // 应用按钮在
  assert.ok(await page.getByRole('button', { name: '应用排版' }).isVisible(), '缺「应用排版」');

  await page.screenshot({ path: `${dir}/layout-simple.png`, fullPage: false });
  assert.deepEqual(errors, []);
  console.log(
    `PASS 排版（总页数版）：总页数 ${report.pages}、选页生效、${report.thumbs} 个分格缩略图、可加减图片、旧控件已移除，控制台 0 错误`,
  );
} finally {
  writeFileSync(`${dir}/report.json`, JSON.stringify({ report, errors }, null, 2));
  await browser.close();
}
