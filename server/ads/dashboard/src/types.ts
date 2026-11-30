/** Bentuk respons API admin (lihat server/ads/app.ts). Hanya field yang dipakai dashboard. */

export type Role = 'admin' | 'viewer';

export interface Metrics {
  requests: number;
  filled: number;
  renders: number;
  visible: number;
  offlineOrDemo: number;
  providerImpressions: number;
  errors: number;
  fillRate: number | null;
  errorRate: number | null;
  validImpressions: number;
  estimatedRevenue: number | null;
  providerReportedRevenue: number | null;
}

export interface ProviderStatus {
  ok: boolean;
  state: string;
  message: string;
  demo: boolean;
}

export interface Overview {
  demo: boolean;
  range: { from: string; to: string };
  billboards: { total: number; active: number; inactive: number };
  totals: Metrics;
  provider: ProviderStatus & { id: string };
  daily: (Metrics & { day: string })[];
}

export interface Billboard {
  id: string;
  mapId: string;
  type: string;
  kind: 'small' | 'large' | 'digital' | 'wall';
  slot: string;
  mapEnabled: boolean;
  override: boolean | null;
  name: string;
  updatedAt: number;
  active: boolean;
  creatives: string[];
}

export interface Provider {
  id: string;
  name: string;
  adapter: string;
  enabled: boolean;
  config: { ecpm?: number | null; currency?: string; note?: string } & Record<string, unknown>;
  updatedAt: number;
  lastTest: { at: number; ok: boolean; message: string } | null;
  hasCredentials: boolean;
  demo: boolean;
  status: ProviderStatus | null;
  active: boolean;
}

export interface Slot {
  id: string;
  name: string;
  aspect: string;
  priority: number;
  billboards: string[];
}

export interface Creative {
  id: string;
  campaignId: string;
  slot: string;
  aspect: string;
  mime: string;
  width: number;
  height: number;
  bytes: number;
  startsAt: number;
  endsAt: number;
  priority: number;
  weight: number;
  status: string;
  label: string;
}

export interface CreativesResponse {
  demo: boolean;
  provider: { id: string; enabled: boolean };
  gameEnabled: boolean;
  creatives: Creative[];
  error: string | null;
}

export interface AnalyticsRow extends Metrics {
  key: string;
}

export interface Analytics {
  demo: boolean;
  range: { from: string; to: string };
  totals: Metrics;
  byBillboard: AnalyticsRow[];
  byMap: AnalyticsRow[];
  byDate: AnalyticsRow[];
}

export type Mime = 'image/png' | 'image/jpeg' | 'image/webp';

export interface GameSettings {
  enabled: boolean;
  rotationSeconds: number;
  minRotationSeconds: number;
  cacheTtlSeconds: number;
  maxCreativeBytes: number;
  allowedMimes: Mime[];
  timeoutMs: number;
  offlineFallback: boolean;
  refreshSeconds: number;
}

export interface ServerSettings {
  game: GameSettings;
  activeProvider: string;
  logging: boolean;
  collectDiagnostics: boolean;
  requireConsent: boolean;
  retentionDays: number;
}
