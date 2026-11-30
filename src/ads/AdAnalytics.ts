/**
 * AdAnalytics (sisi game): catatan DIAGNOSTIK, bukan impresi berbayar.
 *
 * Empat lapisan data sengaja dipisah (lihat docs/ADS.md):
 *   1. render     — materi dipasang di billboard (dicatat di sini, sekali per penayangan)
 *   2. visibility — area iklan terlihat ≥ minRatio selama ≥ 1 detik terus-menerus, tab aktif (dicatat di sini)
 *   3. impresi resmi provider — hanya dari jaringan iklan/backend (Milestone 3–4), TIDAK pernah dari game
 *   4. laporan pendapatan     — hanya dari laporan provider (Milestone 6)
 * Angka dari game tidak boleh dipakai sebagai bukti pendapatan. Penayangan saat offline atau dari data demo
 * ditandai sehingga backend dapat membuangnya.
 *
 * Disimpan di localStorage dengan kunci sendiri ("ja_ad_diag_v1"), dibatasi jumlahnya, terpisah dari save.
 */
import type { StorageLike } from '../systems/SaveSystem';

export const AD_DIAG_KEY = 'ja_ad_diag_v1';
export const AD_DIAG_MAX = 300;
/** Lama terlihat terus-menerus sebelum dicatat sebagai "terlihat" (ms). */
export const VISIBLE_DWELL_MS = 1000;

export type AdDiagKind = 'render' | 'visible';

export interface AdDiagEvent {
  readonly kind: AdDiagKind;
  readonly billboardId: string;
  readonly mapId: string;
  readonly creativeId: string;
  readonly at: number;
  /** Ditayangkan dari cache tanpa koneksi. */
  readonly offline: boolean;
  /** Data demo/simulasi. */
  readonly demo: boolean;
}

interface Showing {
  creativeId: string;
  mapId: string;
  visibleMs: number;
  counted: boolean;
}

export class AdAnalytics {
  private events: AdDiagEvent[] = [];
  private readonly showing = new Map<string, Showing>();

  constructor(private readonly storage: StorageLike | null) {
    try {
      const raw = storage?.getItem(AD_DIAG_KEY);
      const list = raw ? (JSON.parse(raw) as AdDiagEvent[]) : [];
      if (Array.isArray(list)) this.events = list.slice(-AD_DIAG_MAX);
    } catch {
      this.events = [];
    }
  }

  private push(e: AdDiagEvent): void {
    this.events.push(e);
    if (this.events.length > AD_DIAG_MAX) this.events = this.events.slice(-AD_DIAG_MAX);
    try {
      this.storage?.setItem(AD_DIAG_KEY, JSON.stringify(this.events));
    } catch {
      /* penyimpanan penuh: tetap jalan di memori */
    }
  }

  /** Materi baru dipasang di billboard. creativeId null = kembali ke placeholder (tidak dicatat). */
  rendered(billboardId: string, mapId: string, creativeId: string | null, now: number, flags: { offline: boolean; demo: boolean }): void {
    if (!creativeId) {
      this.showing.delete(billboardId);
      return;
    }
    this.showing.set(billboardId, { creativeId, mapId, visibleMs: 0, counted: false });
    this.push({ kind: 'render', billboardId, mapId, creativeId, at: now, offline: flags.offline, demo: flags.demo });
  }

  /**
   * Laporkan keterlihatan selama dt ms. `visible` = memenuhi ambang minRatio & tab browser aktif.
   * Dicatat sekali per penayangan setelah terlihat terus-menerus VISIBLE_DWELL_MS.
   */
  visibility(billboardId: string, visible: boolean, dtMs: number, now: number, flags: { offline: boolean; demo: boolean }): void {
    const s = this.showing.get(billboardId);
    if (!s || s.counted) return;
    s.visibleMs = visible ? s.visibleMs + dtMs : 0;
    if (s.visibleMs >= VISIBLE_DWELL_MS) {
      s.counted = true;
      this.push({ kind: 'visible', billboardId, mapId: s.mapId, creativeId: s.creativeId, at: now, offline: flags.offline, demo: flags.demo });
    }
  }

  list(): readonly AdDiagEvent[] {
    return this.events;
  }

  /** Ringkasan per jenis (untuk debug & dashboard nanti). */
  summary(): Record<AdDiagKind, number> {
    const out: Record<AdDiagKind, number> = { render: 0, visible: 0 };
    for (const e of this.events) out[e.kind]++;
    return out;
  }

  /** Kembalikan event yang gagal dikirim ke depan antrean (tetap dibatasi AD_DIAG_MAX). */
  requeue(events: readonly AdDiagEvent[]): void {
    this.events = [...events, ...this.events].slice(-AD_DIAG_MAX);
    try {
      this.storage?.setItem(AD_DIAG_KEY, JSON.stringify(this.events));
    } catch {
      /* abaikan */
    }
  }

  /** Ambil & hapus antrean (dipakai pengirim diagnostik).*/
  drain(): AdDiagEvent[] {
    const out = this.events;
    this.events = [];
    try {
      this.storage?.removeItem(AD_DIAG_KEY);
    } catch {
      /* abaikan */
    }
    return out;
  }
}
