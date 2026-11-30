# Pedoman Pemeliharaan Dokumentasi

> Berlaku untuk **pemilik proyek, developer, dan setiap AI** yang mengerjakan Juragan Angkringan. Dokumentasi harus mencerminkan source code **terbaru**, bukan kondisi saat audit pertama (2026-11-30, versi 0.24.0).

## 1. Wajib dibaca sebelum mengubah kode

Setiap AI/developer **harus** membaca, sebelum mulai bekerja:

1. [00_MASTER_DOCUMENTATION.md](00_MASTER_DOCUMENTATION.md) — gambaran & indeks.
2. Dokumen fitur yang disentuh di [05_FEATURES/](05_FEATURES/README.md).
3. Bagian terkait di [13_DEVELOPMENT_GUIDE.md](13_DEVELOPMENT_GUIDE.md) (aturan emas: jangan ganti `id`, migrasi save, terjemahan).
4. Temuan yang relevan di [14_TECHNICAL_AUDIT.md](14_TECHNICAL_AUDIT.md).

Dan **wajib memperbarui dokumentasi setelah implementasi selesai**, dalam pekerjaan yang sama.

## 2. Aturan pembaruan

| # | Jika kamu… | Perbarui |
|---|---|---|
| 1 | Menambah fitur | File baru di `05_FEATURES/` + baris di `05_FEATURES/README.md`; sebutkan di 03/10 bila mengubah alur |
| 2 | Mengubah function (nama, parameter, perilaku) | Jalankan generator → `04_FUNCTION_REGISTRY/` ; perbarui dokumen fitur yang menyebut function itu |
| 3 | Mengubah hubungan antar-sistem (import baru, sistem baru) | Generator → `12a_DEPENDENCY_DATA.md`; perbarui diagram di `12_DEPENDENCY_MAP.md` |
| 4 | Menambah event | `src/core/GameEvents.ts` → generator → `06_EVENT_REGISTRY.md`; tabel ringkas di `06_EVENT_SYSTEM.md` §3 |
| 5 | Menambah/mengubah UI | `07_UI/README.md` (tabel komponen, peta tombol), generator → `07b_CSS_POSITION_MAP.md`, screenshot baru bila tampilan berubah |
| 6 | Menambah aset | `npm run assets:pack`, `assets.py` → `08_ASSETS/ASSET_CATALOG.md` & `catalog.html`; `ASSET_PIPELINE.md` bila alurnya berubah |
| 7 | Mengubah struktur data / save | `09_DATA_STRUCTURE.md` (tabel GameState, versi save, kunci penyimpanan), generator → `09a_TYPE_REFERENCE.md` |
| 8 | Mengubah konfigurasi / env / skrip npm | `11_CONFIGURATION.md`, `01_PROJECT_OVERVIEW.md` §7 |
| 9 | Menambah/menghapus/memindah file | Generator → `02_FOLDER_AND_FILE_STRUCTURE.md`; `02a_FOLDER_GUIDE.md` bila folder baru |
| 10 | Perubahan besar (scene baru, lapisan baru, ganti engine/penyimpanan) | `03_SYSTEM_ARCHITECTURE.md`, `10_GAME_FLOW.md`, `00_MASTER_DOCUMENTATION.md` |
| 11 | Memperbaiki temuan audit | Tandai temuan di `14_TECHNICAL_AUDIT.md` sebagai **SELESAI (versi x.y.z)**, jangan dihapus |
| 12 | Menambah istilah baru | `16_GLOSSARY.md` |
| 13 | Rilis versi | Baris versi di kepala dokumen yang diperbarui; catat di `AUDIT_CHECKLIST.md` |

## 3. Bagian otomatis vs manual

- **Otomatis** (jangan disunting tangan — akan tertimpa): `02_FOLDER_AND_FILE_STRUCTURE.md`, `04_FUNCTION_AND_CLASS_REGISTRY.md`, `04_FUNCTION_REGISTRY/*`, `06_EVENT_REGISTRY.md`, `09a_TYPE_REFERENCE.md`, `12a_DEPENDENCY_DATA.md`, `07_UI/07b_CSS_POSITION_MAP.md`, `08_ASSETS/ASSET_CATALOG.md`, `08_ASSETS/catalog.html`, `07_UI/screenshots/`.
  Buat ulang dengan [_generator/](_generator/README.md).
- **Manual**: semua dokumen lain. Saat menyunting, pertahankan dua tingkat penjelasan (sederhana + teknis), rujukan `file` + baris, dan label status (VERIFIED, PARTIALLY VERIFIED, UNKNOWN, NOT FOUND, POTENTIAL ISSUE).

## 4. Nomor baris

Nomor baris di dokumen manual adalah **per tanggal audit di kepala dokumen**. Setelah kode berubah, nomor bisa bergeser:
- jalankan generator agar registry 04 kembali akurat;
- untuk dokumen manual, cari nama function di registry 04 untuk baris terbaru, lalu perbarui rujukannya bila kamu sedang menyunting bagian itu.

## 5. Larangan

- Jangan menulis klaim yang belum diperiksa di kode; gunakan UNKNOWN.
- Jangan menyalin nilai rahasia (`.env`, kunci API, hash sandi) ke dokumentasi.
- Jangan menghapus temuan audit tanpa bukti sudah diperbaiki.
- Jangan membuat satu dokumen raksasa; tambahkan file baru di folder kategori yang sesuai.

## 6. Pemeriksaan cepat sebelum selesai

- [ ] `npm run check` hijau.
- [ ] Generator dijalankan bila ada perubahan kode.
- [ ] Dokumen manual yang terdampak diperbarui (tabel §2).
- [ ] Tidak ada tautan rusak (setiap tautan Markdown ke dokumen lain menuju file yang ada).
- [ ] Tanggal & versi di kepala dokumen yang disunting diperbarui.
