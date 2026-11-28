/**
 * 复现「端口已开但页面未就绪」：停 ComfyUI → 启动 → 等 ready 后再挂 iframe。
 * 运行：node tests/service-tab-ready-browser.test.mjs
 * 需要先 build 并在 3000 端口起工作站。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from 'playwright';

const BASE = 'http://127.0.0.1:3000';
const OUT = path.resolve('D:/Local_AI/out');
fs.mkdirSync(OUT, {recursive: true});

async function api(method, pathname) {
  const res = await fetch(`${BASE}${pathname}`, {method});
  return {status: res.status, data: await res.json().catch(() => null)};
}

async function waitComfyListening(listening, ms = 60_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const {data} = await api('GET', '/api/services');
    const comfy = data?.services?.find(s => s.id === 'comfyui');
    if (!!comfy?.listening === listening) return comfy;
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error(`comfyui listening=${listening} 超时`);
}

const {status: stopStatus} = await api('POST', '/api/services/comfyui/stop');
console.log('stop comfyui →', stopStatus);
await waitComfyListening(false);

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
  ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const browser = await chromium.launch({headless: true, ...(executablePath ? {executablePath} : {})});
const page = await browser.newPage();

try {
  await page.goto(BASE);
  await page.locator('#ws-section-service-comfyui').click();
  const panel = page.locator('#ws-section-panel-service-comfyui');
  await panel.getByRole('button', {name: '启动', exact: true}).waitFor({timeout: 30_000});
  await panel.getByRole('button', {name: '启动', exact: true}).click();

  let sawWarming = false;
  try {
    await panel.getByText(/端口 8188 已打开，等待页面就绪/).waitFor({timeout: 120_000});
    sawWarming = true;
  } catch {
    console.log('注：未看到等待就绪文案（可能端口与 HTTP 几乎同时就绪）');
  }
  if (sawWarming) {
    assert.equal(await panel.locator('iframe').count(), 0, '等待就绪期间不应挂 iframe');
  }

  const frame = panel.locator('iframe');
  await frame.waitFor({timeout: 120_000});

  let comfyReady = false;
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    for (const f of page.frames()) {
      if (!f.url().includes(':8188')) continue;
      const hasMenu = await f.evaluate(() => !!document.querySelector('.comfy-menu')).catch(() => false);
      const bodyLen = await f.evaluate(() => document.body?.innerText?.length ?? 0).catch(() => 0);
      if (hasMenu || bodyLen > 500) { comfyReady = true; break; }
    }
    if (comfyReady) break;
    await page.waitForTimeout(2000);
  }
  assert.ok(comfyReady, 'iframe 内容应为完整 ComfyUI，而非启动 logo');

  await page.screenshot({path: path.join(OUT, 'svc-tab-fixed.png'), fullPage: true});
  console.log(`PASS service-tab-ready: warming=${sawWarming} → iframe → 完整 UI`);
} finally {
  await browser.close();
}