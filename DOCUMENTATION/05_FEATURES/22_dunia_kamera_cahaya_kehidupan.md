# Dunia Isometrik, Peta, Kamera, Cahaya & Kehidupan (penjual, kucing)

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Dunia digambar dengan sudut pandang isometrik (seperti melihat dari atas serong). Peta tiap lokasi adalah file JSON berisi petak tanah dan daftar objek (rumah, pohon, gerobak, billboard…). Kamera bisa digeser dan di-zoom. Lampu-lampu menyala di malam hari. Penjual dan kucing peliharaan bergerak sendiri mencari jalan di sekitar gerobak.

## 2. Cara pemain menggunakannya

Seret/geser untuk menggeser kamera, scroll/cubit untuk zoom, tombol + / − / pusat di kanan bawah.

## 3. Cara kerja di dalam kode (penjelasan teknis)

- `parseMapData()` (MapData.ts) memvalidasi JSON peta (`id, name, width, height, legend, tiles, objects, anchors`). `getMap(id)` (maps.ts) mengambil peta.
- `buildWorld(scene, map, upgrades, opts)` (WorldBuilder.ts) memanggang lantai menjadi satu tekstur, membuat sprite objek dengan kunci `obj_<type>_<variant>` (`objectTextureKey`, objectTypes.ts:240), menghitung depth (`objectDepth`, depth.ts), lampu, kabel, dan `BillboardRenderer`; mengembalikan `WorldView`.
- Proyeksi: ubin (x,y) → dunia ((x−y)·16, (x+y)·8) (`IsoMath.ts`).
- `CameraController`: drag/pinch/roda/keyboard, zoom hanya kelipatan 2 (`zoomSteps [2,4,6,8]`) agar piksel rata; mendengarkan `camera:zoom-in/out/focus-home`, memancarkan `camera:zoom-changed`.
- `LifeLayer` + `NavGrid` (grid 0,25 ubin) + `VendorBrain` (penjual berpindah antar stasiun: gerobak, anglo, wajan, meja minuman) + `PetBrain` (kucing).

## 5. Data yang dipakai & dihasilkan

Peta `src/data/maps/*.json` (8 peta). Objek kustom `src/data/customObjects.json` (saat ini kosong).

## 6. Hubungan dengan sistem lain

Penjualan (anchors kursi/antrean), Upgrade (objek bersyarat), Billboard, Aset (atlas).

## 7. UI & aset terkait

Kanvas Phaser di `#game-root`; `CameraControls` (tombol DOM).

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Atlas gagal dimuat → aset prosedural lama dipakai (AtlasLoader). Peta tidak valid → error saat parse (ketahuan di test `npm test`).

## 9. Potensi bug & risiko perubahan

