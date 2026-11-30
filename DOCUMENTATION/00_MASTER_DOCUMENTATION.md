# 00 — Dokumentasi Induk Juragan Angkringan

> Audit: 2026-11-30 · Versi game: **0.24.0** (`package.json` dan `src/config/gameConfig.ts`) · Versi save: **14** (`src/systems/SaveSystem.ts` baris 12).
> Dokumen ini adalah **pintu masuk**. Baca ini dulu, lalu ikuti tautan sesuai kebutuhanmu.

## 1. Pengantar proyek

**Juragan Angkringan Simulator** adalah game simulasi bisnis angkringan (warung kaki lima khas Jawa) bergaya **pixel art 2D isometrik** yang dimainkan di **browser** (HP maupun komputer) dan bisa dipasang sebagai aplikasi (PWA) serta dimainkan offline.

Pemain merintis usaha dari satu gerobak: belanja bahan → memasak → berjualan malam hari ke pelanggan → menutup hari dan membaca laporan keuangan → berkembang (upgrade, pindah lokasi, bank, pesanan online, cabang), sambil mengikuti cerita kampung.

## 2. Tujuan dokumentasi

Membuat pemilik proyek — yang **tidak harus bisa membaca kode** — mampu:

- tahu **di file mana** sebuah hal diatur (harga, posisi tombol, gambar makanan, perilaku pelanggan, dst.);
- tahu **sistem apa saja yang ikut terdampak** jika sesuatu diubah;
- mengikuti **langkah praktis** untuk menambah atau mengubah fitur tanpa merusak save pemain.

Setiap penjelasan punya dua tingkat: **Sederhana** (bahasa sehari-hari) dan **Teknis** (bagaimana program sebenarnya bekerja, dengan rujukan file & baris).

## 3. Gambaran keseluruhan game (sederhana)

Bayangkan game ini sebagai **sebuah warung dengan buku catatan besar**:

- **Buku catatan** = `GameState`: semua angka permainan (uang, stok, hari, jam, popularitas, cabang, cerita…). Hanya ada **satu** buku, dipegang oleh `GameStore`.
- **Pegawai-pegawai** = *systems* (`src/systems/`): masing-masing ahli satu urusan (belanja, memasak, menjual, bank…). Mereka menulis ke buku lewat satu pintu: `store.update(...)`.
- **Pengeras suara** = *EventBus*: setiap kali buku berubah, diumumkan `state:changed`, lalu layar (HUD, panel) memperbarui tampilannya sendiri.
- **Panggung** = Phaser (`src/scenes/`, `src/world/`): menggambar dunia isometrik, pelanggan berjalan, lampu malam.
- **Papan & tombol di depan panggung** = UI HTML/CSS (`src/ui/`, `src/styles/main.css`) yang menempel di atas kanvas game.
- **Lemari arsip** = LocalStorage browser: buku catatan disalin ke sini (autosave) supaya bisa dilanjutkan.

## 4. Teknologi

| Teknologi | Fungsi di proyek | Rincian |
|---|---|---|
| TypeScript 7 (strict) | Bahasa pemrograman seluruh game | [01_PROJECT_OVERVIEW.md](01_PROJECT_OVERVIEW.md) |
| Phaser 3.90 | Mesin game: kanvas, scene, kamera, sprite, input | [03_SYSTEM_ARCHITECTURE.md](03_SYSTEM_ARCHITECTURE.md) |
| Vite 8 | Server pengembangan & pembuat build | [11_CONFIGURATION.md](11_CONFIGURATION.md) |
| Vitest 5 | Unit test (49 file test) | [15_TESTING_AND_DEBUGGING.md](15_TESTING_AND_DEBUGGING.md) |
| Python + Playwright | Uji end-to-end di browser (`tests/e2e/`) & pembuat aset pixel art (`tools/pixel-art/`) | [08_ASSETS/ASSET_PIPELINE.md](08_ASSETS/ASSET_PIPELINE.md) |
| Firebase 12 | Akun, simpan di awan, leaderboard (opsional) | [05_FEATURES/19_akun_awan_leaderboard.md](05_FEATURES/19_akun_awan_leaderboard.md) |
| Web Audio API | Musik & efek suara dibuat oleh kode (prosedural) | [05_FEATURES/20_audio.md](05_FEATURES/20_audio.md) |
| Node.js (tanpa paket tambahan) | Backend iklan billboard `server/ads/` + dashboard admin `/admin/` (dalam pengembangan) | [05_FEATURES/23_billboard_iklan.md](05_FEATURES/23_billboard_iklan.md) |

