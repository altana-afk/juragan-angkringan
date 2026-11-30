# Simpan & Muat (Save/Load, Autosave, Migrasi)

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Progres disimpan otomatis di browser (LocalStorage) paling lambat 1,5 detik setelah ada perubahan, dan langsung saat tab ditutup/disembunyikan. Save punya nomor versi; bila game diperbarui, save lama "dimigrasi" langkah demi langkah ke versi baru. Save juga diberi segel: jika diedit di luar game, ditandai `tampered` (tidak bisa masuk leaderboard) tapi tetap bisa dimainkan.

## 2. Cara pemain menggunakannya

Tidak perlu menekan tombol simpan. **Lanjutkan** di menu utama memuat save; **Mulai Bermain** (permainan baru) menimpa save lama.

## 3. Cara kerja di dalam kode (penjelasan teknis)

- Kunci LocalStorage: `juragan-angkringan:save` (`SAVE_KEY`), versi `SAVE_VERSION = 14` (SaveSystem.ts:12).
- Format file: `{"version":14,"savedAt":"…","seal":"…","state":{…}}` dibuat `serialize()`; segel = `quickSeal()` (hash cyrb53 dengan salt, saveSeal.ts:9).
- **Autosave:** `GameContext` mendengarkan `state:changed`; bila sesi bermain aktif dan reason bukan `load`/`title-screen`, `scheduleSave()` menjadwalkan `saveNow()` 1500 ms kemudian (throttle). `main.ts` memanggil `ctx.flushSave()` pada `pagehide` dan `visibilitychange: hidden`.
- **Muat:** `SaveSystem.load()` → `JSON.parse` → `migrateSave()` (menjalankan `MIGRATIONS[v]` dari versi lama sampai 14) → `validateState()` → cek segel `sealIntact()`. Gagal → `SaveError` dengan pesan; menu utama bisa mengkarantina data rusak ke `…:rusak`.
- `importText()` (dari akun awan) mencadangkan save lama ke `…:cadangan`.
- `detectStorage()` jatuh ke `MemoryStorage` bila LocalStorage diblokir (progres hilang saat tab ditutup; `ctx.persistentStorage=false`).

## 4. Alur dari awal sampai akhir

```mermaid
flowchart TD
subgraph SIMPAN
A[store.update apa saja] --> B[state:changed]
B --> C{autosaveEnabled & reason bukan load/title-screen?}
C -->|ya| D[scheduleSave 1500 ms]
D --> E[saveNow -> SaveSystem.save -> localStorage.setItem]
E -->|gagal| W[toast error sekali]
E -->|ok| S[emit save:completed]
P[pagehide / tab disembunyikan] --> F[flushSave -> saveNow]
end
subgraph MUAT
L[MainMenu: Lanjutkan] --> M[ctx.continueGame]
M --> N[SaveSystem.load: parse -> migrateSave v1..14 -> validateState -> sealIntact]
N -->|SaveError| X[pesan + opsi karantina]
N -->|ok| R[syncBranchNames -> store.replace 'load' -> syncUnlocks -> autosave aktif]
R --> T[AngkringanScene]
end
```

## 5. Data yang dipakai & dihasilkan

Seluruh `GameState` (lihat 09_DATA_STRUCTURE). Kunci tambahan: `juragan-angkringan:save:cadangan`, `…:rusak`, `…:probe`.

## 6. Hubungan dengan sistem lain

Semua sistem (state tunggal), Akun awan (unggah/unduh teks save), Leaderboard (segel), i18n (bahasa default "id" bila sudah ada save).

## 7. UI & aset terkait

`MainMenuUI` (tombol Lanjutkan, ringkasan save `summary()`), `PauseMenu`.

## 8. Kondisi normal, kondisi gagal, dan pengecualian

JSON rusak, versi tak dikenal, versi lebih baru dari game, migrasi hilang, atau state tidak valid → `SaveError` berbahasa pemain. LocalStorage penuh → toast "Progres gagal disimpan" (sekali).

## 9. Potensi bug & risiko perubahan

