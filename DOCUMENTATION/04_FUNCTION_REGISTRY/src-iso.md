# Function & Class Registry — src/iso — matematika isometrik

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/iso/IsoMath.ts`

### `tileToWorld()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/iso/IsoMath.ts` baris 31–36
- **Tujuan:** Koordinat ubin → koordinat dunia (piksel), pada ketinggian z. _(dari komentar kode)_
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `tileX` | `number` | — |
| `tileY` | `number` | — |
| `z` | _(disimpulkan)_ | `0` |

- **Memanggil:** —
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.place`, `src/iso/IsoMath.ts:tileCenterToWorld`, `src/scenes/AngkringanScene.ts:AngkringanScene.sparkleAtCart`, `src/systems/life/NavGrid.ts:occludedFraction`, `src/world/ChallengeLayer.ts:ChallengeLayer.update`, `src/world/ChallengeLayer.ts:ChallengeLayer.worldPos`, `src/world/CustomerLayer.ts:CustomerLayer.worldPos`, `src/world/LifeLayer.ts:LifeLayer.drawDebug`, `src/world/LifeLayer.ts:LifeLayer.worldPos`, `src/world/LifeLayer.ts:occludersOf`, `src/world/RiderLayer.ts:RiderLayer.place`, `src/world/WorldBuilder.ts:buildWorld`, `tools/map-editor/src/viewport.ts:Viewport.centerOn`, `tools/map-editor/src/viewport.ts:Viewport.diamond`, `tools/map-editor/src/viewport.ts:Viewport.drawAnchors`, `tools/map-editor/src/viewport.ts:Viewport.drawFootprint`, `tools/map-editor/src/viewport.ts:Viewport.drawObject`, `tools/map-editor/src/viewport.ts:Viewport.drawPendingTile`, `tools/map-editor/src/viewport.ts:Viewport.drawZones`, `tools/map-editor/src/viewport.ts:Viewport.hitObject`, `tools/map-editor/src/viewport.ts:Viewport.hitPoint`, `tools/map-editor/src/viewport.ts:Viewport.inRect`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `worldToTile()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/iso/IsoMath.ts` baris 39–43
- **Tujuan:** Koordinat dunia → koordinat ubin (pecahan), dengan asumsi ketinggian 0. _(dari komentar kode)_
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `worldX` | `number` | — |
| `worldY` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/iso/IsoMath.ts:worldToTileIndex`, `src/world/WorldBuilder.ts:buildWorld`, `tools/map-editor/src/viewport.ts:Viewport.pickTile`, `tools/map-editor/src/viewport.ts:Viewport.screenToTile`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `worldToTileIndex()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/iso/IsoMath.ts` baris 46–49
- **Tujuan:** Koordinat dunia → indeks ubin bulat. _(dari komentar kode)_
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `worldX` | `number` | — |
| `worldY` | `number` | — |

- **Memanggil:** `floor`, `worldToTile`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `tileCenterToWorld()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/iso/IsoMath.ts` baris 52–54
- **Tujuan:** Titik tengah ubin (i, j) dalam koordinat dunia. _(dari komentar kode)_
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `tileX` | `number` | — |
| `tileY` | `number` | — |

- **Memanggil:** `tileToWorld`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `unitsToTiles()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/iso/IsoMath.ts` baris 57–59
- **Tujuan:** Konversi unit → ubin. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `units` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `depthKey()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/iso/IsoMath.ts` baris 65–67
- **Tujuan:** Kunci urutan gambar (depth) untuk objek yang titik tengah alasnya di (tileX, tileY). Objek dengan x + y lebih besar berada lebih dekat ke kamera sehingga digambar belakangan. _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `tileX` | `number` | — |
| `tileY` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/depth.ts:entityDepth`, `src/world/depth.ts:objectDepth`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `mapWorldBounds()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/iso/IsoMath.ts` baris 70–76
- **Tujuan:** Kotak pembatas dunia (piksel) untuk peta berukuran cols × rows. _(dari komentar kode)_
- **Mengembalikan:** `Rect`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `cols` | `number` | — |
| `rows` | `number` | — |
| `extraTop` | _(disimpulkan)_ | `0` |
| `extraBottom` | _(disimpulkan)_ | `0` |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/WorldBuilder.ts:buildWorld`, `tools/map-editor/src/viewport.ts:Viewport.fit`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `isInsideMap()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/iso/IsoMath.ts` baris 78–80
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `tileX` | `number` | — |
| `tileY` | `number` | — |
| `cols` | `number` | — |
| `rows` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/WorldBuilder.ts:buildWorld`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

