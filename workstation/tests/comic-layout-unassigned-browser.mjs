import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

/*
 * 排版：被移除的图要能再放回去（2026-11-25）。
 *
 * 用户操作：第 3 页把 p06 ✕ 掉 → 改成单格 → 去第 4 页点「加图片」，找不到 p06。
 * 根因：加图片列表只列「其它页里的图」，被移除的图不属于任何页，于是彻底消失。
 * 现在要求：未放置的图单独出现在「未放置」区与下拉的「未放置」分组里。
 */
const PROJECT = process.env.WS_LAYOUT_PROJECT || 'temari_diet_10p';
const dir = `tests/review-evidence/layout-unassigned/${process.env.WS_UNASSIGNED_STAGE || 'after'}`;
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

  // 第 3 页：把第一张 ✕ 掉
  await page.getByRole('button', { name: '第 3 页' }).click();
  await page.waitForTimeout(300);
  const removed = await page.getByRole('button', { name: /^从本页移除 / }).first().getAttribute('aria-label');
  const panelId = removed.replace('从本页移除 ', '');
  await page.getByRole('button', { name: removed }).click();
  await page.waitForTimeout(300);

  // 未放置区应该出现在页面上，且包含这张图
  const unassignedTip = page.getByText(/未放置 \d+ 张/);
  assert.ok(await unassignedTip.first().isVisible(), '没有「未放置」提示区');
  report.removed = panelId;
  report.unassignedTip = await unassignedTip.first().innerText();

  // 切到第 4 页，「加图片」下拉里必须有这张（未放置）
  await page.getByRole('button', { name: '第 4 页' }).click();
  await page.waitForTimeout(300);
  const options = await page.getByLabel('往本页加一张图').locator('option').allInnerTexts();
  report.options = options;
  assert.ok(
    options.some((text) => text.includes(panelId) && text.includes('未放置')),
    `加图片下拉里没找到未放置的 ${panelId}：${options.join(' / ')}`,
  );

  // 点「未放置」chip 应该能放进当前页
  await page.getByRole('button', { name: `把未放置的 ${panelId} 放进第 4 页` }).click();
  await page.waitForTimeout(300);
  assert.ok(
    await page.getByRole('button', { name: `从本页移除 ${panelId}` }).first().isVisible(),
    '点未放置 chip 后没有放进第 4 页',
  );

  await page.screenshot({ path: `${dir}/unassigned.png`, fullPage: false });
  assert.deepEqual(errors, []);
  console.log(
    `PASS 未放置的图能放回：第 3 页移除 ${panelId} → 出现「未放置」区 → 第 4 页下拉含「${panelId}（未放置）」 → chip 点击可放进第 4 页`,
  );
} finally {
  writeFileSync(`${dir}/report.json`, JSON.stringify({ report, errors }, null, 2));
  await browser.close();
}
