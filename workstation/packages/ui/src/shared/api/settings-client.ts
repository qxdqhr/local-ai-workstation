import { mutate, request } from './request';
interface ServiceSetting {
  port: number;
  enabled: boolean;
}

export interface Settings {
  version: 1;
  device: string;
  services: Record<string, ServiceSetting>;
  root: string;
  workstation: string;
  download: {
    proxy: string;
    hfEndpoint: string;
    concurrency: number;
  };
  ui: {
    locale: string;
  };
}

export interface ConfigIssue {
  level: "error" | "warn";
  field: string;
  message: string;
}

interface DoctorCheck {
  id: string;
  label: string;
  level: "ok" | "warn" | "error";
  detail: string;
  fix?: string;
}

export interface DoctorReport {
  generatedAt: string;
  summary: { ok: number; warn: number; error: number };
  checks: DoctorCheck[];
}


export interface SettingsResult { settings: Settings; file?: string; issues?: ConfigIssue[] }
export const settingsClient = {
  load: (signal: AbortSignal) => request<SettingsResult>('/config', { signal }),
  save: (settings: Settings) => mutate<SettingsResult>('settings', '/config', settings),
  doctor: (signal: AbortSignal) => request<DoctorReport>('/doctor', { signal }),
};
export function isSettings(value: unknown): value is Settings {
  if (!value || typeof value !== 'object') return false;
  const v = value as Settings;
  return v.version === 1 && typeof v.root === 'string' && typeof v.workstation === 'string' && typeof v.device === 'string'
    && !!v.services && Object.values(v.services).every(s => typeof s.port === 'number' && Number.isFinite(s.port) && typeof s.enabled === 'boolean')
    && !!v.download && typeof v.download.proxy === 'string' && typeof v.download.hfEndpoint === 'string' && Number.isFinite(v.download.concurrency)
    && !!v.ui && typeof v.ui.locale === 'string';
}
