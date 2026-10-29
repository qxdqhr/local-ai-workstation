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

const PRODUCT =
  'box-border flex w-full items-center gap-2 rounded-[10px] border border-[color-mix(in_srgb,var(--color-ws-brand)_28%,var(--color-ws-border))] bg-[color-mix(in_srgb,var(--color-ws-brand)_8%,var(--color-ws-surface))] p-2.5 shadow-ws-card text-ws-text';
const PRODUCT_LINK = `${PRODUCT} no-underline transition-colors hover:border-ws-brand hover:bg-ws-raised ${FOCUS}`;
const PRODUCT_ICON = 'inline-flex flex-none text-ws-brand';
const PRODUCT_COPY = 'flex min-w-0 flex-1 flex-col gap-px';
const PRODUCT_TITLE = 'text-[13.5px] font-[650] leading-[1.3]';
const PRODUCT_DETAIL = 'text-[10.5px] leading-[1.4] text-ws-dim';
const PRODUCT_CTA = 'inline-flex flex-none items-center text-ws-brand';

const ARTIFACT = 'box-border flex w-full items-center gap-2 rounded-lg border border-ws-border bg-ws-surface px-2.5 py-1.5 text-ws-text shadow-ws-soft';
const ARTIFACT_LINK = `${ARTIFACT} no-underline transition-colors hover:border-ws-border-strong hover:bg-ws-raised ${FOCUS}`;
const ARTIFACT_STATIC = `${ARTIFACT} bg-ws-canvas`;
const ARTIFACT_ICON = 'inline-flex flex-none text-ws-dim';
const ARTIFACT_COPY = 'flex min-w-0 flex-1 flex-col gap-px';
const ARTIFACT_TITLE = 'text-[12px] font-[650] leading-[1.35]';
const ARTIFACT_DETAIL =
  'truncate text-[10.5px] leading-[1.4] text-ws-dim max-[1240px]:whitespace-normal max-[600px]:break-words';
const ARTIFACT_CTA = 'inline-flex flex-none items-center text-ws-brand';

const SERVICE =
  'box-border group flex w-full min-w-0 flex-col gap-1.5 rounded-[10px] border border-ws-border bg-[color-mix(in_srgb,var(--color-ws-brand)_5%,var(--color-ws-surface))] p-2 shadow-ws-soft data-[state=listening]:border-[color-mix(in_srgb,var(--color-ws-ok)_30%,var(--color-ws-border))] data-[state=pinned]:border-[color-mix(in_srgb,var(--color-ws-warn)_34%,var(--color-ws-border))]';
const SERVICE_HEAD = 'flex min-w-0 items-start gap-[7px]';
const SERVICE_ICON = 'mt-px inline-flex flex-none text-ws-dim';
const SERVICE_COPY = 'flex min-w-0 flex-col gap-px';
const SERVICE_NAME = 'truncate text-[12.5px] font-[650] leading-[1.35]';
const SERVICE_ROLE = 'text-[10.5px] leading-[1.35] text-ws-dim';
const PORT = 'ml-auto flex-none pt-px font-ws-mono text-[10px] text-ws-dim tabular-nums';
const STATE = 'flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[10.5px] leading-[1.4]';
const DOT =
  'size-[7px] flex-none rounded-full bg-ws-idle data-[state=listening]:bg-ws-ok data-[state=pinned]:bg-ws-warn';
const STATE_LABEL =
  'font-semibold text-ws-text group-data-[state=stopped]:font-normal group-data-[state=stopped]:text-ws-dim group-data-[state=loading]:font-normal group-data-[state=loading]:text-ws-dim';
const META = 'text-ws-dim';
const HINT = 'm-0 text-[10px] leading-[1.45] text-[color-mix(in_srgb,var(--color-ws-warn)_55%,var(--color-ws-text))]';
const ACTIONS = 'grid grid-cols-3 gap-1';
const ACTION = 'w-full px-1 py-[3px] text-[10.5px]';

const ACCESSORY = 'mt-px border-t border-ws-border pt-[5px]';
const ACCESSORY_ROW = 'flex flex-wrap items-center gap-x-[5px] gap-y-[3px] text-[10px] leading-[1.4]';
const ACCESSORY_NAME = 'text-ws-dim';
const ACCESSORY_PORT = 'font-ws-mono text-[9.5px] text-ws-dim tabular-nums';
const ACCESSORY_STATE = 'text-ws-dim';
const ACCESSORY_ACTIONS = 'ml-auto flex flex-wrap gap-0.5';
const ACCESSORY_BTN =
  'box-border border-0 bg-transparent px-0.5 py-px text-[10px] leading-[1.3] text-ws-brand hover:underline disabled:cursor-not-allowed disabled:text-ws-idle disabled:no-underline focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-ws-brand';

