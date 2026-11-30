# Billboard Iklan di Dunia Game (sistem iklan sungguhan — dalam pengembangan)

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED; fitur **belum dirilis** (versi tetap 0.24.0, Milestone 4–6 belum)** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Papan reklame (billboard) dan iklan tempel di tembok adalah objek peta biasa. Area iklannya menampilkan placeholder dekoratif, atau gambar iklan dari server bila sistem iklan diaktifkan. Iklan tidak pernah mengganggu permainan: tanpa pop-up, tanpa suara, dan bila gagal/offline kembali ke placeholder.

## 2. Cara pemain menggunakannya

Pemain hanya melihat billboard di peta. Tidak ada interaksi.

## 3. Cara kerja di dalam kode (penjelasan teknis)

- Sistem **mati secara bawaan**: `getAdManager()` (adRuntime.ts:27) mengembalikan null kecuali ada `VITE_ADS_CONFIG_URL` (backend) atau URL `?adsdemo` (materi demo fiktif di `public/ads-demo/`).
- `AdManager`: ambil konfigurasi → `AdValidator` (HTTPS, host diizinkan, blokir alamat privat, magic bytes PNG/JPEG/WebP, ukuran & rasio) → unduh ke `AdCache` (Cache Storage + indeks LocalStorage `ja_ad_cache_v1`) → `AdRotation` (prioritas+bobot, ≥10 dtk) → `pick()` per billboard.
- `BillboardRenderer.update()` dipanggil tiap frame scene, memeriksa kamera & rotasi maks 5×/detik, menggeser (shear) gambar agar menempel di muka isometrik.
- Diagnostik (bukan impresi berbayar) di `AdAnalytics` (`ja_ad_diag_v1`).
- Backend di `server/ads/` (Node tanpa dependensi) — lihat docs/ADS.md dan claude doc proyek `billboard-iklan.md`.

## 4. Alur dari awal sampai akhir

```mermaid
flowchart TD
  A{getAdManager:<br/>VITE_ADS_CONFIG_URL atau ?adsdemo?} -- tidak --> P[Placeholder dekoratif saja<br/>tanpa permintaan jaringan]
  A -- ya --> B[AdManager: ambil konfigurasi di latar belakang]
  B --> C[AdValidator: HTTPS, host diizinkan, blokir alamat privat,<br/>magic bytes, ukuran & rasio]
  C -- gagal --> P
  C --> D[unduh → AdCache<br/>Cache Storage + ja_ad_cache_v1]
  D --> E[AdRotation: prioritas + bobot, ≥10 dtk]
  E --> F[BillboardRenderer: pasang materi di adSurface]
  F --> G[AdAnalytics: diagnostik render/terlihat]
  G -->|tiap 60 dtk, bila backend| H[kirim ke /api/ads/impression]
  B -- offline / gagal --> R[coba ulang 5 dtk…5 mnt, lalu tunggu online] --> P
```

## 5. Data yang dipakai & dihasilkan

Blok `ad` pada objek billboard di JSON peta; `src/data/adSlots.json` (3 slot). Tidak ada data iklan di save pemain.

## 6. Hubungan dengan sistem lain

WorldBuilder (membuat renderer), GraphicsSettings (resolusi), Service worker (melewati `/ads-demo/` dan `/api/ads/`).

## 7. UI & aset terkait

Tidak ada UI pemain. Editor peta punya panel Billboard (`tools/map-editor/src/billboardPanel.ts`).

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Jaringan gagal → coba lagi 5 dtk/15 dtk/45 dtk/2 mnt/5 mnt lalu menunggu event `online`; anggaran 40 permintaan/jam. Materi tidak valid dibuang satu per satu.

## 9. Potensi bug & risiko perubahan

Jangan menyimpan materi iklan/kredensial di save atau frontend. Jangan menambah provider sungguhan tanpa verifikasi kebijakannya (Milestone 4).

## 9b. Dashboard admin (Milestone 5)

**Sederhana:** halaman web untuk pemilik (bukan pemain) di alamat backend iklan + `/admin/`. Dari sini kamu bisa melihat angka iklan, menyalakan atau mematikan billboard tertentu, memilih dan menguji jaringan iklan, mengatur slot, mengunduh laporan CSV, dan mengubah perilaku iklan di game. Selama jaringan iklannya masih demo, setiap halaman menampilkan spanduk **DATA DEMO**.

