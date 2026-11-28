import { ChevronDown, ArrowRight, FileText, Image, Video, AudioLines, Layers, Disc3, List, Lightbulb } from 'lucide-react';
/**
 * 概览的纵向路线零件（Tailwind 类）。
 *
 * 每个产物一条独立路线，产物标题是这条路线的根节点；路线内只表达制作步骤。
 * 服务节点保留启动 / 停止 / 打开，状态与单次作业页共用 runtime 的一份快照。
 */

import type { ReactNode } from 'react';
import { Link } from '../shell';
import { Button } from '../primitives';
import {
  serviceHint,
  serviceMeta,
  serviceRole,
  serviceState,
  serviceStateLabel,
} from './flow-model';
import type { PendingAction, ServiceAction, ServiceView } from './runtime';

export type FlowIconKind = 'theme' | 'script' | 'comic' | 'dub' | 'audio' | 'live2d' | 'source' | 'jobs';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ws-brand';

const ARTIFACT = 'box-border flex w-full items-center gap-2 px-2.5 py-2 text-ws-text';
const ARTIFACT_LINK = `${ARTIFACT} no-underline transition-colors hover:border-ws-border-strong hover:bg-ws-raised ${FOCUS}`;
const ARTIFACT_STATIC = ARTIFACT;
const ARTIFACT_ICON = 'inline-flex flex-none text-ws-dim';
const ARTIFACT_COPY = 'flex min-w-0 flex-1 flex-col gap-px';
const ARTIFACT_TITLE = 'text-xs font-[650] leading-[1.35]';
const ARTIFACT_DETAIL =
  'truncate text-xs leading-[1.4] text-ws-dim max-[1240px]:whitespace-normal max-[600px]:break-words';
const ARTIFACT_CTA = 'inline-flex flex-none items-center text-ws-brand';

const SERVICE =
  'box-border group flex w-full min-w-0 flex-col gap-2 p-2.5';
const SERVICE_HEAD = 'flex min-w-0 items-start gap-[7px]';
const SERVICE_ICON = 'mt-px inline-flex flex-none text-ws-dim';
const SERVICE_COPY = 'flex min-w-0 flex-col gap-px';
const SERVICE_NAME = 'truncate text-sm font-[650] leading-[1.35]';
const SERVICE_ROLE = 'text-xs leading-[1.35] text-ws-dim';
const PORT = 'ml-auto flex-none pt-px font-ws-mono text-xs text-ws-dim tabular-nums';
const STATE = 'flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-[1.4]';
const DOT =
  'size-[7px] flex-none rounded-full bg-ws-idle data-[state=listening]:bg-ws-ok data-[state=pinned]:bg-ws-warn';
const STATE_LABEL =
  'font-semibold text-ws-text group-data-[state=stopped]:font-normal group-data-[state=stopped]:text-ws-dim group-data-[state=loading]:font-normal group-data-[state=loading]:text-ws-dim';
const META = 'text-ws-dim';
const HINT = 'm-0 text-xs leading-[1.45] text-[color-mix(in_srgb,var(--color-ws-warn)_55%,var(--color-ws-text))]';
const ACTIONS = 'grid grid-cols-2 gap-1';
const ACTION = 'w-full px-1 py-[3px] text-sm';

const ACCESSORY = 'mt-px border-t border-ws-border pt-[5px]';
const ACCESSORY_ROW = 'flex flex-wrap items-center gap-x-[5px] gap-y-[3px] text-xs leading-[1.4]';
const ACCESSORY_NAME = 'text-ws-dim';
const ACCESSORY_PORT = 'font-ws-mono text-xs text-ws-dim tabular-nums';
const ACCESSORY_STATE = 'text-ws-dim';
const ACCESSORY_ACTIONS = 'ml-auto flex flex-wrap gap-0.5';
const ACCESSORY_BTN =
  'box-border border-0 bg-transparent px-0.5 py-px text-xs leading-[1.3] text-ws-brand hover:underline disabled:cursor-not-allowed disabled:text-ws-idle disabled:no-underline focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ws-brand';

export function FlowIcon({ kind, size = 16 }: { kind: FlowIconKind; size?: number }) {
  const Icon = {theme:Lightbulb,script:FileText,comic:Image,dub:Video,audio:AudioLines,live2d:Layers,source:Disc3,jobs:List}[kind];
  return <Icon size={size} strokeWidth={1.5} aria-hidden="true" />;
}

export function RouteStep({ children }: { children: ReactNode }) {
  return <div className="ws-route-step relative min-w-0">{children}</div>;
}

export function RouteGroup({ icon, title, detail, href, cta = '打开', children }: {
  icon: FlowIconKind; title: string; detail: ReactNode; href?: string; cta?: string; children: ReactNode;
}) {
  return <details className="group/route min-w-0">
    <summary aria-label={`${title}技术路线`} className={`box-border flex cursor-pointer list-none items-center gap-2 bg-ws-text px-3 py-3 text-ws-bg [&::-webkit-details-marker]:hidden ${FOCUS}`}>
      <span className="flex-none text-ws-bg/80"><FlowIcon kind={icon} size={18} /></span>
      <span className="flex min-w-0 flex-1 flex-col gap-1"><strong className="text-base font-semibold">{title}</strong><span className="text-xs text-ws-bg/80">{detail}</span></span>
      <ChevronDown size={16} strokeWidth={1.5} aria-hidden="true" className="flex-none text-ws-bg/80 group-open/route:rotate-180" />
    </summary>
    <div className="bg-ws-surface px-3 py-3">
      {href ? <Link href={href} className="mb-3 inline-flex items-center gap-1 px-2.5 text-sm text-ws-text hover:underline">{cta}<ArrowRight size={14} aria-hidden="true" /></Link> : null}
      {children}
    </div>
  </details>;
}

