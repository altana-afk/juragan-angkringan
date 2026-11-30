# Pengaturan: Grafis, Animasi, Tampilan & Bahasa (i18n)

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Pengaturan per perangkat (tidak ikut save): kualitas grafis (mode hemat 30 FPS untuk ponsel lemah), animasi (Normal/Minimal/Kurangi gerak), gulir otomatis, dan bahasa (Indonesia/English). Teks game ditulis dalam bahasa Indonesia; terjemahan Inggris ada di `src/i18n/en/`.

## 2. Cara pemain menggunakannya

Menu utama atau menu jeda → Pengaturan. Ganti bahasa memuat ulang halaman.

## 3. Cara kerja di dalam kode (penjelasan teknis)

- `GRAPHICS` (graphicsSettings.ts:53): `resolveLowPower()` dari pilihan + petunjuk perangkat; perubahan memancarkan `settings:graphics-changed` → `main.ts applyFpsLimit()`.
- `MOTION` (motionSettings.ts:47) mengikuti `prefers-reduced-motion` bila "auto".
- i18n: `tr(sumberIndonesia, params)` (i18n.ts:114) mencari terjemahan di `src/i18n/en/strings.ts`; data JSON diterjemahkan lewat `localizeData()` dengan overlay `src/i18n/en/data/*`. `missingTranslations()` (tersedia di `window.__i18nMissing()` saat `?debug`). Bahasa disimpan di `juragan-angkringan:lang`.
- Changelog muncul sekali tiap versi baru (`juragan-angkringan.changelog-seen`).

## 5. Data yang dipakai & dihasilkan

LocalStorage: `juragan-angkringan:graphics`, `…:motion`, `…:ui`, `…:lang`, `juragan-angkringan.changelog-seen` (catatan: memakai titik, bukan titik dua).

## 6. Hubungan dengan sistem lain

Semua UI (teks lewat `tr`), LightingSystem & WeatherFx (mode hemat), BillboardManager (resolusi iklan).

## 7. UI & aset terkait

`AudioSettingsPanel`, `ChangelogPanel`.

## 8. Kondisi normal, kondisi gagal, dan pengecualian

LocalStorage tidak tersedia → nilai bawaan.

## 9. Potensi bug & risiko perubahan

