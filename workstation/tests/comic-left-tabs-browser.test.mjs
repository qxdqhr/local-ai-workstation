import { chromium } from 'playwright';
import { comicTestUrl } from './comic-test-url.mjs';
import fs from 'node:fs';

/**
 * 左栏 tab 拆分后的回归：切换五个分区、方向键漫游、「角色管理」里能打开选角色弹窗。
 * 控制台报错即失败。
 */
const OUT = 'tests/review-evidence/lyric-1120';
fs.mkdirSync(OUT, { recursive: true });

const b = await chromium.launch({ channel: 'chrome', headless: true });
const page = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 120)); });
page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));

await page.goto(await comicTestUrl(page.request));
await page.locator('#lefttab-group').first().waitFor({ timeout: 45000 });

const ids = ['group', 'settings', 'lora', 'persona', 'actions'];
const results = [];
for (const id of ids) {
  await page.locator(`#lefttab-${id}`).click();
  await page.waitForTimeout(500);
  const selected = await page.locator(`#lefttab-${id}`).getAttribute('aria-selected');
  const panelVisible = await page.locator(`#leftpanel-${id}`).isVisible().catch(() => false);
  results.push(`${id}: selected=${selected} panel=${panelVisible}`);
}
console.log(results.join('\n'));

// 键盘漫游：从 group 开始按右方向键
await page.locator('#lefttab-group').click();
await page.waitForTimeout(300);
await page.locator('#lefttab-group').press('ArrowRight');
await page.waitForTimeout(400);
const afterKey = await page.locator('#lefttab-settings').getAttribute('aria-selected');
console.log('ArrowRight 后 settings 选中:', afterKey);

// 角色分区里能打开「从角色库附加」
await page.locator('#lefttab-persona').click();
await page.waitForTimeout(600);
const pickerBtn = page.getByRole('button', { name: /从角色库(附加|添加)/ }).first();
const hasPicker = await pickerBtn.count();
if (hasPicker) {
  await pickerBtn.click();
  await page.waitForTimeout(700);
}
const dialogOpen = await page.locator('[role="dialog"]:visible').count();
console.log('角色分区选角色按钮:', hasPicker, '弹窗:', dialogOpen);
await page.screenshot({ path: `${OUT}/comic-left-tabs.png` });

const failures = [];
if (results.some((row) => !row.includes('selected=true panel=true'))) failures.push('分区切换异常: ' + results.join(' | '));
if (afterKey !== 'true') failures.push('方向键漫游失效');
if (!hasPicker) failures.push('角色分区里没有选角色按钮');
if (!dialogOpen) failures.push('选角色弹窗没打开');

await b.close();
console.log('断言失败:', failures.length, failures.join(' ; '));
console.log('控制台错误:', errors.length, errors.slice(0, 3).join(' ; '));
process.exit(failures.length || errors.length ? 1 : 0);
