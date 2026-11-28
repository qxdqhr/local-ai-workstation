import type { ReactNode } from 'react';
/** Lists scroll in the frame. Workspaces assign scroll ownership to their panes. */
export function PageFrame({ workspace = false, legacy = true, children, className = '' }: { workspace?: boolean; legacy?: boolean; children: ReactNode; className?: string }) {
  return <div data-list-scroll-frame={!workspace || undefined} className={`ws-app ${legacy ? 'ws-legacy' : ''} min-h-0 flex-1 ${workspace ? 'flex flex-col overflow-hidden' : 'h-full overflow-auto'} ${className}`}>{children}</div>;
}
export function Progress({ done, total, label }: { done: number; total: number; label: string }) {
  const maximum = Number.isFinite(total) && total > 0 ? total : undefined;
  const current = maximum && Number.isFinite(done) ? Math.min(maximum, Math.max(0, done)) : undefined;
  return <progress className="h-2 w-full accent-[var(--color-ws-brand)]" aria-label={label} max={maximum} value={current} />;
}
