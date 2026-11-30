# Billboard Advertising System

Iklan di Juragan Angkringan hanya tampil sebagai **bagian dari dunia permainan**: di muka billboard yang berdiri di peta.
Tidak ada pop-up, layar penuh, interstitial, suara iklan, overlay di atas UI, hadiah karena klik, atau perubahan ekonomi.
Jika sistem iklan gagal (atlas, jaringan, backend), game tetap berjalan; billboard hanya menampilkan placeholder.

Status: **Milestone 1–3 selesai** (objek billboard, integrasi peta/editor, iklan dinamis klien, backend iklan + MockAdProvider).
Belum dirilis ke pemain (ditahan sampai sistem iklan lengkap). Milestone 4–6 belum dikerjakan.

## Milestone

| # | Isi | Status |
|---|-----|--------|
| 1 | Objek billboard, aset, integrasi peta & editor, placeholder | ✅ |
| 2 | AdManager, AdCache, AdRotation, AdVisibility (diagnostik), AdFallback offline | ✅ |
| 3 | Backend iklan terpisah + AdProviderAdapter + MockAdProvider | ✅ |
| 4 | Jaringan iklan sungguhan (hanya bila dokumentasi resminya mengizinkan iklan di dalam dunia game HTML5) | belum, perlu riset & keputusan |
| 5 | Dashboard admin (6 halaman, ID/EN) | ✅ |
| 6 | Analitik, keamanan, performa, test lengkap | belum |

## Konsep

- **Billboard = objek peta biasa** (`src/world/objectTypes.ts`) dengan blok `ad`. Depth sorting, alas, navigasi
  penjual/kucing, dan alat Pilih/Seret/Hapus di editor memakai sistem yang sudah ada (tidak ada sistem paralel).
- Arah & ukuran mengubah alas, jadi tiap kombinasi punya id jenis sendiri (seperti `bench_x` / `bench_y`):

| Jenis | Ukuran | Id jenis (`_x` menghadap kiri-bawah, `_y` kanan-bawah) | Area iklan (px seni) | Rasio |
|-------|--------|------------------------------|-----------|------|
| Billboard kecil | standar | `billboard_small_x/y` | 48×24 | 2:1 |
| Billboard besar | standar | `billboard_large_x/y` | 96×48 | 2:1 |
| Billboard besar | lebar | `billboard_wide_x/y` | 144×48 | 3:1 |
| Billboard digital | standar | `billboard_digital_x/y` | 64×36 | 16:9 |
| Iklan dinding | standar | `wall_ad_x/y` (varian `tembok` / `tempel`) | 56×28 | 2:1 |
| Iklan dinding | panjang | `wall_ad_long_x/y` (varian `tembok` / `tempel`) | 96×32 | 3:1 |

- Muka papan adalah bidang isometrik 2:1. Gambar iklan datar **digeser per kolom** (1 px turun tiap 2 kolom,
  `src/ads/billboard/shear.ts`), tanpa interpolasi, lalu dijadikan satu tekstur kanvas. Rumusnya sama persis dengan
  `tools/pixel-art/billboards.py` sehingga pas dengan bingkai. Berjalan di WebGL dan Canvas 2D.
- Muka papan hanya terlihat ke arah kamera (kiri-bawah / kanan-bawah), karena kamera isometrik tetap.

## Data peta

```json
{ "type": "billboard_large_y", "x": 21.6, "y": 1.4, "id": "bb-main-street-1",
  "ad": { "slot": "papan-2x1", "enabled": true, "quality": "auto", "visibility": { "minRatio": 0.5 } } }
```

| Kunci | Arti |
|-------|------|
| `id` | Wajib, `bb-…`, unik di semua peta (dipakai statistik iklan). Editor membuat `bb-<peta>-<n>`. |
| `ad.slot` | Ad Slot dari `src/data/adSlots.json`; rasionya harus sama dengan area iklan. |
| `ad.enabled` | `false` = tidak pernah meminta iklan, papan menampilkan "DISEWAKAN". |
| `ad.quality` | `auto` (setengah resolusi saat mode hemat baterai), `full`, `low`. |
| `ad.visibility.minRatio` | Porsi area iklan yang harus tampil di layar agar dihitung "terlihat" (0,1–1). Diagnostik, bukan impresi berbayar. |
| Map ID, Z | Map ID = nama file peta; billboard selalu di tanah (z = 0), urutan gambar dari alasnya. |

