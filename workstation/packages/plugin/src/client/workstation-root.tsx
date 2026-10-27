import { api } from '@ws/ui';
import { WorkstationApp, type WorkstationHost } from '../../../ui/src/app/workstation-app';
import { useMemo } from 'react';
function collectDshTheme(): Record<string, string> {
  const reads: Array<[string, string]> = [
    ["--dsw-alias-bg-base", "background-color"],
    ["--dsw-alias-bg-layer-1", "background-color"],
    ["--dsw-alias-bg-layer-2", "background-color"],
    ["--dsw-alias-border-l1", "border-top-color"],
    ["--dsw-alias-border-l2", "border-top-color"],
    ["--dsw-alias-label-primary", "color"],
    ["--dsw-alias-label-secondary", "color"],
    ["--dsw-alias-state-idle-primary", "color"],
    ["--dsw-alias-state-success-primary", "color"],
    ["--dsw-alias-state-error-primary", "color"],
    ["--dsw-alias-state-warn-primary", "color"],
    ["--dsw-alias-brand-primary", "color"],
  ];
  const required = [
    "--dsw-alias-bg-base",
    "--dsw-alias-bg-layer-1",
    "--dsw-alias-border-l1",
    "--dsw-alias-label-primary",
    "--dsw-alias-brand-primary",
  ];

  const hosts = [
    document.querySelector(".ws-scope"),
    document.querySelector(".ws-app"),
    document.body,
  ].filter((item): item is HTMLElement => item instanceof HTMLElement);

  for (const host of hosts) {
    const probe = document.createElement("div");
    probe.style.cssText = "position:fixed;left:-10000px;top:-10000px;width:1px;height:1px;border:1px solid transparent";
    host.appendChild(probe);
    const result: Record<string, string> = {};
    try {
      for (const [token, property] of reads) {
        probe.style.setProperty(property, `var(${token})`);
        const value = getComputedStyle(probe).getPropertyValue(property).trim();
        if (value && value !== "rgba(0, 0, 0, 0)") result[token] = value;
      }
    } finally {
      probe.remove();
    }
    // 缺关键 token 时不用这份，避免“部分主题”把窗口弄成半黑半白。
    if (required.every((key) => key in result)) return result;
  }
  return {};
}

export function WorkstationRoot({ buildStamp = '', onOpenConversation, standalone = false }: {
  buildStamp?: string; onOpenConversation?: () => void; standalone?: boolean;
}) {
  const host = useMemo<WorkstationHost>(() => ({
    windowUrl: typeof window === 'undefined' ? '/dsh-local/ws/window' : new URL('/dsh-local/ws/window', window.location.origin).toString(),
    openConversation: onOpenConversation,
    async openWindow() {
      const response = await fetch(api('/window/open'), {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ theme: collectDshTheme() }),
      });
      const body = await response.json() as { ok?: boolean; already?: boolean; error?: string };
      if (!response.ok || !body.ok) throw new Error(body.error || 'HTTP ' + response.status);
      return body;
    },
  }), [onOpenConversation]);
  return <WorkstationApp buildStamp={buildStamp} host={host} standalone={standalone} />;
}
