"use client";

import type { ReactNode } from "react";

/** List content owns spacing; the section shell owns vertical scrolling. */
export function ListPage({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`px-7 pt-5 pb-10 ${className}`}>{children}</div>;
}

/** Workspace owns available height; each pane explicitly owns its scroll area. */
export function WorkspacePage({ children }: { children: ReactNode }) {
  return <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">{children}</div>;
}
