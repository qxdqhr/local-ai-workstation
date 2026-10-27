import { initialTabState, tabReducer, SECTION_DEFS, type TabAction, type TabState } from '../tabs';
export interface Route { href: string; section: TabState['active']; name: string; search: string }
export function parseRoute(input: string): Route {
  try {
    const raw = input.startsWith('#/ws') ? input.slice(4) || '/' : input;
    if (!raw.startsWith('/') || raw.startsWith('//')) throw Error();
    const url = new URL(raw, 'https://workstation.invalid');
    const parts = url.pathname.split('/').filter(Boolean);
    const def = SECTION_DEFS.find((item) => item.root === '/' + (parts[0] ?? ''));
    if (!parts.length) return { href: '/' + url.search, section: 'hub', name: '', search: url.search };
    if (!def || parts.length > 2) throw Error();
    if (parts.length === 2 && !['comic','script','dub','animate'].includes(def.key)) throw Error();
    const name = parts[1] ? decodeURIComponent(parts[1]) : '';
    if (name.includes('/') || name.includes('\\') || name === '.' || name === '..') throw Error();
    const pathname = def.root + (name ? '/' + encodeURIComponent(name) : '');
    return { href: pathname + url.search, section: def.key, name, search: url.search };
  } catch { return { href: '/', section: 'hub', name: '', search: '' }; }
}
export const routeHref = (href: string) => '#/ws' + parseRoute(href).href;
export function routeReducer(state: TabState, action: TabAction): TabState {
  if (action.type === 'activate') return tabReducer(state, action);
  const route = parseRoute(action.href);
  const next = tabReducer(state, { type: 'navigate', href: route.href });
  return { ...next, paths: { ...next.paths, [route.section]: route.href } };
}
export function restoreRouteState(): TabState {
  let state = initialTabState();
  if (typeof window === 'undefined') return state;
  try {
    const stored = JSON.parse(sessionStorage.getItem('ws:routes:v1') || 'null');
    const previousRoute = localStorage.getItem('ws:last-route:v1');
    if (!stored && !window.location.hash.startsWith('#/ws') && previousRoute) {
      state = routeReducer(state, { type: 'navigate', href: previousRoute });
    }
    for (const def of SECTION_DEFS) {
      const href = stored?.paths?.[def.key];
      if (typeof href === 'string' && parseRoute(href).section === def.key) state.paths[def.key] = parseRoute(href).href;
    }
    if (!window.location.hash.startsWith('#/ws') && stored?.active && SECTION_DEFS.some((d) => d.key === stored.active)) {
      state = routeReducer(state, { type: 'navigate', href: state.paths[stored.active as TabState['active']] });
    }
  } catch { /* storage is optional */ }
  if (window.location.hash.startsWith('#/ws')) state = routeReducer(state, { type: 'navigate', href: parseRoute(window.location.hash).href });
  return state;
}
export function viewUrl(): URL {
  const route = window.location.hash.startsWith('#/ws') ? parseRoute(window.location.hash).href : '/' + window.location.search;
  return new URL(route, 'https://workstation.invalid');
}
export function writeViewUrl(url: URL, replace = false) {
  window.history[replace ? 'replaceState' : 'pushState'](null, '', routeHref(url.pathname + url.search));
  window.dispatchEvent(new Event('ws:route'));
}
