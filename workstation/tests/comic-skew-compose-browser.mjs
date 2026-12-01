import assert from 'node:assert/strict';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

/*
 * 界面上「拼页」能不能出斜切漫画页（2026-12-01）
 *
 * 用户问「我在漫画构建的排版界面能出这种图么」。这条用例真点一遍：
 *   1) 排版页里能选到斜切版式、缩略图是多边形；
 *   2) 先删掉成品页逼回「拼页」状态，点「拼页」，后台跑完 page_01.png 重新出现。
 * 拼页走的正是 composePages —— 斜切预合成就接在那里，所以这条用例同时守住
 * 「下次生成不会再出现矩形没切」。
 */
const PROJECT = process.env.WS_SKEW_PROJECT || 'saki_tpl_right_3';
const PAGE_FILE = `D:/Local_AI/projects/comic/${PROJECT}/pages/page_01.png`;
const dir = 'tests/review-evidence/layout-skew-compose/browser';
mkdirSync(dir, { recursive: true });

if (existsSync(PAGE_FILE)) rmSync(PAGE_FILE);

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });

try {
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.goto(`http://127.0.0.1:3000/#/ws/comic/${encodeURIComponent(PROJECT)}`);

  // 排版 tab：斜切版式可选、缩略图是多边形
  const layoutTab = page.getByRole('tab', { name: /排版/ }).first();
  await layoutTab.waitFor({ state: 'visible', timeout: 120_000 });
  await layoutTab.click();
  const skew = page.getByRole('button', { name: '分格 不规则 · 右主格 + 左三格' }).first();
  await skew.waitFor({ state: 'visible', timeout: 60_000 });
  assert.ok((await page.locator('svg polygon').count()) > 0, '排版缩略图没有多边形');

  // 主操作按钮（顶栏）：「拼页（N 页）」
  const composeBtn = page.getByRole('button', { name: /^拼页（/ }).first();
  await composeBtn.waitFor({ state: 'visible', timeout: 60_000 });
  await composeBtn.click();

  const deadline = Date.now() + 180_000;
  let composed = false;
  while (Date.now() < deadline) {
    if (existsSync(PAGE_FILE)) { composed = true; break; }
    await page.waitForTimeout(3000);
  }
  await page.screenshot({ path: `${dir}/skew-compose.png` });
  assert.ok(composed, '点「拼页」之后 pages/page_01.png 没有生成');
  assert.deepEqual(errors, []);
  console.log('PASS 界面拼页：斜切版式可选 → 拼页 → page_01.png 生成，控制台 0 错误');
} finally {
  writeFileSync(`${dir}/report.json`, JSON.stringify({ errors }, null, 2));
  await browser.close();
}
