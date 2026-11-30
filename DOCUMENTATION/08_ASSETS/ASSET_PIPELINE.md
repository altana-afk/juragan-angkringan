# 08 — Pipeline Aset Game

> Audit 2026-11-30 · versi 0.24.0. Katalog per file: [ASSET_CATALOG.md](ASSET_CATALOG.md) · Katalog visual (thumbnail): [catalog.html](catalog.html) (buka di browser). Panduan pengembang asli: `tools/pixel-art/README.md` dan `docs/redesign/ASSET-GUIDE.md` (otomatis).

## 1. Penjelasan sederhana

Gambar di game ini datang dari **tiga sumber**:

| Sumber | Analogi | Contoh |
|---|---|---|
| **A. Pixel art buatan tangan/skrip** → dirangkai jadi **atlas** | Stiker yang dicetak dalam satu lembar besar | penjual, pelanggan, kucing, gerobak, billboard, ubin jalan, rumah |
| **B. Gambar prosedural** — digambar oleh kode saat layar loading | Pelukis yang menggambar ulang setiap kali toko dibuka | efek cahaya, beberapa bangunan & properti yang belum digambar ulang, ikon bahan & menu |
| **C. Objek kustom dari editor peta** | Stiker tambahan yang dibuat di bengkel sendiri | PNG dari Studio Objek editor peta (saat audit: **0 objek**) |

Aturan pentingnya: **kunci nama (key) sprite yang sama** dipakai oleh ketiga sumber. Jika atlas (A) punya kunci `obj_tree_round`, maka gambar prosedural (B) dengan kunci itu **dilewati** — jadi menggambar ulang sebuah aset cukup dengan membuat versi atlasnya.

## 2. Jawaban pertanyaan pipeline

| Pertanyaan | Jawaban | Status |
|---|---|---|
| Dibuat manual? | Ya — PNG induk boleh disunting di Aseprite/LibreSprite/Pixelorama dengan palet `cozy-night.gpl` (79 warna). | VERIFIED (`tools/pixel-art/README.md`) |
| Dibuat skrip? | Ya — draf awal dari pola piksel Python (`tools/pixel-art/people.py`, `props.py`, `tiles.py`, `cats.py`, `billboards.py`, …) lewat `npm run assets:art`. Skrip **menolak menimpa** PNG yang sudah disunting tangan (kecuali `--force`). | VERIFIED |
| AI image generation? | **Hanya sebagai fitur opsional editor peta**: Studio Objek bisa memanggil OpenAI (`gpt-image-2`), Gemini (`gemini-3.1-flash-image`), atau tool HTTP milikmu bila kunci API diisi di `.env.local` (`tools/map-editor/generators.ts`). Asal-usul aset yang sudah ada di `src/assets/art/` (apakah pernah memakai AI) **tidak tercatat** di proyek. | VERIFIED (kemampuan) / UNKNOWN (riwayat aset) |
| Sprite sheet? | Ya — setiap PNG induk adalah grid frame (`frameWidth × frameHeight`, `columns`). | VERIFIED |
| Tileset? | Ubin lantai ada di grup `terrain`; lantai satu peta digabung jadi **satu tekstur besar** saat runtime (`ensureGroundTexture`, `src/world/WorldBuilder.ts` baris 109). | VERIFIED |
| Atlas? | Ya — `npm run assets:pack` (`tools/assets/pack.ts`) menggabungkan semua induk per grup → `src/assets/atlas/<grup>.png + .json` (lebar maks. 2048 px, padding 1 px). | VERIFIED |
| Slicing? | Ya — atlas dipotong per frame saat dimuat (`registerAtlases`); objek kustom dipotong per frame (`sliceFrames`, `src/world/customObjects.ts`). | VERIFIED |
| Resizing? | Tidak di pipeline atlas. Seni digambar **density 2** (2× lebih detail) lalu ditampilkan skala ½. Materi iklan billboard di-downsample saat runtime (`src/ads/imageScale.ts`). | VERIFIED |
| Pixel art? | Ya. Phaser `pixelArt: true`, `roundPixels: true`; zoom kamera hanya kelipatan 2. CSS ikon `image-rendering: pixelated`. | VERIFIED |
| Kompresi? | Tidak ada langkah kompresi khusus; PNG ditulis ulang oleh `tools/assets/png.ts` (zlib). | VERIFIED |
| Format animasi? | Di JSON induk: `animations` berisi daftar frame + fps; didaftarkan sebagai animasi Phaser oleh `registerAtlases()`. Frame api anglo, penjual, pelanggan dll. | VERIFIED |
| Audio? | Satu file: `src/assets/audio/jangkrik.mp3`. Musik & efek lain **dibuat kode** (Web Audio). | VERIFIED |
| Font? | Tidak ada file font. UI memakai font sistem (`--font: 'Trebuchet MS', 'Segoe UI', …`); teks piksel di kanvas memakai font bitmap buatan kode (`src/graphics/pixelFont.ts`, `tools/pixel-art/font.py`). | VERIFIED |
| Ikon bahan & menu? | **Tidak ada file gambar**. Dibuat dari `icon: {shape, color, accent}` di `ingredients.json` / `recipes.json` (21 bentuk di `ICON_SHAPES`, `src/data/catalog.ts` baris 12) oleh `src/graphics/art/itemIcons.ts`, ditampilkan lewat `src/ui/itemIcon.ts`. | VERIFIED |
| Ikon HUD? | Ikon 9×9 piksel buatan kode (`src/ui/icons.ts`). | VERIFIED |
| Ikon aplikasi PWA? | `public/icons/` (4 file) + `public/manifest.webmanifest`. Favicon = SVG sebaris di `index.html`. | VERIFIED |

