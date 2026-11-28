import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-pagination-browser-'));
const port = '3097';
const base = 'http://127.0.0.1:' + port;
const evidence = 'tests/review-evidence/recent-jobs-pagination';
fs.cpSync('../scripts/comic', path.join(root, 'scripts/comic'), { recursive: true });
fs.mkdirSync(evidence, { recursive: true });
const server = spawn(process.execPath, ['packages/web/server.mjs', '--no-reconcile', '--desktop-stdio'], {
  env: { ...process.env, PORT: port, LOCAL_AI_HOME: root }, windowsHide: true,
});
let browser;
try {
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await fetch(base + '/api/workstation-instance')).ok) break; } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1160, height: 800 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  const date = new Date().toISOString();
  const jobs = Array.from({ length: 120 }, (_, index) => ({
    id: 'test-' + (index + 1), type: 'image', status: 'succeeded', createdAt: date,
    input: { positive: 'Prompt ' + (index + 1) }, output: { files: ['image-' + (index + 1) + '.png'] },
  }));
  await page.route('**/api/media?*', route => route.fulfill({ contentType: 'image/gif',
    body: Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==', 'base64') }));
  await page.route('**/api/jobs?*', route => {
    const params = new URL(route.request().url()).searchParams;
    const start = jobs.findIndex(job => job.id === params.get('beforeId')) + 1;
    const rows = jobs.slice(start, start + Number(params.get('limit')));
    return route.fulfill({ json: { total: jobs.length, jobs: rows,
      next: start + rows.length < jobs.length ? { id: rows.at(-1).id, createdAt: date } : null } });
  });
  const isRefresh = response => response.url() === base + '/api/jobs?limit=50';
  await page.goto(base + '/#/ws/jobs');
  const more = page.getByRole('button', { name: '加载更多（50 条）' });
  await more.click();
  await page.getByRole('img', { name: 'image-51.png', exact: true }).click();
  const preview = page.getByRole('dialog');
  await preview.getByText('51 / 100', { exact: true }).waitFor();
  await page.screenshot({ path: evidence + '/01-preview-51.png' });
  const refreshed = page.waitForResponse(isRefresh);
  for (let count = 0; count < 3; count++) await preview.getByRole('button', { name: '下一张' }).click();
  await refreshed;
  // Wait for a second poll as well, so the first poll's React update has run.
  await page.waitForResponse(isRefresh);
  assert.equal(await preview.count(), 1, '后台刷新不能关闭第 51 条以后的预览');
  assert.equal(await preview.getByText('54 / 100', { exact: true }).count(), 1);
  await page.screenshot({ path: evidence + '/02-after-poll.png' });
  await preview.getByRole('button', { name: '关闭全屏预览' }).click();
  assert.equal(await page.getByRole('checkbox', { name: /^选择作业 test-/ }).count(), 100);
  await more.click();
  await page.getByRole('checkbox', { name: '选择作业 test-120', exact: true }).waitFor();
  assert.equal(await page.getByRole('checkbox', { name: /^选择作业 test-/ }).count(), 120);
  await page.screenshot({ path: evidence + '/03-next-batch.png' });
  assert.deepEqual(errors, []);
  console.log('PASS preview survives background polling and pagination resumes at the next batch');
} finally {
  await browser?.close();
  if (server.exitCode === null) {
    server.stdin.end('shutdown\n');
    await once(server, 'exit');
  }
  const resolvedRoot = fs.realpathSync(root);
  if (path.dirname(resolvedRoot) === fs.realpathSync(os.tmpdir()) && path.basename(resolvedRoot).startsWith('ws-pagination-browser-')) {
    fs.rmSync(resolvedRoot, { recursive: true, force: true });
  }
}
