export interface MocapInstallItem {
  id: string;
  label: string;
  ready: boolean;
  detail?: string;
}

export interface MocapInstallSummary {
  ready: boolean;
  ranAt: string | null;
  error?: string;
  items: MocapInstallItem[];
  raw?: Record<string, unknown>;
}

export interface MocapStatus {
  port: number;
  appRoot: string;
  appPresent: boolean;
  listening: boolean;
  healthOk: boolean;
  health?: Record<string, unknown> | null;
  url: string | null;
  busy: boolean;
  lastAction?: string | null;
  install: MocapInstallSummary;
  limits: {
    vramGb: number;
    fixedCameraOnly: boolean;
    message: string;
  };
}