## 3. Alur lengkap

```mermaid
flowchart TD
  subgraph Pembuatan [Pembuatan — di komputer pengembang]
    PY[tools/pixel-art/*.py<br/>npm run assets:art] -->|draf| M[src/assets/art/grup/nama.png + .json<br/>INDUK, 28 PNG]
    ASE[Aseprite dsb. + cozy-night.gpl] -->|sunting tangan| M
    M -->|npm run assets:pack<br/>tools/assets/pack.ts| AT[src/assets/atlas/grup.png + .json<br/>6 grup: buildings, characters, fx, props, terrain, vehicles]
    M --> GUIDE[docs/redesign/ASSET-GUIDE.md]
    ED[Editor peta — Studio Objek<br/>prosedural / OpenAI / Gemini / HTTP] -->|PNG + entri| CO[src/data/customObjects.json<br/>src/assets/custom-objects/*.png]
  end
  subgraph Runtime [Saat game dibuka]
    AT -->|LoadingScene.preload: queueAtlases| PL[Phaser loader]
    CO -->|queueCustomImages| PL
    PL -->|LoadingScene.create: registerAtlases| TX[TextureManager<br/>frame + animasi]
    JOBS[ART_JOBS — 22 pekerjaan<br/>src/graphics/art/catalog.ts] -->|LoadingScene.update ≤12 ms/frame<br/>registerArt, lewati kunci yang sudah ada| TX
    CO2[registerCustomArt] --> TX
    TX --> WB[WorldBuilder / CustomerLayer / LifeLayer / BillboardRenderer]
    JSON[ingredients.json, recipes.json icon] --> II[itemIcons.ts → itemIcon.ts &lt;img&gt;] --> UIx[Panel UI]
  end
```

### Rincian kode

