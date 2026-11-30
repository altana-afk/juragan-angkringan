# 15 — Panduan Pengujian & Debugging

> Audit 2026-11-30 · versi 0.24.0.

## 1. Penjelasan sederhana

Ada dua cara memastikan game tidak rusak:

- **Pengujian otomatis** — robot yang memeriksa ratusan hal dalam hitungan detik. Jalankan **setiap kali** selesai mengubah sesuatu.
- **Pengujian manual** — kamu sendiri memainkan bagian yang diubah, di HP dan desktop.

## 2. Menjalankan game untuk pengujian

| Tujuan | Perintah / alamat |
|---|---|
| Main sambil mengembangkan | `npm run dev` → http://localhost:5173 |
| Dengan alat debug | http://localhost:5173/?debug |
| Bahasa Inggris | `?lang=en` (bisa digabung: `?debug&lang=en`) |
| Tanpa WebGL | `?renderer=canvas` |
| Iklan billboard contoh | `?adsdemo` |
| Mencoba di HP sungguhan | `npm run dev`, lalu buka `http://<IP-komputer>:5173` dari HP di Wi-Fi yang sama (`host: true` di `vite.config.ts`) |
| Versi rilis | `npm run build && npm run preview` → http://localhost:4173 |

## 3. Pengujian otomatis

| Perintah | Isi | Butuh |
|---|---|---|
| `npm run typecheck` | Pemeriksaan TypeScript seluruh `src`, `tests`, `tools`, `server` | Node |
| `npm test` | **49 file unit test** Vitest di `tests/*.test.ts` (lingkungan Node, tanpa browser). Terakhir dijalankan 2026-11-30 (Milestone 5): **49 file, 554 test, semua lulus** (±5 menit) | Node |
| `npm run check` | typecheck + test + build — **wajib hijau sebelum rilis**; dijalankan juga oleh GitHub Actions | Node |
| `npm run test:e2e` | `tests/e2e/smoke.py`: membuka game di Chromium (ukuran desktop **dan** HP sentuh), menutup changelog, mulai bermain, membuka Kabar Kampung, belanja 12 bahan, memasak 5 menu, menaikkan harga, berjualan sampai laporan, lanjut Hari 2, beli upgrade (dunia dibangun ulang), deposito & tarik, lalu memeriksa error console dan jumlah listener event | `npm run preview` berjalan, Python 3 + `pip install playwright` + `playwright install chromium` |
| `python3 tests/e2e/english.py <url>` | Alur dalam bahasa Inggris | sama |
| `python3 tests/e2e/locations.py <url>` | Pindah lokasi | sama |
| `python3 tests/e2e/billboards.py`, `ads.py`, `ads_backend.py` | Billboard & sistem iklan | sama (+ `npm run ads:server` untuk backend) |
| `node --experimental-strip-types tests/e2e/admin_server.ts` lalu `python3 tests/e2e/admin_dashboard.py` | Dashboard admin: 93 pemeriksaan desktop & HP | `npm run admin:build` dulu |

Kelompok unit test (nama file = topik): ekonomi (`economy`, `onlinePrices`), stok (`stockAndParty`, `cooking`), penjualan (`sales`, `seating`, `popularity`, `dayClose`), progresi (`progression`, `history`, `v08`–`v11`), cabang (`branches`, `branchOnline`, `branchLocation`), online (`onlineOrders`, `onlineEvents`, `riderRoad`), cerita & warga (`story`, `npc`, `challenges`), save (`save`, `saveSystem.extra`, `gameStore`, `stability`), dunia & grafis (`mapData`, `worldMath`, `isoMath`, `facing`, `art`, `assets`, `pixelCanvas`, `customObjects`, `life`, `motion`, `polish`), alat (`mapEditor`, `i18n`, `formatting`, `calendar`, `random`, `eventBus`, `catalog`), iklan (`ads`, `adsServer`, `billboards`).

**Membaca hasil**: baris hijau `✓` = lulus. Baris merah `×` menyebut nama test, file, dan perbedaan "Expected / Received". Test dengan nama fitur yang kamu ubah biasanya memberi petunjuk.

## 4. Membuka developer console

- **Chrome/Edge desktop**: F12 atau Ctrl+Shift+I → tab **Console**.
- **Firefox**: F12.
- **HP Android**: sambungkan kabel USB, aktifkan *USB debugging*, buka `chrome://inspect` di komputer.
- **iPhone**: Safari di Mac → menu Develop.

## 5. Mencari error

