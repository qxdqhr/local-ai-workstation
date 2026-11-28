/**
 * 工作站页签状态。运行：node tests/tabs.test.ts
 *
 * 顶部分区切换不重置页面，靠的就是这里的「每个分区各自记住上次路由」。
 * 这是纯状态，不需要浏览器，直接钉住：切走再切回来必须回到详情页，
 * 点当前分区才允许回根路由。
 */
import {
  activateSectionTab,
  initialTabState,
  navigateTab,
  normalizePath,
  sectionForPath,
  tabReducer,
} from '../packages/ui/src/tabs.ts';

let pass = 0;
let fail = 0;

function check(name: string, actual: unknown, expected: unknown) {
  const stable = (value: unknown): unknown => value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, stable(v)]))
    : value;
  const a = JSON.stringify(stable(actual));
  const e = JSON.stringify(stable(expected));
  if (a === e) {
    pass++;
    console.log(`  ✓ ${name}`);
  } else {
    fail++;
    console.log(`  ✗ ${name}\n      期望 ${e}\n      实际 ${a}`);
  }
}

console.log('normalizePath');
check('保留根路径', normalizePath('/'), '/');
check('去掉结尾斜杠', normalizePath('/comic/'), '/comic');
check('去掉查询串', normalizePath('/comic?tab=pages'), '/comic');
check('去掉 hash', normalizePath('/comic#x'), '/comic');
check('补前导斜杠', normalizePath('comic'), '/comic');
check('空串回到根', normalizePath(''), '/');

console.log('\nsectionForPath');
check('根 → 概览', sectionForPath('/'), 'hub');
check('漫画列表', sectionForPath('/comic'), 'comic');
check('漫画详情', sectionForPath('/comic/hanamisaki_4p'), 'comic');
check('脚本详情', sectionForPath('/script/ume_4p'), 'script');
check('有声详情', sectionForPath('/dub/ume_4p'), 'dub');
check('动画详情', sectionForPath('/animate/hanami_training_8p'), 'animate');
check('投稿', sectionForPath('/publish'), 'publish');
check('动捕', sectionForPath('/mocap'), 'mocap');
check('Remix', sectionForPath('/remix'), 'remix');
check('已移除的 Live2D 路由退回概览', sectionForPath('/live2d/chibi_fixture'), 'hub');
check('模型', sectionForPath('/models'), 'models');
check('单次作业', sectionForPath('/jobs'), 'jobs');
check('定时任务', sectionForPath('/schedule'), 'schedule');
check('服务路由已并入概览', sectionForPath('/services'), 'hub');
check('设置', sectionForPath('/settings'), 'settings');
check('名片制作', sectionForPath('/meishi'), 'meishi');
check('未知路由退回概览', sectionForPath('/nope'), 'hub');

console.log('\n切分区保留状态（核心）');
let state = initialTabState();
check('初始只有概览被访问', state.visited, {
  hub: true,
  comic: false,
  script: false,
  dub: false,
  animate: false,
  publish: false,
  mocap: false,
  remix: false,
  research: false,
  cloud: false,
  models: false,
  jobs: false,
  schedule: false,
  settings: false,
  meishi: false,
  characters: false,
  prompts: false,
});

state = navigateTab(state, '/comic/hanamisaki_4p');
check('进入漫画详情', [state.active, state.paths.comic, state.visited.comic], ['comic', '/comic/hanamisaki_4p', true]);

state = navigateTab(state, '/script/hanamisaki_4p');
check('切到脚本详情', [state.active, state.paths.script], ['script', '/script/hanamisaki_4p']);
check('漫画路由没有被切走清掉', state.paths.comic, '/comic/hanamisaki_4p');

state = activateSectionTab(state, 'comic');
check('切回漫画仍在详情页（状态不重置）', [state.active, state.paths.comic], ['comic', '/comic/hanamisaki_4p']);
check('脚本路由也还留着', state.paths.script, '/script/hanamisaki_4p');

state = activateSectionTab(state, 'comic');
check('再点当前分区也不重置到列表', state.paths.comic, '/comic/hanamisaki_4p');

console.log('\n切分区恢复上次路由 + 懒挂载');
state = initialTabState();
state = navigateTab(state, '/cloud/task_fixture');
state = navigateTab(state, '/models');
check('模型页已访问', state.visited.models, true);
check('云端仍记住详情', state.paths.cloud, '/cloud/task_fixture');
state = activateSectionTab(state, 'cloud');
check('切回云端回到详情', state.paths.cloud, '/cloud/task_fixture');
check('没访问过的有声仍然不挂载', state.visited.dub, false);

check('cloud section', sectionForPath('/cloud/task_fixture'), 'cloud');
check('removed live2d does not create section', Object.hasOwn(state.paths, 'live2d'), false);
check('cloud active after restoration', state.active, 'cloud');

console.log('\nreducer 与重复导航');
state = navigateTab(initialTabState(), '/comic/a');
const same = navigateTab(state, '/comic/a');
check('同路由返回同一个对象（避免无意义重渲染）', same === state, true);
const other = tabReducer(state, { type: 'navigate', href: '/comic/b' });
check('reducer 切同分区另一条路由', [other.active, other.paths.comic], ['comic', '/comic/b']);
const root = tabReducer(other, { type: 'activate', section: 'comic' });
check('reducer 点当前分区不改路由', root.paths.comic, '/comic/b');

if (fail > 0) {
  console.error(`\n${fail} 项失败，${pass} 项通过\n`);
  process.exit(1);
}
console.log(`\n全部通过（${pass} 项）\n`);
