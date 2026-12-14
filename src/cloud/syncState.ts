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
/**
 * Cadangan progres perangkat yang TIDAK terunggah ke akun (0.29.0): akun diambil perangkat lain saat perangkat ini
 * masih punya perubahan, atau save server dipakai menggantikan progres offline.
 */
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
  /**
   * Sudah tertaut, save server yang dipakai (0.29.0: save terakhir terunggah selalu menang, tanpa dialog konflik).
   * `backup` = perangkat punya progres yang belum terunggah → disimpan sebagai cadangan lokal dulu.
   */
  | { kind: 'pull'; backup: boolean };

export interface LoginInput {
  uid: string;
  meta: SyncMeta;
  localText: string | null;
  cloud: { text: string; rev: number } | null;
  /**
   * Siapa pemegang akun SEBELUM perangkat ini mengambil kunci (0.29.0). `taken` = perangkat lain sempat memegang
   * akun → progres perangkat ini yang belum terunggah tidak dipakai. Bawaan `mine`.
   */
  holder?: 'mine' | 'free' | 'taken';
}

/**
 * Tentukan langkah setelah login atau saat perangkat mengambil akun (satu perangkat aktif, 0.29.0).
 * - Belum tertaut: Kondisi A (unggah) / Kondisi B (tanya) seperti 0.27.
 * - Sudah tertaut: hanya satu penulis, jadi tidak ada konflik. Progres perangkat diunggah HANYA bila akun belum
 *   ditulis sejak sinkron terakhir dan tidak ada perangkat lain yang sempat memegang akun; selain itu save server
 *   yang dipakai (progres perangkat yang belum terunggah dicadangkan, tidak diam-diam hilang).
 */
export function planLogin({ uid, meta, localText, cloud, holder = 'mine' }: LoginInput): LoginPlan {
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
  if (!cloudChanged && holder !== 'taken') return localChanged ? { kind: 'push' } : { kind: 'in-sync' };
  if (localText === cloud.text) return { kind: 'in-sync' };
  return { kind: 'pull', backup: localChanged };
}

/**
 * Status sinkron yang ditampilkan ke pemain. `taken` (0.29.0): akun sedang dipegang perangkat lain → perangkat
 * ini tidak mengunggah. (Status `conflict` 0.27 dihapus: dengan satu perangkat aktif tidak ada konflik.)
 */
export type SyncStatus = 'off' | 'synced' | 'syncing' | 'waiting' | 'error' | 'taken';

/** Status ketika unggahan tidak bisa dilakukan sekarang. */
export function statusWhenBlocked(online: boolean): SyncStatus {
  return online ? 'error' : 'waiting';
}

/**
 * Galat revisi: akun sudah ditulis perangkat lain sejak sinkron terakhir. 0.29.0: hanya pengaman — bila terjadi,
 * perlakukan sebagai "kunci diambil perangkat lain" (cek kunci, lalu pakai save server).
 */
export class RevisionConflict extends Error {
  readonly code = 'save/conflict';
  constructor(readonly cloudRev: number) {
    super('revision conflict');
  }
}
