"use client";

import type { ReactNode } from "react";

export function PageError({ children }: { children: ReactNode }) {
  return <p role="alert" className="text-ws-bad">{children}</p>;
}

export function PageLoading({ children }: { children: ReactNode }) {
  return <p role="status" className="text-ws-dim">{children}</p>;
}

export function PageEmpty({ children, title, action }: { children: ReactNode; title?: string; action?: ReactNode }) {
  return <div className="grid gap-2 text-ws-dim">{title ? <strong className="text-ws-text">{title}</strong> : null}<p>{children}</p>{action ? <div>{action}</div> : null}</div>;
}
