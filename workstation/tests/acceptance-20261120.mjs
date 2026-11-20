/**
 * 需求验收脚本（prove-it）：逐条核对 11-19 晚 → 11-20 上午的需求落地情况。
 * 只读，不改任何东西；输出 PASS/FAIL 行供人工核对。
 */
import fs from 'node:fs';
import path from 'node:path';

const WS = 'D:/Local_AI/workstation';
const ROOT = 'D:/Local_AI';
const read = (p) => fs.readFileSync(p, 'utf8');
const exists = (p) => fs.existsSync(p);
const rows = [];
const check = (id, name, ok, detail = '') => rows.push({ id, name, ok: Boolean(ok), detail });

// ---------- A1 角色库 + 周更定时 ----------
{
  const lib = JSON.parse(read(path.join(ROOT, 'scripts/comic/promptlib.json')));
  const keys = Object.keys(lib.character ?? {});
  check('A1a', 'promptlib.character 扩到 33（学马仕14 + 浅利 + 3双人 + 方舟12 + vocaloid3）', keys.length === 33, `实际 ${keys.length}: ${keys.slice(0, 5).join(',')}…`);
  const idsLike = ['asari_sensei', 'amiya', 'chen', 'silverash', 'hanami_saki'];
  check('A1b', '含浅利老师 / 方舟角色', idsLike.every((k) => keys.includes(k)), idsLike.filter((k) => !keys.includes(k)).join(',') || '齐全');

  const types = read(path.join(WS, 'packages/core/src/schedule/types.ts'));
  check('A1c', 'schedule 新增 character-lib 计划类型 + 默认值（周一 04:00）',
    types.includes("kind: 'character-lib'") && /weeklyDay:\s*1/.test(types) && /weeklyTime:\s*'04:00'/.test(types));
  const clock = read(path.join(WS, 'packages/core/src/schedule/clock.ts'));
  check('A1d', '每周时钟 nextDueWeekly / nextDueCharacterLib 已实现', clock.includes('nextDueWeekly') && clock.includes('nextDueCharacterLib'));
  const runner = read(path.join(WS, 'packages/core/src/schedule/runner-character.ts'));
  check('A1e', '定时任务写到提示词库（upsertCharacter），不再直接改 promptlib',
    runner.includes('upsertCharacter') && !/mergeCharacterEntries\(.*promptlib/.test(runner));
}

// ---------- A2 随机角色 + 贴脸配置 ----------
{
  const hot = read(path.join(WS, 'packages/core/src/comic/hot-auto.ts'));
  check('A2a', '热点出片随机抽角色（pickCastPicked，30% duo）', hot.includes('pickCastPicked') && /0\.3|30%/.test(hot));
  check('A2b', 'shotStyle 三档（wide/balanced/closeup）+ balanced 特写上限', hot.includes('shotStyle') && /balanced/.test(hot) && /<= ?2|≤ ?2|maxCloseUp|close-up/i.test(hot));
  const types = read(path.join(WS, 'packages/core/src/schedule/types.ts'));
  check('A2c', '热门漫画/成片计划里 shotStyle 是配置项（默认 balanced）', /shotStyle:\s*'balanced'/.test(types));
}

// ---------- A3 图片尺寸 ----------
{
  const types = read(path.join(WS, 'packages/core/src/schedule/types.ts'));
  check('A3a', '热点计划 pages 默认 16（2–32 偶数可调）', /pages:\s*16/.test(types));
  const canvasHits = ['packages/core/src/comic/hot-auto.ts', 'packages/core/src/schedule/runner-hot-comic.ts', 'packages/core/src/comic/hot-pipeline.ts']
    .filter((rel) => exists(path.join(WS, rel)) && /864\s*[x×]\s*1536|width:\s*864/.test(read(path.join(WS, rel))));
  check('A3b', '热点出图 canvas 改 9:16（864×1536）', canvasHits.length > 0, canvasHits.join(',') || '未找到 864×1536');
}

// ---------- A4 动画参数落盘 ----------
{
  const animate = read(path.join(WS, 'packages/core/src/comic/animate.ts'));
  check('A4a', 'animate 成功后保存 animate.json（saveAnimateConfig）', /saveAnimateConfig/.test(animate));
  const cfg = animate.includes('canvas?') || animate.includes('canvas?:');
  check('A4b', 'AnimateConfig 支持 canvas（1080×1920 + 字幕带）', cfg);
}

// ---------- A5 项目删除 + 级联 ----------
{
  const del = read(path.join(WS, 'packages/core/src/projects/delete.ts'));
  const order = ['animate', 'dub', 'comic', 'script'];
  check('A5a', '删除级联 animate → dub → comic → script', del.includes('listProjectBlockers') && order.every((k) => del.includes(`"${k}"`)));
  const server = read(path.join(WS, 'packages/server/src/index.ts'));
  check('A5b', '服务端有 DELETE /projects/:kind/:name', /deleteProject|DELETE.*projects/i.test(server) && server.includes('deleteProject'));
  check('A5c', '四个列表页都有删除按钮', ['script/script-index.tsx', 'comic/comic-index.tsx', 'dub/dub-index.tsx', 'animate/animate-index.tsx']
    .every((rel) => read(path.join(WS, 'packages/ui/src', rel)).includes('ProjectDeleteButton')));
  check('A5d', '删除前有确认弹窗/提示', read(path.join(WS, 'packages/ui/src/shared/ui/project-delete-button.tsx')).match(/confirm|Dialog|blockedBy/) !== null);
}

// ---------- B 看图 ----------
{
  const lb = read(path.join(WS, 'packages/ui/src/image-lightbox.tsx'));
  check('B1', '图片详情支持滚轮缩放 + 适应窗口 + 拖动平移', /onWheel/.test(lb) && /MAX_ZOOM/.test(lb) && /适应窗口/.test(lb));
  const jobs = read(path.join(WS, 'packages/ui/src/hub/jobs.tsx'));
  check('B2', '最近作业缩略图点开走弹层（onView），不再 download', /onView/.test(jobs) && /ImageLightbox/.test(jobs));
}

// ---------- C 页标题 ----------
{
  const pages = ['hub/hub-index.tsx', 'hub/single-job.tsx', 'schedule/schedule-page.tsx', 'script/script-index.tsx', 'comic/comic-index.tsx', 'dub/dub-index.tsx', 'animate/animate-index.tsx', 'mocap/mocap-index.tsx', 'remix/remix-index.tsx', 'cloud/cloud-index.tsx', 'prompts/prompts-page.tsx', 'meishi/meishi-page.tsx', 'publish/publish-page.tsx'];
  const leftovers = pages.filter((rel) => /<h1/.test(read(path.join(WS, 'packages/ui/src', rel))));
  check('C1', '各 tab 内容页标题（h1）已删', leftovers.length === 0, leftovers.join(',') || '无残留');
}

// ---------- D 角色模块 ----------
{
  check('D1a', '顶层分区「角色」存在', read(path.join(WS, 'packages/ui/src/tabs.ts')).includes("key: 'characters'"));
  check('D1b', '角色页 + 角色接口', exists(path.join(WS, 'packages/ui/src/characters/characters-page.tsx')) && exists(path.join(WS, 'packages/server/src/characters-route.ts')));
  check('D2', '脚本构建用弹窗选角色（CharacterPickerDialog）', read(path.join(WS, 'packages/ui/src/script/script-editor.tsx')).includes('CharacterPicker'));
  check('D3a', '提示词库 usage 支持 character', read(path.join(WS, 'packages/core/src/prompts/types.ts')).includes("'character'"));
  const prompts = JSON.parse(read(path.join(WS, 'data/prompts/prompts.json')));
  const chars = prompts.entries.filter((e) => e.usage === 'character');
  check('D3b', '提示词库里有 33 条 用途=角色 条目', chars.length === 33, `实际 ${chars.length}`);
  check('D4', '角色定时任务写入提示词库（runner-character 走 upsertCharacter）', read(path.join(WS, 'packages/core/src/schedule/runner-character.ts')).includes('upsertCharacter'));
  check('D5', '漫画构建可从角色库附加人设', read(path.join(WS, 'packages/ui/src/comic/comic-characters.tsx')).includes('CharacterPicker'));
  check('D6', 'loadPromptLib 合并提示词库角色（提示词库优先）', /lib\.character\s*=\s*\{[^}]*characterMap\(/.test(read(path.join(WS, 'packages/core/src/comic/spec.ts'))));
}

// ---------- E 五项 UI ----------
{
  const lists = ['script/script-index.tsx', 'comic/comic-index.tsx', 'dub/dub-index.tsx', 'animate/animate-index.tsx'];
  const missing = lists.filter((rel) => !read(path.join(WS, 'packages/ui/src', rel)).includes('PagedList'));
  check('E1a', '四个列表用 PagedList（分页 + 搜索）', missing.length === 0, missing.join(',') || '四个都上了');
  const paged = read(path.join(WS, 'packages/ui/src/shared/ui/paged-list.tsx'));
  check('E1b', '分页行数按窗口高度算、列表不滚动', /clientHeight|innerHeight/.test(paged) && /overflow-hidden/.test(paged));
  check('E2', '「有声漫画」改名「漫画配音」', read(path.join(WS, 'packages/ui/src/tabs.ts')).includes("label: '漫画配音'"));
  check('E3', '投稿四块合成 tab（上传/记录/B站稿件/设置）', (() => {
    const pub = read(path.join(WS, 'packages/ui/src/publish/publish-page.tsx'));
    return pub.includes("key: 'upload'") && pub.includes("key: 'records'") && pub.includes("key: 'bili'") && pub.includes("key: 'settings'");
  })());
  check('E4', 'ComfyUI 浮窗可收起（localStorage 记状态）', /collapsed/.test(read(path.join(WS, 'packages/ui/src/comic/comfy-guard.tsx'))));
  const tabs = read(path.join(WS, 'packages/ui/src/tabs.ts'));
  const orderOk = tabs.indexOf("key: 'research'") < tabs.indexOf("key: 'cloud'") && tabs.indexOf("key: 'research'") > 0;
  check('E5a', '选题库是顶层分区且在云端生成之前', orderOk);
  check('E5b', '选题库页内部是单一 tab（外部选题）', read(path.join(WS, 'packages/ui/src/research/research-page.tsx')).includes('外部选题'));
  check('E5c', '脚本页不再嵌外部选题库', !read(path.join(WS, 'packages/ui/src/script/script-index.tsx')).includes('ResearchPoolBar'));
}

// ---------- F 词格工具 ----------
{
  // 2026-11-20 审计后：服务清单收敛到 types.ts 的 SERVICE_DEFAULTS（AUDIT-002）
  const svc = read(path.join(WS, 'packages/core/src/services.ts'));
  const defaults = read(path.join(WS, 'packages/core/src/types.ts'));
  check('F1', 'lyricgrid 在唯一注册表里（types.ts）+ 启动分支带数据目录', defaults.includes('id: "lyricgrid"') && svc.includes('LYRIC_GRID_DATA'));
  check('F2', '工具代码已落地本地', exists(path.join(ROOT, 'tools/lyric-grid/package.json')) && exists(path.join(ROOT, 'tools/lyric-grid/node_modules/next')));
  check('F3', '数据落在 data/lyric-grid', exists(path.join(ROOT, 'data/lyric-grid/lyric-grid.db')));
}

const pass = rows.filter((r) => r.ok).length;
const fail = rows.filter((r) => !r.ok);
console.log(`总计 ${rows.length} 项：通过 ${pass}，失败 ${fail.length}`);
for (const r of rows) console.log(`${r.ok ? 'PASS' : 'FAIL'} ${r.id} ${r.name}${r.detail ? ' — ' + r.detail : ''}`);
