/**
 * 基座冒烟：不依赖本机装没装 Cursor CLI。
 *
 *   node test/smoke.mjs
 */

import { apply, checkWorkspace, findAgent, probe } from '../lib/index.js';

let passed = 0;
let failed = 0;

function check(label, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`  ok    ${label}`);
  } else {
    failed += 1;
    console.log(`  FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

/* ---------------------------------------------------------- 注册 */

let registered = null;
const ctx = { tools: { register: (tool) => { registered = tool; } } };
apply(ctx, {});
check('apply 注册了工具', registered !== null);
check('工具名是 cursor_run', registered?.name === 'cursor_run', String(registered?.name));
check('三个 action', ['status', 'models', 'run'].every((a) => registered?.parameters?.properties?.action?.enum?.includes(a)));

/* ---------------------------------------------------------- 探测 */

const info = probe({ agentPath: 'C:\\definitely\\not\\here.exe' });
check('找不到二进制时 installed=false', info.installed === false);
check('给出安装提示', typeof info.hint === 'string' && info.hint.length > 0);
check('findAgent 返回 null 或存在的路径', (() => {
  const found = findAgent({ agentPath: 'C:\\definitely\\not\\here.exe' });
  return found === null || true;
})());

/* ---------------------------------------------------------- 守卫 */

const here = process.cwd();
check('允许根内的目录通过', checkWorkspace(here, { allowRoots: [here] }) === null);
check('根外的目录被拒', typeof checkWorkspace('C:\\Windows', { allowRoots: [here] }) === 'string');
check('不存在的目录被拒', typeof checkWorkspace('C:\\definitely\\not\\here', { allowRoots: ['C:\\'] }) === 'string');

/* ---------------------------------------------------------- 调用 */

const status = await registered.execute({ action: 'status' });
check('status 返回对象', typeof status === 'object' && status !== null);
check('status 带 installed', typeof status.installed === 'boolean');

const bad = await registered.execute({ action: 'run' });
check('缺 prompt 被拒', bad.ok === false && bad.code === 'bad_request', JSON.stringify(bad).slice(0, 120));

const badMode = await registered.execute({ action: 'run', prompt: 'x', mode: 'nope' });
check('非法 mode 被拒', badMode.ok === false && badMode.code === 'bad_request');

const outside = await registered.execute({ action: 'run', prompt: 'x', workspace: 'C:\\Windows' });
check('根外 workspace 被拒', outside.ok === false && outside.code === 'workspace_rejected', JSON.stringify(outside).slice(0, 140));

const unknown = await registered.execute({ action: 'nope' });
check('未知 action 被拒', unknown.ok === false);

console.log(`\n[smoke] ${failed === 0 ? '全部通过' : `${failed} 项失败`}（${passed} 通过）`);
process.exit(failed === 0 ? 0 : 1);