| Jenis | Cara melihat | Petunjuk di proyek |
|---|---|---|
| Error JavaScript tak terduga | Console (merah) + toast "Terjadi kesalahan. Detail ada di console browser." | Ditangkap `window` `error`/`unhandledrejection` di `src/main.ts` baris 108–118 |
| Listener event yang gagal | Console: `[EventBus] Listener untuk "…" gagal:` + stack | `src/core/EventBus.ts` baris 47 — klik baris stack untuk melihat file asal |
| Aksi ditolak aturan | Toast berisi pesan aturan (mis. "Angkringan sudah buka.") | `GameRuleError` → `ActionResult.ok=false` |
| State tidak valid | Toast/console "Uang tidak valid…", "Jam tidak valid…" | `validateState()` menolak perubahan; state lama tetap |
| Save tidak bisa dimuat | Modal "Simpanan tidak bisa dimuat" + alasan | `SaveError` di `SaveSystem.ts` |
| Network | DevTools → tab **Network** (filter `firebase`, `api/ads`, `ads-demo`) | Hanya Firebase, analytics, dan iklan yang memakai jaringan |
| Aset gagal dimuat | Network (filter `png`, status merah) | Atlas gagal → `AtlasLoader` mencatat "Atlas … gagal dimuat; aset lama dipakai" dan memakai gambar prosedural (array `problems`) |
| Service worker / offline lama | DevTools → Application → Service Workers → *Unregister*, lalu Clear storage | Versi cache berubah tiap build |

## 6. Memeriksa event & data (mode `?debug`)

Di console:

```js
const g = window.__game;                         // instance Phaser
const ctx = g.registry.get('gameContext');       // GameContext
ctx.store.get()                                  // lihat seluruh state (uang, hari, stok…)
ctx.bus.totalListeners()                         // jumlah listener (naik terus = bocor)
ctx.bus.on('state:changed', e => console.log(e.reason))   // amati setiap perubahan
ctx.store.update('uji', d => { d.player.money += 1_000_000 })   // ubah data uji
window.__i18nMissing()                            // teks belum diterjemahkan (mode Inggris)
window.__ads()                                    // AdManager (iklan)
localStorage.getItem('juragan-angkringan:save')  // isi save mentah
```

Panel debug (`src/ui/DebugPanel.ts`) juga menyediakan tombol majukan jam, uang, dsb. Data yang diubah dari console **tidak** membuat save "tampered" (segel dibuat ulang saat menyimpan) — gunakan save uji, bukan save utama.

## 7. Checklist regresi manual (fitur utama)

Lakukan di **HP (390×844 di DevTools)** dan **desktop (1280×800 dan layar lebar ≥1200 px)**:

| # | Periksa | Lulus jika |
|---|---|---|
| 1 | Buka game | Loading selesai, menu utama muncul, tidak ada error di console |
| 2 | Main baru | HUD (kas 500.000, Hari 1), tutorial muncul |
| 3 | Lanjutkan (setelah reload) | Hari & uang sama dengan sebelum reload |
| 4 | Belanja | Uang berkurang, papan stok bertambah |
| 5 | Persiapan | Bahan berkurang, produk bertambah |
| 6 | Buka & berjualan 1×/2×/3×/jeda | Jam maju, pelanggan datang & membayar, jam berhenti saat panel terbuka |
| 7 | Pesanan online (bila terbuka) | Notifikasi, Terima/Tolak bekerja |
| 8 | Tutup hari | Ringkasan muncul, angka laba masuk akal |
| 9 | Lanjut hari | Hari +1, stok basi dibuang, cuaca/event baru |
| 10 | Upgrade | Biaya terpotong, gerobak/bangku berubah di dunia |
| 11 | Pindah lokasi | Peta berganti, kamera kembali ke gerobak |
| 12 | Bank | Deposito/pinjaman mengubah kas |
| 13 | Menu jeda → kembali ke menu → Lanjutkan | Tidak ada progres hilang |
| 14 | Bahasa Inggris (`?lang=en`) | Tidak ada teks Indonesia tersisa di layar yang diubah |
| 15 | Putar HP (landscape) | Panel tidak terpotong, tombol bisa disentuh |
| 16 | Offline (DevTools → Network → Offline, setelah build preview) | Game tetap terbuka |
| 17 | Console | Tidak ada error merah; `totalListeners()` tidak terus naik setelah bolak-balik menu |

## 8. Mengetahui apakah perubahan merusak fitur lain

1. `npm run check` hijau → tidak ada tipe/import putus dan aturan yang dites masih benar.
2. `npm run test:e2e` hijau → alur utama masih bisa dimainkan di HP & desktop.
3. Lihat [12_DEPENDENCY_MAP.md](12_DEPENDENCY_MAP.md) dan kolom "Dipanggil oleh" di registry 04 untuk fungsi yang kamu ubah; uji manual fitur-fitur pemanggil itu.
4. Bila mengubah bentuk save: buat save di versi lama **sebelum** mengubah, lalu pastikan masih bisa "Lanjutkan" sesudahnya.
5. Bandingkan tampilan dengan [07_UI/screenshots/](07_UI/screenshots/).
