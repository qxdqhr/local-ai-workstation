"use client";

/**
 * 共享 primitive。
 *
 * 规则：
 *   - 只用 `--ws-*`（也就是 `--dsw-alias-*`）着色，不写死颜色；
 *   - 不引入任何外部依赖，React 由调用方提供；
 *   - 交互可访问性照宿主习惯：role / aria-* / 键盘路径都要有。
 */

import { createContext, useContext, Children, cloneElement, isValidElement, useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/* ------------------------------------------------------------------ button */

export type ButtonTone = 'default' | 'primary' | 'danger';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: ButtonTone;
  busy?: boolean;
}

export function Button({ tone = 'default', busy = false, disabled, className, children, ...rest }: ButtonProps) {
  const inactive = disabled || busy;
  return (
    <button
      type="button"
      disabled={inactive}
      className={cx(
        'box-border inline-flex appearance-none items-center justify-center gap-1.5 rounded-lg border bg-transparent px-3.5 py-[7px] text-sm transition-colors',
        'enabled:hover:border-ws-border-strong enabled:hover:bg-ws-raised',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ws-brand',
        tone === 'default' && 'border-ws-border',
        tone === 'primary' && 'border-ws-brand',
        tone === 'danger' && 'border-ws-bad',
        inactive ? 'cursor-default text-ws-dim' : cx('cursor-pointer', tone === 'danger' ? 'text-ws-bad' : tone === 'primary' ? 'text-ws-brand' : 'text-ws-text'),
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** 必填：图标按钮没有可见文字，读屏只能靠它。 */
  label: string;
}

export function IconButton({ label, className, children, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'box-border inline-flex appearance-none cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-ws-border bg-transparent px-2 py-1.5 text-ws-text transition-colors',
        'hover:border-ws-border-strong hover:bg-ws-raised',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ws-brand',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------- input */

const fieldClass =
  'box-border w-full appearance-none rounded-lg border border-ws-border bg-ws-bg px-2.5 py-1.5 font-ws-mono text-sm text-ws-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ws-brand';

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx(fieldClass, className)} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx(fieldClass, 'font-ws-sans leading-relaxed', className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx(fieldClass, 'cursor-pointer', className)} {...rest}>
      {children}
    </select>
  );
}

export function Checkbox({
  label,
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  return (
    <label className={cx('flex cursor-pointer items-center gap-2 text-sm text-ws-text', className)}>
      <input type="checkbox" className="size-3.5 accent-[var(--color-ws-brand)]" {...rest} />
      {label}
    </label>
  );
}

export interface FieldProps {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
}

export function Field({ label, htmlFor, hint, error, children }: FieldProps) {
  const generated = useId();
  const control = Children.only(children);
  if (!isValidElement<InputHTMLAttributes<HTMLInputElement>>(control)) {
    throw new Error('Field requires one form control');
  }
  const id = htmlFor ?? control.props.id ?? `ws-field-${generated}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [control.props['aria-describedby'], hintId, errorId].filter(Boolean).join(' ') || undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-ws-dim">
        {label}
      </label>
      {cloneElement(control, { id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : control.props['aria-invalid'] })}
      {error ? <p id={errorId} className="m-0 text-ws-bad">{error}</p> : null}
      {hint ? <p id={hintId} className="m-0 text-ws-dim">{hint}</p> : null}
    </div>
  );
}

/* -------------------------------------------------------------------- card */

export interface CardProps {
  title?: ReactNode;
  actions?: ReactNode;
  /** 标题左侧的状态点；不给就不画。 */
  status?: boolean;
  className?: string;
  children: ReactNode;
}

export function Card({ title, actions, status, className, children }: CardProps) {
  return (
    <section className={cx('ws-card box-border min-w-0 rounded-[10px] border border-ws-border bg-ws-surface px-3.5 py-3 [&_.ws-card]:rounded-none [&_.ws-card]:border-0 [&_.ws-card]:bg-transparent [&_.ws-card]:p-0', className)}>
      {title ? (
        <header className="mb-2 flex items-center justify-between font-semibold text-ws-text">
          <span className="flex items-center">
            {status === undefined ? null : (
              <span
                aria-hidden="true"
                className={cx(
                  'mr-1.5 inline-block size-[7px] rounded-full',
                  status ? 'bg-ws-ok' : 'bg-ws-bad',
                )}
              />
            )}
            {title}
          </span>
          {actions ? <span className="normal-case tracking-normal">{actions}</span> : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}

/* -------------------------------------------------------------------- tabs */

export interface TabItem {
  key: string;
  label: ReactNode;
  count?: number;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (key: string) => void;
  label: string;
}

const TabsContext = createContext<{id:string; value:string} | null>(null);
export function TabsScope({value, children}: {value:string; children:ReactNode}) {
  const id = useId();
  return <TabsContext.Provider value={{id, value}}>{children}</TabsContext.Provider>;
}
export function TabPanel({tab, children, className}: {tab:string; children:ReactNode; className?:string}) {
  const scope = useContext(TabsContext);
  if (!scope) throw new Error('TabPanel requires TabsScope');
  return <div role="tabpanel" id={scope.id+'-panel-'+tab} aria-labelledby={scope.id+'-'+tab} hidden={scope.value !== tab} tabIndex={0} className={className}>{children}</div>;
}
export function Tabs({ items, value, onChange, label }: TabsProps) {
  const generated = useId();
  const scope = useContext(TabsContext);
  const id = scope?.id ?? generated;
  return (
    <div role="tablist" aria-label={label} className="flex min-w-0 flex-none gap-1 overflow-x-auto border-b border-ws-border [scrollbar-width:none]" onKeyDown={(event) => {
      const current = items.findIndex((item) => item.key === value);
      const next = event.key === 'ArrowRight' ? (current + 1) % items.length
        : event.key === 'ArrowLeft' ? (current - 1 + items.length) % items.length
        : event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : -1;
      if (next < 0 || !items[next]) return;
      event.preventDefault();
      onChange(items[next].key);
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
    }}>
      {items.map((item) => {
        const active = item.key === value;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            id={`${id}-${item.key}`}
            aria-selected={active}
            aria-controls={`${id}-panel-${item.key}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(item.key)}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-none! border-0 border-b-2 border-transparent bg-transparent px-3 text-sm text-ws-dim hover:bg-ws-raised aria-selected:border-ws-text aria-selected:bg-ws-raised aria-selected:font-semibold aria-selected:text-ws-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ws-brand active:translate-y-0!"
          >
            {item.label}
            {typeof item.count === 'number' ? <span className="text-xs font-normal tabular-nums text-ws-dim">{item.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ dialog */

export interface DialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export function Dialog({ open, title, onClose, children, footer }: DialogProps) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusable = () => Array.from(panel.current?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])',
    ) ?? []).filter(element => element.tabIndex >= 0 && !element.closest('[hidden], [inert]') && element.getClientRects().length > 0);
    const focusFirst = () => (focusable()[0] ?? panel.current)?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close.current();
      }
      if (event.key === 'Tab') {
        const elements = focusable();
        const index = elements.indexOf(document.activeElement as HTMLElement);
        if (!elements.length || index < 0 || (event.shiftKey ? index === 0 : index === elements.length - 1)) {
          event.preventDefault();
          (event.shiftKey ? elements.at(-1) ?? panel.current : elements[0] ?? panel.current)?.focus();
        }
      }
    };
    const onFocus = (event: FocusEvent) => {
      if (!panel.current?.contains(event.target as Node)) focusFirst();
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('focusin', onFocus);
    focusFirst();
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('focusin', onFocus);
      if (trigger?.isConnected) trigger.focus();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-[560px] rounded-xl border border-ws-border bg-ws-surface p-5 outline-none"
      >
        <h2 className="m-0 font-semibold text-ws-text">{title}</h2>
        <div className="mt-3 text-ws-text">{children}</div>
        {footer ? <div className="mt-4 flex justify-end gap-2">{footer}</div> : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------- toast */

export type ToastTone = 'ok' | 'warn' | 'bad';

export interface ToastProps {
  tone?: ToastTone;
  title: ReactNode;
  description?: ReactNode;
}

const TOAST_TONE: Record<ToastTone, string> = {
  ok: 'border-ws-ok',
  warn: 'border-ws-warn',
  bad: 'border-ws-bad',
};

export function Toast({ tone = 'ok', title, description }: ToastProps) {
  return (
    <div role="status" className={cx('rounded-[10px] border bg-ws-surface px-3 py-2', TOAST_TONE[tone])}>
      <p className="m-0 text-ws-text">{title}</p>
      {description ? <p className="mt-0.5 mb-0 text-ws-dim">{description}</p> : null}
    </div>
  );
}

/* -------------------------------------------------------------------- pill */

export function Pill({ state, children }: { state?: 'on' | 'off'; children: ReactNode }) {
  return (
    <span
      className={cx(
        'box-border inline-flex items-center text-xs text-ws-dim',
        state === 'on' &&
          'text-ws-ok',
        state === 'off' && 'text-ws-dim',
      )}
    >
      {children}
    </span>
  );
}
