# 14 — Audit Teknis: Bug, Utang Teknis & Risiko

> Audit 2026-11-30 · versi 0.24.0. **Tidak ada yang diperbaiki** — dokumen ini hanya mencatat. Setiap temuan menyebut bukti (file & baris). Status: VERIFIED = dibuktikan di kode; POTENTIAL ISSUE = indikasi yang perlu diuji.

## Ringkasan

| Prioritas | Jumlah | Inti |
|---|---|---|
| CRITICAL | 0 | Tidak ditemukan bug yang menghentikan permainan atau merusak save dalam kondisi normal |
| HIGH | 1 | Menghapus/mengganti id data membuat save lama tidak bisa dimuat |
| MEDIUM | 7 | Performa update state, lingkaran import, file raksasa, `.env.example`, multi-tab, daftar id ganda, field privat Phaser |
| LOW | 9 | Event tanpa pendengar, data tak terpakai, inkonsistensi kecil |
| INFORMATIONAL | 5 | Catatan desain |

Catatan positif (untuk konteks): TypeScript sangat ketat, 48 file test + 6 uji e2e, semua perubahan state tervalidasi dan atomik, migrasi save v1→v14 lengkap tanpa celah, listener panel/scene dilepas dengan disiplin, logika gameplay terpisah dari Phaser.

---

## HIGH

### H-01 — Menghapus atau mengganti `id` data membuat save lama gagal dimuat — VERIFIED

- **Bukti**: `validateState()` `src/core/GameState.ts` baris 704–724 melempar error bila save berisi id yang tidak ada di katalog: stok (`validateBatches` → `catalog.hasIngredient/hasRecipe`), `prices` (baris 708–710), `unlockedRecipes` (baris 722–724), `mapId` (`locationById`, baris 706).
- **Dampak**: pemain melihat "Simpanan tidak bisa dimuat" dan hanya bisa mencadangkan lalu mulai dari nol (`MainMenuScene.ts` baris 89–105).
- **Pemicu**: mengganti nama `id` di `recipes.json`/`ingredients.json`/`locations.json` atau menghapus entri saat merapikan data.
- **Saran (tidak dilakukan)**: tambahkan migrasi yang membuang/memetakan id lama, atau jadikan validasi toleran (abaikan id tak dikenal). Sampai itu ada, ikuti aturan emas [13](13_DEVELOPMENT_GUIDE.md): jangan ganti/hapus id.

---

## MEDIUM

### M-01 — Setiap perubahan menyalin seluruh state & membangunkan 21 pendengar — VERIFIED (dampak performa: POTENTIAL ISSUE)

- **Bukti**: `GameStore.update()` `src/core/GameStore.ts` baris 33–40 → `structuredClone(prev)` + `validateState` + `emit('state:changed')`. Saat berjualan, `SalesController.update()` (baris 199–200) memajukan jam tiap frame dan `GameActions.setClock()` (baris 196–201) memanggil `update` setiap kali menit berubah (±1,5 kali per detik pada 1×, ±4,5 pada 3×), ditambah setiap pelanggan dilayani. 21 pendengar (`06_EVENT_REGISTRY.md`) bereaksi; autosave (`JSON.stringify` seluruh state + segel) berjalan tiap ±1,5 detik.
- **Risiko**: patah-patah di HP lemah ketika state membesar (riwayat 60 hari, cabang, cerita).
- **Cara memastikan**: DevTools → Performance saat berjualan 3× di profil CPU 4× lebih lambat.

### M-02 — Dua ketergantungan melingkar — VERIFIED

`src/systems/BranchOnlineSystem.ts` ↔ `src/systems/OnlineOrderSystem.ts`; `src/ui/ShopPanel.ts` ↔ `src/ui/KitchenPanel.ts` ([12 §5](12_DEPENDENCY_MAP.md)). Saat ini berjalan, tetapi memindahkan pemakaian ke tingkat modul (konstanta) bisa memicu error "undefined" saat start.

### M-03 — File dengan tanggung jawab terlalu banyak — VERIFIED

| File | Ukuran | Masalah |
|---|---|---|
| `src/scenes/AngkringanScene.ts` | 448 baris, 50 import | Merangkai dunia + 13 komponen + router panel + debug + ending; satu titik gagal |
| `src/styles/main.css` | 2.843 baris, 57 `@media` | Semua gaya dalam satu file; urutan aturan menentukan hasil |
| `src/ui/BranchPanel.ts` | 773 baris | |
| `src/ui/GuidePanel.ts` | 664 baris, 27 import | |
| `src/world/SalesController.ts` | 36 import | Malam berjualan + online + obrolan warga + tantangan |
| `src/systems/GameActions.ts` | 528 baris, 37 import | Wajar sebagai fasad, tetapi terus membesar |

### M-04 — `.env.example` berisi nilai konfigurasi sungguhan dan ikut git — VERIFIED

- **Bukti**: `.env.example` berisi ID Google Analytics dan 4 nilai Firebase terisi (nilainya sengaja tidak disalin ke dokumen ini). `.gitignore` mengabaikan `.env` dan `.env.local`, **bukan** `.env.example`.
- **Penilaian**: konfigurasi web Firebase memang publik (tertanam di game; keamanan diatur `firestore.rules`), jadi ini **bukan kebocoran rahasia**. Risikonya kebiasaan: file yang sama mendokumentasikan `OPENAI_API_KEY`/`GEMINI_API_KEY` — mengisi kunci itu di `.env.example` akan ikut ter-commit. Ada juga spasi setelah `=` (mis. `VITE_FIREBASE_API_KEY= …`) yang membuat nilai berawalan spasi jika file disalin apa adanya (POTENTIAL ISSUE).

