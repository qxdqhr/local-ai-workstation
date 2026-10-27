"use client";

import type { ReactNode } from "react";

export function PageError({ children }: { children: ReactNode }) {
  return <p role="alert" className="text-ws-bad">{children}</p>;
}

export function PageLoading({ children }: { children: ReactNode }) {
  return <p role="status" className="text-ws-dim">{children}</p>;
}

export function PageEmpty({ children }: { children: ReactNode }) {
  return <p className="text-ws-dim">{children}</p>;
}
