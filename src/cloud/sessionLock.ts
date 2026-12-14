/**
 * SATU AKUN = SATU PERANGKAT AKTIF (0.29.0) — fungsi murni, tanpa Firebase, supaya mudah diuji.
 *
 * Dokumen Firestore `sessions/{uid}` = perangkat yang sedang memegang akun. Perangkat yang masuk akun, menekan
 * Lanjutkan/Mulai Baru, atau "Main di perangkat ini" mengambil kunci itu. Perangkat lain yang sedang bermain
 * melihat perubahan lewat listener, berhenti mengunggah, lalu kembali ke menu utama.
 * Aturan Firestore menolak tulisan save dari perangkat yang bukan pemegang kunci (penjaga utama).
 */

/**
 * - `unknown`: belum tahu (belum login / belum terbaca dari server).
 * - `mine`: perangkat ini pemegang akun → boleh mengunggah.
 * - `taken`: akun dipegang perangkat lain → tidak mengunggah.
 * - `free`: belum ada pemegang (akun lama, atau pemegang terakhir sudah keluar akun).
 */
export type LockState = 'unknown' | 'mine' | 'taken' | 'free';

/** Status kunci dari dokumen sesi. */
export function lockStateOf(session: { deviceId: string } | null, myDevice: string): LockState {
  if (!session) return 'free';
  return session.deviceId === myDevice ? 'mine' : 'taken';
}

/**
 * Perangkat lain baru saja mengambil akun dan perangkat ini harus dihentikan (kembali ke menu + pesan)?
 * Ya bila sebelumnya perangkat ini pemegang, atau permainan sedang berjalan.
 */
export function shouldKick(prev: LockState, next: LockState, inGame: boolean): boolean {
  return next === 'taken' && (prev === 'mine' || inGame);
}

/** Nama perangkat ringkas dari user agent, mis. "Chrome · Windows" (≤ 60 karakter, tanpa data pribadi). */
export function deviceLabel(ua: string): string {
  const browser = /Edg\//.test(ua)
    ? 'Edge'
    : /OPR\/|Opera/.test(ua)
      ? 'Opera'
      : /SamsungBrowser/.test(ua)
        ? 'Samsung Internet'
        : /Firefox\//.test(ua)
          ? 'Firefox'
          : /Chrome\//.test(ua)
            ? 'Chrome'
            : /Safari\//.test(ua)
              ? 'Safari'
              : 'Browser';
  const os = /Android/.test(ua)
    ? 'Android'
    : /iPhone|iPad|iPod/.test(ua)
      ? 'iOS'
      : /Windows/.test(ua)
        ? 'Windows'
        : /Mac OS X|Macintosh/.test(ua)
          ? 'macOS'
          : /Linux/.test(ua)
            ? 'Linux'
            : '';
  return (os ? `${browser} · ${os}` : browser).slice(0, 60);
}