Teks baru tanpa entri di `strings.ts` tampil dalam bahasa Indonesia saat mode Inggris (cek dengan `__i18nMissing()`).

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/config/graphicsSettings.ts` | 66 | Kualitas grafis. "hemat" untuk ponsel lemah: dibatasi 30 FPS, peta cahaya resolusi setengah & diperbarui lebih jarang, partikel hujan lebih sedikit. "auto" memi | BillboardRenderer, main, AudioSettingsPanel, LightingSystem, WeatherFx, stability.test |
| `src/config/motionSettings.ts` | 76 | Pengaturan Animasi (0.23.0): Normal / Minimal / Kurangi gerak. Bawaan mengikuti `prefers-reduced-motion` perangkat. Disimpan per perangkat di LocalStorage (tida | main, AngkringanScene, AudioSettingsPanel, CameraController, ChallengeLayer, CustomerLayer, LifeLayer, WeatherFx, WorldBuilder, flicker (+1) |
| `src/config/uiSettings.ts` | 28 | Pengaturan tampilan per perangkat (LocalStorage), terpisah dari save permainan. | AudioSettingsPanel, KitchenPanel |
| `src/i18n/i18n.ts` | 183 | Bahasa permainan: Indonesia (bawaan) atau Inggris. Teks pemain ditulis dalam bahasa Indonesia dan dibungkus `tr('…')`. Teks Indonesia itu sekaligus kunci kamus: | CloudSync, firebase, balanceConfig, gameConfig, GameContext, branches, catalog, challenges, changelog, customers (+77) |
| `src/ui/AudioSettingsPanel.ts` | 178 | — | MainMenuScene, PauseMenu |
| `src/ui/ChangelogPanel.ts` | 73 | — | MainMenuUI |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `resolveLowPower()` | `src/config/graphicsSettings.ts`:16 | Tentukan apakah mode hemat aktif. |
| `parseQuality()` | `src/config/graphicsSettings.ts`:24 | — |
| `loadQuality()` | `src/config/graphicsSettings.ts`:28 | — |
| `saveQuality()` | `src/config/graphicsSettings.ts`:36 | — |
| `deviceHints()` | `src/config/graphicsSettings.ts`:44 | — |
| `GRAPHICS.init()` | `src/config/graphicsSettings.ts`:56 | — |
| `GRAPHICS.set()` | `src/config/graphicsSettings.ts`:60 | — |
| `parseMotion()` | `src/config/motionSettings.ts`:29 | — |
| `resolveMotion()` | `src/config/motionSettings.ts`:34 | Mode yang berlaku: 'auto' mengikuti pengaturan "kurangi gerak" di perangkat. |
| `MOTION.init()` | `src/config/motionSettings.ts`:53 | — |
| `MOTION.set()` | `src/config/motionSettings.ts`:61 | — |
| `MOTION.apply()` | `src/config/motionSettings.ts`:70 | — |
| `UI_SETTINGS.setAutoScroll()` | `src/config/uiSettings.ts`:19 | — |
| `detectLanguage()` | `src/i18n/i18n.ts`:31 | `?lang=` di alamat → dipakai. Lalu pilihan tersimpan → dipakai. Belum ada pilihan: pemain lama (sudah punya save) tetap Indonesia; pemain baru mengikuti bahasa browser (I |
| `lang()` | `src/i18n/i18n.ts`:49 | — |
| `isEnglish()` | `src/i18n/i18n.ts`:53 | — |
| `locale()` | `src/i18n/i18n.ts`:58 | Kode lokal untuk Intl/toLocale*. |
| `setLanguageForTest()` | `src/i18n/i18n.ts`:63 | Hanya untuk test: ganti bahasa `tr` tanpa memuat ulang. Data JSON tidak ikut berubah. |
| `storeLanguage()` | `src/i18n/i18n.ts`:68 | Simpan pilihan bahasa. Kembalikan false jika penyimpanan browser tidak bisa dipakai. |
| `changeLanguage()` | `src/i18n/i18n.ts`:78 | Simpan pilihan lalu muat ulang halaman supaya seluruh teks memakai bahasa baru. |
| `tr()` | `src/i18n/i18n.ts`:114 | Terjemahkan teks pemain. `source` = teks Indonesia (juga kunci kamus), `{nama}` diganti nilai `params`. Teks yang belum ada terjemahannya tetap tampil dalam bahasa Indone |
| `trc()` | `src/i18n/i18n.ts`:132 | Seperti `tr`, untuk teks pendek yang di bahasa Inggris berbeda arti menurut konteks. Contoh: "Tutup" sebagai tombol = "Close", sebagai status cabang = "Closed". Kunci kam |
| `missingTranslations()` | `src/i18n/i18n.ts`:139 | Teks yang diminta di mode Inggris tetapi belum diterjemahkan (untuk uji & debug). |
| `mergeOverlay()` | `src/i18n/i18n.ts`:159 | Gabungkan teks terjemahan ke data dasar. Aturan: - objek: digabung per kunci (kunci yang tidak ada di tumpangan tetap dari data dasar); - array berisi objek ber-`id`: dig |
| `localizeData()` | `src/i18n/i18n.ts`:180 | Data JSON dalam bahasa aktif: di mode Inggris digabung dengan tumpangan terjemahannya. |
| `openAudioSettings()` | `src/ui/AudioSettingsPanel.ts`:76 | Panel Pengaturan: bahasa, volume musik/efek/suasana, kualitas grafis, tampilan. Tersimpan otomatis. `beforeReload` dipanggil sebelum game dimuat ulang karena ganti bahasa |
| `latestVersion()` | `src/ui/ChangelogPanel.ts`:9 | — |
| `lastSeenVersion()` | `src/ui/ChangelogPanel.ts`:11 | — |
| `markChangelogSeen()` | `src/ui/ChangelogPanel.ts`:19 | — |
| `hasUnseenChangelog()` | `src/ui/ChangelogPanel.ts`:28 | True jika ada pembaruan yang belum dilihat. |
| `compareVersions()` | `src/ui/ChangelogPanel.ts`:33 | Bandingkan "0.10.0" vs "0.9.0" secara angka. |
| `openChangelog()` | `src/ui/ChangelogPanel.ts`:44 | Buka panel changelog. Versi yang lebih baru dari kunjungan terakhir diberi tanda "Baru". |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.run()` | src/systems/GameActions.ts:91 | — |
| `ctx.actions.buyIngredients()` | src/systems/GameActions.ts:112 | `beli-bahan` |
| `ctx.actions.prepare()` | src/systems/GameActions.ts:120 | `masak` |
| `ctx.actions.startSelling()` | src/systems/GameActions.ts:125 | `mulai-jualan` |
| `ctx.actions.moveLocation()` | src/systems/GameActions.ts:148 | `pindah-lokasi` |
| `ctx.actions.depositMoney()` | src/systems/GameActions.ts:156 | `bank-deposito` |
| `ctx.actions.withdrawDeposit()` | src/systems/GameActions.ts:160 | `bank-tarik` |
| `ctx.actions.borrow()` | src/systems/GameActions.ts:164 | `bank-pinjam` |
| `ctx.actions.repayLoan()` | src/systems/GameActions.ts:168 | `bank-bayar` |
| `ctx.actions.buyAd()` | src/systems/GameActions.ts:218 | `pasang-iklan` |
| `ctx.actions.cancelAd()` | src/systems/GameActions.ts:222 | `batal-iklan` |
| `ctx.actions.startNextDay()` | src/systems/GameActions.ts:230 | `hari-baru` |
| `ctx.actions.acceptOnline()` | src/systems/GameActions.ts:270 | `online-terima` |
| `ctx.actions.rejectOnline()` | src/systems/GameActions.ts:278 | `online-tolak` |
| `ctx.actions.dispatchNow()` | src/systems/GameActions.ts:283 | `online-kirim` |
| `ctx.actions.setDeliveryMode()` | src/systems/GameActions.ts:292 | `online-mode` |
| `ctx.actions.openBranch()` | src/systems/GameActions.ts:300 | `cabang-buka` |
| `ctx.actions.setBranchOpen()` | src/systems/GameActions.ts:304 | `cabang-status` |
| `ctx.actions.moveBranch()` | src/systems/GameActions.ts:308 | `cabang-pindah` |
| `ctx.actions.hireBranchStaff()` | src/systems/GameActions.ts:312 | `cabang-rekrut` |
| `ctx.actions.changeBranchWage()` | src/systems/GameActions.ts:316 | `cabang-gaji` |
| `ctx.actions.dismissBranchStaff()` | src/systems/GameActions.ts:320 | `cabang-berhentikan` |
| `ctx.actions.shipToBranch()` | src/systems/GameActions.ts:324 | `cabang-kirim` |
| `ctx.actions.buyBranchUpgrade()` | src/systems/GameActions.ts:328 | `cabang-upgrade` |
| `ctx.actions.ormasPay()` | src/systems/GameActions.ts:400 | `ormas-bayar` |
| `ctx.actions.chooseEnding()` | src/systems/GameActions.ts:462 | `cerita-keputusan` |
| `ctx.actions.discardIngredient()` | src/systems/GameActions.ts:491 | `buang-bahan` |
| `ctx.actions.buyUpgrade()` | src/systems/GameActions.ts:499 | `beli-upgrade` |
| `ctx.actions.setPrice()` | src/systems/GameActions.ts:503 | `atur-harga` |
| `ctx.actions.setOnlinePrice()` | src/systems/GameActions.ts:508 | `harga-online` |
| `ctx.actions.setOnlineEnabled()` | src/systems/GameActions.ts:514 | `online-sakelar` |

### Event di file fitur

- addEventListener `change` — `src/ui/AudioSettingsPanel.ts`:46
- addEventListener `input` — `src/ui/AudioSettingsPanel.ts`:84
- addEventListener `change` — `src/ui/AudioSettingsPanel.ts`:89
- addEventListener `change` — `src/ui/AudioSettingsPanel.ts`:96
- addEventListener `change` — `src/ui/AudioSettingsPanel.ts`:108
- addEventListener `change` — `src/ui/AudioSettingsPanel.ts`:127
- addEventListener `change` — `src/ui/AudioSettingsPanel.ts`:133

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
