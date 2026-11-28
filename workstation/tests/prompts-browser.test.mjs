import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
import { chromium } from 'playwright';

// Real page -> real HTTP route -> real temporary JSON library; only unrelated overview is a fixture.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-prompts-browser-'));
const hostFile = path.join(dir, 'host.mjs');
await build({ stdin: { contents: `export {handlePrompts} from './packages/plugin/src/host/prompts-route.ts'; export {PromptStore} from './packages/core/src/prompts/store.ts';`, resolveDir: process.cwd() }, bundle: true, platform: 'node', format: 'esm', outfile: hostFile });
const { handlePrompts, PromptStore } = await import(pathToFileURL(hostFile).href);
const legacy = path.join(dir, 'legacy.json');
const legacyRaw = JSON.stringify({ character: { test: 'legacy character' }, style: { cel: 'cel shading' }, negative: { bad: 'bad hands' }, scene: { hall: 'concert hall' }, _persona: { positive: 'solo' }, model: { version: 'ignored' } });
fs.writeFileSync(legacy, legacyRaw);
const store = new PromptStore(path.join(dir, 'prompts.json'), legacy);
const base = { name: '初音舞台', text: 'miku, singing on stage', polarity: 'positive', categories: { work: ['Vocaloid'], character: ['Miku'], plot: ['舞台'] }, tags: ['常用', 'comic:stage'], note: '', source: '人工', constraints: {} };
const mutate = command => { const v = store.read(); return store.mutate({ revision: v.library.revision, etag: v.etag }, command); };
let v = mutate({ action: 'create', content: base }); const id = v.library.entries[0].id;
mutate({ action: 'publish', id });
mutate({ action: 'create', content: { ...base, name: '傍晚背景', text: 'sunset over hills', categories: { work: ['其他'], character: [], plot: ['告别'] }, tags: ['背景', 'comic:sunset'] } });

