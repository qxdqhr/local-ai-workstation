/** 热点出漫画 / 热点有声成片 互斥锁（进程内）。 */

let holder: 'hot-comic' | 'hot-video' | null = null;

export function isHotPipelineBusy(): boolean {
  return holder != null;
}

export function tryAcquireHotPipeline(planId: 'hot-comic' | 'hot-video'): boolean {
  if (holder != null && holder !== planId) return false;
  holder = planId;
  return true;
}

export function releaseHotPipeline(planId: 'hot-comic' | 'hot-video'): void {
  if (holder === planId) holder = null;
}