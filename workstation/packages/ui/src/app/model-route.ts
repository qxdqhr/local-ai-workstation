import { parseRoute } from './route-state';

/** 来源随模型管理 URL 往返；直接打开时明确回漫画列表。 */
export function modelOrigin(href: string) {
  const route = parseRoute(href);
  const query = new URLSearchParams(route.search);
  const candidate = query.get('returnTo');
  const back = candidate ? parseRoute(candidate) : null;
  const returnTo = back?.section === 'comic' ? back.href : '/comic';
  return { project: query.get('project') || (back?.section === 'comic' ? back.name : ''), run: query.get('run') || '', returnTo };
}

export function modelPresetsHref(href: string): string {
  const route = parseRoute(href);
  const query = new URLSearchParams(route.search);
  if (route.section === 'models') {
    query.set('tab', 'presets');
  } else {
    query.set('tab', 'presets');
    query.set('returnTo', route.section === 'comic' ? route.href : '/comic');
    if (route.section === 'comic' && route.name) query.set('project', route.name);
  }
  return '/models?' + query.toString();
}
