import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

/*
 * 定时任务「有声成片」的 5 步向导（2026-11-24）。
 * 盯三件事：步骤条在、每步有自己的字段、能走完 5 步（只点下一步，不保存）。
 */
const dir = `tests/review-evidence/hot-video-wizard/${process.env.WS_WIZARD_STAGE || 'after'}`;
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
const report = {};

try {
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.goto('http://127.0.0.1:3000/#/ws/schedule');
  await page.getByRole('tab', { name: '热点制作', exact: true }).click();
  await page.getByRole('combobox', { name: '制作配置', exact: true }).selectOption('hot-video');
  await page.waitForTimeout(600);

  // 步骤条
  for (const label of ['1. 选题排期', '2. 写稿分镜', '3. 出图', '4. 配音', '5. 演出成片']) {
    assert.ok(await page.getByRole('button', { name: label }).isVisible(), `缺步骤：${label}`);
  }

  // 第 1 步：展开「自定义一条」后能看到题目输入
  const summary = page.locator('details > summary').filter({ hasText: /自定义一条|自定义题目/ }).first();
  if (!(await summary.evaluate(el => el.parentElement.open))) await summary.click();
  await page.waitForTimeout(300);
  assert.ok(await page.getByPlaceholder('例：一年二班 · UNO 大逃杀').isVisible(), '第 1 步缺自定义题目');

  // 第 2 步：页数 / 单页格数上限
  await page.getByRole('button', { name: '2. 写稿分镜' }).click();
  await page.waitForTimeout(300);
  assert.ok(await page.getByText('单页格数上限').first().isVisible(), '第 2 步缺单页格数上限');

  // 第 3 步：自检重出上限
  await page.getByRole('button', { name: '3. 出图' }).click();
  await page.waitForTimeout(300);
  assert.ok(await page.getByText('自检最多重出几格').first().isVisible(), '第 3 步缺自检上限');

  // 第 4 步：句间间隔
  await page.getByRole('button', { name: '4. 配音' }).click();
  await page.waitForTimeout(300);
  assert.ok(await page.getByText('句间间隔').first().isVisible(), '第 4 步缺句间间隔');

  // 第 5 步：拟声字位置 + 旋转
  await page.getByRole('button', { name: '5. 演出成片' }).click();
  await page.waitForTimeout(300);
  for (const label of ['位置', '旋转（度）', '停留（秒）', '弹入', '字幕字号']) {
    assert.ok(await page.getByText(label).first().isVisible(), `第 5 步缺：${label}`);
  }

  report.steps = 5;
  await page.screenshot({ path: `${dir}/step5.png`, fullPage: false });
  assert.deepEqual(errors, []);
  console.log('PASS 有声成片 5 步向导：步骤条齐全，各步字段（题目/格数上限/自检上限/句间间隔/拟声字位置与旋转）都在，控制台 0 错误');
} finally {
  writeFileSync(`${dir}/report.json`, JSON.stringify({ report, errors }, null, 2));
  await browser.close();
}
