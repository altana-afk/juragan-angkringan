# 17 — Laporan Penyelesaian Audit

> Tanggal audit: 2026-11-30 · Versi game: 0.24.0 · Save v14. Salinan yang dianalisis: folder proyek dari komputer pemilik (`D:\Ada proyek\juragan-angkringan`) tanpa `node_modules/`, `dist/`, `.git/`, `release/`, `.env`, `.env.local`.
> Tidak ada source code, konfigurasi, aset, atau data save yang diubah. Satu-satunya penambahan adalah folder `DOCUMENTATION/`.

## 1–3. File & folder

| Ukuran | Jumlah |
|---|---|
| Folder yang diperiksa | 51 |
| File proyek yang diinventarisasi | 449 |
| File source TypeScript/JavaScript yang diurai parser | 270 (268 `.ts`, 1 `.js`, 1 `.mjs`) |
| File Python yang diurai | 24 (`tools/pixel-art`, `tests/e2e`) |
| CSS | 1 file, 2.843 baris, semua aturan tata letak dipetakan |
| JSON data game | 22 di `src/data/` + 8 peta + 19 terjemahan EN |

## 4–5. Function & class

| Ukuran | Jumlah | Status |
|---|---|---|
| Function/method terdokumentasi (lokasi, baris, parameter, tipe, nilai bawaan, kembalian, panggilan) | **2.044** | VERIFIED |
| Class TypeScript | **73** | VERIFIED |
| Function dengan "Dipanggil oleh" terlacak | 1.294 entri | VERIFIED / PARTIALLY VERIFIED (≈) |
| Function tanpa pemanggil langsung yang terlacak | 479 | Dipanggil lewat callback, event, Phaser (`create`, `update`), atau hanya dari test — tidak bisa dipastikan otomatis |
| Tipe/interface | 346 di [09a](09a_TYPE_REFERENCE.md) | VERIFIED |

## 6–7. Sistem & fitur

- Sistem gameplay: **35** file di `src/systems/` + 4 di `src/systems/life/`.
- Fitur yang didokumentasikan: **25** (satu file per fitur di [05_FEATURES/](05_FEATURES/README.md)); 13 di antaranya punya diagram alur Mermaid.
- Fitur dari daftar contoh yang **NOT FOUND**: Character System (karakter pemain), Quest System (lihat 05_FEATURES/README).

## 8. Event

| Jenis | Jumlah |
|---|---|
| Event bus bertipe (`GameEvents`) | **25** (1 tanpa pendengar: `ui:panel-closed`) |
| Lokasi listener/pengirim DOM | 35 jenis target/event |
| Lokasi event Phaser | 70 |

## 9. UI

- 40 file di `src/ui/` (35 komponen/panel + 5 helper), seluruhnya dipetakan di [07_UI/README.md](07_UI/README.md).
- 22 panel modal + 7 komponen HUD + 4 UI non-modal tercatat dengan file, posisi, syarat tampil.
- 24 screenshot nyata (12 layar × HP & desktop).

## 10. Aset

| Jenis | Jumlah |
|---|---|
| Lembar sprite induk (PNG + JSON) | 28 |
| Atlas hasil pack | 6 grup (12 file) |
| Audio | 1 (`jangkrik.mp3`) |
| Palet | 2 file |
| Ikon PWA & materi iklan demo | 4 + 7 (+ `config.json`) |
| Pekerjaan gambar prosedural | 22 `ART_JOBS` |
| Ikon bahan/menu prosedural | 62 (31 bahan + 31 resep) dari 21 bentuk |

## 11. Diagram

**29** diagram Mermaid: arsitektur & lapisan, inisialisasi (sequence), state, folder, siklus game, save & load, event publisher-subscriber, contoh alur event, UI hierarki, siklus UI, pipeline aset, data flow, dependency antar-folder, UI↔gameplay, aset↔fitur, dan 13 alur fitur.

## 12. File yang belum / tidak diperiksa

| Item | Alasan |
|---|---|
| `.env`, `.env.local` | Berisi rahasia — sengaja tidak dibaca |
| `release/` (ZIP v0.10.0–v0.24.0 + 2 folder) | Hasil rilis lama, bukan source |
| `.vscode/`, `Claude outputs/`, `ci/` (kosong) | Di luar source game |
| `node_modules/`, `dist/`, `.git/` | Paket pihak ketiga / hasil build / riwayat git — hanya dijelaskan per kategori |
| Isi piksel gambar | Dimensi & metadata dibaca; mutu visual per gambar tidak dinilai |

## 13. Daftar informasi UNKNOWN

1. Asal-usul aset yang sudah ada (manual vs skrip vs AI) — tidak tercatat di proyek ([08](08_ASSETS/ASSET_PIPELINE.md)).
2. Pemanggil 479 function yang dipanggil secara tidak langsung (registry 04).
3. Kunci sprite yang dibentuk dinamis untuk 22 lembar sprite ([ASSET_CATALOG.md](08_ASSETS/ASSET_CATALOG.md)) — kodenya menyusun nama kunci saat runtime, sehingga pemakai per kunci tidak dapat dipastikan statis.
4. Dampak performa nyata M-01 di perangkat lemah (belum diukur).
5. Apakah loop musik berjalan saat volume 0 menghabiskan CPU berarti (L-07).

## 14. Kendala audit

- Pemanggilan via callback/event/Phaser tidak terlihat oleh analisis import → dilengkapi manual untuk alur utama (03, 06, 07, 10), tidak untuk semua 479 function.
- Kolom "Dibuat oleh" di peta CSS memakai pencocokan nama class sehingga ada salah cocok untuk nama umum (`.modal`) — dicatat di [07_UI/README.md](07_UI/README.md).
- Layar yang butuh kondisi khusus (cabang, tantangan, bangkrut, ringkasan, akun) belum difoto.
- Uji e2e Playwright tidak dijalankan ulang dalam audit ini; unit test dijalankan: **48 file, 543 test, semua lulus**.

## 15. Temuan teknis

Rincian & bukti: [14_TECHNICAL_AUDIT.md](14_TECHNICAL_AUDIT.md). Ringkasan: **0 CRITICAL, 1 HIGH, 7 MEDIUM, 9 LOW, 5 INFORMATIONAL.**

## 16. Persentase kelengkapan

| Kategori | Bobot | Kelengkapan | Catatan |
|---|---|---|---|
| Inventaris file/folder (02) | 10% | 100% | 449 file |
| Registry function/class (04) | 20% | 85% | Lokasi & tanda tangan 100%; pemanggil terlacak untuk 1.294 dari 1.773 function TS (73%), sisanya dipanggil tidak langsung |
| Fitur (05) | 15% | 90% | 25 fitur; 12 tanpa diagram karena alurnya sederhana/linear |
| Event (06) | 10% | 95% | |
| UI (07) | 15% | 80% | Posisi & tombol utama lengkap; screenshot 12 dari ±20 layar |
| Aset (08) | 10% | 85% | Dimensi/metadata lengkap; pemakai per kunci dinamis UNKNOWN |
| Data, alur, konfigurasi, dependency (09–12) | 10% | 95% | |
| Panduan, audit, testing, glosarium (13–16) | 10% | 95% | |
| **Total tertimbang** | | **≈ 89%** | Bukan 100% karena butir 12–14 di atas |
