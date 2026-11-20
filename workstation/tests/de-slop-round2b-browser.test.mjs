import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const stage = process.argv[2] || 'after';
const dir = `tests/review-evidence/de-slop/round2b/${stage}`;
mkdirSync(dir, { recursive: true });

/** 等加载文案消失，并可选等待内容选择器 */
async function waitContent(page, ready) {
  const loading = page.getByText(/^(读取|加载|正在读取)/);
  for (let i = 0; i < 40; i++) {
    if ((await loading.count()) === 0) break;
    await page.waitForTimeout(250);
  }
  if (ready) await ready(page);
  await page.waitForTimeout(400);
}

const SECTIONS = [
  {
    label: '漫画构建', key: 'comic', state: 'content',
    ready: async (page) => {
      const link = page.locator('a[href^="/comic/"]').first();
      if (await link.count()) {
        await link.click();
        await waitContent(page);
        await page.locator('.comic-shell, [role="tablist"][aria-label*="漫画"]').first().waitFor({ timeout: 15000 }).catch(() => {});
      } else {
        await page.getByText(/还没有漫画项目/).waitFor({ timeout: 5000 }).catch(() => {});
      }
    },
    reset: async (page) => page.getByRole('tab', { name: '漫画构建', exact: true }).click(),
  },
  {
    label: '有声漫画', key: 'dub', state: 'content',
    ready: async (page) => {
      await page.getByText(/还没有漫画项目|格$/).first().waitFor({ timeout: 15000 }).catch(() => {});
    },
  },
  {
    label: '脚本构建', key: 'script', state: 'content',
    ready: async (page) => {
      const link = page.locator('a[href^="/script/"]').first();
      if (await link.count()) {
        await link.click();
        await waitContent(page);
        await page.locator('[data-script-editor]').waitFor({ timeout: 15000 });
      } else {
        await page.getByText(/还没有脚本/).waitFor({ timeout: 5000 }).catch(() => {});
      }
    },
    reset: async (page) => page.getByRole('tab', { name: '脚本构建', exact: true }).click(),
  },
  {
    label: '动画生成', key: 'animate', state: 'content',
    ready: async (page) => {
      const link = page.locator('a[href^="/animate/"]').first();
      if (await link.count()) {
        await link.click();
        await waitContent(page);
      } else {
        await page.getByText(/还没有漫画项目/).waitFor({ timeout: 5000 }).catch(() => {});
      }
    },
    reset: async (page) => page.getByRole('tab', { name: '动画生成', exact: true }).click(),
  },
  {
    label: '模型管理', key: 'models', state: 'content',
    ready: async (page) => {
      await page.getByText(/底模|读取底模/).first().waitFor({ timeout: 15000 });
      await page.getByText('读取底模…').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
    },
  },
  {
    label: '提示词库', key: 'prompts', state: 'content',
    ready: async (page) => {
      await page.getByRole('heading', { name: '分类' }).waitFor({ timeout: 15000 });
      await page.getByText('正在读取提示词库…').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
    },
  },
  {
    label: '动捕', key: 'mocap', state: 'content',
    ready: async (page) => {
      await page.getByRole('heading', { name: '硬件与适用范围' }).waitFor({ timeout: 20000 });
    },
  },
  {
    label: 'Remix', key: 'remix', state: 'content',
    ready: async (page) => {
      await page.getByRole('heading', { name: '环境自检' }).waitFor({ timeout: 15000 });
    },
  },
  {
    label: '单次生成', key: 'jobs', state: 'content',
    ready: async (page) => {
      await page.getByRole('heading', { name: '单次作业' }).waitFor({ timeout: 10000 });
      await page.getByText('读取服务…').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
      await page.getByText('读取中…').waitFor({ state: 'hidden', timeout: 15000 }).catch(() => {});
    },
  },
  {
    label: '云端生成', key: 'cloud', state: 'content',
    ready: async (page) => {
      await page.getByRole('heading', { name: '云端生成' }).waitFor({ timeout: 10000 });
    },
  },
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
    await waitContent(page, section.ready);
    await page.screenshot({ path: `${dir}/${section.key}-1440.png`, fullPage: true });

    const onLoading = (await page.getByText(/^(读取|加载|正在读取)/).count()) > 0;
    const facts = await page.evaluate(() => {
      const visible = [...document.querySelectorAll('body *')].filter(
        (e) => e.getClientRects().length && [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim()),
      );
      const sizes = [...new Set(visible.map((e) => Number.parseFloat(getComputedStyle(e).fontSize)))].sort((a, b) => a - b);
      return { sizes, overflow: document.documentElement.scrollWidth > innerWidth };
    });
    report.push({ section: section.key, label: section.label, state: section.state, loadingVisible: onLoading, ...facts });

    if (stage === 'after') {
      assert(!onLoading, `${section.key} still showing loading text`);
      assert(facts.sizes.every((n) => n >= 12), JSON.stringify({ section: section.key, facts }));
      assert(facts.sizes.length <= 4, JSON.stringify({ section: section.key, facts }));
      assert.equal(facts.overflow, false, section.key);
    }

    if (section.reset) await section.reset(page);
  }

  assert.deepEqual(errors, []);
  writeFileSync(`${dir}/report.json`, JSON.stringify(report, null, 2));
  console.log(`PASS de-slop round2b ${stage}:`, report.map((r) => `${r.section} loading=${r.loadingVisible} sizes=${r.sizes.length}`).join(', '));
} finally {
  await browser.close();
}