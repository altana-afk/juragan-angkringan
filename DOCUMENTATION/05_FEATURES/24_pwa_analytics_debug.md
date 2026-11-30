# PWA (Offline & Install), Analytics, dan Mode Debug

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Game bisa dipasang di layar utama HP/desktop dan dimainkan offline (PWA). Analytics (Google Analytics 4) opsional dan bisa dimatikan pemain. Mode debug (`?debug` di URL) menampilkan panel alat bantu pengembang.

## 2. Cara pemain menggunakannya

Tombol "Pasang game" muncul bila browser mendukung. Analytics bisa dimatikan di pengaturan.

## 3. Cara kerja di dalam kode (penjelasan teknis)

- `initPwa()` dipanggil paling awal di `main.ts` (agar prompt install tidak terlewat); service worker `pwa/sw.js` meng-cache file build (dihasilkan plugin di `vite.config.ts`).
- `initAnalytics(ctx)` hanya aktif bila `VITE_GA_ID` diisi, bukan localhost, dan bukan `?debug`; pilihan pemain di `juragan-angkringan:analytics`. `track()` dipanggil dari pendengar event game.
- `?debug`: `window.__game`, `__i18nMissing()`, `__ads`; `openDebugPanel()` (ubah jam dengan [ / ], pemicu tantangan, pindah lokasi cepat, dll.); overlay FPS/zoom/ubin.

## 5. Data yang dipakai & dihasilkan

LocalStorage analytics; cache service worker.

## 6. Hubungan dengan sistem lain

main.ts, GameContext (event untuk analytics).

## 7. UI & aset terkait

`DebugPanel`, overlay debug (lihat screenshot `hud_persiapan_desktop.png` yang diambil dengan `?debug`).

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Tanpa ID GA → analytics mati, tanpa error.

## 9. Potensi bug & risiko perubahan

Mengubah daftar precache di `vite.config.ts` bisa membuat versi lama tertahan di cache pemain.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/pwa/pwa.ts` | 165 | Dukungan PWA (Progressive Web App): - mendaftarkan service worker → game bisa dimainkan offline & di-install ke layar utama; - menangkap prompt "Install" Chrome | main, MainMenuUI |
| `pwa/sw.js` | 100 | — |  |
| `src/analytics/analytics.ts` | 110 | — | main, MainMenuScene |
| `src/ui/DebugPanel.ts` | 480 | — | AngkringanScene |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `isEmbedded()` | `src/pwa/pwa.ts`:28 | True jika game berjalan di dalam iframe (itch.io, Newgrounds, dll.). |
| `isInstalled()` | `src/pwa/pwa.ts`:37 | True jika game dibuka sebagai aplikasi yang sudah di-install (bukan tab browser biasa). |
| `installMode()` | `src/pwa/pwa.ts`:51 | — |
| `promptInstall()` | `src/pwa/pwa.ts`:59 | Tampilkan dialog install bawaan browser. Mengembalikan true jika pemain menyetujui. |
| `onInstallModeChange()` | `src/pwa/pwa.ts`:70 | Daftarkan callback saat status "bisa di-install" berubah. Mengembalikan fungsi untuk berhenti. |
| `initPwa()` | `src/pwa/pwa.ts`:76 | Panggil sedini mungkin (sebelum game dibuat) agar event beforeinstallprompt tidak terlewat. |
| `analyticsAvailable()` | `src/analytics/analytics.ts`:28 | — |
| `analyticsEnabled()` | `src/analytics/analytics.ts`:32 | — |
| `setAnalyticsEnabled()` | `src/analytics/analytics.ts`:40 | — |
| `track()` | `src/analytics/analytics.ts`:72 | Kirim event (diabaikan bila analytics tidak aktif). |
| `initAnalytics()` | `src/analytics/analytics.ts`:78 | Pasang analytics & pendengar event permainan. |
| `openDebugPanel()` | `src/ui/DebugPanel.ts`:49 | — |

### Event di file fitur

- addEventListener `beforeinstallprompt` — `src/pwa/pwa.ts`:77
- addEventListener `appinstalled` — `src/pwa/pwa.ts`:82
- addEventListener `load` — `src/pwa/pwa.ts`:91
- addEventListener `controllerchange` — `src/pwa/pwa.ts`:105
- addEventListener `statechange` — `src/pwa/pwa.ts`:136
- addEventListener `updatefound` — `src/pwa/pwa.ts`:156
- addEventListener `visibilitychange` — `src/pwa/pwa.ts`:161
- addEventListener `install` — `pwa/sw.js`:19
- addEventListener `activate` — `pwa/sw.js`:39
- addEventListener `message` — `pwa/sw.js`:49
- addEventListener `fetch` — `pwa/sw.js`:53
- on `state:changed` — `src/analytics/analytics.ts`:84
- on `achievement:unlocked` — `src/analytics/analytics.ts`:107
- on `ui:open-panel` — `src/analytics/analytics.ts`:108
- addEventListener `change` — `src/ui/DebugPanel.ts`:78
- addEventListener `keydown` — `src/ui/DebugPanel.ts`:79
- addEventListener `change` — `src/ui/DebugPanel.ts`:89
- addEventListener `change` — `src/ui/DebugPanel.ts`:222

### Perubahan state langsung (`store.update`)

`debug-lokasi` (src/ui/DebugPanel.ts:238), `debug-pesanan` (src/ui/DebugPanel.ts:314)

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