**Teknis:**
- Kode: `server/ads/dashboard/` — `src/main.ts` (login, sidebar/laci menu, rute `#/ringkasan` dst.), `src/api.ts` (token di `sessionStorage`, 401 → login), `src/pages/*.ts` (6 halaman), `src/chart.ts` (grafik SVG), `src/ui.ts` (status memuat/kosong/gagal, toast, dialog), `src/en.ts` (kamus Inggris), `src/styles.css`.
- Build: `npm run admin:build` (`vite.admin.config.ts`) → `server/ads/dashboard-dist/`; dilayani `serveAdmin()` di `server/ads/app.ts` dengan CSP ketat.
- Data: hanya endpoint admin yang sudah ada + `GET /api/admin/creatives` baru. Tidak ada angka buatan di sisi dashboard.
- Peran: `admin` melihat kontrol ubah; `viewer` tidak.

```mermaid
flowchart LR
  A[Pemilik membuka /admin/] --> B{Sesi ada?}
  B -- tidak --> C[Login → POST /api/admin/login]
  C --> D[token di sessionStorage]
  B -- ya --> E[Halaman #/...]
  D --> E
  E -->|GET| F[/api/admin/overview, billboards, providers, slots, creatives, analytics, settings/]
  E -->|PUT/POST admin| G[ubah billboard, provider, slot, pengaturan, uji koneksi]
  G --> H[(store.json backend)]
  H -->|/api/ads/config| I[Game: billboard ikut pengaturan baru]
  F -. 401 .-> C
```