export function ServiceAccessory({
  service,
  label,
  pending,
  onAct,
}: {
  service: ServiceView | undefined;
  label: string;
  pending: PendingAction | null;
  onAct: (id: string, action: ServiceAction) => void;
}) {
  const state = serviceState(service);
  const isPending = Boolean(pending && service && pending.id === service.id);
  const listening = Boolean(service?.listening);
  const run = (action: ServiceAction) => {
    if (!service) return;
    onAct(service.id, action);
  };

  return (
    <div className={ACCESSORY_ROW}>
      <span className={DOT} data-state={state} aria-hidden="true" />
      <span className={ACCESSORY_NAME}>{label}</span>
      <span className={ACCESSORY_PORT}>{service ? `:${service.port}` : ''}</span>
      <span className={ACCESSORY_STATE}>{serviceStateLabel(service)}</span>
      <span className={ACCESSORY_ACTIONS}>
        <button type="button" className={ACCESSORY_BTN} disabled={!service || isPending || (listening && !service.owned)} onClick={() => run(service?.owned ? 'stop' : 'start')}>
          {service?.owned ? '停止' : listening ? '外部运行中' : '启动'}
        </button>
        <button
          type="button"
          className={ACCESSORY_BTN}
          disabled={!service?.url || isPending}
          onClick={() => run('open')}
          title={service?.url ? `打开 ${service.url}` : '这个页面不存在'}
        >
          打开
        </button>
      </span>
    </div>
  );
}

export function ArtifactNode({
  icon,
  title,
  detail,
  href,
  cta = '打开',
}: {
  icon: FlowIconKind;
  title: string;
  detail: ReactNode;
  href?: string;
  cta?: string;
}) {
  const body = (
    <>
      <span className={ARTIFACT_ICON}>
        <FlowIcon kind={icon} />
      </span>
      <span className={ARTIFACT_COPY}>
        <strong className={ARTIFACT_TITLE}>{title}</strong>
        <span className={ARTIFACT_DETAIL}>{detail}</span>
      </span>
      {href ? (
        <span className={ARTIFACT_CTA} aria-hidden="true">
          <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
        </span>
      ) : null}
    </>
  );

  return href ? (
    <Link href={href} className={ARTIFACT_LINK} title={`${cta}：${title}`}>
      {body}
    </Link>
  ) : (
    <div className={ARTIFACT_STATIC}>{body}</div>
  );
}

export function ServiceNode({
  service,
  fallbackLabel,
  role,
  icon = 'comic',
  pending,
  onAct,
  accessory,
}: {
  service: ServiceView | undefined;
  fallbackLabel: string;
  role?: string;
  icon?: FlowIconKind;
  pending: PendingAction | null;
  onAct: (id: string, action: ServiceAction) => void;
  accessory?: ReactNode;
}) {
  const state = serviceState(service);
  const label = service?.label ?? fallbackLabel;
  const isPending = Boolean(pending && service && pending.id === service.id);
  const pendingAction = isPending ? pending?.action : null;
  const hint = serviceHint(service);
  const meta = serviceMeta(service);
  const listening = Boolean(service?.listening);

  const run = (action: ServiceAction) => {
    if (!service) return;
    onAct(service.id, action);
  };

  return (
    <article className={SERVICE} data-state={state} aria-label={`${label} 服务`}>
      <div className={SERVICE_HEAD}>
        <span className={SERVICE_ICON}>
          <FlowIcon kind={icon} />
        </span>
        <div className={SERVICE_COPY}>
          <strong className={SERVICE_NAME}>{label}</strong>
          <span className={SERVICE_ROLE}>{role || serviceRole(service?.id ?? '')}</span>
        </div>
        <details className={PORT}><summary>连接</summary>{service ? `端口 ${service.port}` : "尚未读取"}</details>
      </div>

      <div className={STATE}>
        <span className={DOT} data-state={state} aria-hidden="true" />
        <span className={STATE_LABEL}>{serviceStateLabel(service)}</span>
        {meta ? <span className={META}>{meta}</span> : null}
        {service?.gpu && listening ? <span className={META}>占用 GPU</span> : null}
      </div>

      {hint ? <p className={HINT}>{hint}</p> : null}

      <div className={ACTIONS}>
        <Button className={ACTION} disabled={!service || isPending || (listening && !service.owned)} onClick={() => run(service?.owned ? 'stop' : 'start')}>
          {pendingAction === 'start' ? '启动中…' : pendingAction === 'stop' ? '停止中…' : service?.owned ? '停止' : listening ? '外部运行中' : '启动'}
        </Button>
        <Button
          className={ACTION}
          disabled={!service?.url || isPending}
          onClick={() => run('open')}
          title={service?.url ? `打开 ${service.url}` : '这个服务没有页面'}
        >
          {pendingAction === 'open' ? '打开中…' : '打开'}
        </Button>
      </div>

      {accessory ? <div className={ACCESSORY}>{accessory}</div> : null}
    </article>
  );
}
