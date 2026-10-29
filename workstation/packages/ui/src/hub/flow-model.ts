/**
 * 流程图里的服务语义。只放「事实」，不放布局。
 *
 * 服务清单来自 `services.ts`，这里把每个 id 在工作站里承担的工序写清楚，
 * 并集中提供状态文案 / GPU 占用提示，避免节点组件各写一套。
 */

import type { ServiceView } from './runtime';

export const SERVICE_ROLE: Record<string, string> = {
  comfyui: '逐格出图 · 拼页',
  gptsovits: '逐句合成 · 导出时起 9880',
  'indextts-worker': '念稿 wav',
  indextts: '手动页面',
  uvr: '人声 / 伴奏分离',
  rvc: '换声',
};

/** 六个服务必须在概览的图里都能找到，漏一个就等于把服务台藏起来了。 */
export const ALL_SERVICE_IDS = ['comfyui', 'gptsovits', 'indextts-worker', 'indextts', 'uvr', 'rvc'] as const;

export const MAIN_FLOW_SERVICE_IDS = ['comfyui', 'gptsovits'] as const;
export const BRANCH_SERVICE_IDS = ['indextts-worker', 'indextts', 'uvr', 'rvc'] as const;

export function serviceRole(id: string): string {
  return SERVICE_ROLE[id] ?? '服务';
}

export type ServiceState = 'loading' | 'pinned' | 'listening' | 'stopped';

export function serviceState(service: ServiceView | undefined): ServiceState {
  if (!service) return 'loading';
  if (service.pinned) return 'pinned';
  return service.listening ? 'listening' : 'stopped';
}

export function serviceStateLabel(service: ServiceView | undefined): string {
  switch (serviceState(service)) {
    case 'loading':
      return '读取中…';
    case 'pinned':
      return '占用中';
    case 'listening':
      return '在听';
    default:
      return '已停止';
  }
}

export function serviceHint(service: ServiceView | undefined): string | null {
  if (!service?.listening) return null;
  if (service.pinned) return '打开原页面会占 GPU，别的服务要等它停下。';
  if (!service.owned) return '外部进程在听，启动别的 GPU 服务前先停它。';
  return null;
}

export function serviceMeta(service: ServiceView | undefined): string | null {
  if (!service) return null;
  if (service.owned) return '本插件启动';
  return service.listening ? '外部进程' : null;
}
