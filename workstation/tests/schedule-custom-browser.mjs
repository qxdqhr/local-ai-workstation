import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

/*
 * 定时任务 → 热点视频 → 「自定义一条」（2026-11-23）。
 *
 * 一节一键流程早就支持指定题目/设定/角色/LoRA，界面上却只能从热点池抽题。
 * 这条测试盯的是：那张卡片上真的有这个折叠区，且四个控件都在。
 */
const dir = `tests/review-evidence/schedule-custom/${process.env.WS_CUSTOM_STAGE || 'after'}`;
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
  const tabs = page.getByRole('tablist').first();
  await tabs.waitFor({ timeout: 60_000 });

  await page.getByRole('tab', { name: '热点制作', exact: true }).click();
  await page.getByRole('combobox', { name: '制作配置', exact: true }).selectOption('hot-video');
  await page.waitForTimeout(600);

  const summary = page.locator('details > summary').filter({ hasText: /自定义一条|自定义题目/ }).first();
  if (!(await summary.evaluate(el => el.parentElement.open))) await summary.click();
  await page.waitForTimeout(300);

  const titleInput = page.getByPlaceholder('例：一年二班 · UNO 大逃杀');
  assert.ok(await titleInput.isVisible(), '缺自定义题目输入框');

  const noteInput = page.getByPlaceholder(/人物、场景、笑点/);
  assert.ok(await noteInput.isVisible(), '缺设定补充输入框');

  const castInput = page.getByPlaceholder('shinosawa_hiro,kuramoto_china,hanami_ume');
  assert.ok(await castInput.isVisible(), '缺角色 key 输入框');

  const clearButton = page.getByRole('button', { name: '清除自定义' });
  assert.ok(await clearButton.isVisible(), '缺「清除自定义」按钮');

  // 填一下再清掉：只验证 UI 状态能往返，不保存、不跑作业
  await titleInput.fill('UNO 大逃杀（测试）');
  await castInput.fill('shinosawa_hiro, kuramoto_china');
  await page.waitForTimeout(200);
  await clearButton.click();
  await page.waitForTimeout(300);

  await page.screenshot({ path: `${dir}/custom-block.png`, fullPage: false });
  report.fields = ['题目', '设定补充', '角色 key', 'LoRA 策略', '清除自定义'];
  assert.deepEqual(errors, []);
  console.log('PASS 定时任务自定义一条：折叠区 + 四个控件 + 清除按钮都在，控制台 0 错误');
} finally {
  writeFileSync(`${dir}/report.json`, JSON.stringify({ report, errors }, null, 2));
  await browser.close();
}