`parseMapData` menolak: billboard tanpa id `bb-`, slot tak dikenal / rasio tidak cocok, nilai di luar batas, kunci `ad`
tak dikenal, dan blok `ad` pada objek yang bukan billboard. Konfigurasi iklan **tidak pernah masuk save pemain**
(save tetap v14, tanpa migrasi).

## Kode

| Berkas | Tugas |
|--------|-------|
| `src/ads/billboard/billboardTypes.ts` | Tabel jenis/ukuran/arah/area iklan |
| `src/ads/billboard/BillboardConfig.ts` | Validasi blok `ad` & katalog Ad Slot |
| `src/ads/billboard/BillboardManager.ts` | Daftar billboard peta aktif, status materi, kualitas, keterlihatan (murni) |
| `src/ads/billboard/BillboardRenderer.ts` | Tekstur area iklan (geser, kualitas, pakai ulang & dibuang aman), sembunyi di luar kamera |
| `src/ads/billboard/shear.ts` | Geser & perkecil buffer RGBA (murni) |
| `src/ads/billboard/placement.ts` | Pemeriksaan penempatan: jalur pelanggan, urutan gambar, jalan, jarak gerobak |
| `src/ads/AdVisibility.ts` | Porsi terlihat (untuk culling; nanti diagnostik) |
| `src/ads/AdFallback.ts` | Pilihan placeholder (iklan fiktif kampung / DISEWAKAN) |
| `src/world/WorldBuilder.ts` | Membuat `BillboardRenderer` bersama dunia; dibungkus try/catch |

Penempatan diperiksa otomatis oleh `tests/billboards.test.ts` dan tab **Cek** editor: karakter yang lewat di dekat
ujung billboard panjang bisa tergambar salah karena urutan memakai titik tengah alas, jadi setiap titik jalur
pelanggan yang tumpang-tindih di layar harus punya urutan benar.

## Aset

- `python tools/pixel-art/billboards.py` → `src/assets/art/props/billboards.*` (bingkai, dua arah digambar langsung)
  dan `ad_placeholders.*` (placeholder per ukuran area iklan). Lalu `npm run assets:pack`.
- Metadata `adSurface` pada sprite = posisi area iklan relatif jangkar.
- `python tools/pixel-art/place_billboards.py` = penempatan awal di 8 lokasi (idempoten, id `bb-<peta>-<n>`).

## Catatan untuk milestone berikutnya

- Materi iklan nyata akan diperkecil ke ukuran area iklan (mis. 96×48). Itu kecil untuk materi iklan biasa; perlu
  keputusan cara memperkecil (rata-rata area tanpa blur saat tampil) dan apakah materi dibuat khusus per ukuran.
- Google AdSense / Ad Manager / jaringan iklan web umumnya menayangkan iklan di elemen DOM/iframe miliknya sendiri.
  Jangan berasumsi mereka mengizinkan gambar iklan ditempel di tekstur game; periksa dokumentasi & kebijakan resmi
  di Milestone 4 sebelum integrasi. Sampai ada provider yang memenuhi syarat, Milestone 3 memakai MockAdProvider.

## Milestone 2: iklan dinamis di game

### Kapan aktif
| Kondisi | Perilaku |
|---------|----------|
| Tanpa `VITE_ADS_CONFIG_URL` & tanpa `?adsdemo` (bawaan) | Sistem iklan mati: **nol permintaan jaringan**, billboard menampilkan placeholder. |
| `?adsdemo` di alamat | Sumber demo lokal `public/ads-demo/config.json` (7 iklan fiktif bertanda IKLAN DEMO, `demo: true`). Untuk uji & E2E. |
| `VITE_ADS_CONFIG_URL=<url>` saat build | Backend iklan (Milestone 3). |

### Alur
1. Dunia game tampil dulu; `getAdManager()` mulai di latar belakang (tidak menunda loading).
2. GET konfigurasi (batas waktu, maks 256 KB, tanpa cookie, tanpa redirect) → `AdValidator`.
3. Unduh hanya materi untuk slot yang dipakai peta aktif, maks 2 sekaligus, batas ukuran dibaca bertahap.
4. Validasi file: tanda tangan PNG/JPEG/WebP harus cocok dengan MIME, ukuran ≤ batas, Content-Type cocok.
5. Simpan ke `AdCache` (Cache Storage `ja-ad-creatives-v1` + indeks localStorage `ja_ad_cache_v1`; **bukan save**).
6. Buka gambar (`createImageBitmap`), cocokkan ukuran dengan metadata, perkecil ke area iklan (rata-rata luas, sekali).
7. `BillboardRenderer` menanyakan `AdManager.pick()` 5× per detik; tekstur ditukar **hanya bila gambar sudah siap**.