### M-05 — Tidak ada perlindungan dua tab — POTENTIAL ISSUE

Dua tab memakai kunci `juragan-angkringan:save` yang sama tanpa penguncian/`storage` event; tab yang menyimpan terakhir menimpa progres tab lain. Tidak ditemukan listener `storage` di `src/`.

### M-06 — Daftar id ditulis ulang di kode (data ganda) — VERIFIED

- `src/ui/ShopPanel.ts` baris 36–43 `SHOP_TABS` (kelompok bahan) — bahan baru jatuh ke "Lainnya" jika lupa.
- `src/world/SalesController.ts` baris 625 dan `src/systems/ChallengeEventSystem.ts` baris 183 — daftar makanan/minuman hangat ditulis dua kali dengan isi sama.
- **Risiko**: data JSON dan daftar di kode bisa tidak sinkron.

### M-07 — Mengubah field internal Phaser — VERIFIED

`applyFpsLimit()` `src/main.ts` baris 26–31 menulis `loop.fpsLimit`, `hasFpsLimit`, `_limitRate` lewat cast tipe. `_limitRate` adalah field privat Phaser; pembaruan Phaser dapat diam-diam mematikan mode hemat daya 30 FPS.

---

## LOW

| ID | Temuan | Bukti |
|---|---|---|
| L-01 | Event `ui:panel-closed` dipancarkan tetapi **tidak ada pendengar** (kode mati) | `KitchenPanel.ts` baris 90, `ShopPanel.ts` baris 190; registry 06 |
| L-02 | `GameState.settings` (`musicVolume`, `sfxVolume`, `muted`) disimpan di setiap save tetapi **tidak pernah dibaca**; suara memakai kunci terpisah `juragan-angkringan:audio` | `GameState.ts` baris 475–479, 637; `AudioSettings.ts` |
| L-03 | Skrip npm tidak konsisten: `assets:art` memakai `python`, `test:e2e` memakai `python3` (di Windows `python3` sering tidak ada) | `package.json` |
| L-04 | Versi ditulis di dua tempat (`package.json`, `GAME_CONFIG.version`) + changelog dua bahasa — mudah tidak sinkron | `gameConfig.ts` baris 11 |
| L-05 | Penamaan kunci LocalStorage tidak seragam: `juragan-angkringan.changelog-seen` (titik) vs lainnya `juragan-angkringan:` (titik dua); iklan memakai awalan `ja_` | `ChangelogPanel.ts` baris 7 |
| L-06 | `README.md` di komputer pemilik kosong (2 byte); `runing.md` berisi README lama (status v0.10.0) dan diabaikan git | `.gitignore` |
| L-07 | `attachSoundDirector` memasang `pointerdown`/`keydown` yang memanggil `audio.unlock()` + `setMusic(true)` di **setiap** input selamanya; tidak berbahaya (idempoten) tetapi tidak perlu. Loop musik juga tetap berjalan saat volume musik 0 (PARTIALLY VERIFIED) | `SoundDirector.ts` baris 25–30, `AudioSystem.ts` baris 180–189 |
| L-08 | Hot reload Vite menghancurkan game lama tetapi listener `window` dari `bootstrap()`/`SoundDirector` tidak dilepas → listener ganda **hanya saat pengembangan** | `main.ts` baris 131–133 |
| L-09 | Dokumentasi/komentar usang: tabel lapisan di `docs/ARCHITECTURE.md` menyebut `core` hanya bergantung pada `config` (kenyataannya juga `systems`, `data`); komentar "Stage 4" di `startNextDay` (`GameActions.ts` ±baris 226); `SIM_CONFIG.minutesPerSecond` (kenop penting) berada di `systems/SalesSimulation.ts`, bukan `config/` | — |

---

## INFORMATIONAL

| ID | Catatan |
|---|---|
| I-01 | Segel save (`saveSeal.ts`) hanya mendeteksi edit manual, bukan keamanan — diakui di komentar file. Leaderboard bergantung pada `firestore.rules` |
| I-02 | `customObjects.json` kosong dan folder `src/assets/custom-objects/` belum ada; `import.meta.glob` aman untuk folder kosong |
| I-03 | Sistem iklan billboard (`src/ads/`, `server/ads/`) masih dalam pengembangan dan **mati secara bawaan** (tanpa `VITE_ADS_CONFIG_URL` tidak ada permintaan jaringan) |
| I-04 | `firestore.rules` tidak ikut deploy otomatis; harus diunggah manual dan diselaraskan dengan `cloudSeal()` |
| I-05 | Tidak ditemukan `TODO`/`FIXME`/`HACK` dan tidak ada `console.log` di `src/` (kerapian baik) |

## Yang diperiksa dan tidak bermasalah

- Kebocoran listener panel & scene: pola `open()` → `on` / `onClose` → `off` dan `cleanup()` lengkap (VERIFIED, [06 §7](06_EVENT_SYSTEM.md)).
- Migrasi save: kunci 1–13 lengkap & berurutan (`SaveSystem.ts` baris 45–145).
- Penghapusan save di menu utama meminta konfirmasi "Hapus permanen" (`MainMenuUI.ts` baris 207).
- Penyimpanan diblokir/penuh ditangani tanpa crash (`detectStorage`, `saveNow`).
- Error global ditangkap dan ditampilkan sebagai toast (`main.ts` baris 108–118).
- Aset atlas yang gagal dimuat jatuh kembali ke gambar prosedural (`AtlasLoader.ts` baris 66–68).
