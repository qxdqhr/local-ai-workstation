import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const stage = process.argv[2] || 'after';
const dir = `tests/review-evidence/de-slop/round2/${stage}`;
mkdirSync(dir, { recursive: true });

const SECTIONS = [
  { label: '漫画构建', key: 'comic', extra: async (page) => {
    const link = page.locator('a[href^="/comic/"]').first();
    if (await link.count()) { await link.click(); await page.waitForTimeout(1200); }
  }},
  { label: '有声漫画', key: 'dub' },
  { label: '脚本构建', key: 'script' },
  { label: '动画生成', key: 'animate' },
  { label: '模型管理', key: 'models' },
  { label: '提示词库', key: 'prompts' },
  { label: '动捕', key: 'mocap' },
  { label: 'Remix', key: 'remix' },
  { label: '单次生成', key: 'jobs' },
  { label: '云端生成', key: 'cloud' },
];

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage();
const errors = [];
const report = [];

page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

try {
  await page.goto(process.env.WS_TEST_URL || 'http://127.0.0.1:3000');
  await page.setViewportSize({ width: 1440, height: 960 });

  for (const section of SECTIONS) {
    await page.getByRole('tab', { name: section.label, exact: true }).click();
    await page.waitForTimeout(800);
    if (section.extra) await section.extra(page);
    const filename = `${section.key}-1440.png`;
    await page.screenshot({ path: `${dir}/${filename}`, fullPage: true });

    const facts = await page.evaluate(() => {
      const visible = [...document.querySelectorAll('body *')].filter(
        (e) => e.getClientRects().length && [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim()),
      );
      const sizes = [...new Set(visible.map((e) => Number.parseFloat(getComputedStyle(e).fontSize)))].sort((a, b) => a - b);
      return { sizes, overflow: document.documentElement.scrollWidth > innerWidth };
    });
    report.push({ section: section.key, label: section.label, ...facts });

    if (stage === 'after') {
      assert(facts.sizes.every((n) => n >= 12), JSON.stringify({ section: section.key, facts }));
      assert(facts.sizes.length <= 4, JSON.stringify({ section: section.key, facts }));
      assert.equal(facts.overflow, false, section.key);
    }

    if (section.extra) {
      await page.getByRole('tab', { name: section.label, exact: true }).click();
      await page.waitForTimeout(400);
    }
  }

  assert.deepEqual(errors, []);
  writeFileSync(`${dir}/report.json`, JSON.stringify(report, null, 2));
  console.log(`PASS de-slop round2 ${stage}:`, report.map((r) => `${r.key ?? r.section} sizes=${r.sizes.length}`).join(', '));
} finally {
  await browser.close();
}