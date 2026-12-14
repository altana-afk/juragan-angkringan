/**
 * DATA AKUN DI PERANGKAT (0.29.0) — yang dihapus saat "Keluar akun".
 *
 * Keluar akun = progres diunggah dulu, lalu semua data milik akun dihapus dari perangkat ini, sehingga perangkat
 * kembali menjadi tamu dengan permainan kosong (keputusan D4). Yang dihapus:
 * - save permainan utama (`juragan-angkringan:save`) beserta cadangannya (`:save:cadangan`, `:save:cadangan-akun`);
 * - meta sinkron (`juragan-angkringan:sinkron`) & penanda "pernah login" (`juragan-angkringan:akun`);
 * - cache Kotak Surat akun (`juragan-angkringan:surat`);
 * - salinan dompet akun di profil premium (diamond/item/Monthly Pass akun + antrean penutupan hari) lewat
 *   `PremiumService.setAccount(null, null, { signedOut: true })` — dompet TAMU perangkat tidak disentuh.
 *
 * Yang TIDAK dihapus (pengaturan perangkat): bahasa, audio, grafis, gerak, UI, analitik, ID perangkat
 * (`juragan-angkringan:device`), papan stok, catatan changelog yang sudah dibaca.
 */
import { SAVE_KEY, type StorageLike } from '../systems/SaveSystem';
import { CLOUD_BACKUP_KEY, DEVICE_BACKUP_KEY, SYNC_META_KEY } from './syncState';

/** Pernah login di perangkat ini → Firebase dimuat saat game dibuka supaya sesi langsung pulih. */
export const LOGIN_FLAG_KEY = 'juragan-angkringan:akun';
/** Cache Kotak Surat akun (tampilan offline & badge). */
export const MAIL_CACHE_KEY = 'juragan-angkringan:surat';

/** Semua kunci LocalStorage milik akun yang dihapus saat keluar akun. */
export const ACCOUNT_DATA_KEYS: readonly string[] = [SAVE_KEY, DEVICE_BACKUP_KEY, CLOUD_BACKUP_KEY, SYNC_META_KEY, LOGIN_FLAG_KEY, MAIL_CACHE_KEY];

/** Hapus data akun dari perangkat. `premium` = layanan premium (cache dompet akun ikut dibuang). */
export function clearAccountData(storage: StorageLike, premium?: { setAccount(uid: null, backend: null, opts: { signedOut: boolean }): void }): void {
  for (const key of ACCOUNT_DATA_KEYS) {
    try {
      storage.removeItem(key);
    } catch {
      /* penyimpanan diblokir: lewati */
    }
  }
  premium?.setAccount(null, null, { signedOut: true });
}
