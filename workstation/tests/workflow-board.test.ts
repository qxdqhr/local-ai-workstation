/**
 * 概览流程图的服务覆盖与状态文案。运行：node tests/workflow-board.test.ts
 *
 * 服务台并进概览后，最怕的是某个服务在图上消失 —— 用户再也找不到启动入口。
 * 这里钉住六项服务都被主线或旁支覆盖，并钉住状态 / 提示文案。
 */
import {
  ALL_SERVICE_IDS,
  BRANCH_SERVICE_IDS,
  MAIN_FLOW_SERVICE_IDS,
  serviceHint,
  serviceMeta,
  serviceRole,
  serviceState,
  serviceStateLabel,
} from '../packages/ui/src/hub/flow-model.ts';
import { SERVICES } from '../packages/core/src/services.ts';
import type { ServiceView } from '../packages/ui/src/hub/runtime.ts';

let pass = 0;
let fail = 0;

function check(name: string, actual: unknown, expected: unknown) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    pass++;
    console.log(`  ✓ ${name}`);
  } else {
    fail++;
    console.log(`  ✗ ${name}\n      期望 ${e}\n      实际 ${a}`);
  }
}

function service(patch: Partial<ServiceView> = {}): ServiceView {
  return {
    id: 'comfyui',
    label: 'ComfyUI',
    port: 8188,
    url: 'http://127.0.0.1:8188',
    gpu: true,
    listening: false,
    ready: false,
    owned: false,
    pinned: false,
    ...patch,
  };
}

console.log('服务覆盖');
check('六个服务', ALL_SERVICE_IDS.length, 6);
check('没有重复 id', new Set(ALL_SERVICE_IDS).size, 6);
check('流程覆盖 services.ts 的全部服务', [...ALL_SERVICE_IDS].sort(), SERVICES.map((item) => item.id).sort());
check('主线 + 旁支覆盖全部服务', [...MAIN_FLOW_SERVICE_IDS, ...BRANCH_SERVICE_IDS].sort(), [...ALL_SERVICE_IDS].sort());
check('主线是 ComfyUI 与 GPT-SoVITS', MAIN_FLOW_SERVICE_IDS, ['comfyui', 'gptsovits']);
check('每个服务都有工序文案', ALL_SERVICE_IDS.every((id) => serviceRole(id) !== '服务'), true);
check('未知服务有回退', serviceRole('nope'), '服务');

console.log('\n服务状态');
check('未加载', serviceState(undefined), 'loading');
check('未加载文案', serviceStateLabel(undefined), '读取中…');
check('停止', serviceState(service()), 'stopped');
check('停止文案', serviceStateLabel(service()), '已停止');
check('在听', serviceState(service({ listening: true })), 'listening');
check('在听文案', serviceStateLabel(service({ listening: true })), '在听');
check('占用中', serviceState(service({ listening: true, pinned: true })), 'pinned');
check('占用中文案', serviceStateLabel(service({ listening: true, pinned: true })), '占用中');

console.log('\nGPU 占用提示');
check('停止时不提示', serviceHint(service()), null);
check('自己启动的不提示', serviceHint(service({ listening: true, owned: true })), null);
check('pinned 提示停掉自己', serviceHint(service({ listening: true, pinned: true })), '打开原页面会占 GPU，别的服务要等它停下。');
check('外部进程提示先停掉', serviceHint(service({ listening: true })), '外部进程在听，启动别的 GPU 服务前先停它。');
check('自启动标记', serviceMeta(service({ listening: true, owned: true })), '本插件启动');
check('外部进程标记', serviceMeta(service({ listening: true })), '外部进程');
check('停止时没有标记', serviceMeta(service()), null);

if (fail > 0) {
  console.error(`\n${fail} 项失败，${pass} 项通过\n`);
  process.exit(1);
}
console.log(`\n全部通过（${pass} 项）\n`);
