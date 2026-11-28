import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

function restoreLocalAiHome(prev: string | undefined) {
  if (prev === undefined) delete process.env.LOCAL_AI_HOME;
  else process.env.LOCAL_AI_HOME = prev;
}

function tempProject(root: string, name: string) {
  const projectDir = path.join(root, 'projects', 'comic', name);
  fs.mkdirSync(path.join(projectDir, 'animate'), { recursive: true });
  fs.mkdirSync(path.join(projectDir, 'pages'), { recursive: true });
  const video = path.join(projectDir, 'animate', 'x.hot.mp4');
  fs.writeFileSync(video, 'fake');
  const cover = path.join(projectDir, 'pages', 'page_01.png');
  fs.writeFileSync(cover, 'png');
  fs.writeFileSync(
    path.join(projectDir, 'script.json'),
    JSON.stringify({
      title: '仪式不赖',
      theme: '咲季把试听二手音乐盒搞成严肃仪式。',
      source: { title: 'CS2新音乐盒试听', kind: 'hot-topic' },
    }, null, 2),
    'utf8',
  );
  return video;
}

test('buildMeta：反查项目并填标题/标签/简介/封面', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-publish-meta-'));
  const prevHome = process.env.LOCAL_AI_HOME;
  process.env.LOCAL_AI_HOME = root;
  const { configureCore, resetCoreConfig } = await import('../packages/core/src/config.ts');
  configureCore({ root, workstation: path.join(root, 'ws') });
  const { buildMeta } = await import('../packages/core/src/publish/meta.ts');
  try {
    const video = tempProject(root, 'hot-test-001');
    const meta = buildMeta(video);
    assert.equal(meta.title, '仪式不赖');
    assert.equal(meta.projectName, 'hot-test-001');
    assert.ok(meta.desc.includes('咲季把试听二手音乐盒搞成严肃仪式'));
    assert.ok(meta.desc.includes('素材来源：CS2新音乐盒试听'));
    assert.ok(meta.desc.includes('本片由 AI 生成'));
    assert.ok(meta.tags.includes('学园偶像大师'));
    assert.ok(meta.tags.includes('AI漫画'));
    assert.ok(meta.tags.includes('短漫'));
    assert.ok(fs.existsSync(meta.coverPath));
    assert.ok(meta.coverPath.endsWith('page_01.png'));
  } finally {
    resetCoreConfig();
    restoreLocalAiHome(prevHome);
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('extractHotTags：热点标题抽出 2~3 个非空且不与固定标签重复', async () => {
  const { extractHotTags } = await import('../packages/core/src/publish/meta.ts');
  const { FIXED_TAGS } = await import('../packages/core/src/publish/types.ts');
  const tags = extractHotTags('CS2新音乐盒试听');
  assert.ok(tags.length >= 2 && tags.length <= 3);
  for (const tag of tags) {
    assert.ok(tag.length > 0);
    assert.ok(!(FIXED_TAGS as readonly string[]).includes(tag));
  }
});

test('startPublish 必须 confirm:true', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-publish-confirm-'));
  const prevHome = process.env.LOCAL_AI_HOME;
  process.env.LOCAL_AI_HOME = root;
  const { configureCore, resetCoreConfig } = await import('../packages/core/src/config.ts');
  configureCore({ root, workstation: path.join(root, 'ws') });
  const { addRecord } = await import('../packages/core/src/publish/store.ts');
  const { startPublish } = await import('../packages/core/src/publish/jobs.ts');
  try {
    const video = tempProject(root, 'hot-confirm');
    const record = addRecord({
      id: 'pub-test-confirm',
      provider: 'bilibili',
      videoPath: video,
      projectName: 'hot-confirm',
      title: 't',
      tags: ['学园偶像大师'],
      desc: 'd',
      coverPath: '',
      visibility: 'public',
      status: 'draft',
      bvid: '',
      error: '',
      attempts: 0,
    });
    await assert.rejects(() => startPublish(record.id, { confirm: false }), /confirm/);
    await assert.rejects(() => startPublish(record.id, {}), /confirm/);
  } finally {
    resetCoreConfig();
    restoreLocalAiHome(prevHome);
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('todayCount 超 dailyLimit 时 startPublish 抛错', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ws-publish-limit-'));
  const prevHome = process.env.LOCAL_AI_HOME;
  process.env.LOCAL_AI_HOME = root;
  const { configureCore, resetCoreConfig } = await import('../packages/core/src/config.ts');
  configureCore({ root, workstation: path.join(root, 'ws') });
  const { addRecord, todayCount } = await import('../packages/core/src/publish/store.ts');
  const { savePublishSettings } = await import('../packages/core/src/publish/settings.ts');
  const { startPublish } = await import('../packages/core/src/publish/jobs.ts');
  try {
    savePublishSettings({ dailyLimit: 2 });
    const video = tempProject(root, 'hot-limit');
    const now = new Date().toISOString();
    addRecord({
      id: 'pub-limit-1',
      provider: 'bilibili',
      videoPath: video,
      projectName: 'hot-limit',
      title: 'a',
      tags: [],
      desc: '',
      coverPath: '',
      visibility: 'public',
      status: 'submitted',
      bvid: '',
      error: '',
      attempts: 1,
      createdAt: now,
      updatedAt: now,
    });
    addRecord({
      id: 'pub-limit-2',
      provider: 'bilibili',
      videoPath: video,
      projectName: 'hot-limit',
      title: 'b',
      tags: [],
      desc: '',
      coverPath: '',
      visibility: 'public',
      status: 'submitted',
      bvid: '',
      error: '',
      attempts: 1,
      createdAt: now,
      updatedAt: now,
    });
    assert.equal(todayCount(), 2);
    const draft = addRecord({
      id: 'pub-limit-draft',
      provider: 'bilibili',
      videoPath: video,
      projectName: 'hot-limit',
      title: 'c',
      tags: [],
      desc: '',
      coverPath: '',
      visibility: 'public',
      status: 'draft',
      bvid: '',
      error: '',
      attempts: 0,
      createdAt: now,
      updatedAt: now,
    });
    await assert.rejects(() => startPublish(draft.id, { confirm: true }), /今日投稿已达上限/);
  } finally {
    resetCoreConfig();
    restoreLocalAiHome(prevHome);
    fs.rmSync(root, { recursive: true, force: true });
  }
});