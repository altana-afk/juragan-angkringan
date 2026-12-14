/**
 * ATURAN SINKRONISASI CLOUD SAVE (0.27.0) — fungsi murni, tanpa Firebase, supaya mudah diuji.
 *
 * Istilah:
 * - "revisi" (rev): nomor yang naik 1 setiap kali save di akun ditulis. Aturan Firestore menolak tulisan yang
 *   tidak tepat +1 dari revisi sebelumnya, jadi dua perangkat tidak bisa saling menimpa diam-diam.
 * - "meta" perangkat: akun mana yang tertaut di perangkat ini, revisi akun yang terakhir dipakai perangkat ini
 *   (`baseRev`), dan apakah ada perubahan lokal yang belum terunggah (`dirty`). Disimpan di LocalStorage dan
 *   bertahan walau browser ditutup, jadi perubahan yang belum terkirim dikirim saat game dibuka lagi.
 *
 * Setelah akun tertaut, AKUN adalah sumber kebenaran. Save lokal hanya cache & penampung sementara saat offline.
 */

export const SYNC_META_KEY = 'juragan-angkringan:sinkron';
/** Salinan save perangkat sebelum ditimpa save akun (bisa dipulihkan). */
export const DEVICE_BACKUP_KEY = 'juragan-angkringan:save:cadangan';
/** Salinan save akun sebelum ditimpa save perangkat saat konflik diselesaikan dengan "pakai perangkat ini". */
export const CLOUD_BACKUP_KEY = 'juragan-angkringan:save:cadangan-akun';

export interface SyncMeta {
  /** Akun yang tertaut ke perangkat ini. null = belum pernah menautkan. */
  uid: string | null;
  /** Revisi save akun yang menjadi dasar save perangkat ini (0 = akun belum punya save). */
  baseRev: number;
  /** Ada perubahan save di perangkat yang belum terunggah ke akun. */
  dirty: boolean;
  /** Waktu (ISO) sinkron terakhir yang berhasil. */
  lastSync: string | null;
}

export function emptyMeta(): SyncMeta {
  return { uid: null, baseRev: 0, dirty: false, lastSync: null };
}

/** Baca meta dari teks LocalStorage; data rusak → meta kosong (aman: dianggap belum tertaut). */
export function parseMeta(text: string | null): SyncMeta {
  if (!text) return emptyMeta();
  try {
    const r = JSON.parse(text) as Partial<SyncMeta>;
    return {
      uid: typeof r.uid === 'string' && r.uid ? r.uid : null,
      baseRev: Number.isInteger(r.baseRev) && (r.baseRev as number) >= 0 ? (r.baseRev as number) : 0,
      dirty: r.dirty === true,
      lastSync: typeof r.lastSync === 'string' ? r.lastSync : null,
    };
  } catch {
    return emptyMeta();
  }
}

/** Revisi dokumen akun. Dokumen lama (sebelum 0.27) tanpa revisi dianggap revisi 0. */
export function revOf(doc: { rev?: unknown } | null): number {
  if (!doc) return 0;
  return Number.isInteger(doc.rev) && (doc.rev as number) > 0 ? (doc.rev as number) : 0;
}

export type LoginPlan =
  /** Kondisi A: akun belum punya save → unggah progres perangkat (jika ada). */
  | { kind: 'link-upload' }
  /** Akun belum punya save dan perangkat juga kosong → cukup tautkan. */
  | { kind: 'link-empty' }
  /** Perangkat kosong / sama persis dengan akun → pakai save akun tanpa bertanya. */
  | { kind: 'link-use-cloud' }
  /** Kondisi B: akun & perangkat sama-sama punya progres berbeda → tanya LANJUTKAN / BATALKAN. */
  | { kind: 'link-ask' }
  /** Sudah tertaut, tidak ada yang berubah. */
  | { kind: 'in-sync' }
  /** Sudah tertaut, perangkat punya perubahan baru, akun tidak berubah → unggah. */
  | { kind: 'push' }
  /** Sudah tertaut, akun lebih baru (diubah perangkat lain), perangkat tidak berubah → muat save akun. */
  | { kind: 'pull' }
  /** Sudah tertaut, akun DAN perangkat sama-sama berubah sejak sinkron terakhir → pemain memilih. */
  | { kind: 'conflict' };

export interface LoginInput {
  uid: string;
  meta: SyncMeta;
  localText: string | null;
  cloud: { text: string; rev: number } | null;
}

/**
 * Tentukan langkah setelah login atau saat game dibuka dengan akun yang sudah masuk.
 * Tidak pernah memilih langkah yang menimpa progres tanpa persetujuan pemain, kecuali bila progres yang ditimpa
 * memang sudah ada di tempat lain (save akun yang sama, atau perangkat kosong).
 */
export function planLogin({ uid, meta, localText, cloud }: LoginInput): LoginPlan {
  const linked = meta.uid === uid;
  if (!linked) {
    if (!cloud) return localText ? { kind: 'link-upload' } : { kind: 'link-empty' };
    if (!localText || localText === cloud.text) return { kind: 'link-use-cloud' };
    return { kind: 'link-ask' };
  }
  // Sudah tertaut ke akun ini.
  if (!cloud) {
    // Save akun hilang (mis. dihapus): progres perangkat diunggah lagi sebagai revisi pertama.
    return localText ? { kind: 'push' } : { kind: 'in-sync' };
  }
  const cloudChanged = cloud.rev !== meta.baseRev;
  const localChanged = meta.dirty && localText !== null && localText !== cloud.text;
  if (!cloudChanged) return localChanged ? { kind: 'push' } : { kind: 'in-sync' };
  if (!localChanged || localText === null) return { kind: 'pull' };
  return { kind: 'conflict' };
}

/** Status sinkron yang ditampilkan ke pemain. */
/** `taken` (0.29.0): akun sedang dipegang perangkat lain → perangkat ini tidak mengunggah. */
export type SyncStatus = 'off' | 'synced' | 'syncing' | 'waiting' | 'error' | 'conflict' | 'taken';

/** Status ketika unggahan tidak bisa dilakukan sekarang. */
export function statusWhenBlocked(online: boolean): SyncStatus {
  return online ? 'error' : 'waiting';
}

/** Galat konflik revisi: akun sudah ditulis perangkat lain sejak sinkron terakhir. */
export class RevisionConflict extends Error {
  readonly code = 'save/conflict';
  constructor(readonly cloudRev: number) {
    super('revision conflict');
  }
}