Depth sorting sensitif terhadap posisi objek; gunakan tab Cek di editor peta. `WorldBuilder` dipakai MainMenuScene dan AngkringanScene.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/world/WorldBuilder.ts` | 303 | — | AngkringanScene, LoadingScene, MainMenuScene |
| `src/world/MapData.ts` | 253 | — | BillboardManager, placement, ground, groundHd, AtlasLoader, AngkringanScene, SalesSimulation, NavGrid, stations, ChallengeLayer (+22) |
| `src/world/maps.ts` | 30 | — | locations, AngkringanScene, LoadingScene, MainMenuScene, assets.test, billboards.test, bot, life.test, mapEditor.test, riderRoad.test (+4) |
| `src/world/objectTypes.ts` | 242 | Definisi jenis objek dunia (properti, bangunan, karakter statis). Ukuran alas dalam unit (16 unit = 1 ubin). Tekstur bawaan digambar oleh src/graphics/art; obje | BillboardManager, BillboardRenderer, billboardTypes, placement, characters, props, structures, customArt, NavGrid, stations (+26) |
| `src/world/depth.ts` | 35 | — | BillboardRenderer, AngkringanScene, ChallengeLayer, CustomerLayer, LifeLayer, LightingSystem, RiderLayer, WorldBuilder, viewport, worldMath.test |
| `src/iso/IsoMath.ts` | 81 | Matematika proyeksi isometrik 2:1. Koordinat ubin (tile): x ke kanan-bawah layar, y ke kiri-bawah layar. Ubin (i, j) menempati area [i, i+1] × [j, j+1]. Titik p | BillboardRenderer, placement, IsoPainter, PixelCanvas, ground, AngkringanScene, SalesSimulation, NavGrid, PetBrain, VendorBrain (+19) |
| `src/world/CameraController.ts` | 321 | — | AngkringanScene, MainMenuScene |
| `src/world/cameraMath.ts` | 30 | — | CameraController, worldMath.test |
| `src/world/LightingSystem.ts` | 271 | — | AngkringanScene, MainMenuScene, WorldBuilder |
| `src/world/LifeLayer.ts` | 217 | — | SalesController |
| `src/systems/life/NavGrid.ts` | 431 | — | PetBrain, VendorBrain, stations, LifeLayer, viewport, life.test |
| `src/systems/life/VendorBrain.ts` | 273 | — | stations, LifeLayer, SalesController, life.test |
| `src/systems/life/PetBrain.ts` | 188 | — | LifeLayer, life.test |
| `src/world/customObjects.ts` | 144 | Objek kustom: gambar PNG buatan sendiri (editor peta → src/assets/custom-objects/<id>.png) beserta datanya di src/data/customObjects.json. PNG berisi semua fram | customArt, objectTypes, customStore, studio, customObjects.test |
| `src/ui/CameraControls.ts` | 46 | — | AngkringanScene |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `cableAlpha()` | `src/world/WorldBuilder.ts`:46 | Kekuatan garis kabel menurut jarak (px dunia) dari angkringan: samar di dekat lapak, tegas di kejauhan. |
| `groundTextureKey()` | `src/world/WorldBuilder.ts`:53 | — |
| `ensureGroundTexture()` | `src/world/WorldBuilder.ts`:58 | Pastikan tekstur lantai peta sudah dipanggang (dipanggil oleh LoadingScene). |
| `ensureWorldAnimations()` | `src/world/WorldBuilder.ts`:66 | Buat animasi global (dipanggil sekali setelah semua tekstur siap). |
| `buildWorld()` | `src/world/WorldBuilder.ts`:108 | — |
| `MapDataError.constructor()` | `src/world/MapData.ts`:71 | — |
| `parseMapData()` | `src/world/MapData.ts`:93 | Validasi & ubah JSON peta mentah menjadi MapData bertipe. Melempar error deskriptif agar kesalahan data cepat ketahuan. |
| `terrainAt()` | `src/world/MapData.ts`:224 | — |
| `maxElevation()` | `src/world/MapData.ts`:229 | — |
| `activeObjects()` | `src/world/MapData.ts`:236 | Objek peta yang tampil untuk upgrade yang dimiliki, dengan varian tampilan dari upgrade. |
| `activeAnchors()` | `src/world/MapData.ts`:250 | Jangkar pelanggan dengan kursi yang tersedia sesuai upgrade. |
| `getMap()` | `src/world/maps.ts`:17 | — |
| `listMapIds()` | `src/world/maps.ts`:27 | — |
| `customObjectTypeDef()` | `src/world/objectTypes.ts`:191 | — |
| `objectType()` | `src/world/objectTypes.ts`:211 | Definisi jenis objek (bawaan atau kustom). Id harus sudah dicek dengan isObjectTypeId. |
| `isObjectTypeId()` | `src/world/objectTypes.ts`:217 | — |
| `isCustomObjectTypeId()` | `src/world/objectTypes.ts`:221 | — |
| `listObjectTypeIds()` | `src/world/objectTypes.ts`:225 | — |
| `registerCustomObjectType()` | `src/world/objectTypes.ts`:230 | Daftarkan / perbarui objek kustom saat aplikasi berjalan (dipakai editor peta). |
| `unregisterCustomObjectType()` | `src/world/objectTypes.ts`:234 | — |
| `objectTextureKey()` | `src/world/objectTypes.ts`:239 | Kunci tekstur Phaser untuk sebuah objek & varian. |
| `objectDepth()` | `src/world/depth.ts`:18 | Depth untuk objek berdasarkan posisi alas (ubin) & mode depth-nya. |
| `entityDepth()` | `src/world/depth.ts`:32 | Depth untuk karakter / entitas bergerak berdasarkan posisi kaki (ubin). |
| `tileToWorld()` | `src/iso/IsoMath.ts`:31 | Koordinat ubin → koordinat dunia (piksel), pada ketinggian z. |
| `worldToTile()` | `src/iso/IsoMath.ts`:39 | Koordinat dunia → koordinat ubin (pecahan), dengan asumsi ketinggian 0. |
| `worldToTileIndex()` | `src/iso/IsoMath.ts`:46 | Koordinat dunia → indeks ubin bulat. |
| `tileCenterToWorld()` | `src/iso/IsoMath.ts`:52 | Titik tengah ubin (i, j) dalam koordinat dunia. |
| `unitsToTiles()` | `src/iso/IsoMath.ts`:57 | Konversi unit → ubin. |
| `depthKey()` | `src/iso/IsoMath.ts`:65 | Kunci urutan gambar (depth) untuk objek yang titik tengah alasnya di (tileX, tileY). Objek dengan x + y lebih besar berada lebih dekat ke kamera sehingga digambar belakan |
| `mapWorldBounds()` | `src/iso/IsoMath.ts`:70 | Kotak pembatas dunia (piksel) untuk peta berukuran cols × rows. |
| `isInsideMap()` | `src/iso/IsoMath.ts`:78 | — |
| `CameraController.constructor()` | `src/world/CameraController.ts`:36 | — |
| `CameraController.update()` | `src/world/CameraController.ts`:113 | Dipanggil tiap frame oleh scene. |
| `CameraController.isDragging()` | `src/world/CameraController.ts`:191 | True jika pointer sedang/baru saja menggeser kamera (agar ketukan tidak dianggap klik). |
| `CameraController.zoomStep()` | `src/world/CameraController.ts`:233 | Naik/turun satu tingkat zoom (tombol +/−, keyboard). |
| `CameraController.screenToWorld()` | `src/world/CameraController.ts`:266 | Konversi titik layar → dunia untuk zoom tertentu (kamera Phaser zoom di sekitar titik tengahnya). |
| `CameraController.focusHome()` | `src/world/CameraController.ts`:277 | — |
| `CameraController.destroy()` | `src/world/CameraController.ts`:303 | — |
| `computeDefaultZoom()` | `src/world/cameraMath.ts`:7 | Zoom default berdasarkan ukuran layar: ponsel menampilkan area lebih sempit agar tidak terlalu kecil. |
| `snapZoom()` | `src/world/cameraMath.ts`:18 | Tingkat zoom terdekat (skala logaritmik) dari daftar langkah. |
| `nextZoomStep()` | `src/world/cameraMath.ts`:26 | Tingkat zoom berikutnya dari daftar zoomSteps (untuk tombol +/− dan keyboard). |
| `LightingSystem.constructor()` | `src/world/LightingSystem.ts`:68 | — |
| `LightingSystem.setTimeOfDay()` | `src/world/LightingSystem.ts`:155 | Atur suasana berdasarkan jam permainan (menit sejak 00.00). |
| `LightingSystem.setWeatherDim()` | `src/world/LightingSystem.ts`:182 | Redupkan suasana karena cuaca (1 = cerah, 0,7 = hujan). |
| `LightingSystem.getAmbient()` | `src/world/LightingSystem.ts`:188 | — |
| `LightingSystem.update()` | `src/world/LightingSystem.ts`:192 | — |
| `LightingSystem.destroy()` | `src/world/LightingSystem.ts`:257 | — |
| `LifeLayer.constructor()` | `src/world/LifeLayer.ts`:39 | — |
| `LifeLayer.refresh()` | `src/world/LifeLayer.ts`:58 | Upgrade baru (objek baru menghalangi / meja minuman muncul): bangun ulang navigasi, posisi tetap. |
| `LifeLayer.onOrder()` | `src/world/LifeLayer.ts`:79 | — |
| `LifeLayer.onCook()` | `src/world/LifeLayer.ts`:83 | — |
| `LifeLayer.talk()` | `src/world/LifeLayer.ts`:88 | Pemain membuka obrolan dengan pelanggan di `at`: penjual menghadap & berbicara. |
| `LifeLayer.endTalk()` | `src/world/LifeLayer.ts`:92 | — |
| `LifeLayer.onArrival()` | `src/world/LifeLayer.ts`:96 | — |
| `LifeLayer.petAlert()` | `src/world/LifeLayer.ts`:101 | Kucing liar datang ke `at`: Si Belang berlari menghadang. Mengembalikan false jika tidak punya kucing. |
| `LifeLayer.syncPet()` | `src/world/LifeLayer.ts`:107 | — |
| `LifeLayer.update()` | `src/world/LifeLayer.ts`:120 | `deltaMs` = waktu terlihat (0 saat jeda). |
| `LifeLayer.setDebug()` | `src/world/LifeLayer.ts`:156 | Gambar zona (debug): hijau = area penjual, biru = area kucing. |
| `LifeLayer.destroy()` | `src/world/LifeLayer.ts`:181 | — |
| `NavGrid.constructor()` | `src/systems/life/NavGrid.ts`:36 | — |
| `NavGrid.cellAt()` | `src/systems/life/NavGrid.ts`:53 | — |
| `NavGrid.center()` | `src/systems/life/NavGrid.ts`:60 | — |
| `NavGrid.inZone()` | `src/systems/life/NavGrid.ts`:64 | — |
| `NavGrid.zoneSize()` | `src/systems/life/NavGrid.ts`:69 | Jumlah sel di zona (0 = zona tidak tersedia di peta ini). |
| `NavGrid.zoneCells()` | `src/systems/life/NavGrid.ts`:73 | — |
| `NavGrid.nearest()` | `src/systems/life/NavGrid.ts`:78 | Titik zona terdekat dari `p` (dibulatkan ke tengah sel), atau null jika zona kosong. |
| `NavGrid.randomPoint()` | `src/systems/life/NavGrid.ts`:93 | Titik acak di zona, opsional dalam radius dari `near`. |
| `NavGrid.findPath()` | `src/systems/life/NavGrid.ts`:108 | Jalur A* 8 arah di dalam zona (tanpa memotong sudut terhalang), lalu dirapikan dengan garis pandang. Mengembalikan titik-titik setelah `from` sampai `to` (berakhir tepat  |
| `NavGrid.clearLine()` | `src/systems/life/NavGrid.ts`:180 | — |
| `MinHeap.push()` | `src/systems/life/NavGrid.ts`:206 | — |
| `MinHeap.pop()` | `src/systems/life/NavGrid.ts`:217 | — |
| `stallPoints()` | `src/systems/life/NavGrid.ts`:253 | Titik tengah gerobak & titik awal penjual pada peta (fallback ke fokus kamera). |
| `occludedFraction()` | `src/systems/life/NavGrid.ts`:280 | — |
| `buildNavGrid()` | `src/systems/life/NavGrid.ts`:299 | Bangun grid navigasi untuk peta + upgrade yang dimiliki (objek upgrade ikut menghalangi). |
| `VendorBrain.constructor()` | `src/systems/life/VendorBrain.ts`:83 | — |
| `VendorBrain.notifyOrder()` | `src/systems/life/VendorBrain.ts`:97 | Pelanggan baru saja memesan di `at` (posisi kursi). |
| `VendorBrain.notifyCook()` | `src/systems/life/VendorBrain.ts`:106 | Pemain memasak: satu tugas per gaya (goreng/bakar/tuang), berurutan. |
| `VendorBrain.notifyTalk()` | `src/systems/life/VendorBrain.ts`:118 | Mengobrol dengan seseorang di `at` selama `seconds` (dipakai NPC sosial di Milestone 5). |
| `VendorBrain.endTalk()` | `src/systems/life/VendorBrain.ts`:123 | — |
| `VendorBrain.update()` | `src/systems/life/VendorBrain.ts`:136 | — |
| `cookStyle()` | `src/systems/life/VendorBrain.ts`:268 | Gaya memasak menurut kategori resep. |
| `petWeights()` | `src/systems/life/PetBrain.ts`:36 | — |
| `PetBrain.constructor()` | `src/systems/life/PetBrain.ts`:56 | — |
| `PetBrain.alert()` | `src/systems/life/PetBrain.ts`:72 | Kucing liar mendekat ke `at`: lari ke sana lalu mendesis. |
| `PetBrain.noticeArrival()` | `src/systems/life/PetBrain.ts`:82 | Pelanggan baru datang: kalau sedang diam, menoleh ke arahnya. |
| `PetBrain.update()` | `src/systems/life/PetBrain.ts`:87 | — |
| `parseCustomObjects()` | `src/world/customObjects.ts`:61 | Validasi isi customObjects.json. Melempar Error berbahasa Indonesia bila ada yang salah. |
| `lightOffsetUnits()` | `src/world/customObjects.ts`:113 | Posisi lampu (piksel frame) → titik relatif alas dalam unit (16 = 1 ubin) pada ketinggian 0, sehingga tileToWorld(obj.x + x/16, obj.y + y/16) tepat jatuh di piksel bohlam |
| `hexToColor()` | `src/world/customObjects.ts`:122 | — |
| `sliceFrames()` | `src/world/customObjects.ts`:127 | Potong lembar PNG (RGBA) menjadi data per frame. |
| `CameraControls.constructor()` | `src/ui/CameraControls.ts`:14 | — |
| `CameraControls.destroy()` | `src/ui/CameraControls.ts`:41 | — |

### Event di file fitur

- on `Phaser.Scale.Events.RESIZE` — `src/world/CameraController.ts`:50
- once `Phaser.Scenes.Events.SHUTDOWN` — `src/world/CameraController.ts`:52
- on `Phaser.Input.Events.POINTER_DOWN` — `src/world/CameraController.ts`:62
- on `Phaser.Input.Events.POINTER_MOVE` — `src/world/CameraController.ts`:63
- on `Phaser.Input.Events.POINTER_UP` — `src/world/CameraController.ts`:64
- on `Phaser.Input.Events.POINTER_UP_OUTSIDE` — `src/world/CameraController.ts`:65
- on `Phaser.Input.Events.POINTER_WHEEL` — `src/world/CameraController.ts`:66
- addEventListener `keydown` — `src/world/CameraController.ts`:72
- addEventListener `pointerdown` — `src/world/CameraController.ts`:74
- on `camera:zoom-in` — `src/world/CameraController.ts`:79
- on `camera:zoom-out` — `src/world/CameraController.ts`:80
- on `camera:focus-home` — `src/world/CameraController.ts`:81
- emit `camera:zoom-changed` — `src/world/CameraController.ts`:300
- off `Phaser.Scale.Events.RESIZE` — `src/world/CameraController.ts`:305
- off `Phaser.Input.Events.POINTER_DOWN` — `src/world/CameraController.ts`:307
- off `Phaser.Input.Events.POINTER_MOVE` — `src/world/CameraController.ts`:308
- off `Phaser.Input.Events.POINTER_UP` — `src/world/CameraController.ts`:309
- off `Phaser.Input.Events.POINTER_UP_OUTSIDE` — `src/world/CameraController.ts`:310
- off `Phaser.Input.Events.POINTER_WHEEL` — `src/world/CameraController.ts`:311
- removeEventListener `keydown` — `src/world/CameraController.ts`:312
- removeEventListener `pointerdown` — `src/world/CameraController.ts`:313
- on `Phaser.Scale.Events.RESIZE` — `src/world/LightingSystem.ts`:107
- off `Phaser.Scale.Events.RESIZE` — `src/world/LightingSystem.ts`:258
- emit `camera:zoom-in` — `src/ui/CameraControls.ts`:19
- emit `camera:zoom-out` — `src/ui/CameraControls.ts`:25
- emit `camera:focus-home` — `src/ui/CameraControls.ts`:31
- on `camera:zoom-changed` — `src/ui/CameraControls.ts`:35

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