### Konfigurasi dari backend (`config`)
| Kunci | Bawaan | Batas keras |
|-------|--------|-------------|
| `enabled` | true | false = semua kembali ke placeholder, cache tidak dipakai |
| `rotationSeconds` / `minRotationSeconds` | 30 / 15 | ≥ 10 detik |
| `cacheTtlSeconds` | 86400 | 60 dtk – 7 hari (dan tidak melewati akhir kampanye) |
| `maxCreativeBytes` | 512 KB | ≤ 2 MB |
| `allowedMimes` | png, jpeg, webp | hanya tiga itu (SVG/HTML/GIF ditolak) |
| `allowedHosts` | [] | maks 20; HTTPS; alamat lokal/privat selalu ditolak (cegah SSRF) |
| `timeoutMs` | 8000 | 1–20 dtk |
| `offlineFallback` | true | |
| `refreshSeconds` | 900 | 2 mnt – 24 jam |

Materi (`creatives[]`): `id, campaignId, slot, aspect, url, mime, width, height, bytes, startsAt, endsAt, priority (0–100),
weight (1–10), status (active/paused/ended)`. Rasio gambar harus cocok dengan `aspect` (toleransi 3%). Materi rusak
dibuang satu per satu tanpa mematikan yang lain.

### Rotasi
Prioritas tertinggi saja yang tampil; materi berprioritas sama bergiliran menurut bobot (selang-seling). Billboard
bertetangga mulai dari giliran berbeda. Pengganti belum siap → materi lama tetap tampil, dicek lagi 5 detik kemudian.

### Offline & coba ulang
- Gagal: coba lagi 5 dtk → 15 dtk → 45 dtk → 2 mnt → 5 mnt, lalu berhenti sampai event `online` (+ jeda acak 2–10 dtk).
- Perangkat offline (`navigator.onLine = false`): tidak ada permintaan sama sekali.
- Jatah maks 40 permintaan per jam (konfigurasi + gambar).
- Selama gagal: materi cache yang masih berlaku dipakai (bila `offlineFallback`), selain itu placeholder.
- File rusak/berbahaya tidak diunduh ulang sampai konfigurasi berikutnya.

### Analitik di game = diagnostik saja
`AdAnalytics` mencatat **render** (materi dipasang) dan **visible** (≥ `minRatio` terlihat ≥ 1 detik terus-menerus,
tab aktif), masing-masing sekali per penayangan, dengan tanda `offline` & `demo`. Disimpan di `ja_ad_diag_v1`
(maks 300). Ini **bukan** impresi berbayar: impresi resmi & pendapatan hanya dari provider/backend (Milestone 3–6).

### Service worker
Permintaan `/ads-demo/` dan `/api/ads/` tidak lewat cache game; folder `ads-demo` tidak ikut precache.

### Kode Milestone 2
| Berkas | Tugas |
|--------|-------|
| `src/ads/AdTypes.ts` | Bentuk data konfigurasi & materi |
| `src/ads/AdValidator.ts` | Validasi konfigurasi, URL (HTTPS/SSRF), metadata, tanda tangan file |
| `src/ads/AdNetworkAdapter.ts` | `HttpAdSource`, batas waktu & ukuran, jadwal coba ulang, jatah permintaan |
| `src/ads/AdCache.ts` | Cache file + indeks, TTL, LRU |
| `src/ads/AdRotation.ts` | Pemilihan & jadwal pergantian materi (murni) |
| `src/ads/AdManager.ts` | Orkestrasi; tidak pernah melempar ke game |
| `src/ads/AdAnalytics.ts` | Catatan diagnostik render/visible |
| `src/ads/imageScale.ts` | Perkecil rata-rata luas |
| `src/ads/adRuntime.ts` | Satu AdManager per sesi, pilihan sumber |
| `public/ads-demo/` | Materi & konfigurasi DEMO |

Test: `tests/ads.test.ts` (27). E2E: `tests/e2e/ads.py` (tampil, rotasi, cache offline, tanpa jaringan, iklan mati).

### Catatan
- Area iklan kecil (48×24 sampai 144×48 piksel seni): materi iklan sungguhan sebaiknya teks besar & sederhana.
  Ini perlu dikomunikasikan ke pengiklan/provider di Milestone 4.

## Milestone 3: backend iklan

Folder `server/ads/` (Node.js tanpa dependensi tambahan, TypeScript dijalankan `--experimental-strip-types`,
sama seperti `tools/assets/pack.ts`). Data di `server/ads/data/store.json` (diabaikan git), ditulis atomik.