**Aturan emas:** setiap perubahan struktur `GameState` wajib (1) menaikkan `SAVE_VERSION`, (2) menambah `MIGRATIONS[versi lama]`, (3) memperbarui `createInitialState` & `validateState`, (4) menambah test migrasi. Tanpa itu save pemain lama gagal dimuat. Dokumen `docs/ARCHITECTURE.md` masih menyebut autosave "debounce 400 ms" padahal kode 1500 ms throttle (lihat 14_TECHNICAL_AUDIT).

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/SaveSystem.ts` | 324 | — | AdAnalytics, AdCache, AdManager, CloudSync, GameContext, MainMenuUI, ads.test, billboards.test, branches.test, challenges.test (+14) |
| `src/systems/saveSeal.ts` | 29 | Segel save: tanda tangan sederhana supaya edit manual (LocalStorage, Firebase Console) ketahuan. Ini pengaman tanpa server — orang yang membongkar kode game mas | CloudSync, SaveSystem, saveSystem.extra.test |
| `src/core/GameContext.ts` | 134 | — | analytics, SoundDirector, CloudSync, main, AngkringanScene, sceneKeys, AchievementsPanel, ActionBar, BankPanel, Bankrupt (+24) |
| `src/core/GameStore.ts` | 54 | — | GameContext, GameActions, gameStore.test |
| `src/core/GameState.ts` | 737 | — | SoundDirector, balanceConfig, GameEvents, GameStore, challenges, online, AngkringanScene, AchievementSystem, AdvertisingSystem, BankSystem (+72) |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `SaveError.constructor()` | `src/systems/SaveSystem.ts`:36 | — |
| `MIGRATIONS.1()` | `src/systems/SaveSystem.ts`:47 | v1 (Stage 1): hanya pemain, kalender, cuaca, fase → tambahkan inventaris, resep, buku harian, statistik, pengaturan. |
| `MIGRATIONS.2()` | `src/systems/SaveSystem.ts`:61 | v2 (Stage 2) → v3 (Stage 3): buku harian & statistik penjualan. |
| `MIGRATIONS.3()` | `src/systems/SaveSystem.ts`:74 | v3 (Stage 3) → v4 (Stage 4): loyalitas, iklan & biaya di buku harian, laporan & riwayat. |
| `MIGRATIONS.4()` | `src/systems/SaveSystem.ts`:88 | v4 (Stage 4) → v5 (Stage 5): upgrade, harga jual, status utang/bangkrut. |
| `MIGRATIONS.5()` | `src/systems/SaveSystem.ts`:102 | v5 (Stage 5) → v6 (Stage 6): tutorial. Pemain lama dianggap sudah paham → tutorial selesai. |
| `MIGRATIONS.7()` | `src/systems/SaveSystem.ts`:104 | v7 → v8: pindah lokasi saat persiapan. |
| `MIGRATIONS.9()` | `src/systems/SaveSystem.ts`:115 | v9 → v10 (0.13.0): pesanan online. Pemain lama belum memilih cara mengantar. |
| `MIGRATIONS.10()` | `src/systems/SaveSystem.ts`:117 | v10 → v11 (0.13.3): sakelar pesanan online & harga khusus online. |
| `MIGRATIONS.11()` | `src/systems/SaveSystem.ts`:119 | v11 → v12 (0.14.0): cabang angkringan. |
| `MIGRATIONS.12()` | `src/systems/SaveSystem.ts`:121 | v12 → v13 (0.18.0): tantangan kampung (kucing liar, ODGJ, ormas) & kenalan nakes/polisi. |
| `MIGRATIONS.13()` | `src/systems/SaveSystem.ts`:123 | v13 → v14 (0.22.0): obrolan warga acak (riwayat & ingatan, tanpa efek ekonomi). |
| `MIGRATIONS.8()` | `src/systems/SaveSystem.ts`:125 | v8 → v9 (0.12.0): cerita kampung. Save lama memulai cerita dari hari saat ini (tanpa banjir kabar lama). |
| `MIGRATIONS.6()` | `src/systems/SaveSystem.ts`:130 | v6 → v7: lokasi, event harian, bank, pencapaian. |
| `migrateSave()` | `src/systems/SaveSystem.ts`:149 | — |
| `sealIntact()` | `src/systems/SaveSystem.ts`:167 | Segel cocok dengan isi state? Save lama tanpa segel dianggap utuh. |
| `SaveSystem.constructor()` | `src/systems/SaveSystem.ts`:175 | — |
| `SaveSystem.serialize()` | `src/systems/SaveSystem.ts`:180 | — |
| `SaveSystem.save()` | `src/systems/SaveSystem.ts`:186 | Simpan state. Mengembalikan false jika penyimpanan browser menolak (penuh / diblokir). |
| `SaveSystem.hasSave()` | `src/systems/SaveSystem.ts`:195 | — |
| `SaveSystem.load()` | `src/systems/SaveSystem.ts`:204 | Muat & migrasi save. Null jika belum ada; SaveError jika rusak. |
| `SaveSystem.summary()` | `src/systems/SaveSystem.ts`:229 | — |
| `SaveSystem.exportText()` | `src/systems/SaveSystem.ts`:243 | Teks save mentah (untuk sinkron akun). |
| `SaveSystem.summarize()` | `src/systems/SaveSystem.ts`:252 | Ringkasan dari teks save mana pun (mis. save di akun). |
| `SaveSystem.importText()` | `src/systems/SaveSystem.ts`:264 | Ganti save di perangkat dengan teks lain (divalidasi dulu; save lama dicadangkan). |
| `SaveSystem.quarantine()` | `src/systems/SaveSystem.ts`:279 | Simpan salinan data rusak lalu hapus, agar pemain bisa mulai lagi tanpa kehilangan bukti. |
| `SaveSystem.clear()` | `src/systems/SaveSystem.ts`:289 | — |
| `MemoryStorage.getItem()` | `src/systems/SaveSystem.ts`:301 | — |
| `MemoryStorage.setItem()` | `src/systems/SaveSystem.ts`:304 | — |
| `MemoryStorage.removeItem()` | `src/systems/SaveSystem.ts`:307 | — |
| `detectStorage()` | `src/systems/SaveSystem.ts`:313 | LocalStorage jika bisa dipakai; jika tidak (mode privat / iframe terbatas), memori sementara. |
| `quickSeal()` | `src/systems/saveSeal.ts`:9 | Hash cepat & sinkron (cyrb53) untuk save di perangkat. |
| `cloudSeal()` | `src/systems/saveSeal.ts`:24 | SHA-256 (hex huruf kecil) dari SALT + teks — sama persis dengan yang dicek aturan Firestore. |
| `GameContext.constructor()` | `src/core/GameContext.ts`:35 | — |
| `GameContext.notify()` | `src/core/GameContext.ts`:66 | — |
| `GameContext.startNewGame()` | `src/core/GameContext.ts`:71 | Mulai permainan baru (menimpa save lama). |
| `GameContext.continueGame()` | `src/core/GameContext.ts`:83 | Lanjutkan dari save. Mengembalikan pesan error jika data rusak. |
| `GameContext.leaveToTitle()` | `src/core/GameContext.ts`:104 | Keluar ke menu utama: simpan dulu, lalu matikan autosave. |
| `GameContext.flushSave()` | `src/core/GameContext.ts`:110 | Simpan segera jika permainan sedang berlangsung (dipanggil saat tab ditutup). |
| `GameContext.saveNow()` | `src/core/GameContext.ts`:114 | — |
| `GameStore.constructor()` | `src/core/GameStore.ts`:12 | — |
| `GameStore.get()` | `src/core/GameStore.ts`:20 | — |
| `GameStore.snapshot()` | `src/core/GameStore.ts`:25 | Salinan dalam (deep copy) — aman diubah tanpa memengaruhi store. |
| `GameStore.update()` | `src/core/GameStore.ts`:33 | Ubah state secara atomik. Jika hasilnya tidak valid, perubahan dibatalkan dan error dilempar sehingga state lama tetap utuh. |
| `GameStore.replace()` | `src/core/GameStore.ts`:43 | Ganti seluruh state (dipakai untuk New Game dan nanti Load). |
| `GameStore.reset()` | `src/core/GameStore.ts`:50 | — |
| `emptyOnlineDay()` | `src/core/GameState.ts`:284 | — |
| `createBranchesState()` | `src/core/GameState.ts`:349 | — |
| `createOnlineState()` | `src/core/GameState.ts`:353 | — |
| `createStoryState()` | `src/core/GameState.ts`:460 | — |
| `createNpcSocialState()` | `src/core/GameState.ts`:537 | — |
| `createChallengeState()` | `src/core/GameState.ts`:590 | — |
| `createEmptyBank()` | `src/core/GameState.ts`:607 | — |
| `createEmptyLedger()` | `src/core/GameState.ts`:611 | — |
| `createInitialState()` | `src/core/GameState.ts`:620 | — |
| `validateState()` | `src/core/GameState.ts`:678 | Memeriksa state dan melempar error deskriptif jika ada data tidak valid. Dipanggil setiap kali state diubah agar bug terdeteksi sedini mungkin. |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.startNextDay()` | src/systems/GameActions.ts:230 | `hari-baru` |

### Event di file fitur

- emit `story:notice` — `src/core/GameContext.ts`:46
- on `state:changed` — `src/core/GameContext.ts`:48
- emit `achievement:unlocked` — `src/core/GameContext.ts`:59
- emit `notify` — `src/core/GameContext.ts`:67
- emit `save:completed` — `src/core/GameContext.ts`:122
- emit `state:changed` — `src/core/GameStore.ts`:39
- emit `state:changed` — `src/core/GameStore.ts`:47

### Perubahan state langsung (`store.update`)

`pencapaian` (src/core/GameContext.ts:54), `lokasi` (src/core/GameContext.ts:74)

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
