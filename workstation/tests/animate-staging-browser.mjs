import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

/*
 * 演出面板（2026-11-23）：确认 UI 的「动画生成 → 演出」真的在页面上，
 * 并且四个开关都在（镜头表 / 表情差分 / 页模式 / 翻页秒数）。
 *
 * 为什么单独一条浏览器测试：这些能力以前只有一键热点脚本有，
 * UI 少了它们就是「两条流程不一样」，而且纯单元测试看不出界面有没有接上。
 */
const PROJECT = 'hot-1122-264648';
const dir = `tests/review-evidence/animate-staging/${process.env.WS_STAGING_STAGE || 'after'}`;
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
const report = [];

try {
  await page.setViewportSize({ width: 1440, height: 1080 });
  // 工作台路由是 #/ws/animate/<项目目录名>
  await page.goto(`http://127.0.0.1:3000/#/ws/animate/${encodeURIComponent(PROJECT)}`);
  const tabs = page.getByRole('tablist', { name: '动画生成分区' }).getByRole('tab');
  await tabs.first().waitFor({ timeout: 60_000 });
  const names = await tabs.allInnerTexts();
  assert(names.includes('演出'), `动画分区缺少「演出」tab，实际：${names.join('/')}`);
  await page.getByRole('tablist', { name: '动画生成分区' }).getByRole('tab', { name: '演出' }).click();
  await page.waitForTimeout(400);

  const panelText = await page.locator('text=和一键热点流程共用同一套演出逻辑').first().innerText();
  assert(panelText.includes('演出逻辑'), '演出面板说明没出现');

  const checkboxes = await page.locator('input[type=checkbox]').count();
  assert(checkboxes >= 3, `演出面板应有 3 个开关，实际 ${checkboxes}`);

  for (const label of ['镜头表由导演', '用表情差分图', '页模式']) {
    const visible = await page.getByText(label, { exact: false }).first().isVisible();
    assert(visible, `缺少开关：${label}`);
  }
  const flipVisible = await page.getByText('页间翻页时长', { exact: false }).first().isVisible();
  assert(flipVisible, '缺少「页间翻页时长」');

  // 背景音乐 tab：一键流程的「按主题自动挑」也要在
  await page.getByRole('tablist', { name: '动画生成分区' }).getByRole('tab', { name: '背景音乐' }).click();
  await page.waitForTimeout(300);
  const autoPick = page.getByRole('button', { name: /按主题自动挑/ });
  assert(await autoPick.isVisible(), '背景音乐面板缺少「按主题自动挑」按钮');
  await page.screenshot({ path: `${dir}/bgm-tab.png`, fullPage: false });

  await page.getByRole('tablist', { name: '动画生成分区' }).getByRole('tab', { name: '演出' }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${dir}/staging-tab.png`, fullPage: false });
  report.push({ checkboxes, tab: '演出', autoPickBgm: true });
  assert.deepEqual(errors, []);
  console.log('PASS 演出面板 + BGM 自动挑：控件齐全、控制台 0 错误');
} finally {
  writeFileSync(`${dir}/report.json`, JSON.stringify({ report, errors }, null, 2));
  await browser.close();
}