export function FlowIcon({ kind, size = 16 }: { kind: FlowIconKind; size?: number }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {kind === 'theme' ? (
        <>
          <path d="M10 2.6l1.7 5 5 1.7-5 1.7-1.7 5-1.7-5-5-1.7 5-1.7z" />
          <path d="M16.2 14.4l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5z" />
        </>
      ) : kind === 'script' ? (
        <>
          <path d="M5 2.8h6.5L15 6.3v10.9H5z" />
          <path d="M11.5 2.8v3.5H15" />
          <path d="M7.3 9h5.4M7.3 12h5.4M7.3 15h3.2" />
        </>
      ) : kind === 'comic' ? (
        <>
          <rect x="2.8" y="3.4" width="14.4" height="13.2" rx="1.6" />
          <circle cx="7" cy="7.6" r="1.2" />
          <path d="M3.4 14.5l4.2-4.1 3.1 3 2.3-2.2 3.6 3.5" />
        </>
      ) : kind === 'dub' ? (
        <>
          <rect x="2.8" y="4" width="14.4" height="12" rx="1.8" />
          <path d="M8.2 7.4l4.4 2.6-4.4 2.6z" />
        </>
      ) : kind === 'live2d' ? (
        <>
          <path d="M10 2.8l7 3.4-7 3.4-7-3.4z" />
          <path d="M3 10.2l7 3.4 7-3.4M3 13.6l7 3.4 7-3.4" />
        </>
      ) : kind === 'jobs' ? (
        <>
          <rect x="3.2" y="3.2" width="13.6" height="13.6" rx="2" />
          <path d="M6.4 7.2h7.2M6.4 10.2h7.2M6.4 13.2h4.4" />
        </>
      ) : kind === 'audio' ? (
        <>
          <path d="M3 10h1.5M6.4 6.2v7.6M9.8 4v12M13.2 7v6M16.6 8.6v2.8" />
        </>
      ) : (
        <>
          <circle cx="10" cy="10" r="7" />
          <circle cx="10" cy="10" r="1.8" />
        </>
      )}
    </svg>
  );
}

export function RouteStep({ children }: { children: ReactNode }) {
  return <div className="ws-route-step relative min-w-0">{children}</div>;
}

export function ProductRootNode({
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
      <span className={PRODUCT_ICON}>
        <FlowIcon kind={icon} size={18} />
      </span>
      <span className={PRODUCT_COPY}>
        <strong className={PRODUCT_TITLE}>{title}</strong>
        <span className={PRODUCT_DETAIL}>{detail}</span>
      </span>
      {href ? (
        <span className={PRODUCT_CTA} aria-hidden="true">
          <svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
            <path d="M2.4 6h7.2M6.8 3.2L9.6 6l-2.8 2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      ) : null}
    </>
  );

  return href ? (
    <Link href={href} className={PRODUCT_LINK} title={`${cta}：${title}`}>
      {body}
    </Link>
  ) : (
    <div className={PRODUCT}>{body}</div>
  );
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
        <button type="button" className={ACCESSORY_BTN} disabled={!service || listening || isPending} onClick={() => run('start')}>
          启动
        </button>
        <button type="button" className={ACCESSORY_BTN} disabled={!service || !listening || isPending} onClick={() => run('stop')}>
          停止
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
          <svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
            <path d="M2.4 6h7.2M6.8 3.2L9.6 6l-2.8 2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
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
        <span className={PORT}>{service ? `:${service.port}` : '—'}</span>
      </div>

      <div className={STATE}>
        <span className={DOT} data-state={state} aria-hidden="true" />
        <span className={STATE_LABEL}>{serviceStateLabel(service)}</span>
        {meta ? <span className={META}>{meta}</span> : null}
        {service?.gpu && listening ? <span className={META}>占用 GPU</span> : null}
      </div>

      {hint ? <p className={HINT}>{hint}</p> : null}

      <div className={ACTIONS}>
        <Button className={ACTION} disabled={!service || listening || isPending} onClick={() => run('start')}>
          {pendingAction === 'start' ? '启动中…' : '启动'}
        </Button>
        <Button className={ACTION} disabled={!service || !listening || isPending} onClick={() => run('stop')}>
          {pendingAction === 'stop' ? '停止中…' : '停止'}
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
