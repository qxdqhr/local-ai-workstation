import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

/*
 * 拼页前分辨率对账（2026-11-25）。
 *
 * 用户发现：分格图分辨率和排版要求不一致时，拼页不报错、只是悄悄裁掉/放大。
 * 现在工作区顶部要出现横幅：列出不符的格（实际 → 期望）+ 一个「按排版尺寸重出」按钮。
 */
const PROJECT = process.env.WS_SIZE_DEMO || '_demo_sizecheck';
const dir = `tests/review-evidence/panel-size-banner/${process.env.WS_SIZE_STAGE || 'after'}`;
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
  const banner = page.getByText(/格分辨率和排版要求不符/).first();
  await banner.waitFor({ state: 'visible', timeout: 120_000 });

  report.banner = await banner.innerText();
  assert.match(report.banner, /\d+ 格/, '横幅里没有格数');

  const regen = page.getByRole('button', { name: /按排版尺寸重出这 \d+ 格/ });
  assert.ok(await regen.isVisible(), '横幅里缺「按排版尺寸重出」按钮');

  // 明细里应能看到「实际 → 期望」
  const detail = page.getByText(/1536×1056/).first();
  assert.ok(await detail.isVisible(), '横幅没列出尺寸差异');

  await page.screenshot({ path: `${dir}/banner.png`, fullPage: false });
  assert.deepEqual(errors, []);
  console.log(`PASS 尺寸对账横幅：${report.banner.replace(/\s+/g, ' ')}；重出按钮在位；控制台 0 错误`);
} finally {
  writeFileSync(`${dir}/report.json`, JSON.stringify({ report, errors }, null, 2));
  await browser.close();
}