### Menjalankan (lokal)
1. `cp server/ads/.env.example server/ads/.env`, isi `ADS_SESSION_SECRET` & `ADS_SECRET_KEY` (acak ≥ 32 karakter) dan
   `ADS_ADMIN_PASSWORD_HASH` (`npm run ads:hash-password -- "<sandi ≥ 12 karakter>"`).
2. `npm run ads:server` → `http://127.0.0.1:8787`.
3. Game: `VITE_ADS_CONFIG_URL=/api/ads/config npm run build && npx vite preview` (dev/preview meneruskan `/api/ads`
   ke backend lokal). E2E: `python tests/e2e/ads_backend.py http://localhost:4173 admin "<sandi>"`.

### Produksi
- Backend butuh **server Node.js** (VPS / layanan hosting Node) di belakang proxy TLS (Caddy/Nginx/Cloudflare),
  dengan `ADS_REQUIRE_HTTPS=true`, `ADS_TRUST_PROXY=true`, `ADS_CORS_ORIGINS=<asal game>`. Firebase paket Spark
  (tanpa Cloud Functions) tidak bisa menjalankannya; ini keputusan hosting sebelum rilis.
- Game di-build dengan `VITE_ADS_CONFIG_URL=https://<backend>/api/ads/config`. Gambar materi dilayani backend itu
  sendiri (`/api/ads/creatives/:id`), jadi game tidak pernah menghubungi provider langsung.

### Endpoint
| Metode & path | Akses | Isi |
|---|---|---|
| `GET /api/ads/config` | publik | pengaturan + materi aktif (format game) + `disabledBillboards` |
| `GET /api/ads/creatives/:id` | publik | file materi (hanya materi aktif) |
| `GET /api/ads/placements` | publik | slot & billboard |
| `POST /api/ads/request` | publik, dibatasi | `{mapId, billboardIds[≤50]}` → hitung permintaan & fill per billboard |
| `POST /api/ads/impression` | publik, dibatasi | diagnostik game `{nonce, sentAt, events[≤100]}` (anti-replay) |
| `POST /api/admin/login`, `GET /api/admin/me` | — | token Bearer 8 jam |
| `GET /api/admin/overview`, `/billboards`, `/providers`, `/analytics`, `/settings`, `/slots` | viewer/admin | data dashboard (`?from&to`, filter `q/map/kind/status`) |
| `GET /api/admin/creatives` | viewer/admin | materi yang sedang tayang dari provider aktif (Milestone 5) |
| `PUT /api/admin/billboards/:id`, `/providers/:id`, `/settings`, `/slots/:id`; `POST /api/admin/providers/:id/test` | admin | ubah pengaturan |
| `GET /admin/` | publik (login di halaman) | file dashboard dari `server/ads/dashboard-dist` (Milestone 5) |

### Keamanan
- Rate limit per IP (publik 120/mnt, tulis 30/mnt, login 5/mnt, admin 240/mnt) → 429.
- CORS allowlist; POST dari origin asing ditolak 403. Asal server itu sendiri (dashboard di `/admin/`) diterima; `X-Forwarded-Host` hanya dipercaya bila `ADS_TRUST_PROXY=true`.
- Login: scrypt, waktu verifikasi sama untuk pengguna yang tidak ada; token HMAC; peran `admin` / `viewer`.
- Validasi semua input (kunci asing ditolak), body maks 32 KB, Content-Type wajib JSON.
- Timeout server 10 dtk, panggilan provider 5 dtk.
- Anti-replay diagnostik: nonce unik 24 jam + `sentAt` ±10 menit + event kembar dibuang.
- Kredensial provider terenkripsi AES-256-GCM, tidak pernah dikirim balik (hanya `hasCredentials`).
- Header keamanan (nosniff, no-referrer, DENY frame, CSP API, HSTS saat HTTPS). Error 500 tidak membocorkan detail.
- Log satu baris JSON per permintaan dengan IP disamarkan (bisa dimatikan di pengaturan).

### Data & metrik (dipisah)
| Angka | Sumber |
|---|---|
| Ad requests / filled / fill rate | `POST /api/ads/request` saat game memuat peta |
| Render & visible | diagnostik game (bukan impresi berbayar); offline/demo dicatat terpisah (`offlineOrDemo`) |
| Valid impressions | **hanya** konfirmasi provider (`reportImpression().confirmed`) |
| Estimated revenue | valid impressions / 1000 × eCPM yang diisi admin dari laporan resmi provider; kosong untuk provider demo |
| Provider reported revenue | kosong sampai ada provider sungguhan (M4/M6) |

