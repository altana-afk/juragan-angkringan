/**
 * AdProviderAdapter: abstraksi jaringan iklan pihak ketiga, supaya backend tidak bergantung pada satu vendor.
 *
 * Adapter berjalan HANYA di backend: kredensial tidak pernah sampai ke game/browser.
 * Belum ada provider sungguhan (Milestone 4): sebelum menambah adapter nyata, periksa dokumentasi resmi
 * provider — dukungan game HTML5, izin iklan di dalam dunia game, format materi, definisi impresi,
 * dan izin cache/distribusi gambar (lihat docs/ADS.md). Jangan mengarang API provider.
 */
import type { Aspect, Creative, Mime } from '../types.ts';

export interface AdRequestContext {
  readonly slot: string;
  readonly aspect: Aspect;
  readonly billboardId: string;
  readonly mapId: string;
  readonly now: number;
}

export interface ProviderStatus {
  readonly ok: boolean;
  /** connected | not_configured | error | disabled */
  readonly state: 'connected' | 'not_configured' | 'error' | 'disabled';
  readonly message: string;
  /** true = data simulasi; tidak pernah menghasilkan pendapatan. */
  readonly demo: boolean;
}

export interface ImpressionReport {
  readonly creativeId: string;
  readonly billboardId: string;
  readonly at: number;
}

export interface ImpressionResult {
  /**
   * true hanya bila provider sendiri mengonfirmasi impresi (mis. lewat API pelaporan/verifikasi resminya).
   * Diagnostik game TIDAK PERNAH dianggap impresi berbayar.
   */
  readonly confirmed: boolean;
  readonly reason: string;
}

export interface AdProviderAdapter {
  readonly id: string;
  readonly demo: boolean;
  initialize(config: Record<string, unknown>, credentials: string | null): Promise<void>;
  /** Materi yang tersedia untuk sebuah slot. */
  requestAd(ctx: AdRequestContext): Promise<Creative[]>;
  /** Validasi data mentah dari provider sebelum dipakai (provider nyata: respons API-nya). */
  validateResponse(raw: unknown): Creative[];
  /** Isi file materi (dilayani backend ke game). */
  getCreative(id: string): Promise<{ bytes: Buffer; mime: Mime } | null>;
  reportImpression(report: ImpressionReport): Promise<ImpressionResult>;
  getProviderStatus(): ProviderStatus;
  dispose(): Promise<void>;
}