Tutorial menjalankan & isi tiap halaman: `docs/ADS.md` bagian Milestone 5. Uji: `tests/adminDashboard.test.ts`, `tests/e2e/admin_dashboard.py`.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/ads/billboard/BillboardRenderer.ts` | 200 | BillboardRenderer: menggambar isi area iklan di atas sprite billboard (bingkai digambar WorldBuilder sebagai objek peta biasa, jadi depth sorting & alas mengiku | WorldBuilder |
| `src/ads/billboard/BillboardManager.ts` | 101 | BillboardManager: daftar billboard pada peta yang sedang dimuat beserta status iklannya. Murni (tanpa Phaser). Sumber data = objek billboard di JSON peta (src/d | BillboardRenderer, WorldBuilder, billboards.test |
| `src/ads/billboard/BillboardConfig.ts` | 124 | Konfigurasi iklan per billboard (blok `ad` pada objek billboard di JSON peta) + katalog Ad Slot. Murni dan tervalidasi; dipakai parseMapData, editor peta, dan B | BillboardManager, MapData, actions, billboardPanel, model, state, billboards.test |
| `src/ads/billboard/billboardTypes.ts` | 93 | Jenis billboard iklan. Murni (tanpa Phaser) supaya bisa dipakai game, editor peta, dan test. Setiap billboard adalah objek peta biasa (src/world/objectTypes.ts) | AdFallback, AdTypes, AdValidator, BillboardConfig, BillboardManager, placement, MapData, actions, art, billboardPanel (+5) |
| `src/ads/billboard/placement.ts` | 118 | Pemeriksaan penempatan billboard pada peta. Murni; dipakai tab Cek editor peta dan test. Billboard adalah objek panjang & tinggi. Urutan gambar objek memakai ti | billboardPanel, validate, billboards.test |
| `src/ads/billboard/shear.ts` | 82 | Geser (shear) gambar iklan datar agar menempel pada muka billboard isometrik 2:1. Murni (tanpa DOM/Phaser): bekerja pada buffer RGBA. Rumusnya sama persis denga | AdCache, AdManager, BillboardRenderer, imageScale, types, atlas, art, billboards.test |
| `src/ads/AdManager.ts` | 335 | AdManager: mengatur alur iklan dinamis tanpa pernah menahan permainan. 1. minta konfigurasi ke sumber iklan (latar belakang, setelah dunia game tampil) 2. valid | adRuntime, BillboardRenderer, ads.test |
| `src/ads/adRuntime.ts` | 53 | Satu AdManager untuk seluruh sesi game (bertahan saat peta dimuat ulang / pindah lokasi). Sumber iklan: - VITE_ADS_CONFIG_URL (variabel build) → backend iklan ( | main, WorldBuilder |
| `src/ads/AdValidator.ts` | 235 | AdValidator: validasi semua data iklan dari luar. Murni (tanpa DOM), mudah dites. - Respons konfigurasi: tipe, batas angka aman (interval, TTL, ukuran, timeout) | AdManager, AdRotation, ads.test, adsServer.test |
| `src/ads/AdCache.ts` | 180 | AdCache: menyimpan file materi iklan yang SUDAH divalidasi, terpisah dari save pemain. - Isi file di Cache Storage browser (atau memori bila tidak tersedia); in | AdManager, adRuntime, ads.test |
| `src/ads/AdRotation.ts` | 76 | AdRotation: memilih materi untuk tiap billboard dan kapan berganti. Murni (waktu dimasukkan dari luar). - Hanya materi yang kampanyenya aktif, slotnya cocok, da | AdManager, ads.test |
| `src/ads/AdNetworkAdapter.ts` | 153 | AdNetworkAdapter: cara game mengambil konfigurasi & file materi iklan lewat jaringan. Milestone 2 memakai satu sumber HTTP (`HttpAdSource`): GET konfigurasi (JS | AdManager, adRuntime, ads.test |
| `src/ads/AdAnalytics.ts` | 123 | AdAnalytics (sisi game): catatan DIAGNOSTIK, bukan impresi berbayar. Empat lapisan data sengaja dipisah (lihat docs/ADS.md): 1. render     — materi dipasang di  | AdManager, adRuntime, ads.test |
| `src/ads/AdFallback.ts` | 31 | Placeholder dekoratif untuk area iklan bila tidak ada materi iklan yang valid (Milestone 1: selalu; Milestone 2: saat offline / iklan gagal / cache kosong). Mur | BillboardManager, art, assets.test, billboards.test |
| `src/ads/AdVisibility.ts` | 26 | Ukuran keterlihatan billboard di layar. Murni. Milestone 1: dipakai untuk tidak menggambar area iklan yang di luar kamera. Milestone 2: dipakai untuk diagnostik | BillboardManager, BillboardRenderer, billboards.test |
| `src/ads/imageScale.ts` | 50 | Perkecil gambar materi iklan ke ukuran area iklan billboard (mis. 1200×600 → 96×48). Murni. Memakai rata-rata luas (box filter): setiap piksel hasil = rata-rata | AdManager, ads.test |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `BillboardRenderer.constructor()` | `src/ads/billboard/BillboardRenderer.ts`:105 | — |
| `BillboardRenderer.update()` | `src/ads/billboard/BillboardRenderer.ts`:139 | Panggil dari update() scene. Ringan: pemeriksaan kamera & rotasi dibatasi 5× per detik. |
| `BillboardRenderer.states()` | `src/ads/billboard/BillboardRenderer.ts`:183 | Isi tiap billboard saat ini (debug & test): materi iklan atau null = placeholder. |
| `BillboardRenderer.count()` | `src/ads/billboard/BillboardRenderer.ts`:188 | Jumlah area iklan yang sedang digambar (untuk panel debug & test). |
| `BillboardRenderer.destroy()` | `src/ads/billboard/BillboardRenderer.ts`:192 | — |
| `toRecord()` | `src/ads/billboard/BillboardManager.ts`:36 | — |
| `collectBillboards()` | `src/ads/billboard/BillboardManager.ts`:56 | Billboard yang tampil di peta (memperhitungkan objek yang hanya muncul setelah upgrade). |
| `BillboardManager.constructor()` | `src/ads/billboard/BillboardManager.ts`:67 | — |
| `BillboardManager.list()` | `src/ads/billboard/BillboardManager.ts`:72 | — |
| `BillboardManager.get()` | `src/ads/billboard/BillboardManager.ts`:76 | — |
| `BillboardManager.effectiveQuality()` | `src/ads/billboard/BillboardManager.ts`:81 | Resolusi tekstur area iklan yang dipakai: auto mengikuti mode hemat baterai. |
| `BillboardManager.setVisibleRatio()` | `src/ads/billboard/BillboardManager.ts`:87 | Catat porsi area iklan yang terlihat (dari BillboardRenderer). |
| `BillboardManager.visibleRatio()` | `src/ads/billboard/BillboardManager.ts`:91 | — |
| `BillboardManager.isVisible()` | `src/ads/billboard/BillboardManager.ts`:96 | Terlihat menurut ambang visibility.minRatio billboard itu. |
| `parseAdSlots()` | `src/ads/billboard/BillboardConfig.ts`:52 | Validasi katalog slot; melempar error deskriptif. |
| `adSlot()` | `src/ads/billboard/BillboardConfig.ts`:69 | — |
| `defaultSlotFor()` | `src/ads/billboard/BillboardConfig.ts`:74 | Slot bawaan untuk sebuah rasio (slot pertama dengan rasio itu). |
| `slotsFor()` | `src/ads/billboard/BillboardConfig.ts`:80 | — |
| `defaultAdConfig()` | `src/ads/billboard/BillboardConfig.ts`:84 | — |
| `parseBillboardAd()` | `src/ads/billboard/BillboardConfig.ts`:92 | Baca blok `ad` mentah. `raw` undefined → konfigurasi bawaan. Melempar Error dengan pesan Indonesia (diawali `where`) bila data tidak valid: slot tak dikenal, rasio slot t |
| `serializeAd()` | `src/ads/billboard/BillboardConfig.ts`:121 | Bentuk JSON lengkap (urutan kunci tetap) untuk disimpan editor. |
| `isBillboardType()` | `src/ads/billboard/billboardTypes.ts`:62 | — |
| `billboardInfo()` | `src/ads/billboard/billboardTypes.ts`:66 | — |
| `sizesFor()` | `src/ads/billboard/billboardTypes.ts`:73 | Ukuran yang tersedia untuk sebuah jenis (urutan = urutan tampil di editor). |
| `billboardTypeId()` | `src/ads/billboard/billboardTypes.ts`:78 | Id jenis objek dari kombinasi jenis + ukuran + arah, atau null jika kombinasinya tidak ada. |
| `axisForFacing()` | `src/ads/billboard/billboardTypes.ts`:83 | — |
| `surfaceSizes()` | `src/ads/billboard/billboardTypes.ts`:88 | Semua ukuran area iklan yang dipakai (untuk placeholder & test). |
| `customerSamples()` | `src/ads/billboard/placement.ts`:45 | Titik-titik di sepanjang semua jalur pelanggan (jalur datang, jalur kursi, kursi, antrean, pintu masuk). |
| `depthOrderOk()` | `src/ads/billboard/placement.ts`:70 | Urutan gambar karakter di titik p terhadap billboard benar? null = tidak tumpang-tindih di layar (urutan tidak berpengaruh). Karakter memakai depth (x + y); billboard mem |
| `billboardPlacementIssues()` | `src/ads/billboard/placement.ts`:89 | — |
| `shearOffset()` | `src/ads/billboard/shear.ts`:29 | Turunnya kolom j (piksel) untuk area selebar w. |
| `shearedHeight()` | `src/ads/billboard/shear.ts`:34 | Tinggi kotak pembatas setelah digeser. |
| `shearRgba()` | `src/ads/billboard/shear.ts`:39 | Geser gambar w×h → (w × shearedHeight). Piksel di luar area tetap transparan. |
| `halveNearest()` | `src/ads/billboard/shear.ts`:61 | Perkecil ½ dengan mengambil piksel kiri-atas tiap blok 2×2 (tanpa rata-rata → warna tetap dari palet). Dipakai untuk kualitas "low": tekstur ¼ ukuran, tampil dengan pikse |
| `isAdSurface()` | `src/ads/billboard/shear.ts`:76 | Validasi bentuk metadata adSurface dari atlas. |
| `AdManager.constructor()` | `src/ads/AdManager.ts`:86 | — |
| `AdManager.start()` | `src/ads/AdManager.ts`:95 | Mulai di latar belakang. Aman dipanggil berkali-kali. Tidak pernah melempar. |
| `AdManager.reportPlacements()` | `src/ads/AdManager.ts`:119 | Peta dimuat: laporkan permintaan slot billboard aktif ke backend (dasar fill rate). Sekali per peta per sesi. |
| `AdManager.notifyOnline()` | `src/ads/AdManager.ts`:128 | Dipanggil saat koneksi kembali (event "online"): coba lagi setelah jeda acak 2–10 detik. |
| `AdManager.setNeededSlots()` | `src/ads/AdManager.ts`:136 | Slot yang dipakai billboard di peta aktif (hanya materinya yang diunduh). |
| `AdManager.getStatus()` | `src/ads/AdManager.ts`:142 | — |
| `AdManager.isDemo()` | `src/ads/AdManager.ts`:146 | — |
| `AdManager.isOffline()` | `src/ads/AdManager.ts`:151 | true = materi sedang ditayangkan dari cache tanpa koneksi ke sumber iklan. |
| `AdManager.info()` | `src/ads/AdManager.ts`:155 | — |
| `AdManager.pick()` | `src/ads/AdManager.ts`:291 | Materi yang harus tampil di billboard sekarang, atau null = placeholder. Murah; dipanggil BillboardRenderer beberapa kali per detik. |
| `browserDecoder()` | `src/ads/AdManager.ts`:309 | Dekoder browser: hanya gambar raster; SVG/HTML tidak pernah lolos (sudah ditolak dari tanda tangan file). |
| `localStorageOrNull()` | `src/ads/AdManager.ts`:326 | Bungkus StorageLike dari localStorage (null jika tidak bisa dipakai). |
| `adsConfigUrl()` | `src/ads/adRuntime.ts`:16 | — |
| `getAdManager()` | `src/ads/adRuntime.ts`:27 | AdManager sesi ini (dibuat & dimulai saat pertama diminta), atau null bila sistem iklan mati. |
| `validateClientConfig()` | `src/ads/AdValidator.ts`:73 | — |
| `isPrivateHost()` | `src/ads/AdValidator.ts`:103 | Alamat yang tidak boleh dihubungi (lokal / jaringan privat / metadata cloud). |
| `validateCreativeUrl()` | `src/ads/AdValidator.ts`:117 | Periksa URL gambar. `origin` = asal halaman game; `base` = alamat konfigurasi (path relatif diselesaikan terhadapnya dan hanya boleh berakhir di asal yang sama). Mengemba |
| `aspectMatches()` | `src/ads/AdValidator.ts`:136 | — |
| `validateCreative()` | `src/ads/AdValidator.ts`:140 | — |
| `validateConfigResponse()` | `src/ads/AdValidator.ts`:178 | Validasi respons konfigurasi. Materi yang tidak valid dibuang satu per satu (dilaporkan di `rejected`) supaya satu materi rusak tidak mematikan semua iklan; struktur resp |
| `isCreativeLive()` | `src/ads/AdValidator.ts`:206 | Materi boleh tampil sekarang (kampanye aktif & dalam periode). |
| `sniffMime()` | `src/ads/AdValidator.ts`:211 | MIME dari tanda tangan file (magic bytes), atau null bila bukan PNG/JPEG/WebP. |
| `validateCreativeBytes()` | `src/ads/AdValidator.ts`:220 | Validasi isi file hasil unduhan terhadap metadata materi & batas konfigurasi. |
| `validateDecodedSize()` | `src/ads/AdValidator.ts`:232 | Ukuran gambar setelah dibuka harus sama dengan metadata. |
| `MemoryBlobStore.get()` | `src/ads/AdCache.ts`:35 | — |
| `MemoryBlobStore.put()` | `src/ads/AdCache.ts`:38 | — |
| `MemoryBlobStore.delete()` | `src/ads/AdCache.ts`:41 | — |
| `CacheStorageBlobStore.get()` | `src/ads/AdCache.ts`:52 | — |
| `CacheStorageBlobStore.put()` | `src/ads/AdCache.ts`:56 | — |
| `CacheStorageBlobStore.delete()` | `src/ads/AdCache.ts`:60 | — |
| `defaultBlobStore()` | `src/ads/AdCache.ts`:65 | — |
| `AdCache.constructor()` | `src/ads/AdCache.ts`:78 | — |
| `AdCache.valid()` | `src/ads/AdCache.ts`:106 | Entri yang masih berlaku (belum kedaluwarsa & kampanye belum berakhir). |
| `AdCache.has()` | `src/ads/AdCache.ts`:110 | — |
| `AdCache.put()` | `src/ads/AdCache.ts`:115 | — |
| `AdCache.read()` | `src/ads/AdCache.ts`:128 | — |
| `AdCache.image()` | `src/ads/AdCache.ts`:140 | Gambar siap pakai (sudah dibuka & diperkecil) di memori. |
| `AdCache.setImage()` | `src/ads/AdCache.ts`:144 | — |
| `AdCache.touch()` | `src/ads/AdCache.ts`:148 | — |
| `AdCache.prune()` | `src/ads/AdCache.ts`:154 | Buang yang kedaluwarsa, lalu yang paling lama tidak dipakai sampai di bawah batas. |
| `AdCache.size()` | `src/ads/AdCache.ts`:174 | — |
| `rotationIntervalMs()` | `src/ads/AdRotation.ts`:26 | — |
| `rotationQueue()` | `src/ads/AdRotation.ts`:31 | Daftar giliran: prioritas tertinggi saja, tiap materi diulang sebanyak bobotnya (urutan stabil). |
| `initialRotation()` | `src/ads/AdRotation.ts`:43 | — |
| `stepRotation()` | `src/ads/AdRotation.ts`:51 | Satu langkah rotasi. Mengembalikan state baru (objek baru; input tidak diubah). `isReady(id)` = gambar materi sudah ada di cache & bisa langsung dipasang. |
| `AdNetworkError.constructor()` | `src/ads/AdNetworkAdapter.ts`:26 | — |
| `retryDelayMs()` | `src/ads/AdNetworkAdapter.ts`:36 | Jeda coba ulang konfigurasi setelah gagal ke-n (ms). null = berhenti sampai jaringan kembali. |
| `RequestBudget.constructor()` | `src/ads/AdNetworkAdapter.ts`:44 | — |
| `RequestBudget.take()` | `src/ads/AdNetworkAdapter.ts`:48 | — |
| `HttpAdSource.constructor()` | `src/ads/AdNetworkAdapter.ts`:110 | — |
| `HttpAdSource.fetchConfig()` | `src/ads/AdNetworkAdapter.ts`:138 | — |
| `HttpAdSource.fetchCreative()` | `src/ads/AdNetworkAdapter.ts`:148 | — |
| `AdAnalytics.constructor()` | `src/ads/AdAnalytics.ts`:46 | — |
| `AdAnalytics.rendered()` | `src/ads/AdAnalytics.ts`:67 | Materi baru dipasang di billboard. creativeId null = kembali ke placeholder (tidak dicatat). |
| `AdAnalytics.visibility()` | `src/ads/AdAnalytics.ts`:80 | Laporkan keterlihatan selama dt ms. `visible` = memenuhi ambang minRatio & tab browser aktif. Dicatat sekali per penayangan setelah terlihat terus-menerus VISIBLE_DWELL_M |
| `AdAnalytics.list()` | `src/ads/AdAnalytics.ts`:90 | — |
| `AdAnalytics.summary()` | `src/ads/AdAnalytics.ts`:95 | Ringkasan per jenis (untuk debug & dashboard nanti). |
| `AdAnalytics.requeue()` | `src/ads/AdAnalytics.ts`:102 | Kembalikan event yang gagal dikirim ke depan antrean (tetap dibatasi AD_DIAG_MAX). |
| `AdAnalytics.drain()` | `src/ads/AdAnalytics.ts`:112 | Ambil & hapus antrean (dipakai pengirim diagnostik). |
| `placeholderKey()` | `src/ads/AdFallback.ts`:16 | — |
| `placeholderFor()` | `src/ads/AdFallback.ts`:21 | Placeholder untuk sebuah billboard: tetap sama untuk id yang sama (tidak berkedip saat peta dimuat ulang). |
| `visibleRatio()` | `src/ads/AdVisibility.ts`:14 | Porsi luas `rect` yang berada di dalam `view` (0–1). |
| `meetsVisibility()` | `src/ads/AdVisibility.ts`:23 | Terlihat menurut ambang billboard (minRatio dari konfigurasi). |
| `downsampleArea()` | `src/ads/imageScale.ts`:10 | — |

### Event di file fitur

- addEventListener `online` — `src/ads/adRuntime.ts`:45

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