### Provider
`AdProviderAdapter` (`server/ads/providers/`): `initialize, requestAd, validateResponse, getCreative, reportImpression,
getProviderStatus, dispose`. Satu-satunya adapter: **MockAdProvider** (materi `public/ads-demo`, berlabel DEMO,
tidak pernah mengonfirmasi impresi, tidak bisa diberi eCPM). Adapter sungguhan ditambah di `registry.ts` pada Milestone 4.

Test: `tests/adsServer.test.ts` (24), tambahan klien di `tests/ads.test.ts`. E2E: `tests/e2e/ads_backend.py`.

## Milestone 5: dashboard admin

Aplikasi web kecil tanpa framework di `server/ads/dashboard/` (TypeScript + CSS), dibangun terpisah dari game dan
dilayani backend di **`/admin/`** (asal yang sama dengan API, jadi tanpa CORS).

### Menjalankan
- Build: `npm run admin:build` → `server/ads/dashboard-dist/` (diabaikan git). Lalu `npm run ads:server` dan buka
  `http://127.0.0.1:8787/admin/`.
- Pengembangan: `npm run ads:server` + `npm run admin:dev` → `http://localhost:5181/admin/` (API diteruskan ke :8787).
- Produksi: ikut alamat backend, mis. `https://iklan.contoh.id/admin/` (HTTPS wajib, sama dengan API).

### Halaman
| Halaman | Isi | Tindakan (admin) |
|---|---|---|
| Ringkasan | billboard aktif, permintaan, fill rate, terlihat (diagnostik), impresi valid, estimasi pendapatan, status provider, grafik permintaan vs terisi per hari (7/30/90 hari) | pilih rentang |
| Billboard | semua billboard (lokasi, jenis, slot, status, jumlah materi), cari & saring | Ikut peta / Paksa aktif / Paksa nonaktif, ganti nama |
| Jaringan Iklan | provider, status, uji terakhir, kredensial (ada/tidak) | nyalakan/matikan, jadikan aktif, uji koneksi, eCPM/mata uang/catatan, simpan & hapus kredensial (provider sungguhan saja) |
| Penempatan | Ad Slot, billboard per slot, materi yang sedang tayang + pratinjau | ubah nama & prioritas slot |
| Analitik | angka per tanggal/lokasi/billboard, dikelompokkan: dari server · diagnostik game · dari provider | rentang tanggal, unduh CSV |
| Pengaturan | iklan di game (tampil, rotasi, refresh, cache, timeout, ukuran, format, offline) & server (log, diagnostik, persetujuan, retensi) | simpan / kembalikan |

### Aturan yang dijaga
- **DATA DEMO**: spanduk di semua halaman selama provider aktif adalah MockAdProvider; eCPM terkunci, estimasi pendapatan kosong.
- Peran **viewer**: kontrol ubah tidak ditampilkan (bukan sekadar dinonaktifkan), pengaturan terlihat terkunci.
- Tidak ada tombol palsu: setiap tombol memanggil endpoint nyata dan hasilnya dibaca ulang dari server.
- Token sesi di `sessionStorage` (hilang saat tab ditutup), 401 → kembali ke login. Data server selalu lewat `textContent`.
- CSP dashboard: hanya skrip, gaya, gambar & API dari asal yang sama; tidak ada skrip sebaris.
- Bahasa Indonesia & Inggris (`server/ads/dashboard/src/en.ts`), pilihan di `localStorage` `ja_admin_lang`. Nama lokasi diambil dari data game.
- Validasi form memakai batas yang sama dengan server; server tetap memvalidasi ulang.
- Tampilan: satu kolom + menu laci di HP, sidebar di layar ≥ 900 px; target sentuh ≥ 44 px; warna grafik divalidasi untuk buta warna.

### Test
- `tests/adminDashboard.test.ts`: kamus Inggris lengkap & placeholder cocok, tanpa `innerHTML`, format angka/tanggal UTC, CSV aman dari rumus.
- `tests/adsServer.test.ts`: `/api/admin/creatives`, file statis `/admin/` (CSP, cache, tolak `..`/backslash/encoding rusak), asal sendiri diterima.
- E2E: `node --experimental-strip-types tests/e2e/admin_server.ts` (backend uji + 14 hari data lewat endpoint sungguhan) lalu
  `python tests/e2e/admin_dashboard.py` → 93 pemeriksaan di desktop 1280×800 dan HP 390×844.
