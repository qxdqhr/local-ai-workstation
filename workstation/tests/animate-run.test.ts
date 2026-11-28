/**
 * 动画页的「组」语义。运行：node tests/animate-run.test.ts
 *
 * 要守住的三件事：
 *   1. GET /comic/<proj>/animate?run=X 读的是 X 那一组的分格和 animate.json；
 *      同时把基准计数与各组清单一起发回去，动画页才能自己换组。
 *   2. PUT 带 run 时**只写这一组**的 animate.json，别落回基准。
 *   3. 提交动画作业（createJob）必须把 specPath / projectDir 指到那一组 ——
 *      否则出片用的是基准的图，正是「选了变体组还是拿基准」的 bug。
 *
 * 回归方向很尴尬：跑出来的 mp4 是「一部漫画」，不看成片根本分不出是哪组，
 * 所以只能在路径这一层断言。
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/*
 * 必须在**任何 core 模块被加载之前**把根目录指到临时目录：
 * store.ts 在模块加载时就把 PATHS.jobsDir 抓成常量了，
 * 这些 import 是静态的话，configureCore 再改也会写进真实的 data/jobs。
 */
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-animate-run-'));
process.env.LOCAL_AI_HOME = root;

const { configureCore, resetCoreConfig } = await import('../packages/core/src/config.ts');
configureCore({ root, workstation: root });
const { comicAnimateGet, comicAnimatePut, comicRunsPost } = await import('../packages/core/src/comic/http.ts');
const { dubProjectGet, dubMediaGet } = await import('../packages/core/src/dub/http.ts');
const { createJob } = await import('../packages/core/src/create-job.ts');
const { dispose } = await import('../packages/core/src/queue.ts');

const project = 'demo';
const run = 'ink-20261116-120000';
const baseDir = path.join(root, 'projects', 'comic', project);
const runDir = path.join(baseDir, 'runs', run);

function writeSpec(dir: string, title: string) {
  fs.mkdirSync(path.join(dir, 'panels'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'layout.json'), JSON.stringify({ panel_size: [600, 780] }));
  fs.writeFileSync(
    path.join(dir, 'comic.json'),
    JSON.stringify(
      {
        title,
        character_tag: 'castle',
        style_tag: 'ink',
        negative_tag: 'normal',
        panels: [
          { id: 'p01', scene: '门口的少女' },
          { id: 'p02', scene: '楼梯上的少女' },
        ],
        pages: [{ page: 1, caption: '第 1 页', panels: ['p01', 'p02'] }],
      },
      null,
      1,
    ),
    'utf8',
  );
}

// 基准两格都有图；变体组只有 p01 —— 两组必须看起来不一样，否则断言没有区分力
writeSpec(baseDir, '演示');
writeSpec(runDir, '演示 · 墨线');
const png = Buffer.from('89504e470d0a1a0a', 'hex');
fs.writeFileSync(path.join(baseDir, 'panels', 'p01.png'), png);
fs.writeFileSync(path.join(baseDir, 'panels', 'p02.png'), png);
fs.writeFileSync(path.join(runDir, 'panels', 'p01.png'), png);

async function get(runId: string | null) {
  const query = runId === null ? '' : `?run=${encodeURIComponent(runId)}`;
  const response = await comicAnimateGet(new Request(`http://127.0.0.1/comic/${project}/animate${query}`), project);
  assert.equal(response.status, 200, `GET ${query} 应该 200`);
  return (await response.json()) as {
    run: string | null;
    panels: { id: string; ready: boolean; imageRel: string | null }[];
    pages: { number: number; panels: string[]; imageRel: string | null }[];
    base: { panelCount: number; generated: number };
    runs: { id: string; generated: number; panelCount: number }[];
  };
}

fs.mkdirSync(path.join(baseDir, 'pages_video'), { recursive: true });
fs.writeFileSync(path.join(baseDir, 'pages_video', 'page_01.png'), png);

const baseView = await get(null);
assert.deepEqual(baseView.pages, [{ number: 1, panels: ['p01', 'p02'], imageRel: 'pages_video/page_01.png' }]);
assert.equal(baseView.run, null);
assert.deepEqual(baseView.panels.map((panel) => panel.ready), [true, true]);
assert.equal(baseView.base.generated, 2);
assert.equal(baseView.runs.length, 1, '基准视图也要看到变体组清单');
assert.equal(baseView.runs[0].id, run);

const runView = await get(run);
assert.equal(runView.run, run);
assert.deepEqual(runView.pages, [{ number: 1, panels: ['p01', 'p02'], imageRel: null }]);
assert.deepEqual(runView.panels.map((panel) => panel.ready), [true, false], '变体组只有 p01 有图');
assert.equal(runView.panels[0].imageRel, 'panels/p01.png', '图相对这一组目录，前端拼 URL 要带同一个 run');
assert.equal(runView.base.generated, 2, '基准计数不随 ?run= 变');
assert.deepEqual(runView.runs.map((item) => [item.id, item.generated]), [[run, 1]]);

async function setDefault(value: string | null) {
  return comicRunsPost(new Request(`http://127.0.0.1/comic/${project}/runs`, {
    method: 'POST', body: JSON.stringify({ action: 'setDefault', run: value }),
  }), project);
}
assert.equal((await setDefault(run)).status, 200);
assert.equal((await get(null)).run, run);
assert.equal((await get('')).run, null, '动画仍能明确切回基准');
assert.equal((await setDefault('missing')).status, 400);
assert.equal((await dubProjectGet(project).json()).run, run);
for (const [dir, label] of [[baseDir, 'base'], [runDir, 'variant']]) {
  fs.mkdirSync(path.join(dir, 'dub'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'dub', 'video_bubble.mp4'), label);
}
const mediaUrl = `http://127.0.0.1/dub/${project}/media?file=video_bubble.mp4`;
assert.equal(await dubMediaGet(new Request(mediaUrl), project).text(), 'variant');
assert.equal(await dubMediaGet(new Request(mediaUrl + '&run='), project).text(), 'base');
assert.equal((await setDefault(null)).status, 200);
assert.equal((await get(null)).run, null);
assert.equal((await dubProjectGet(project).json()).run, null);

const intro = {
  enabled: true, text: '序幕', seconds: 2, fontSize: 56, color: '#fefefe', background: '#112233',
  horizontal: 'left', vertical: 'top',
};

// PUT 带 run → 只写这一组
const saved = await comicAnimatePut(
  new Request(`http://127.0.0.1/comic/${project}/animate?run=${encodeURIComponent(run)}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ seconds: 3.5, finish: { intro, sfx: true }, audio: { speed: 1.2 } }),
  }),
  project,
);
assert.equal(saved.status, 200);
assert.equal(JSON.parse(fs.readFileSync(path.join(runDir, 'animate.json'), 'utf8')).seconds, 3.5);
assert.equal(fs.existsSync(path.join(baseDir, 'animate.json')), false, '不能把变体组的参数写进基准');

// 提交作业 → 作业锁定的必须是这一组的目录
const job = await createJob(
  new Request('http://127.0.0.1/jobs', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'animate', project, run, panels: ['p01'] }),
  }),
);
assert.equal(job.input.run, run);
assert.deepEqual((job.input.finish as { intro: unknown }).intro, intro);
assert.equal((job.input.audio as { speed: number }).speed, 1.2);
assert.equal(job.input.specPath, path.join(runDir, 'comic.json'));
assert.equal(job.input.projectDir, runDir);

await dispose();
resetCoreConfig();
fs.rmSync(root, { recursive: true, force: true });
console.log('animate-run: 全部通过');
