/**
 * Model data backend iklan. Disimpan sebagai satu file JSON (store.ts), terpisah total dari game & save pemain.
 */

export type Role = 'admin' | 'viewer';
export type Aspect = '2:1' | '3:1' | '16:9';
export type Mime = 'image/png' | 'image/jpeg' | 'image/webp';

/** Pengaturan yang dikirim ke game (format sama dengan AdClientConfig di src/ads/AdTypes.ts). */
export interface GameAdSettings {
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
  game: GameAdSettings;
  /** Provider yang dipakai untuk mengisi slot. */
  activeProvider: string;
  /** Catat log permintaan (tanpa IP lengkap). */
  logging: boolean;
  /** Simpan diagnostik dari game. Mati = endpoint impression menerima tapi tidak menyimpan. */
  collectDiagnostics: boolean;
  /** Wajib persetujuan pemain sebelum diagnostik dikirim (dipakai game di Milestone 6). */
  requireConsent: boolean;
  /** Lama penyimpanan statistik harian (hari). */
  retentionDays: number;
}

export interface SlotDef {
  id: string;
  name: string;
  aspect: Aspect;
  /** Prioritas slot saat provider membagi stok (0–100). */
  priority: number;
}

/** Billboard dari peta game (src/data/maps) + pengaturan yang bisa diubah dashboard. */
export interface BillboardRow {
  id: string;
  mapId: string;
  type: string;
  kind: 'small' | 'large' | 'digital' | 'wall';
  slot: string;
  /** Aktif di peta (JSON). */
  mapEnabled: boolean;
  /** Ditimpa dashboard: null = ikut peta. */
  override: boolean | null;
  name: string;
  updatedAt: number;
}

export interface ProviderRow {
  id: string;
  name: string;
  /** Jenis adapter (lihat providers/registry.ts). */
  adapter: string;
  enabled: boolean;
  /** Konfigurasi non-rahasia (mis. eCPM dari laporan resmi provider). */
  config: Record<string, string | number | boolean | null>;
  /** Kredensial terenkripsi (AES-256-GCM); tidak pernah dikirim ke browser. */
  credentials: string | null;
  updatedAt: number;
  lastTest: { at: number; ok: boolean; message: string } | null;
}

export interface Creative {
  id: string;
  campaignId: string;
  slot: string;
  aspect: Aspect;
  mime: Mime;
  width: number;
  height: number;
  bytes: number;
  startsAt: number;
  endsAt: number;
  priority: number;
  weight: number;
  status: 'active' | 'paused' | 'ended';
  /** Nama tampilan di dashboard. */
  label: string;
}

/** Statistik harian per billboard. Sumber setiap angka dipisah (lihat docs/ADS.md). */
export interface DailyStat {
  day: string;
  billboardId: string;
  mapId: string;
  /** Permintaan slot dari game (POST /api/ads/request). */
  requests: number;
  /** Permintaan yang punya materi untuk ditayangkan. */
  filled: number;
  /** Diagnostik game: materi dipasang. */
  renders: number;
  /** Diagnostik game: terlihat ≥ ambang ≥ 1 detik. */
  visible: number;
  /** Diagnostik game saat offline / data demo (tidak dihitung sebagai impresi). */
  offlineOrDemo: number;
  /** Impresi yang DIKONFIRMASI provider (satu-satunya dasar estimasi pendapatan). */
  providerImpressions: number;
  /** Kesalahan (permintaan gagal / materi rusak dilaporkan). */
  errors: number;
}

export interface StoreData {
  version: 1;
  settings: ServerSettings;
  slots: SlotDef[];
  billboards: BillboardRow[];
  providers: ProviderRow[];
  stats: DailyStat[];
  /** Nonce yang sudah dipakai (anti-replay) → kedaluwarsa (ms). */
  nonces: Record<string, number>;
}
