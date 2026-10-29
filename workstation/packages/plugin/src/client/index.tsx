import { loraZh, loraEn, setLoraTranslate, setApiBase } from '@ws/ui';
import { STYLESHEET } from '../../.build/styles';
import { BUILD_STAMP, PanelIcon, type Translate } from './panel';
import { WorkstationRoot } from './workstation-root';

const NS = 'local-ai-workstation';
const PANEL_ID = 'local-ai-workstation';
const STYLE_ID = `${PANEL_ID}:stylesheet`;
const API_PREFIX = '/dsh-local/ws';

const zh: Record<string, string> = {
  'entry.label': '工作站',
  'panel.title': 'Local_AI 工作站',
  'panel.lead': '本机 AI 工具的入口。这一版只验证 Host 通路与 Tailwind 构建链，业务面板在 M1 之后接进来。',
  'panel.refresh': '重新探测',
  'panel.probing': '探测中…',
  'panel.host': '宿主',
  'panel.fs': '文件系统',
  'panel.spawn': '子进程',
  'panel.error': '探测失败',
  'fact.node': 'Node',
  'fact.pid': 'PID',
  'fact.platform': '平台',
  'fact.uptime': '已运行',
  'fact.cwd': '工作目录',
  'fact.ping': 'ping',
  'fact.route': '路由',
  'state.ok': '可用',
  'state.live': '在线',
  'state.idle': '待命',
  'unit.seconds': '秒',
};

const en: Record<string, string> = {
  'entry.label': 'Workstation',
  'panel.title': 'Local_AI Workstation',
  'panel.lead':
    'Entry point for the local AI tools. This build only proves the Host bridge and the Tailwind pipeline; feature panels land after M1.',
  'panel.refresh': 'Probe again',
  'panel.probing': 'Probing…',
  'panel.host': 'Host',
  'panel.fs': 'Filesystem',
  'panel.spawn': 'Subprocess',
  'panel.error': 'Probe failed',
  'fact.node': 'Node',
  'fact.pid': 'PID',
  'fact.platform': 'Platform',
  'fact.uptime': 'Uptime',
  'fact.cwd': 'Working directory',
  'fact.ping': 'ping',
  'fact.route': 'Route',
  'state.ok': 'available',
  'state.live': 'live',
  'state.idle': 'idle',
  'unit.seconds': 's',
};

let translate: Translate = (key) => key;

const t: Translate = (key) => {
  try {
    return translate(key) ?? key;
  } catch {
    return key;
  }
};

/** 样式只插一次；随 apply 的 effect 一起移除。 */
function installStyles(): () => void {
  if (typeof document === 'undefined') return () => {};
  const selector = `style[data-plugin-css="${STYLE_ID}"]`;
  if (document.querySelector(selector) !== null) return () => {};
  const tag = document.createElement('style');
  tag.setAttribute('data-plugin-css', STYLE_ID);
  tag.textContent = STYLESHEET;
  document.head.appendChild(tag);
  return () => {
    tag.remove();
  };
}

function registerPanels(ctx: any, onOpenConversation?: () => void): () => void {
  const slots = ctx.slots;
  const disposers: Array<() => void> = [];
  disposers.push(
    slots.inject('sidebar.panellist', () =>
      slots.register(
        { name: 'sidebar.panellist', id: PANEL_ID, order: 30, label: () => t('entry.label') },
        PanelIcon,
      ),
    ),
  );
  disposers.push(
    slots.inject('main', () =>
      slots.register({ name: 'main', key: PANEL_ID }, () => (
        <WorkstationRoot buildStamp={BUILD_STAMP} onOpenConversation={onOpenConversation} />
      )),
    ),
  );
  return () => {
    for (const dispose of disposers.splice(0)) dispose();
  };
}

export const inject = ['slots', 'locale', 'layout'];

export function apply(ctx: any) {
  setApiBase(API_PREFIX);
  ctx.effect(installStyles, 'local-ai-workstation: stylesheet');

  ctx.effect(() => {
    try {
      return ctx.locale.register(NS, { zh: { ...zh, ...loraZh }, en: { ...en, ...loraEn } });
    } catch {
      return () => {};
    }
  }, 'local-ai-workstation: dictionaries');

  try {
    translate = ctx.locale.bind(NS) as Translate;
    setLoraTranslate(translate);
  } catch {
    /* 保留 key 回退 */
  }

  // 注册必须发生在 apply 里。包进 ctx.effect 回调时，槽位归属会被记成外壳（Kb），
  // 卸载时留下孤儿条目。effect 只负责在卸载时调用已经拿到的 disposer。
  const openConversation = () => {
    try {
      ctx.layout?.selectPanel?.('conversation');
    } catch {
      /* 宿主没有 layout 服务时，弹窗仍然已打开 */
    }
  };
  const disposePanels = registerPanels(ctx, openConversation);
  ctx.effect(() => disposePanels, 'local-ai-workstation: panels');
}