## 5. Arsitektur singkat

```mermaid
flowchart LR
  HTML[index.html<br/>#game-root + #ui-root] --> MAIN[src/main.ts<br/>bootstrap]
  MAIN --> CTX[GameContext<br/>EventBus + GameStore + GameActions + SaveSystem]
  MAIN --> UIM[UIManager<br/>lapisan DOM]
  MAIN --> AUD[AudioSystem + SoundDirector]
  MAIN --> PH[Phaser.Game]
  PH --> S1[BootScene] --> S2[LoadingScene] --> S3[MainMenuScene] --> S4[AngkringanScene]
  S4 --> WORLD[src/world<br/>WorldBuilder, SalesController, kamera, cahaya]
  S4 --> PANELS[src/ui<br/>HUD, ActionBar, panel-panel]
  PANELS -- aksi --> ACT[GameActions]
  WORLD -- aksi --> ACT
  ACT --> SYS[src/systems<br/>aturan gameplay]
  ACT --> STORE[(GameStore)]
  STORE -- state:changed --> PANELS
  STORE -- state:changed --> CTX
  CTX -- autosave --> LS[(LocalStorage)]
```

Penjelasan lengkap: [03_SYSTEM_ARCHITECTURE.md](03_SYSTEM_ARCHITECTURE.md).

## 6. Struktur dokumentasi

| No | Dokumen | Isi | Jenis |
|---|---|---|---|
| 00 | [00_MASTER_DOCUMENTATION.md](00_MASTER_DOCUMENTATION.md) | Dokumen ini | manual |
| 01 | [01_PROJECT_OVERVIEW.md](01_PROJECT_OVERVIEW.md) | Identitas, teknologi, cara menjalankan, build & deploy | manual |
| 02 | [02_FOLDER_AND_FILE_STRUCTURE.md](02_FOLDER_AND_FILE_STRUCTURE.md) | Inventaris **471 file** (tabel per folder) | otomatis + manual |
| 02a | [02a_FOLDER_GUIDE.md](02a_FOLDER_GUIDE.md) | Penjelasan fungsi tiap folder, bahasa awam | manual |
| 03 | [03_SYSTEM_ARCHITECTURE.md](03_SYSTEM_ARCHITECTURE.md) | Lapisan, inisialisasi, game loop, rendering, state | manual |
| 04 | [04_FUNCTION_AND_CLASS_REGISTRY.md](04_FUNCTION_AND_CLASS_REGISTRY.md) + folder [04_FUNCTION_REGISTRY/](04_FUNCTION_REGISTRY/) | **2.120 function/method, 74 class** dengan baris, parameter, pemanggil | otomatis |
| 05 | [05_FEATURES/README.md](05_FEATURES/README.md) | **25 fitur**, satu file per fitur, dengan flowchart | manual |
| 06 | [06_EVENT_SYSTEM.md](06_EVENT_SYSTEM.md) + [06_EVENT_REGISTRY.md](06_EVENT_REGISTRY.md) | Konsep event, diagram, analisis kebocoran + registry 25 event bus | manual + otomatis |
| 07 | [07_UI/README.md](07_UI/README.md) + [07_UI/07b_CSS_POSITION_MAP.md](07_UI/07b_CSS_POSITION_MAP.md) | Semua UI, hierarki, posisi, peta tombol → fungsi, 24 screenshot | manual + otomatis |
| 08 | [08_ASSETS/ASSET_PIPELINE.md](08_ASSETS/ASSET_PIPELINE.md), [ASSET_CATALOG.md](08_ASSETS/ASSET_CATALOG.md), [catalog.html](08_ASSETS/catalog.html) | Cara aset dibuat & dimuat, katalog | manual + otomatis |
| 09 | [09_DATA_STRUCTURE.md](09_DATA_STRUCTURE.md) + [09a_TYPE_REFERENCE.md](09a_TYPE_REFERENCE.md) | GameState, JSON data, penyimpanan, migrasi | manual + otomatis |
| 10 | [10_GAME_FLOW.md](10_GAME_FLOW.md) | Siklus hidup dari buka game sampai keluar | manual |
| 11 | [11_CONFIGURATION.md](11_CONFIGURATION.md) | package.json, Vite, env, konfigurasi game, flag debug | manual |
| 12 | [12_DEPENDENCY_MAP.md](12_DEPENDENCY_MAP.md) + [12a_DEPENDENCY_DATA.md](12a_DEPENDENCY_DATA.md) | Siapa bergantung pada siapa | manual + otomatis |
| 13 | [13_DEVELOPMENT_GUIDE.md](13_DEVELOPMENT_GUIDE.md) | **Tutorial praktis** mengubah game | manual |
| 14 | [14_TECHNICAL_AUDIT.md](14_TECHNICAL_AUDIT.md) | Temuan bug/risiko/utang teknis (tidak diperbaiki) | manual |
| 15 | [15_TESTING_AND_DEBUGGING.md](15_TESTING_AND_DEBUGGING.md) | Cara menguji & mencari error, checklist regresi | manual |
| 16 | [16_GLOSSARY.md](16_GLOSSARY.md) | Kamus istilah dengan analogi | manual |
| 17 | [17_AUDIT_COMPLETION_REPORT.md](17_AUDIT_COMPLETION_REPORT.md) | Angka-angka audit & yang belum diperiksa | manual |
| — | [DOCUMENTATION_MAINTENANCE.md](DOCUMENTATION_MAINTENANCE.md) | Aturan menjaga dokumentasi tetap benar | manual |
| — | [AUDIT_CHECKLIST.md](AUDIT_CHECKLIST.md) | Checklist progres audit (untuk melanjutkan) | manual |

