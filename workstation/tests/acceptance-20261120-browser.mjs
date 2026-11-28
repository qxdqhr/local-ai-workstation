/**
 * 验收用 Playwright（v2，按可见面板定位）：
 * 把 11-19 晚 → 11-20 上午改过的界面流程真点一遍；控制台报错或断言失败都算不通过。
 * 截图存 tests/review-evidence/lyric-1120/。
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const BASE = 'http://127.0.0.1:3000';
const OUT = 'tests/review-evidence/lyric-1120';
fs.mkdirSync(OUT, { recursive: true });

const failures = [];
const consoleErrors = [];
const shot = async (page, name) => page.screenshot({ path: path.join(OUT, `${name}.png`) });
const assert = (cond, label, detail = '') => {
  if (!cond) failures.push(`${label}${detail ? ' — ' + detail : ''}`);
  console.log(`${cond ? 'PASS' : 'FAIL'} ${label}${detail ? ' — ' + detail : ''}`);
};
const visiblePanel = (page, section) => page.locator(`section[id^="ws-section-panel-${section}"]:visible`).first();

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`${page.url()} :: ${m.text().slice(0, 160)}`); });
page.on('pageerror', (e) => consoleErrors.push(`${page.url()} :: ${String(e).slice(0, 160)}`));
const notFound = [];
page.on('response', (r) => { if (r.status() === 404) notFound.push(`${r.url().split('/api')[1] ?? r.url()}`); });

// 1. 四个列表：搜索框 + 分页 + 列表不滚动 + 翻页
for (const [name, section] of [['script', 'script'], ['comic', 'comic'], ['dub', 'dub'], ['animate', 'animate']]) {
  await page.goto(`${BASE}/#/ws/${section}`);
  await page.waitForTimeout(2000);
  const panel = visiblePanel(page, section);
  assert(await panel.locator('input[placeholder*="搜索"]').count() > 0, `列表 ${name}: 有搜索框`);
  const pager = panel.getByText(/第 \d+ \/ \d+ 页/).first();
  const pageCount = await pager.count() ? Number((await pager.innerText()).match(/\/\s*(\d+)/)?.[1] ?? 1) : 1;
  const rows = await panel.locator('ul > li').count();
  assert(rows > 0, `列表 ${name}: 有行`, `${rows} 行 / ${pageCount} 页`);
  const overflow = await panel.evaluate((el) => el.scrollHeight - el.clientHeight);
  assert(overflow <= 6, `列表 ${name}: 列表页本身不滚动`, `溢出 ${overflow}px`);
  if (pageCount > 1) {
    const before = await panel.locator('ul > li').first().innerText();
    await panel.getByRole('button', { name: '下一页' }).first().click();
    await page.waitForTimeout(700);
    const after = await panel.locator('ul > li').first().innerText();
    assert(before !== after, `列表 ${name}: 翻页后内容变化`);
    await panel.getByRole('button', { name: '上一页' }).first().click();
    await page.waitForTimeout(400);
  } else {
    console.log(`SKIP 列表 ${name}: 只有 1 页，跳过翻页断言`);
  }
  await shot(page, `list-${name}`);
}

// 2. 搜索联动
await page.goto(`${BASE}/#/ws/script`);
await page.waitForTimeout(2000);
const scriptPanel = visiblePanel(page, 'script');
const totalRows = await scriptPanel.locator('ul > li').count();
await scriptPanel.locator('input[placeholder*="搜索"]').fill('hot-');
await page.waitForTimeout(700);
const filtered = await scriptPanel.locator('ul > li').count();
assert(filtered > 0 && filtered <= totalRows, '脚本列表: 搜索即时过滤', `${totalRows} → ${filtered}`);
await shot(page, 'script-search');
await scriptPanel.locator('input[placeholder*="搜索"]').fill('');

// 3. 角色模块
await page.goto(`${BASE}/#/ws/characters`);
await page.waitForTimeout(2000);
const charPanel = visiblePanel(page, 'characters');
const charRows = await charPanel.locator('code.font-ws-mono').count();
assert(charRows >= 30, '角色页: 列出角色', `${charRows} 条`);
await charPanel.locator('input[placeholder*="角色"]').fill('amiya');
await page.waitForTimeout(600);
const filteredChars = await charPanel.locator('code.font-ws-mono').count();
assert(filteredChars >= 1 && filteredChars < charRows, '角色页: 搜索生效', `${filteredChars} 条`);
await shot(page, 'characters');

// 4. 脚本构建：选角色弹窗
await page.goto(`${BASE}/#/ws/script`);
await page.waitForTimeout(2000);
await visiblePanel(page, 'script').locator('ul a').first().click();
await page.waitForTimeout(2500);
const pickBtn = page.getByRole('button', { name: /选择角色/ }).first();
assert(await pickBtn.count() > 0, '脚本页: 有「选择角色」按钮');
if (await pickBtn.count()) {
  await pickBtn.click();
  await page.waitForTimeout(900);
  const dialog = page.locator('[role="dialog"]:visible');
  assert(await dialog.count() > 0, '脚本页: 弹窗打开');
  const items = await dialog.locator('label, li').count();
  assert(items >= 10, '脚本页: 弹窗里有角色可选', `${items} 项`);
  await shot(page, 'script-character-dialog');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
}

// 5. 漫画构建：从角色库附加 + ComfyUI 浮窗折叠
await page.goto(`${BASE}/#/ws/comic/hot-1119-063245`);
// 人设区在左栏「角色」分区（id = lefttab-persona；「设定」是另一块）
await page.locator('#lefttab-persona').first().click({ timeout: 20000 }).catch(async () => {
  const head = await page.evaluate(() => (document.querySelector('section[id^="ws-section-panel-comic"]')?.textContent ?? '').replace(/\s+/g, ' ').slice(0, 120));
  console.log('漫画页诊断:', head);
});
await page.waitForTimeout(600);
const attachProbe = page.getByRole('button', { name: /从角色库(附加|添加)/ }).first();
await attachProbe.waitFor({ timeout: 60000 }).catch(async () => {
  const head = await page.evaluate(() => (document.querySelector('section[id^="ws-section-panel-comic"]')?.textContent ?? '').replace(/\s+/g, ' ').slice(0, 120));
  console.log('漫画页诊断:', head);
});
const comicPanel = visiblePanel(page, 'comic');
const attach = comicPanel.getByRole('button', { name: /从角色库(附加|添加)/ }).first();
assert(await attach.count() > 0, '漫画页: 有「从角色库附加/添加」按钮');
if (await attach.count()) {
  await attach.click();
  await page.waitForTimeout(900);
  assert(await page.locator('[role="dialog"]:visible').count() > 0, '漫画页: 弹窗打开');
  await shot(page, 'comic-persona-dialog');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
}
const guard = page.locator('[aria-label="ComfyUI 服务提示"]:visible');
if (await guard.count()) {
  await guard.getByRole('button', { name: '收起' }).click();
  await page.waitForTimeout(500);
  assert(await page.getByRole('button', { name: /展开 ComfyUI 服务提示/ }).count() > 0, '漫画页: ComfyUI 浮窗能收起');
  await shot(page, 'comfy-collapsed');
  await page.getByRole('button', { name: /展开 ComfyUI 服务提示/ }).first().click();
  await page.waitForTimeout(400);
} else {
  console.log('SKIP 漫画页: ComfyUI 浮窗未出现（服务在跑）');
}
await shot(page, 'comic-workspace');

// 6. 投稿 tab
await page.goto(`${BASE}/#/ws/publish`);
await page.getByRole('tab', { name: '上传' }).waitFor({ timeout: 60000 });
const pubPanel = visiblePanel(page, 'publish');
const pubTabs = await pubPanel.getByRole('tab').count();
assert(pubTabs >= 4, '投稿: 四个 tab', `${pubTabs} 个`);
for (const label of ['记录', 'B 站稿件', '设置', '上传']) {
  await pubPanel.getByRole('tab', { name: label, exact: true }).first().click();
  await page.waitForTimeout(800);
  await shot(page, `publish-${label.replace(/\s/g, '')}`);
}
assert(true, '投稿: 四个 tab 都能切');

// 7. 选题库
await page.goto(`${BASE}/#/ws/research`);
await page.waitForTimeout(2000);
const researchPanel = visiblePanel(page, 'research');
assert(await researchPanel.getByRole('tab', { name: '外部选题' }).count() > 0, '选题库: 单一 tab「外部选题」');
const cards = await researchPanel.locator('ul li').count();
assert(cards > 0, '选题库: 有条目', `${cards} 条`);
await shot(page, 'research');

// 8. 词格工具 iframe（服务端重启后子进程不会被接管，先点一次启动）
await page.request.post(`${BASE}/api/services/lyricgrid/start`, { data: {} }).catch(() => {});
await page.goto(`${BASE}/#/service/lyricgrid`);
const lyricFrame = page.frameLocator('section[id^="ws-section-panel-service-lyricgrid"]:visible iframe');
// Next 冷启动 + iframe 首帧大约 3–8 秒，轮询到出现「词格」为止
let lyricText = '';
for (let i = 0; i < 20; i += 1) {
  await page.waitForTimeout(1500);
  lyricText = await lyricFrame.locator('body').innerText().catch(() => '');
  if (lyricText.includes('词格')) break;
}
assert(lyricText.includes('词格'), '词格工具: iframe 里渲染出工具', lyricText.replace(/\s+/g, ' ').slice(0, 40));
await shot(page, 'lyricgrid');

// 9. 看图弹层缩放
await page.goto(`${BASE}/#/ws/jobs`);
await page.waitForTimeout(3000);
const thumb = page.locator('button.cursor-zoom-in').first();
if (await thumb.count()) {
  await thumb.click();
  await page.waitForTimeout(800);
  const box = page.locator('[role="dialog"][aria-label^="全屏查看"]');
  assert(await box.count() > 0, '看图: 点缩略图开弹层');
  await page.mouse.move(700, 450);
  await page.mouse.wheel(0, -600);
  await page.waitForTimeout(500);
  const pct = await box.locator('span.font-ws-mono').first().innerText().catch(() => '');
  assert(/%$/.test(pct) && pct !== '100%', '看图: 滚轮缩放生效', pct);
  await shot(page, 'lightbox-zoom');
  await page.keyboard.press('Escape');
} else {
  console.log('SKIP 看图: 没有可点的缩略图');
}

await browser.close();
console.log('\n=== 汇总 ===');
console.log(`流程断言失败: ${failures.length}`);
for (const f of failures) console.log('  -', f);
console.log(`404 请求: ${notFound.length} ${JSON.stringify(notFound.slice(0, 5))}`);
console.log(`控制台错误: ${consoleErrors.length}`);
for (const e of consoleErrors.slice(0, 10)) console.log('  -', e);
fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify({ failures, consoleErrors }, null, 2));
process.exit(failures.length || consoleErrors.length ? 1 : 0);
