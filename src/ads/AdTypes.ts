/**
 * Bentuk data iklan yang diterima game dari sumber iklan (backend Milestone 3 / sumber demo lokal).
 * Semua data dari luar divalidasi dulu oleh AdValidator sebelum dipakai.
 */
import type { AdAspect } from './billboard/billboardTypes';

export type AdMime = 'image/png' | 'image/jpeg' | 'image/webp';

/** Materi iklan (satu gambar) dari sebuah kampanye. */
export interface AdCreative {
  readonly id: string;
  readonly campaignId: string;
  /** Ad Slot tempat materi boleh tampil. */
  readonly slot: string;
  readonly aspect: AdAspect;
  /** URL gambar (https, atau path relatif di asal yang sama untuk sumber demo). */
  readonly url: string;
  readonly mime: AdMime;
  /** Ukuran gambar asli (piksel) menurut metadata; dicocokkan lagi setelah gambar dibuka. */
  readonly width: number;
  readonly height: number;
  /** Ukuran file maksimum yang dijanjikan metadata (byte). */
  readonly bytes: number;
  /** Periode kampanye (ms sejak epoch). */
  readonly startsAt: number;
  readonly endsAt: number;
  /** Prioritas: angka lebih besar tampil lebih dulu dalam rotasi. */
  readonly priority: number;
  /** Bobot jatah tayang di antara materi dengan prioritas sama (1–10). */
  readonly weight: number;
  /** Status kampanye dari backend; hanya "active" yang tampil. */
  readonly status: 'active' | 'paused' | 'ended';
}

/** Pengaturan sistem iklan dari backend. Batas aman ditegakkan di AdValidator. */
export interface AdClientConfig {
  readonly enabled: boolean;
  /** Interval rotasi materi per billboard (detik). */
  readonly rotationSeconds: number;
  /** Batas bawah rotasi (detik) — mencegah pergantian terlalu sering. */
  readonly minRotationSeconds: number;
  /** Masa simpan materi di cache (detik). */
  readonly cacheTtlSeconds: number;
  /** Ukuran file materi maksimum (byte). */
  readonly maxCreativeBytes: number;
  readonly allowedMimes: readonly AdMime[];
  /** Domain sumber gambar yang diizinkan (selain asal yang sama). */
  readonly allowedHosts: readonly string[];
  /** Batas waktu tiap permintaan jaringan (ms). */
  readonly timeoutMs: number;
  /** Pakai materi dari cache saat offline. */
  readonly offlineFallback: boolean;
  /** Seberapa sering konfigurasi diminta ulang (detik). */
  readonly refreshSeconds: number;
}

export interface AdConfigResponse {
  readonly config: AdClientConfig;
  readonly creatives: readonly AdCreative[];
  /** true = data demo/simulasi (bukan iklan berbayar). */
  readonly demo: boolean;
  /** Billboard yang dimatikan dari dashboard (menampilkan placeholder, tidak meminta iklan). */
  readonly disabledBillboards: readonly string[];
}

/** Status sistem iklan secara keseluruhan (untuk diagnostik & debug). */
export type AdSystemStatus = 'off' | 'loading' | 'online' | 'offline' | 'error';
