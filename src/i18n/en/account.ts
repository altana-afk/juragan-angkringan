/**
 * Terjemahan bahasa Inggris fitur akun & cloud save (0.27.0). Kunci = teks Indonesia persis seperti di kode.
 */
export const ACCOUNT_EN: Record<string, string> = {
  // src/cloud/CloudSync.ts
  'Save di akun tidak valid (diubah di luar game) dan tidak dipakai.': 'The save in your account is invalid (it was changed outside the game) and was not used.',
  'Save di akun tidak valid.': 'The save in your account is invalid.',
  'Akun belum punya data permainan. Progres di perangkat ini disimpan ke akun.': 'This account has no game data yet. Progress on this device is being saved to the account.',
  'Progres berhasil disimpan ke akun.': 'Progress saved to your account.',
  'AKUN SUDAH MEMILIKI DATA PERMAINAN': 'THIS ACCOUNT ALREADY HAS GAME DATA',
  'Akun yang kamu masuki sudah memiliki save progress sebelumnya.\n\nJika kamu melanjutkan:\n• Save progress lokal yang sedang dimainkan akan digantikan.\n• Save progress dari akun akan dimuat ke perangkat ini.\n• Progres lokal yang belum tersimpan di akun tidak akan digunakan (salinan cadangannya tetap disimpan di perangkat).\n\nSave di akun: {cloud}\nTerakhir disimpan ke akun: {at} · versi game {version} · revisi {rev}\nSave di perangkat ini: {local}{2}':
    'The account you signed in to already has saved progress.\n\nIf you continue:\n• The local progress you are playing will be replaced.\n• The progress from the account will be loaded on this device.\n• Local progress that was never saved to the account will not be used (a backup copy stays on this device).\n\nAccount save: {cloud}\nLast saved to account: {at} · game version {version} · revision {rev}\nSave on this device: {local}{2}',
  BATALKAN: 'CANCEL',
  'Penautan dibatalkan. Progres di perangkat ini tetap dipakai.': 'Linking cancelled. The progress on this device is kept.',
  LANJUTKAN: 'CONTINUE',
  'Ada progres lebih baru di akun': 'Newer progress in your account',
  'Progres di akun sudah diperbarui dari perangkat lain. Progres itu akan dimuat dan kamu kembali ke menu utama.': 'Your account progress was updated from another device. It will be loaded and you will return to the main menu.',
  'Muat progres akun': 'Load account progress',
  // src/cloud/firebase.ts
  'Demi keamanan, keluar lalu masuk lagi ke akun ini, kemudian ulangi.': 'For security, sign out and sign in to this account again, then try again.',
  'Save di akun sudah diubah perangkat lain.': 'The account save was changed by another device.',
  // src/systems/SaveSystem.ts
  'Penyimpanan perangkat menolak data akun.': 'This device refused to store the account data.',
  'Data akun tidak bisa dimuat: {message}': 'The account data could not be loaded: {message}',
  // src/ui/AccountPanel.ts
  'Tersinkronisasi · {0}': 'Synced · {0}',
  Tersinkronisasi: 'Synced',
  'Sedang menyinkronkan…': 'Syncing…',
  'Menunggu koneksi': 'Waiting for connection',
  'Sinkronisasi gagal': 'Sync failed',
  'Belum tersambung': 'Not connected',
  'Perubahan disimpan dulu di perangkat ini dan dikirim otomatis saat internet tersambung lagi.': 'Changes are kept on this device and sent automatically when the internet is back.',
  'Ada perubahan baru yang segera dikirim.': 'New changes will be sent shortly.',
  'Ketik HAPUS untuk konfirmasi': 'Type HAPUS to confirm',
  'Yang dihapus permanen dari akun:': 'Permanently removed from the account:',
  'save progress di akun dan rekor leaderboard': 'saved progress in the account and leaderboard records',
  username: 'username',
  'diamond, item, dan hadiah harian di akun': 'diamonds, items, and daily rewards in the account',
  'kepemilikan produk berbayar (Angkringan Pass, tema, booster permanen)': 'paid product ownership (Angkringan Pass, themes, permanent boosters)',
  'Catatan transaksi pembayaran tetap disimpan server sesuai ketentuan layanan pembayaran. Save di perangkat ini tidak dihapus, jadi kamu tetap bisa bermain tanpa akun.':
    'Payment transaction records are kept on the server as required by the payment provider. The save on this device is not deleted, so you can keep playing without an account.',
  'Hapus akun?': 'Delete account?',
  'Hapus akun permanen': 'Delete account permanently',
  'Ketik HAPUS (huruf besar) untuk melanjutkan.': 'Type HAPUS (capital letters) to continue.',
  'Akun dihapus. Progres di perangkat ini tetap ada.': 'Account deleted. The progress on this device is still here.',
  'Hapus akun…': 'Delete account…',
  // src/ui/PauseMenu.ts
  'Akun · {0}': 'Account · {0}',
  'Akun & simpan di awan': 'Account & cloud save',
  // 0.29.0 — satu perangkat aktif (src/cloud/CloudSync.ts, src/ui/AccountPanel.ts)
  'Akunmu sedang dipakai di perangkat lain ({label}). Progres di perangkat ini tidak disimpan ke akun.': 'Your account is being used on another device ({label}). Progress on this device is not saved to the account.',
  'perangkat lain': 'another device',
  '\n\nProgres yang belum terunggah disimpan sebagai cadangan di perangkat ini.': '\n\nProgress that was not uploaded yet is kept as a backup on this device.',
  'Akun dipakai di perangkat lain': 'Account in use on another device',
  'Dipakai di perangkat lain': 'In use on another device',
  // 0.29.0 — tanpa dialog konflik, "Main di perangkat ini"
  'Progres di perangkat ini yang belum terunggah disimpan sebagai cadangan. Progres terakhir di akun yang dipakai.': 'Progress on this device that was not uploaded yet was kept as a backup. The latest progress in your account is used.',
  'Butuh koneksi internet untuk mengambil akun dari perangkat lain.': 'You need an internet connection to take the account over from another device.',
  'Akun sedang dipakai di perangkat lain.': 'This account is in use on another device.',
  'Akunmu sedang dipakai di {label}. Pilih "Main di perangkat ini" untuk melanjutkan di sini: perangkat lain akan kembali ke menu utama dan progres terakhir di akun dimuat ke perangkat ini.': 'Your account is in use on {label}. Choose "Play on this device" to continue here: the other device returns to the main menu and the latest progress in your account is loaded on this device.',
  'Main di perangkat ini': 'Play on this device',
  'Akun sedang dipakai di {label}. Perangkat ini tidak menyimpan progres ke akun sampai kamu memilih "Main di perangkat ini".': 'The account is in use on {label}. This device does not save progress to the account until you choose "Play on this device".',
  // 0.29.0 — keluar akun bersih
  'Progres belum tersimpan': 'Progress not saved',
  'Progres sejak {time} belum tersimpan ke akun. Tetap keluar? Progres itu akan hilang dari perangkat ini.': 'Progress since {time} has not been saved to your account. Sign out anyway? That progress will be removed from this device.',
  'awal permainan': 'the start of the game',
  'Tetap keluar': 'Sign out anyway',
  'Gagal keluar akun. Coba lagi.': "Couldn't sign out. Try again.",
  'Sudah keluar. Data permainan akun dihapus dari perangkat ini.': "Signed out. The account's game data was removed from this device.",
  // 0.29.0 — Kotak Surat (src/premium/ops.ts)
  'Hadiah surat butuh akun & koneksi ke server.': 'Mail rewards need an account and a connection to the server.',
  'Surat ini tidak berisi hadiah.': 'This mail has no reward.',
};
