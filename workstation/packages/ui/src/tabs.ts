/**
 * 工作站分区的路由状态。
 *
 * 为什么单独一层：面板顶部那排页签不是「换一页重新挂载」，而是同一个工作台
 * 的不同分区。切走再切回来时，分区里填了一半的表单、滚动位置、已经拉到的数据
 * 都该还在。把「当前分区 + 每个分区上次停在哪条路由」做成纯状态，React 只负责
 * 渲染，测试可以在 Node 里直接验。
 */

export const SECTION_KEYS = ['hub', 'jobs', 'schedule', 'script', 'comic', 'dub', 'animate', 'publish', 'mocap', 'remix', 'research', 'cloud', 'models', 'settings', 'meishi', 'characters', 'prompts'] as const;

export type SectionKey = (typeof SECTION_KEYS)[number];

export interface SectionDef {
  key: SectionKey;
  label: string;
  /** 分区根路由；回列表走页面里的返回链接。 */
  root: string;
}

export const SECTION_DEFS: readonly SectionDef[] = [
  { key: 'hub', label: '概览', root: '/' },
  { key: 'jobs', label: '单次生成', root: '/jobs' },
  { key: 'schedule', label: '定时任务', root: '/schedule' },
  { key: 'script', label: '脚本构建', root: '/script' },
  { key: 'comic', label: '漫画构建', root: '/comic' },
  { key: 'dub', label: '漫画配音', root: '/dub' },
  { key: 'animate', label: '动画生成', root: '/animate' },
  { key: 'publish', label: '投稿', root: '/publish' },
  { key: 'mocap', label: '动捕', root: '/mocap' },
  { key: 'remix', label: 'Remix', root: '/remix' },
  { key: 'research', label: '选题库', root: '/research' },
  { key: 'cloud', label: '云端生成', root: '/cloud' },
  { key: 'models', label: '模型管理', root: '/models' },
  { key: 'settings', label: '工作站设置', root: '/settings' },
  { key: 'meishi', label: '名片制作', root: '/meishi' },
  { key: 'characters', label: '角色', root: '/characters' },
  { key: 'prompts', label: '提示词库', root: '/prompts' },
];

const SECTION_BY_KEY: Record<SectionKey, SectionDef> = Object.fromEntries(
  SECTION_DEFS.map((def) => [def.key, def]),
) as Record<SectionKey, SectionDef>;

export interface TabState {
  active: SectionKey;
  /** 每个分区上次停留的路由；切分区时原样恢复。 */
  paths: Record<SectionKey, string>;
  /** 访问过的分区才挂载。没点开过的页面不会在后台偷偷发请求。 */
  visited: Record<SectionKey, boolean>;
}

export type TabAction =
  | { type: 'navigate'; href: string }
  | { type: 'activate'; section: SectionKey };

export function normalizePath(input: string): string {
  const raw = String(input ?? '').split('#')[0]?.split('?')[0]?.trim() ?? '';
  const withSlash = raw.startsWith('/') ? raw : `/${raw}`;
  const trimmed = withSlash.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

/** 把一条路由归到它的分区。未知路由退回概览。 */
export function sectionForPath(path: string): SectionKey {
  const head = normalizePath(path).split('/')[1] ?? '';
  switch (head) {
    case 'comic':
      return 'comic';
    case 'script':
      return 'script';
    case 'dub':
      return 'dub';
    case 'animate':
      return 'animate';
    case 'publish':
      return 'publish';
    case 'mocap':
      return 'mocap';
    case 'remix':
      return 'remix';
    case 'research':
      return 'research';
    case 'cloud':
      return 'cloud';
    case 'models':
      return 'models';
    case 'jobs':
      return 'jobs';
    case 'schedule':
      return 'schedule';
    case 'settings':
      return 'settings';
    case 'meishi':
      return 'meishi';
    case 'characters':
      return 'characters';
    case 'prompts':
      return 'prompts';
    default:
      return 'hub';
  }
}

export function sectionRoot(section: SectionKey): string {
  return SECTION_BY_KEY[section]?.root ?? '/';
}

export function initialTabState(): TabState {
  const paths = Object.fromEntries(SECTION_DEFS.map((def) => [def.key, def.root])) as Record<SectionKey, string>;
  const visited = Object.fromEntries(SECTION_DEFS.map((def) => [def.key, def.key === 'hub'])) as Record<
    SectionKey,
    boolean
  >;
  return { active: 'hub', paths, visited };
}

/**
 * 页签内部 Link / navigate 的目标。
 *
 * 只更新目标分区自己的路由，不碰别的分区 —— 这就是「切走再切回来还在原地」
 * 的数据基础。重复导航到同一条路由时返回原对象，避免无意义的重渲染。
 */
export function navigateTab(state: TabState, href: string): TabState {
  const path = normalizePath(href);
  const section = sectionForPath(path);
  if (state.visited[section] && state.paths[section] === path) {
    return state.active === section ? state : { ...state, active: section };
  }
  return {
    ...state,
    active: section,
    paths: { ...state.paths, [section]: path },
    visited: { ...state.visited, [section]: true },
  };
}

/**
 * 点顶部页签。
 *
 * 从别的分区过来：回到该分区上次停留的路由（项目详情、填了一半的表单都在）。
 * 点的就是当前分区：什么都不做 —— 页签不是「重置」按钮，回列表走页面里的
 * 返回链接，避免一次误点把未保存的草稿冲掉。
 */
export function activateSectionTab(state: TabState, section: SectionKey): TabState {
  if (state.active === section) return state;
  return {
    ...state,
    active: section,
    visited: { ...state.visited, [section]: true },
  };
}

export function tabReducer(state: TabState, action: TabAction): TabState {
  switch (action.type) {
    case 'navigate':
      return navigateTab(state, action.href);
    case 'activate':
      return activateSectionTab(state, action.section);
    default:
      return state;
  }
}
