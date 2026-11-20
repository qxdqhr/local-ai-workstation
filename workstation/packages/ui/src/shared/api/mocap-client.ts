import { mutate, request } from './request';

export interface MocapInstallItem {
  id: string;
  label: string;
  ready: boolean;
  detail?: string;
}

export interface MocapStatusView {
  port: number;
  appRoot: string;
  appPresent: boolean;
  listening: boolean;
  healthOk: boolean;
  health?: Record<string, unknown> | null;
  url: string | null;
  busy: boolean;
  lastAction?: string | null;
  install: {
    ready: boolean;
    ranAt: string | null;
    error?: string;
    items: MocapInstallItem[];
  };
  limits: {
    vramGb: number;
    fixedCameraOnly: boolean;
    message: string;
  };
}

export const mocapClient = {
  status: (signal?: AbortSignal) => request<{ ok: boolean; data: MocapStatusView }>('/mocap', { signal }).then((b) => b.data),
  start: () => mutate<{ ok: boolean; status: MocapStatusView }>('mocap', '/mocap/start', undefined, 'POST').then((b) => b.status),
  stop: () => mutate<{ ok: boolean; status: MocapStatusView }>('mocap', '/mocap/stop', undefined, 'POST').then((b) => b.status),
  recheck: () => mutate<{ ok: boolean; status: MocapStatusView }>('mocap', '/mocap/check', undefined, 'POST').then((b) => b.status),
};