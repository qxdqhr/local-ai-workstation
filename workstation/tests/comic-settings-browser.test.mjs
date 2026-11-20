import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const dir = 'tests/review-evidence/comic-settings'; mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage(); const errors = [], facts = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
try {
  for (const width of [1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 1080 });
    await page.goto('http://127.0.0.1:3000/#/ws/comic/temari_diet_10p');
    const tabs = page.getByRole('tablist', { name: '左栏分区' });
    await tabs.getByRole('tab', { name: '项目设定', exact: true }).click();
    const pane = page.locator('#leftpanel-settings');
    assert.equal(await pane.getByText('生成方式', { exact: true }).count(), 0);
    assert.equal(await pane.getByText(/角色设定图|改动幅度 denoise|登记这张设定图/).count(), 0);
    assert.equal(await pane.locator('input[type=file], input[type=range]').count(), 0);
    const preset = pane.getByRole('combobox', { name: '画面描述预设', exact: true });
    assert(await preset.isVisible(), 'style preset must be immediately visible');
    const preview = pane.locator('details').filter({ has: page.locator('summary', { hasText: '预览画面描述提示词' }) });
    assert(await preview.evaluate(e => e.open), 'prompt preview defaults open');
    const geometry = await pane.evaluate(el => {
      const title = [...el.querySelectorAll('label')].find(e => e.textContent.includes('显示标题')).querySelector('input').getBoundingClientRect();
      const negative = el.querySelector('[aria-label="负向预设"]').getBoundingClientRect();
      return { gap: negative.left - title.right, topDifference: Math.abs(title.top - negative.top) };
    });
    assert(geometry.gap >= 12 && geometry.topDifference < 2, JSON.stringify(geometry));
    assert(await pane.getByText(/当前来源：/).isVisible());
    await page.screenshot({ path: `${dir}/settings-${width}.png` });
    await tabs.getByRole('tab', { name: '操作', exact: true }).click();
    const rerun = page.locator('#leftpanel-actions').getByRole('button', { name: /重跑 \/ 换种子/ });
    assert.equal(await rerun.getAttribute('aria-expanded'), 'true');
    assert(await page.getByRole('checkbox', { name: '重跑时换新种子', exact: true }).isVisible());
    await page.screenshot({ path: `${dir}/rerun-${width}.png` });
    facts.push({ width, ...geometry, presetVisible: true, previewOpen: true, rerunOpen: true });
  }
  assert.deepEqual(errors, []);
  console.log('PASS settings: 3 PC widths; separated/aligned fields; preset and prompt preview visible; rerun defaults open; actual negative source shown; console errors=0');
} finally { writeFileSync(`${dir}/report.json`, JSON.stringify({ facts, errors }, null, 2)); await browser.close(); }
