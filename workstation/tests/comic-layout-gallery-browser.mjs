import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

/*
 * 排版分镜管理（2026-11-24）：版式画廊。
 * 盯：缩略图数量（2 格页应有 4 种）、点击能切换、「大格」类版式在位。
 */
const PROJECT = process.env.WS_LAYOUT_PROJECT || 'temari_diet_10p';
const dir = `tests/review-evidence/layout-gallery/${process.env.WS_GALLERY_STAGE || 'after'}`;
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
  await page.getByLabel('第 1 页格数').waitFor({ timeout: 60_000 });

  // 第 1 页是 2 格 → 应有 4 个版式缩略图
  const thumbs = page.getByRole('button', { name: /^版式/ });
  const count = await thumbs.count();
  assert.ok(count >= 4, `版式缩略图太少：${count}`);

  // 认得出「大格」类版式
  for (const label of ['上大下小', '上小下大', '左右两格']) {
    assert.ok(await page.getByRole('button', { name: `版式 ${label}` }).first().isVisible(), `缺版式：${label}`);
  }

  // 点一个不同版式，aria-pressed 应切换
  const hero = page.getByRole('button', { name: '版式 上大下小' }).first();
  await hero.click();
  await page.waitForTimeout(300);
  assert.equal(await hero.getAttribute('aria-pressed'), 'true', '点击后版式未选中');

  report.thumbs = count;
  await page.screenshot({ path: `${dir}/gallery.png`, fullPage: false });
  assert.deepEqual(errors, []);
  console.log(`PASS 版式画廊：${count} 个缩略图，含上大下小/上小下大/左右两格，点击切换生效，控制台 0 错误`);
} finally {
  writeFileSync(`${dir}/report.json`, JSON.stringify({ report, errors }, null, 2));
  await browser.close();
}