Dokumen bertanda **otomatis** dibuat oleh skrip analisis statis (parser TypeScript & Python) lalu ditinjau; nomor barisnya akurat **per 2026-11-30**.

## 7. Panduan membaca

| Kalau kamu ingin… | Mulai dari |
|---|---|
| Paham gambaran besar | 01 → 03 → 10 |
| Mengubah harga, resep, bahan, upgrade | [13_DEVELOPMENT_GUIDE.md](13_DEVELOPMENT_GUIDE.md) bagian A–C, lalu [09_DATA_STRUCTURE.md](09_DATA_STRUCTURE.md) |
| Memindah tombol / mengubah ukuran panel | [07_UI/README.md](07_UI/README.md) → [07b_CSS_POSITION_MAP.md](07_UI/07b_CSS_POSITION_MAP.md) → 13 bagian D |
| Mengganti gambar | [08_ASSETS/ASSET_PIPELINE.md](08_ASSETS/ASSET_PIPELINE.md) |
| Memahami satu fitur | [05_FEATURES/README.md](05_FEATURES/README.md) |
| Memperbaiki bug | [15_TESTING_AND_DEBUGGING.md](15_TESTING_AND_DEBUGGING.md) → registry 04 (kolom "Dipanggil oleh") → [12_DEPENDENCY_MAP.md](12_DEPENDENCY_MAP.md) |
| Tidak paham istilah | [16_GLOSSARY.md](16_GLOSSARY.md) |

**Label status** yang dipakai di semua dokumen: `VERIFIED` (dicek di kode), `PARTIALLY VERIFIED`, `UNKNOWN`, `NOT FOUND`, `POTENTIAL ISSUE`.

## 8. Status kelengkapan audit

Ringkasan (rincian di [17_AUDIT_COMPLETION_REPORT.md](17_AUDIT_COMPLETION_REPORT.md)):

- Semua 270 file TypeScript/JavaScript diurai parser TypeScript, 24 file Python diurai parser Python, `main.css` diurai per aturan; 449 file proyek diinventarisasi (di luar `node_modules/`, `dist/`, `.git/`).
- Semua kategori dokumen 00–17 + pemeliharaan sudah dibuat.
- Perkiraan kelengkapan: **≈89%** (perhitungan di laporan 17) — lihat alasan di bawah.

## 9. Bagian yang belum / tidak bisa diperiksa penuh

- Folder yang hanya ada di komputer pemilik dan **bukan** bagian salinan yang dianalisis: `release/` (ZIP rilis lama), `ci/` (kosong), `.vscode/`, `Claude outputs/`, `.env`, `.env.local` (berisi rahasia — sengaja **tidak dibaca**). `.github/workflows/deploy-pages.yml`, `README.md`, dan `runing.md` dibaca terpisah.
- Pemanggilan lewat callback/Phaser tidak semuanya bisa dilacak otomatis (ditandai UNKNOWN di registry 04).
- Screenshot hanya untuk 12 layar × 2 ukuran (HP & desktop); panel yang butuh kondisi khusus (cabang, tantangan, cerita, bangkrut) belum difoto.
- Isi gambar (piksel) tidak dinilai secara visual satu per satu; katalog hanya membaca dimensi & metadata.