| Langkah | File & fungsi |
|---|---|
| Mengantre atlas | `src/graphics/assets/AtlasLoader.ts` → `queueAtlases()` baris 35 (URL dari `import.meta.glob`) |
| Mendaftar frame & animasi | `registerAtlases()` baris 62: tambah frame ke tekstur grup, skala `1/density`, daftar animasi; jika gagal → catat di `problems` dan **pakai aset lama** (prosedural) |
| Metadata tambahan | `src/graphics/assets/atlas.ts`: jangkar (anchor), lampu, asap, area iklan (`adSurface`) |
| Gambar prosedural | `src/graphics/art/*.ts` (`catalog.ts` = daftar `ART_JOBS`; `structures.ts`, `props.ts`, `characters.ts`, `customers.ts`, `effects.ts`, `ground.ts`, `groundHd.ts`) menggambar ke `PixelCanvas` lalu `registerArt()` (`src/graphics/TextureFactory.ts`) |
| Objek kustom | `src/graphics/customArt.ts`: kunci `obj_<id>_default` dan `obj_<id>_default_<n>` |
| Penempatan di dunia | `src/world/objectTypes.ts` (definisi jenis objek: footprint, depthMode, varian) + `src/world/maps.ts` + `src/data/maps/*.json` |
| Pemeriksaan otomatis | `tests/assets.test.ts` (atlas basi, warna di luar palet, kunci placeholder billboard), `tests/art.test.ts`, `tests/pixelCanvas.test.ts` |

## 4. Aturan ukuran & penamaan — VERIFIED (`tools/pixel-art/README.md`)

- 1 ubin = **64×32 px seni** → tampil 32×16 px dunia.
- Manusia **32×56**, jangkar kaki (16, 55). Kucing **24×18**, jangkar (12, 16).
- Objek: jangkar = sudut alas; 1 unit alas = 2 px kanan + 1 px bawah.
- Hanya warna palet `cozy-night` (cek otomatis); tanpa anti-aliasing; transparansi setengah hanya untuk bayangan (`ink` alpha 80).
- PNG RGBA 8-bit; **jangan ubah ukuran kanvas** induk.
- Nama berkas induk: `src/assets/art/<grup>/<nama>.png` + `.json` dengan nama sama.
- Kunci sprite game: pola `obj_<jenis>_<varian>` (mis. `obj_house_x_cream`), karakter `player/idle_se`, efek `fx_coin`, `fx_bubble`.

## 5. Pemetaan aset → fitur (ringkas)

| Grup atlas | Dipakai oleh fitur | Kode utama |
|---|---|---|
| `terrain` | Lantai semua peta | `src/world/terrain.ts`, `WorldBuilder.ts` |
| `buildings` | Rumah, ruko, kampus/RSJ/Mabes, stasiun, pasar, wahana, stadion | `WorldBuilder.ts`, peta JSON |
| `props` | Gerobak & varian upgrade, bangku, lampu, pohon, **billboard** & placeholder iklan | `WorldBuilder.ts`, `src/ads/billboard/BillboardRenderer.ts`, `UpgradeSystem` (varian) |
| `characters` | Penjual, pelanggan, warga bernama, kucing, ODGJ/ormas | `CustomerLayer.ts`, `LifeLayer.ts`, `ChallengeLayer.ts`, `CharacterAnimator.ts` |
| `vehicles` | Kurir online, kendaraan penyelamat | `RiderLayer.ts`, `ChallengeLayer.ts` |
| `fx` | Koin, gelembung, cahaya, asap | `CustomerLayer.ts`, `LightingSystem.ts` |

Rincian per kunci (dan mana yang "kunci dibentuk dinamis — UNKNOWN per kunci") ada di [ASSET_CATALOG.md](ASSET_CATALOG.md).

## 6. Mengganti / menambah aset (ringkas)

Tutorial lengkap: [13_DEVELOPMENT_GUIDE.md](../13_DEVELOPMENT_GUIDE.md) bagian E. Intinya:

1. Sunting/buat PNG induk + JSON di `src/assets/art/<grup>/`.
2. `npm run assets:pack`.
3. `npm test` (menolak warna di luar palet & atlas basi).
4. `npm run dev` dan lihat hasilnya.

Mengganti **gambar makanan/bahan**: bukan file PNG — ubah `icon.shape/color/accent` di JSON, atau tambah bentuk baru di `ICON_SHAPES` + gambarnya di `src/graphics/art/itemIcons.ts`.
