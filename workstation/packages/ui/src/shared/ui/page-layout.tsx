"use client";

import type { ReactNode } from "react";

/** List content owns spacing; the section shell owns vertical scrolling. */
export function ListPage({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`px-4 pt-5 pb-10 sm:px-7 [&_h1]:m-0 [&_h1]:text-ws-title [&_h1]:font-semibold ${className}`}>{children}</div>;
}

/** Workspace owns available height; each pane explicitly owns its scroll area. */
export function WorkspacePage({ children }: { children: ReactNode }) {
  return <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">{children}</div>;
}