const cssFile = path.join(dir, 'styles.css');
execFileSync(process.execPath, ['node_modules/@tailwindcss/cli/dist/index.mjs', '-i', 'packages/plugin/src/client/styles.css', '-o', cssFile, '--minify'], { stdio: 'pipe' });
// Match the plugin build's token scoping: aliases are provided by the surrounding window/host.
const css = fs.readFileSync(cssFile, 'utf8').replace('@layer theme{:root,:host{', '@layer theme{.ws-app,.ws-scope{');
const bundle = await build({ stdin: { contents: `import React from 'react'; import {createRoot} from 'react-dom/client'; import {WorkstationApp} from './packages/ui/src/app/workstation-app.tsx'; import {setApiBase} from './packages/ui/src/api.ts'; setApiBase('/dsh-local/ws'); createRoot(document.getElementById('root')).render(<WorkstationApp standalone/>);`, loader: 'tsx', resolveDir: process.cwd() }, bundle: true, write: false, platform: 'browser', format: 'iife', jsx: 'automatic', plugins: [{ name: 'unrelated-overview', setup(b) { b.onResolve({ filter: /\/hub-index$/ }, () => ({ path: 'overview', namespace: 'fixture' })); b.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({ contents: `export default function Overview(){return null}` })); } }] });
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const pathname = url.pathname.replace(/^\/dsh-local\/ws/, '');
  if (await handlePrompts(req, res, pathname, store)) return;
  if (url.pathname === '/app.js') { res.setHeader('content-type', 'application/javascript'); res.end(bundle.outputFiles[0].text); return; }
  if (url.pathname === '/styles.css') { res.setHeader('content-type', 'text/css'); res.end(css); return; }
  if (pathname === '/services') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ ok: true, root: dir, services: [] })); return; }
  if (pathname.endsWith('/jobs')) { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ ok: true, jobs: [], total: 0 })); return; }
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.end('<!doctype html><html lang="zh-CN"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/styles.css"><style>html,body,#root{height:100%;margin:0}body{font-family:system-ui}</style></head><body><div id="root" class="ws-window"><script src="/app.js"></script></div></body></html>');
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] });
const page = await context.newPage();
const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('dialog', d => d.accept());
fs.mkdirSync('tests/review-evidence', { recursive: true });
let screenshots = 0;
const shot = async name => { await page.screenshot({ path: `tests/review-evidence/prompts-${name}.png`, fullPage: true }); screenshots++; };
const panel = page.locator('#ws-section-panel-prompts');
const list = panel.getByRole('region', { name: '词条列表' });
const detail = panel.getByRole('region', { name: '词条详情' });
const status = text => panel.getByText(text, { exact: false }).first().waitFor();
const waitSaved = async text => { await detail.getByRole('button', { name: '保存草稿', exact: true }).click(); await status('草稿已保存'); if (text) assert.equal(store.read().library.entries.find(e => e.id === id).text, text); };
try {
  await page.goto(origin + '/#/ws/prompts'); await list.getByRole('button', { name: /初音舞台/ }).waitFor();
  const tabs = page.getByRole('tablist', { name: '工作站分区' }).getByRole('tab');
  assert.deepEqual(await tabs.allTextContents(), ['概览','单次生成','脚本构建','漫画构建','有声漫画','动画生成','动捕','Remix','云端生成','模型管理','工作站设置','提示词库']);
  assert.equal(await tabs.nth(11).getAttribute('aria-selected'), 'true');
  assert.equal(await list.getByRole('button').count(), 2); await shot('01-list');
  console.log('PASS prompts browser: fixed tenth section; real list renders 2 entries without runtime service tabs');

  await panel.getByLabel('搜索名称或正文').fill('sunset'); assert.equal(await list.getByRole('button').count(), 1); await shot('02-search');
  await panel.getByLabel('搜索名称或正文').fill('');
  await panel.getByLabel('Vocaloid').check(); assert.equal(await list.getByRole('button').count(), 1);
  await panel.getByLabel('sunset').check(); assert.equal(await list.getByRole('button').count(), 0);
  await panel.getByRole('button', { name: '清除筛选' }).click(); await panel.getByLabel('标签精确筛选').fill('背景'); assert.equal(await list.getByRole('button').count(), 1);
  await shot('03-filters'); await panel.getByRole('button', { name: '清除筛选' }).click();
  console.log('PASS prompts browser: body substring, category intersection, exact tag filtering');

  await list.getByRole('button', { name: /初音舞台/ }).click();
  /* 复制登记页签带次数徽标，可访问名是「复制登记 0」，不能用 exact */
  const editTab = name => detail.getByRole('tab', name === '复制登记' ? { name: /复制登记/ } : { name, exact: true });
  await editTab('正文').click();
  await detail.getByLabel('正文', { exact: true }).fill(''); await detail.getByRole('button', { name: '保存草稿', exact: true }).click(); await status('正文不能为空'); await shot('04-validation');
  await detail.getByLabel('正文', { exact: true }).fill('miku, new draft'); await waitSaved('miku, new draft');
  assert.equal(store.read().library.entries.find(e => e.id === id).published.text, base.text); await shot('05-draft');
  console.log('PASS prompts browser: readable empty-body validation; editor persists draft, published snapshot unchanged');

  await detail.getByRole('button', { name: '发布当前草稿' }).click(); await detail.getByRole('button', { name: '转为草稿' }).waitFor();
  assert.equal(store.read().library.entries.find(e => e.id === id).published.text, 'miku, new draft'); await shot('06-published');
  await detail.getByRole('button', { name: '转为草稿' }).click(); await detail.getByRole('button', { name: '发布当前草稿' }).waitFor();
  await detail.getByRole('button', { name: '锁定', exact: true }).click(); await detail.getByRole('button', { name: '解锁', exact: true }).waitFor(); assert.equal(await detail.getByLabel('正文', { exact: true }).isDisabled(), true); await shot('07-locked');
  await detail.getByRole('button', { name: '解锁', exact: true }).click(); await detail.getByRole('button', { name: '锁定', exact: true }).waitFor();
  console.log('PASS prompts browser: draft/published transitions and locking protect editor');

  await editTab('复制登记').click();
  await detail.getByLabel('登记去向（用户登记，可选）').fill('测试漫画 A');
  await detail.getByLabel('我已了解警告与未验证提示，仍要复制').check();
  await detail.getByRole('button', { name: '复制并登记' }).click(); await status('已复制，模块内复制次数已登记');
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'miku, new draft');
  assert.equal(store.read().library.copies.length, 1); assert.equal(store.read().library.copies[0].destination, '测试漫画 A'); await shot('08-copy');
  await editTab('正文').click();
  await detail.getByLabel('正文', { exact: true }).fill('independent next draft'); await waitSaved('independent next draft');
  await editTab('复制登记').click();
  await status('登记可能已过期');
  await detail.getByLabel('复制版本').selectOption('draft'); await detail.getByLabel('复制格式').selectOption('snapshot'); await detail.getByLabel('我已了解警告与未验证提示，仍要复制').check();
  await detail.getByRole('button', { name: '复制并登记' }).click(); await status('已复制，模块内复制次数已登记');
  const snapshot = JSON.parse(await page.evaluate(() => navigator.clipboard.readText())); assert.equal(snapshot.id, id); assert.equal(snapshot.text, 'independent next draft'); assert.equal(store.read().library.copies.length, 2); await shot('09-snapshot');
  console.log('PASS prompts browser: real clipboard text + self-contained draft snapshot; two user registrations; stale destination warning');

  await panel.getByRole('button', { name: '新建词条' }).click();
  await editTab('基本').click(); await detail.getByLabel('名称', { exact: true }).fill('新增词条');
  await editTab('正文').click(); await detail.getByLabel('正文', { exact: true }).fill('fresh prompt');
  await detail.getByRole('button', { name: '保存草稿', exact: true }).click(); await list.getByRole('button', { name: /新增词条/ }).waitFor(); await shot('10-created');
  assert.equal(store.read().library.entries.length, 3);
  await editTab('复制登记').click();
  assert.equal(await detail.getByRole('button', { name: '复制并登记' }).isDisabled(), true);
  await detail.getByRole('button', { name: '归档词条' }).click(); await status('已保存'); assert.equal(await list.getByRole('button', { name: /新增词条/ }).count(), 0);
  await panel.getByLabel('查看归档').check(); await list.getByRole('button', { name: /新增词条/ }).click(); await shot('11-archive');
  await detail.getByRole('button', { name: '恢复词条' }).click(); await status('已保存'); await panel.getByLabel('查看归档').uncheck();
  console.log('PASS prompts browser: create, archive and restore persist without touching copied material');

  await list.getByRole('button', { name: /初音舞台/ }).click();
  const beforeRollback = store.read().library.revision;
  const target = store.backups().find(b => store.backup(b.name).entries.find(e => e.id === id)?.text === base.text && store.backup(b.name).entries.length === 2);
  assert.ok(target);
  await panel.getByRole('button', { name: '备份与回滚', exact: true }).click(); await panel.getByLabel('选择备份').selectOption(target.name);
  await panel.getByRole('button', { name: '确认整库回滚' }).waitFor();
  await panel.getByText('查看词条字段差异', { exact: true }).click();
  assert.match(await panel.getByRole('region', { name: '备份与回滚' }).textContent(), /independent next draft/);
  await shot('12-backup-preview');
  await panel.getByRole('button', { name: '确认整库回滚' }).click(); await status('已保存');
  assert.equal(store.read().library.entries.find(e => e.id === id).text, base.text); assert.equal(store.read().library.revision, beforeRollback + 1);
  assert.ok(store.backups().some(b => b.revision === beforeRollback)); await shot('13-rollback');
  console.log('PASS prompts browser: backup list, difference preview, confirmed whole-library rollback; pre-restore backup preserved');

  await panel.getByRole('button', { name: '导入旧库', exact: true }).click(); await panel.getByRole('button', { name: '预览导入数量与冲突' }).click(); await status('共 4 条'); await shot('14-import-preview');
  await panel.getByRole('button', { name: '确认导入（不覆盖冲突）' }).click(); await status('已保存');
  assert.equal(store.read().library.entries.filter(e => e.importKey).length, 4);
  await panel.getByRole('button', { name: '预览导入数量与冲突' }).click(); await status('来源冲突 4 条');
  assert.equal(fs.readFileSync(legacy, 'utf8'), legacyRaw);
  console.log('PASS prompts browser: import preview and confirmation; repeated import exposes 4 conflicts; legacy source unchanged');

  await panel.getByRole('button', { name: '导入旧库', exact: true }).click();
  await list.getByRole('button', { name: /初音舞台/ }).click();
  await editTab('基本').click();
  await detail.getByLabel('名称', { exact: true }).fill('切换保留输入');
  await tabs.nth(0).click(); await tabs.nth(11).click(); assert.equal(await detail.getByLabel('名称', { exact: true }).inputValue(), '切换保留输入');
  await detail.getByRole('button', { name: '保存草稿', exact: true }).click(); await status('草稿已保存');
  await page.setViewportSize({ width: 390, height: 844 }); await panel.locator('.overflow-auto').first().evaluate(e => e.scrollTop = 0); await shot('15-mobile');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.emulateMedia({ colorScheme: 'dark' }); await shot('16-mobile-dark');
  await page.setViewportSize({ width: 1440, height: 1000 }); await shot('17-desktop-dark');
  assert.deepEqual(errors, []);
  console.log(`PASS prompts browser: tab switching retains unsaved editor; mobile has no document overflow; light/dark evidence; console errors=0; screenshots=${screenshots}`);
} finally { await browser.close(); await new Promise(r => server.close(r)); fs.rmSync(dir, { recursive: true, force: true }); }
