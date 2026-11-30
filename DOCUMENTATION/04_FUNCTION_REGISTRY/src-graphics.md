# Function & Class Registry — src/graphics — grafis & pixel art

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/graphics/IsoPainter.ts`

- **Class `IsoPainter`** (baris 39–203) — Pelukis isometrik di atas PixelCanvas. Koordinat dalam unit (16 unit = 1 ubin pada sumbu x/y, z = piksel ke atas). Titik (0,0,0) dipetakan ke piksel (originX, originY).

### `boxColors()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 30–32
- **Tujuan:** Warna sisi kotak dari satu warna dasar (cahaya datang dari kiri-atas). _(dari komentar kode)_
- **Mengembalikan:** `BoxColors`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `base` | `Color` | — |

- **Memanggil:** `shade`
- **Dipanggil oleh:** `src/graphics/IsoPainter.ts:IsoPainter.box`, `src/graphics/art/props.ts:drawMotorbike`, `src/graphics/art/props.ts:paintRescueVehicles`, `src/graphics/art/props.ts:paintRiders`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `IsoPainter.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 40–44
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `canvas` | `PixelCanvas` | — |
| `originX` | `number` | — |
| `originY` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `IsoPainter.project()`

- **Jenis:** method
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 46–48
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Point`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |
| `z` | _(disimpulkan)_ | `0` |

- **Memanggil:** —
- **Dipanggil oleh:** `src/graphics/IsoPainter.ts:IsoPainter.line3 (≈)`, `src/graphics/IsoPainter.ts:IsoPainter.pixel3 (≈)`, `src/graphics/IsoPainter.ts:IsoPainter.poly (≈)`, `src/graphics/IsoPainter.ts:IsoPainter.textX (≈)`, `src/graphics/IsoPainter.ts:IsoPainter.textY (≈)`, `src/graphics/art/helpers.ts:kettle (≈)`, `src/graphics/art/props.ts:paintCanopy (≈)`, `src/graphics/art/props.ts:paintCart (≈)`, `src/graphics/art/props.ts:paintPlantPot (≈)`, `src/graphics/art/props.ts:paintSignBoard (≈)`, `src/graphics/art/props.ts:paintStoveFireFrames (≈)`, `src/graphics/art/structures.ts:paintStringLights (≈)`, `src/graphics/art/structures.ts:paintTrees (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `IsoPainter.poly()`

- **Jenis:** method
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 50–52
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `points` | `readonly Vec3[]` | — |
| `paint` | `Paint` | — |
| `alpha` | _(disimpulkan)_ | `255` |

- **Memanggil:** `fillPolygon`, `map`, `project`
- **Dipanggil oleh:** `src/graphics/IsoPainter.ts:IsoPainter.box (≈)`, `src/graphics/IsoPainter.ts:IsoPainter.discTop (≈)`, `src/graphics/IsoPainter.ts:IsoPainter.discX (≈)`, `src/graphics/IsoPainter.ts:IsoPainter.discY (≈)`, `src/graphics/IsoPainter.ts:IsoPainter.faceX (≈)`, `src/graphics/IsoPainter.ts:IsoPainter.faceY (≈)`, `src/graphics/IsoPainter.ts:IsoPainter.top (≈)`, `src/graphics/art/props.ts:paintCanopy (≈)`, `src/graphics/art/props.ts:paintUmbrellaTable (≈)`, `src/graphics/art/structures.ts:drawPitchedRoof (≈)`, `src/graphics/art/structures.ts:paintCarousel (≈)`, `src/graphics/art/structures.ts:paintMarketStalls (≈)`, `src/graphics/art/structures.ts:paintStation (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `IsoPainter.box()`

- **Jenis:** method
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 55–81
- **Tujuan:** Kotak isometrik dengan tiga sisi terlihat. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |
| `z` | `number` | — |
| `w` | `number` | — |
| `d` | `number` | — |
| `h` | `number` | — |
| `colors` | `Color | BoxColors` | — |
| `opts` | `BoxOptions` | `{}` |

- **Memanggil:** `boxColors`, `noisy`, `paint`, `poly`, `top`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `IsoPainter.top()`

- **Jenis:** method
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 84–95
- **Tujuan:** Persegi datar (horizontal) pada ketinggian z. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |
| `z` | `number` | — |
| `w` | `number` | — |
| `d` | `number` | — |
| `paint` | `Paint` | — |
| `alpha` | _(disimpulkan)_ | `255` |

- **Memanggil:** `poly`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `IsoPainter.faceX()`

- **Jenis:** method
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 98–109
- **Tujuan:** Persegi pada bidang x = konstan (sisi kanan objek), rentang y..y+d, z..z+h. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `xPlane` | `number` | — |
| `y` | `number` | — |
| `z` | `number` | — |
| `d` | `number` | — |
| `h` | `number` | — |
| `paint` | `Paint` | — |
| `alpha` | _(disimpulkan)_ | `255` |

- **Memanggil:** `poly`
- **Dipanggil oleh:** `src/graphics/art/helpers.ts:glassBox (≈)`, `src/graphics/art/props.ts:paintCart (≈)`, `src/graphics/art/props.ts:paintTrashBin (≈)`, `src/graphics/art/structures.ts:frontRect (≈)`, `src/graphics/art/structures.ts:paintCampus (≈)`, `src/graphics/art/structures.ts:paintHouse (≈)`, `src/graphics/art/structures.ts:paintPowerPole (≈)`, `src/graphics/art/structures.ts:paintShops (≈)`, `src/graphics/art/structures.ts:paintStation (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `IsoPainter.faceY()`

- **Jenis:** method
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 112–123
- **Tujuan:** Persegi pada bidang y = konstan (sisi kiri objek), rentang x..x+w, z..z+h. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `yPlane` | `number` | — |
| `x` | `number` | — |
| `z` | `number` | — |
| `w` | `number` | — |
| `h` | `number` | — |
| `paint` | `Paint` | — |
| `alpha` | _(disimpulkan)_ | `255` |

- **Memanggil:** `poly`
- **Dipanggil oleh:** `src/graphics/art/helpers.ts:glassBox (≈)`, `src/graphics/art/props.ts:paintCanopy (≈)`, `src/graphics/art/props.ts:paintCart (≈)`, `src/graphics/art/props.ts:paintStove (≈)`, `src/graphics/art/props.ts:paintStoveFireFrames (≈)`, `src/graphics/art/props.ts:paintTrashBin (≈)`, `src/graphics/art/structures.ts:frontRect (≈)`, `src/graphics/art/structures.ts:paintCampus (≈)`, `src/graphics/art/structures.ts:paintHouse (≈)`, `src/graphics/art/structures.ts:paintPosRonda (≈)`, `src/graphics/art/structures.ts:paintPowerPole (≈)`, `src/graphics/art/structures.ts:paintShops (≈)`, `src/graphics/art/structures.ts:paintStation (≈)`, `src/graphics/art/structures.ts:paintStreetLamp (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `IsoPainter.line3()`

- **Jenis:** method
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 125–129
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `a` | `Vec3` | — |
| `b` | `Vec3` | — |
| `color` | `Color` | — |
| `alpha` | _(disimpulkan)_ | `255` |

- **Memanggil:** `line`, `project`
- **Dipanggil oleh:** `src/graphics/art/helpers.ts:glassBox (≈)`, `src/graphics/art/props.ts:drawMotorbike (≈)`, `src/graphics/art/props.ts:paintBenches (≈)`, `src/graphics/art/props.ts:paintCanopy (≈)`, `src/graphics/art/props.ts:paintCart (≈)`, `src/graphics/art/structures.ts:drawPitchedRoof (≈)`, `src/graphics/art/structures.ts:paintFerrisWheel (≈)`, `src/graphics/art/structures.ts:paintMarketStalls (≈)`, `src/graphics/art/structures.ts:paintPosRonda (≈)`, `src/graphics/art/structures.ts:paintRail (≈)`, `src/graphics/art/structures.ts:paintStringLights (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `IsoPainter.pixel3()`

- **Jenis:** method
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 131–134
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |
| `z` | `number` | — |
| `color` | `Color` | — |
| `alpha` | _(disimpulkan)_ | `255` |

- **Memanggil:** `floor`, `project`, `setPixel`
- **Dipanggil oleh:** `src/graphics/art/props.ts:paintCart (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `IsoPainter.discY()`

- **Jenis:** method
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 140–147
- **Tujuan:** Lingkaran tegak pada bidang y = konstan (mis. roda), pusat (cx, yPlane, cz). Dibentuk sebagai poligon sehingga ikut terproyeksi isometrik. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `cx` | `number` | — |
| `yPlane` | `number` | — |
| `cz` | `number` | — |
| `radius` | `number` | — |
| `paint` | `Paint` | — |
| `segments` | _(disimpulkan)_ | `20` |

- **Memanggil:** `cos`, `poly`, `push`, `sin`
- **Dipanggil oleh:** `src/graphics/art/props.ts:drawMotorbike (≈)`, `src/graphics/art/props.ts:paintCart (≈)`, `src/graphics/art/props.ts:paintRescueVehicles (≈)`, `src/graphics/art/structures.ts:paintFerrisWheel (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `IsoPainter.discX()`

- **Jenis:** method
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 150–157
- **Tujuan:** Lingkaran tegak pada bidang x = konstan. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `xPlane` | `number` | — |
| `cy` | `number` | — |
| `cz` | `number` | — |
| `radius` | `number` | — |
| `paint` | `Paint` | — |
| `segments` | _(disimpulkan)_ | `20` |

- **Memanggil:** `cos`, `poly`, `push`, `sin`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `IsoPainter.discTop()`

- **Jenis:** method
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 160–167
- **Tujuan:** Lingkaran datar (horizontal) pada ketinggian z. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `cx` | `number` | — |
| `cy` | `number` | — |
| `z` | `number` | — |
| `radius` | `number` | — |
| `paint` | `Paint` | — |
| `segments` | _(disimpulkan)_ | `20` |

- **Memanggil:** `cos`, `poly`, `push`, `sin`
- **Dipanggil oleh:** `src/graphics/art/props.ts:paintUmbrellaTable (≈)`, `src/graphics/art/structures.ts:paintCarousel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `IsoPainter.textY()`

- **Jenis:** method
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 173–178
- **Tujuan:** Tulis teks pada bidang y = konstan, terbaca kiri→kanan (miring turun ke kanan). x = awal teks, zTop = tepi atas huruf. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `yPlane` | `number` | — |
| `x` | `number` | — |
| `zTop` | `number` | — |
| `text` | `string` | — |
| `color` | `Color` | — |

- **Memanggil:** `floor`, `forEachTextPixel`, `project`, `setPixel`
- **Dipanggil oleh:** `src/graphics/IsoPainter.ts:IsoPainter.textYCentered (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `IsoPainter.textX()`

- **Jenis:** method
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 181–186
- **Tujuan:** Tulis teks pada bidang x = konstan, terbaca kiri→kanan (miring naik ke kanan). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `xPlane` | `number` | — |
| `yStart` | `number` | — |
| `zTop` | `number` | — |
| `text` | `string` | — |
| `color` | `Color` | — |

- **Memanggil:** `floor`, `forEachTextPixel`, `project`, `setPixel`
- **Dipanggil oleh:** `src/graphics/IsoPainter.ts:IsoPainter.textXCentered (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `IsoPainter.textYCentered()`

- **Jenis:** method
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 189–191
- **Tujuan:** Tulis teks di tengah rentang [from, from+length] pada bidang y. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `yPlane` | `number` | — |
| `from` | `number` | — |
| `length` | `number` | — |
| `zTop` | `number` | — |
| `text` | `string` | — |
| `color` | `Color` | — |

- **Memanggil:** `floor`, `measureText`, `textY`
- **Dipanggil oleh:** `src/graphics/art/props.ts:paintCanopy (≈)`, `src/graphics/art/props.ts:paintCart (≈)`, `src/graphics/art/structures.ts:paintPosRonda (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `IsoPainter.textXCentered()`

- **Jenis:** method
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 194–196
- **Tujuan:** Tulis teks di tengah rentang y [from, from+length] pada bidang x (dibaca dari y besar ke kecil). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `xPlane` | `number` | — |
| `from` | `number` | — |
| `length` | `number` | — |
| `zTop` | `number` | — |
| `text` | `string` | — |
| `color` | `Color` | — |

- **Memanggil:** `floor`, `measureText`, `textX`
- **Dipanggil oleh:** `src/graphics/art/structures.ts:paintCampus (≈)`, `src/graphics/art/structures.ts:paintShops (≈)`, `src/graphics/art/structures.ts:paintStation (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `IsoPainter.noisy()`

- **Jenis:** method
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 199–202
- **Tujuan:** Bungkus warna dengan noise deterministik per piksel. _(dari komentar kode)_
- **Mengembalikan:** `Paint`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `color` | `Color` | — |
| `amount` | _(disimpulkan)_ | `0` |
| `seed` | _(disimpulkan)_ | `0` |

- **Memanggil:** `hashNoise`, `jitter`
- **Dipanggil oleh:** `src/graphics/IsoPainter.ts:IsoPainter.box (≈)`, `src/graphics/art/props.ts:paintCanopy (≈)`, `src/graphics/art/props.ts:paintMat (≈)`, `src/graphics/art/structures.ts:drawPitchedRoof (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `paintIsoSprite()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/IsoPainter.ts` baris 234–248
- **Tujuan:** Buat sprite isometrik: siapkan kanvas & painter dengan titik (0,0,0) di jangkar, jalankan fungsi gambar, beri garis tepi, lalu potong area kosong. _(dari komentar kode)_
- **Mengembalikan:** `SpriteArt`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `options` | `IsoSpriteOptions` | — |
| `draw` | `(painter: IsoPainter) => void` | — |

- **Memanggil:** `ceil`, `draw`, `outline`, `round`, `trim`
- **Dipanggil oleh:** `src/graphics/art/props.ts:paintBenches`, `src/graphics/art/props.ts:paintCanopy`, `src/graphics/art/props.ts:paintCart`, `src/graphics/art/props.ts:paintLowTable`, `src/graphics/art/props.ts:paintMat`, `src/graphics/art/props.ts:paintMotorbikes`, `src/graphics/art/props.ts:paintPlantPot`, `src/graphics/art/props.ts:paintPlasticChairs`, `src/graphics/art/props.ts:paintRescueVehicles`, `src/graphics/art/props.ts:paintRiders`, `src/graphics/art/props.ts:paintSignBoard`, `src/graphics/art/props.ts:paintStove`, `src/graphics/art/props.ts:paintStoveFireFrames`, `src/graphics/art/props.ts:paintTrashBin`, `src/graphics/art/props.ts:paintUmbrellaTable`, `src/graphics/art/structures.ts:paintCampus`, `src/graphics/art/structures.ts:paintCarousel`, `src/graphics/art/structures.ts:paintFerrisWheel`, `src/graphics/art/structures.ts:paintHouse`, `src/graphics/art/structures.ts:paintMarketStalls`, `src/graphics/art/structures.ts:paintPosRonda`, `src/graphics/art/structures.ts:paintPowerPole`, `src/graphics/art/structures.ts:paintRail`, `src/graphics/art/structures.ts:paintShops`, `src/graphics/art/structures.ts:paintStation` … (+3)
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

## `src/graphics/PixelCanvas.ts`

- **Class `PixelCanvas`** (baris 13–256) — Kanvas piksel mandiri (tanpa DOM) untuk menggambar pixel art secara prosedural. Semua bentuk dirasterisasi tanpa anti-aliasing sehingga hasilnya tajam, dan bisa diuji di Node tanpa browser.

### `PixelCanvas.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 16–24
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `width` | `number` | — |
| `height` | `number` | — |

- **Memanggil:** `isInteger`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PixelCanvas.inBounds()`

- **Jenis:** method
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 26–28
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/graphics/PixelCanvas.ts:PixelCanvas.clearPixel (≈)`, `src/graphics/PixelCanvas.ts:PixelCanvas.getAlpha (≈)`, `src/graphics/PixelCanvas.ts:PixelCanvas.getColor (≈)`, `src/graphics/PixelCanvas.ts:PixelCanvas.setPixel (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `PixelCanvas.getAlpha()`

- **Jenis:** method
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 30–33
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |

- **Memanggil:** `inBounds`
- **Dipanggil oleh:** `src/graphics/PixelCanvas.ts:PixelCanvas.blit (≈)`, `src/graphics/PixelCanvas.ts:PixelCanvas.bounds (≈)`, `src/graphics/PixelCanvas.ts:PixelCanvas.outline (≈)`, `tools/map-editor/src/viewport.ts:Viewport.hitObject (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `PixelCanvas.getColor()`

- **Jenis:** method
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 35–39
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Color`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |

- **Memanggil:** `inBounds`
- **Dipanggil oleh:** `src/graphics/PixelCanvas.ts:PixelCanvas.blit (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PixelCanvas.setPixel()`

- **Jenis:** method
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 42–64
- **Tujuan:** Gambar satu piksel dengan alpha blending (source-over). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |
| `color` | `Color` | — |
| `alpha` | _(disimpulkan)_ | `255` |

- **Memanggil:** `channels`, `floor`, `inBounds`
- **Dipanggil oleh:** `src/graphics/IsoPainter.ts:IsoPainter.pixel3 (≈)`, `src/graphics/IsoPainter.ts:IsoPainter.textX (≈)`, `src/graphics/IsoPainter.ts:IsoPainter.textY (≈)`, `src/graphics/PixelCanvas.ts:PixelCanvas.blit (≈)`, `src/graphics/PixelCanvas.ts:PixelCanvas.drawPattern (≈)`, `src/graphics/PixelCanvas.ts:PixelCanvas.line (≈)`, `src/graphics/PixelCanvas.ts:PixelCanvas.outline (≈)`, `src/graphics/PixelCanvas.ts:PixelCanvas.paintAt (≈)`, `src/graphics/art/effects.ts:paintGlow (≈)`, `src/graphics/art/effects.ts:paintLight (≈)`, `src/graphics/art/effects.ts:paintTileCursor (≈)`, `src/graphics/art/helpers.ts:kettle (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.ball (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.chili (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.fried (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.onion (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.skewer (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.skewer_dish (≈)`, `src/graphics/art/props.ts:paintSignBoard (≈)`, `src/graphics/art/props.ts:paintStoveFireFrames (≈)`, `src/ui/pixelImage.ts:renderPixelTitle (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `PixelCanvas.clearPixel()`

- **Jenis:** method
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 67–74
- **Tujuan:** Hapus piksel (jadikan transparan). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |

- **Memanggil:** `inBounds`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PixelCanvas.paintAt()`

- **Jenis:** method (private)
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 76–79
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |
| `paint` | `Paint` | — |
| `alpha` | `number` | — |

- **Memanggil:** `paint`, `setPixel`
- **Dipanggil oleh:** `src/graphics/PixelCanvas.ts:PixelCanvas.fillEllipse (≈)`, `src/graphics/PixelCanvas.ts:PixelCanvas.fillPolygon (≈)`, `src/graphics/PixelCanvas.ts:PixelCanvas.fillRect (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `PixelCanvas.fillRect()`

- **Jenis:** method
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 81–89
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |
| `w` | `number` | — |
| `h` | `number` | — |
| `paint` | `Paint` | — |
| `alpha` | _(disimpulkan)_ | `255` |

- **Memanggil:** `floor`, `max`, `min`, `paintAt`
- **Dipanggil oleh:** `src/graphics/art/customers.ts:paintBubblesAndEmotes (≈)`, `src/graphics/art/effects.ts:paintPixel (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.bag (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.bottle (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.bowl (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.chili (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.cube (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.cup (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.egg (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.glass (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.glass_ice (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.jug (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.packet (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.plate (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.sack (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.sausage (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.water (≈)`, `src/graphics/art/props.ts:paintSignBoard (≈)`, `src/world/CustomerLayer.ts:ensureCoinTexture (≈)`, `src/world/LightingSystem.ts:LightingSystem.applyOverlayStyle (≈)`, `src/world/WeatherFx.ts:WeatherFx.update (≈)`, `tools/map-editor/src/studio.ts:openStudio (≈)`, `tools/map-editor/src/viewport.ts:Viewport.draw (≈)`, `tools/map-editor/src/viewport.ts:Viewport.drawZones (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `PixelCanvas.fillPolygon()`

- **Jenis:** method
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 95–127
- **Tujuan:** Isi poligon dengan algoritma scanline (sampel di titik tengah piksel, aturan ganjil-genap). Tepi bersama antar-poligon tidak bertumpuk / berlubang. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `points` | `readonly Point[]` | — |
| `paint` | `Paint` | — |
| `alpha` | _(disimpulkan)_ | `255` |

- **Memanggil:** `ceil`, `max`, `min`, `paintAt`, `push`, `sort`
- **Dipanggil oleh:** `src/graphics/IsoPainter.ts:IsoPainter.poly (≈)`, `src/graphics/art/customers.ts:paintBubblesAndEmotes (≈)`, `src/graphics/art/ground.ts:bakeGround (≈)`, `src/graphics/art/ground.ts:drawSideFaces (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.block (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.bowl (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.chili (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.fried (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.glass (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.glass_ice (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.onion (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.sack (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `PixelCanvas.line()`

- **Jenis:** method
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 130–153
- **Tujuan:** Garis Bresenham antara dua titik (dibulatkan ke piksel). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x0` | `number` | — |
| `y0` | `number` | — |
| `x1` | `number` | — |
| `y1` | `number` | — |
| `color` | `Color` | — |
| `alpha` | _(disimpulkan)_ | `255` |

- **Memanggil:** `abs`, `round`, `setPixel`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.askConflict (≈)`, `src/graphics/IsoPainter.ts:IsoPainter.line3 (≈)`, `src/graphics/art/helpers.ts:kettle (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.glass_ice (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.onion (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.skewer (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.skewer_dish (≈)`, `src/graphics/art/props.ts:paintSignBoard (≈)`, `tools/map-editor/src/panels.ts:zoneSection (≈)`, `tools/map-editor/src/viewport.ts:Viewport.drawAnchors (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `PixelCanvas.fillEllipse()`

- **Jenis:** method
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 156–169
- **Tujuan:** Elips terisi; pusat & jari-jari boleh pecahan. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `cx` | `number` | — |
| `cy` | `number` | — |
| `rx` | `number` | — |
| `ry` | `number` | — |
| `paint` | `Paint` | — |
| `alpha` | _(disimpulkan)_ | `255` |

- **Memanggil:** `ceil`, `floor`, `max`, `min`, `paintAt`
- **Dipanggil oleh:** `src/graphics/PixelCanvas.ts:PixelCanvas.fillCircle (≈)`, `src/graphics/art/helpers.ts:kettle (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.bowl (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.cup (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.egg (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.fried (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.jug (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.plate (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.sausage (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.skewer (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.skewer_dish (≈)`, `src/graphics/art/props.ts:paintCanopy (≈)`, `src/graphics/art/props.ts:paintCart (≈)`, `src/graphics/art/structures.ts:paintStringLights (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `PixelCanvas.fillCircle()`

- **Jenis:** method
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 171–173
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `cx` | `number` | — |
| `cy` | `number` | — |
| `r` | `number` | — |
| `paint` | `Paint` | — |
| `alpha` | _(disimpulkan)_ | `255` |

- **Memanggil:** `fillEllipse`
- **Dipanggil oleh:** `src/graphics/art/effects.ts:paintSmoke (≈)`, `src/graphics/art/helpers.ts:foliageBlob (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.ball (≈)`, `src/graphics/art/itemIcons.ts:SHAPES.onion (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `PixelCanvas.drawPattern()`

- **Jenis:** method
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 179–189
- **Tujuan:** Gambar pola piksel dari array string. Karakter '.' atau spasi = transparan, karakter lain dipetakan lewat palette. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `x` | `number` | — |
| `y` | `number` | — |
| `rows` | `readonly string[]` | — |
| `palette` | `Readonly<Record<string, Color>>` | — |
| `alpha` | _(disimpulkan)_ | `255` |

- **Memanggil:** `forEach`, `setPixel`
- **Dipanggil oleh:** `src/graphics/art/characters.ts:paintSellerFrames (≈)`, `src/graphics/art/customers.ts:frame (≈)`, `src/graphics/art/customers.ts:paintBubblesAndEmotes (≈)`, `src/graphics/art/customers.ts:paintCats (≈)`, `src/ui/icons.ts:iconUrl (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `PixelCanvas.blit()`

- **Jenis:** method
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 192–199
- **Tujuan:** Tempel kanvas lain di atas kanvas ini (dengan alpha blending). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `source` | `PixelCanvas` | — |
| `dx` | `number` | — |
| `dy` | `number` | — |

- **Memanggil:** `getAlpha`, `getColor`, `setPixel`
- **Dipanggil oleh:** `src/graphics/art/itemIcons.ts:drawItemIcon (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PixelCanvas.outline()`

- **Jenis:** method
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 202–218
- **Tujuan:** Tambahkan garis tepi 1 piksel di sekeliling bentuk (gaya stiker pixel art). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `color` | `Color` | — |
| `alpha` | _(disimpulkan)_ | `255` |
| `threshold` | _(disimpulkan)_ | `96` |

- **Memanggil:** `getAlpha`, `push`, `setPixel`
- **Dipanggil oleh:** `src/graphics/IsoPainter.ts:paintIsoSprite (≈)`, `src/graphics/art/customers.ts:frame (≈)`, `src/graphics/art/customers.ts:paintBubblesAndEmotes (≈)`, `src/graphics/art/customers.ts:paintCats (≈)`, `src/graphics/art/itemIcons.ts:drawItemIcon (≈)`, `src/ui/pixelImage.ts:renderPixelTitle (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `PixelCanvas.bounds()`

- **Jenis:** method
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 221–237
- **Tujuan:** Kotak pembatas piksel yang tidak transparan, atau null jika kosong. _(dari komentar kode)_
- **Mengembalikan:** `{ x: number; y: number; width: number; height: number } | null`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getAlpha`
- **Dipanggil oleh:** `src/graphics/PixelCanvas.ts:PixelCanvas.trim (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `PixelCanvas.trim()`

- **Jenis:** method
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 240–249
- **Tujuan:** Potong area transparan di tepi. Mengembalikan kanvas baru + offset potongan. _(dari komentar kode)_
- **Mengembalikan:** `{ canvas: PixelCanvas; offsetX: number; offsetY: number }`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `bounds`, `set`, `subarray`
- **Dipanggil oleh:** `server/ads/app.ts:createAdsApp (≈)`, `server/ads/app.ts:readJson (≈)`, `server/ads/dashboard/src/main.ts:showLogin (≈)`, `server/ads/dashboard/src/pages/billboards.ts:row (≈)`, `server/ads/dashboard/src/pages/billboards.ts:view (≈)`, `server/ads/dashboard/src/pages/placement.ts:slotCard (≈)`, `server/ads/dashboard/src/pages/providers.ts:card (≈)`, `server/ads/main.ts:required (≈)`, `server/ads/validate.ts:str (≈)`, `src/ads/AdValidator.ts:validateCreativeBytes (≈)`, `src/ads/adRuntime.ts:adsConfigUrl (≈)`, `src/ads/billboard/BillboardConfig.ts:parseAdSlots (≈)`, `src/graphics/IsoPainter.ts:paintIsoSprite (≈)`, `src/ui/AccountPanel.ts:openAccountPanel (≈)`, `src/ui/ActionBar.ts:ActionBar.button (≈)`, `src/ui/ProductSearch.ts:ProductSearch.apply (≈)`, `src/ui/ProductSearch.ts:normalizeQuery (≈)`, `src/ui/ShopPanel.ts:ShopPanel.refresh (≈)`, `src/ui/ShopPanel.ts:ShopPanel.setQuery (≈)`, `src/ui/ShopPanel.ts:normalize (≈)`, `src/ui/TutorialCoach.ts:TutorialCoach.setHint (≈)`, `src/ui/UIManager.ts:UIManager.openModal (≈)`, `src/world/customObjects.ts:parseCustomObjects (≈)`, `tests/i18n.test.ts:compare (≈)`, `tests/i18n.test.ts:hasText (≈)` … (+15)
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `PixelCanvas.countOpaque()`

- **Jenis:** method
- **Lokasi:** `src/graphics/PixelCanvas.ts` baris 251–255
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/graphics/TextureFactory.ts`

### `putCanvas()`

- **Jenis:** function
- **Lokasi:** `src/graphics/TextureFactory.ts` baris 35–44
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `textures` | `Phaser.Textures.TextureManager` | — |
| `key` | `string` | — |
| `canvas` | `PixelCanvas` | — |

- **Memanggil:** `createCanvas`, `createImageData`, `exists`, `getContext`, `putImageData`, `refresh`, `remove`, `set`
- **Dipanggil oleh:** `src/graphics/TextureFactory.ts:registerArt`, `src/graphics/TextureFactory.ts:registerGround`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `registerArt()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/TextureFactory.ts` baris 47–61
- **Tujuan:** Daftarkan aset prosedural lama ke Phaser + catat titik jangkar & metadata-nya. Dilewati bila kunci sudah diganti atlas. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `textures` | `Phaser.Textures.TextureManager` | — |
| `entry` | `ArtEntry` | — |

- **Memanggil:** `get`, `putCanvas`, `set`
- **Dipanggil oleh:** `src/graphics/customArt.ts:registerCustomArt`, `src/scenes/LoadingScene.ts:LoadingScene.runJob`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `registerAtlasSprite()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/TextureFactory.ts` baris 64–71
- **Tujuan:** Daftarkan sprite dari atlas pixel art. Tekstur lama dengan kunci yang sama dibuang dari memori. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `textures` | `Phaser.Textures.TextureManager` | — |
| `info` | `Omit<ArtInfo, 'source'>` | — |

- **Memanggil:** `exists`, `get`, `remove`, `set`
- **Dipanggil oleh:** `src/graphics/assets/AtlasLoader.ts:registerAtlases`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `registerGround()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/TextureFactory.ts` baris 74–87
- **Tujuan:** Lantai peta: kanvas legacy (skala 1) atau hasil panggang pixel art baru (density 2). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `textures` | `Phaser.Textures.TextureManager` | — |
| `key` | `string` | — |
| `ground` | `GroundArt` | — |
| `density` | _(disimpulkan)_ | `1` |

- **Memanggil:** `putCanvas`, `set`
- **Dipanggil oleh:** `src/graphics/assets/AtlasLoader.ts:bakeAtlasGround`, `src/world/WorldBuilder.ts:ensureGroundTexture`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `hasArt()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/TextureFactory.ts` baris 89–91
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `key` | `string` | — |

- **Memanggil:** `has`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.place`, `src/world/LifeLayer.ts:LifeLayer.constructor`, `src/world/LifeLayer.ts:occludersOf`, `src/world/SalesController.ts:SalesController.residentPortrait`, `src/world/WorldBuilder.ts:buildWorld`, `src/world/WorldBuilder.ts:ensureGroundTexture`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `getArtInfo()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/TextureFactory.ts` baris 93–97
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtInfo`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `key` | `string` | — |

- **Memanggil:** `get`
- **Dipanggil oleh:** `src/ads/billboard/BillboardRenderer.ts:BillboardRenderer.place`, `src/ads/billboard/BillboardRenderer.ts:readArtPixels`, `src/graphics/TextureFactory.ts:addArtImage`, `src/graphics/TextureFactory.ts:addArtSprite`, `src/graphics/TextureFactory.ts:applyAnchor`, `src/graphics/TextureFactory.ts:artFrame`, `src/graphics/TextureFactory.ts:artHeightAboveAnchor`, `src/graphics/TextureFactory.ts:setArt`, `src/world/LifeLayer.ts:occludersOf`, `src/world/SalesController.ts:SalesController.residentPortrait`, `src/world/WorldBuilder.ts:buildWorld`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `artHeightAboveAnchor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/TextureFactory.ts` baris 100–103
- **Tujuan:** Tinggi tampil sprite di atas titik jangkarnya (unit dunia). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `key` | `string` | — |

- **Memanggil:** `getArtInfo`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `applyAnchor()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/TextureFactory.ts` baris 106–110
- **Tujuan:** Atur origin & skala game object agar titik jangkar aset berada di posisi (x, y)-nya. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `object` | `Phaser.GameObjects.Image | Phaser.GameObjects.Sprite` | — |
| `key` | `string` | — |

- **Memanggil:** `getArtInfo`, `setOrigin`, `setScale`
- **Dipanggil oleh:** `src/graphics/TextureFactory.ts:addArtImage`, `src/graphics/TextureFactory.ts:addArtSprite`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `setArt()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/TextureFactory.ts` baris 113–118
- **Tujuan:** Ganti gambar sebuah game object ke aset berkunci `key` (legacy atau atlas). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `object` | `Phaser.GameObjects.Image | Phaser.GameObjects.Sprite` | — |
| `key` | `string` | — |

- **Memanggil:** `getArtInfo`, `setOrigin`, `setScale`, `setTexture`
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.place`, `src/world/CustomerLayer.ts:CustomerLayer.syncBubble`, `src/world/CustomerLayer.ts:CustomerLayer.syncMember`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `addArtImage()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/TextureFactory.ts` baris 120–125
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Phaser.GameObjects.Image`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |
| `x` | `number` | — |
| `y` | `number` | — |
| `key` | `string` | — |

- **Memanggil:** `applyAnchor`, `getArtInfo`, `image`
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.guest`, `src/world/ChallengeLayer.ts:ChallengeLayer.rescue`, `src/world/CustomerLayer.ts:CustomerLayer.syncBubble`, `src/world/CustomerLayer.ts:CustomerLayer.syncChatter`, `src/world/CustomerLayer.ts:CustomerLayer.syncTalk`, `src/world/RiderLayer.ts:RiderLayer.spawn`, `src/world/WorldBuilder.ts:buildWorld`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `addArtSprite()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/TextureFactory.ts` baris 127–132
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Phaser.GameObjects.Sprite`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `scene` | `Phaser.Scene` | — |
| `x` | `number` | — |
| `y` | `number` | — |
| `key` | `string` | — |

- **Memanggil:** `applyAnchor`, `getArtInfo`, `sprite`
- **Dipanggil oleh:** `src/world/ChallengeLayer.ts:ChallengeLayer.spawnActor`, `src/world/CustomerLayer.ts:CustomerLayer.syncMember`, `src/world/LifeLayer.ts:LifeLayer.constructor`, `src/world/LifeLayer.ts:LifeLayer.syncPet`, `src/world/WorldBuilder.ts:buildWorld`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `artFrame()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/TextureFactory.ts` baris 135–138
- **Tujuan:** Referensi frame untuk animasi Phaser. _(dari komentar kode)_
- **Mengembalikan:** `{ key: string; frame?: string }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `key` | `string` | — |

- **Memanggil:** `getArtInfo`
- **Dipanggil oleh:** `src/world/WorldBuilder.ts:ensureWorldAnimations`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `artSummary()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/TextureFactory.ts` baris 141–146
- **Tujuan:** Ringkasan sumber aset (untuk panel debug & laporan redesign). _(dari komentar kode)_
- **Mengembalikan:** `{ legacy: string[]; atlas: string[] }`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `push`, `sort`, `values`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.artCount`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/graphics/art/characters.ts`

### `paintSellerFrames()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/characters.ts` baris 60–73
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `drawPattern`, `map`, `objectTextureKey`, `slice`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/graphics/art/customers.ts`

### `palette()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/customers.ts` baris 41–50
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Record<string, Color>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `type` | `Pick<CustomerTypeDef, 'id' | 'palettes'>` | — |
| `index` | `number` | — |
| `skin` | `Color` | — |

- **Memanggil:** `parseHex`, `shade`
- **Dipanggil oleh:** `src/graphics/art/customers.ts:challengePortrait`, `src/graphics/art/customers.ts:namedFrames`, `src/graphics/art/customers.ts:paintChallengeFolk`, `src/graphics/art/customers.ts:paintCustomers`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `frame()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/customers.ts` baris 52–58
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `PixelCanvas`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `rows` | `string[]` | — |
| `pal` | `Record<string, Color>` | — |
| `offsetY` | `number` | — |

- **Memanggil:** `drawPattern`, `outline`
- **Dipanggil oleh:** `src/graphics/art/customers.ts:challengePortrait`, `src/graphics/art/customers.ts:namedFrames`, `src/graphics/art/customers.ts:paintChallengeFolk`, `src/graphics/art/customers.ts:paintCustomers`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `customerTextureKey()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/customers.ts` baris 60–62
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `typeId` | `string` | — |
| `paletteIndex` | `number` | — |
| `frameIndex` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/graphics/art/customers.ts:paintChallengeFolk`, `src/graphics/art/customers.ts:paintCustomers`, `src/world/ChallengeLayer.ts:textureOf`, `src/world/CustomerLayer.ts:CustomerLayer.syncMember`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `paintCustomers()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/customers.ts` baris 64–87
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `customerTextureKey`, `forEach`, `frame`, `namedFrames`, `palette`, `push`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `namedFrames()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/customers.ts` baris 89–98
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `PixelCanvas[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `index` | `number` | — |

- **Memanggil:** `frame`, `namedById`, `palette`
- **Dipanggil oleh:** `src/graphics/art/customers.ts:namedPortrait`, `src/graphics/art/customers.ts:paintCustomers`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `paintChallengeFolk()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/customers.ts` baris 111–121
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `customerTextureKey`, `entries`, `forEach`, `frame`, `palette`, `push`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `challengePortrait()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/customers.ts` baris 124–129
- **Tujuan:** Potret tokoh tantangan untuk panel obrolan (mis. ketua ormas yang menagih). _(dari komentar kode)_
- **Mengembalikan:** `PixelCanvas`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |
| `paletteIndex` | _(disimpulkan)_ | `0` |

- **Memanggil:** `frame`, `palette`
- **Dipanggil oleh:** `src/world/SalesController.ts:SalesController.ormasCollects`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `catKey()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/customers.ts` baris 132–132
- **Tujuan:** Kucing 12×9: frame 0 duduk, 1 & 2 berlari. Varian 'liar' (abu kusam) dan 'belang' (peliharaan). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `variant` | `'liar' | 'belang'` | — |
| `frameIndex` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/graphics/art/customers.ts:paintCats`, `src/world/ChallengeLayer.ts:textureOf`, `src/world/LifeLayer.ts:LifeLayer.syncPet`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `paintCats()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/customers.ts` baris 134–152
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `catKey`, `drawPattern`, `entries`, `forEach`, `map`, `outline`, `padEnd`, `push`, `slice`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `namedPortrait()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/customers.ts` baris 155–158
- **Tujuan:** Potret pelanggan bernama untuk panel dialog (sprite berdiri). _(dari komentar kode)_
- **Mengembalikan:** `PixelCanvas`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `findIndex`, `max`, `namedFrames`
- **Dipanggil oleh:** `src/ui/DialoguePanel.ts:portraitUrl`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `emoteKey()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/customers.ts` baris 162–162
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `e` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/graphics/art/customers.ts:paintBubblesAndEmotes`, `src/world/ChallengeLayer.ts:ChallengeLayer.guest`, `src/world/CustomerLayer.ts:CustomerLayer.syncBubble`, `src/world/CustomerLayer.ts:CustomerLayer.syncChatter`, `src/world/CustomerLayer.ts:CustomerLayer.syncTalk`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `productIconKey()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/customers.ts` baris 163–163
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/graphics/art/customers.ts:paintBubblesAndEmotes`, `src/world/CustomerLayer.ts:CustomerLayer.syncBubble`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintBubblesAndEmotes()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/customers.ts` baris 165–191
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `drawItemIcon`, `drawPattern`, `emoteKey`, `entries`, `fillPolygon`, `fillRect`, `outline`, `productIconKey`, `push`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/graphics/art/effects.ts`

### `paintLight()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/effects.ts` baris 16–32
- **Tujuan:** Cahaya radial bertingkat (banded) — memberi kesan pixel art pada pencahayaan. _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `floor`, `hypot`, `pow`, `round`, `setPixel`
- **Dipanggil oleh:** `src/graphics/art/effects.ts:paintEffects`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `paintGlow()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/effects.ts` baris 35–47
- **Tujuan:** Pendar lembut untuk bohlam (dipakai dengan blend ADD). _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `hypot`, `pow`, `round`, `setPixel`
- **Dipanggil oleh:** `src/graphics/art/effects.ts:paintEffects`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `paintSmoke()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/effects.ts` baris 49–54
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `fillCircle`
- **Dipanggil oleh:** `src/graphics/art/effects.ts:paintEffects`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `paintTileCursor()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/effects.ts` baris 57–70
- **Tujuan:** Kursor ubin: garis tepi belah ketupat 1 px. _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `abs`, `inside`, `setPixel`
- **Dipanggil oleh:** `src/graphics/art/effects.ts:paintEffects`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `paintPixel()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/effects.ts` baris 73–77
- **Tujuan:** Piksel putih polos untuk mengisi bidang warna (mis. warna ambient light map). _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `fillRect`
- **Dipanggil oleh:** `src/graphics/art/effects.ts:paintEffects`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `paintEffects()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/effects.ts` baris 79–81
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `paintGlow`, `paintLight`, `paintPixel`, `paintSmoke`, `paintTileCursor`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/graphics/art/ground.ts`

### `isRoad()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/ground.ts` baris 29–33
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `MapData` | — |
| `x` | `number` | — |
| `y` | `number` | — |

- **Memanggil:** `terrainAt`
- **Dipanggil oleh:** `src/graphics/art/ground.ts:roadEdgeLine`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `roadEdgeLine()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/ground.ts` baris 35–42
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `u` | `number` | — |
| `v` | `number` | — |
| `ctx` | `TileContext` | — |

- **Memanggil:** `isRoad`
- **Dipanggil oleh:** `src/graphics/art/ground.ts:SHADERS.asphalt`, `src/graphics/art/ground.ts:SHADERS.asphaltCenter`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `asphaltBase()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/ground.ts` baris 44–49
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Color`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `TileContext` | — |

- **Memanggil:** `hashNoise`, `jitter`, `shade`
- **Dipanggil oleh:** `src/graphics/art/ground.ts:SHADERS.asphalt`, `src/graphics/art/ground.ts:SHADERS.asphaltCenter`, `src/graphics/art/ground.ts:SHADERS.zebra`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `SHADERS.grass()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/ground.ts` baris 52–61
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `_u` | _(disimpulkan)_ | — |
| `_v` | _(disimpulkan)_ | — |
| `ctx` | _(disimpulkan)_ | — |

- **Memanggil:** `hashNoise`, `jitter`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHADERS.dirt()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/ground.ts` baris 62–68
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `_u` | _(disimpulkan)_ | — |
| `_v` | _(disimpulkan)_ | — |
| `ctx` | _(disimpulkan)_ | — |

- **Memanggil:** `hashNoise`, `jitter`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHADERS.paving()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/ground.ts` baris 69–76
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `u` | _(disimpulkan)_ | — |
| `v` | _(disimpulkan)_ | — |
| `ctx` | _(disimpulkan)_ | — |

- **Memanggil:** `floor`, `hashNoise`, `jitter`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHADERS.sidewalk()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/ground.ts` baris 77–80
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `u` | _(disimpulkan)_ | — |
| `v` | _(disimpulkan)_ | — |
| `ctx` | _(disimpulkan)_ | — |

- **Memanggil:** `hashNoise`, `jitter`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHADERS.asphalt()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/ground.ts` baris 81–81
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `u` | _(disimpulkan)_ | — |
| `v` | _(disimpulkan)_ | — |
| `ctx` | _(disimpulkan)_ | — |

- **Memanggil:** `asphaltBase`, `roadEdgeLine`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHADERS.asphaltCenter()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/ground.ts` baris 82–86
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `u` | _(disimpulkan)_ | — |
| `v` | _(disimpulkan)_ | — |
| `ctx` | _(disimpulkan)_ | — |

- **Memanggil:** `asphaltBase`, `hashNoise`, `roadEdgeLine`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHADERS.zebra()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/ground.ts` baris 87–91
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `u` | _(disimpulkan)_ | — |
| `v` | _(disimpulkan)_ | — |
| `ctx` | _(disimpulkan)_ | — |

- **Memanggil:** `asphaltBase`, `hashNoise`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHADERS.concrete()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/ground.ts` baris 92–97
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `u` | _(disimpulkan)_ | — |
| `v` | _(disimpulkan)_ | — |
| `ctx` | _(disimpulkan)_ | — |

- **Memanggil:** `hashNoise`, `jitter`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `bakeGround()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/ground.ts` baris 117–161
- **Tujuan:** Panggang seluruh lantai peta menjadi satu kanvas. Ubin digambar dari belakang ke depan (x + y menaik) sehingga trotoar yang lebih tinggi menutupi tepi ubin di belakangnya dengan benar. _(dari komentar kode)_
- **Mengembalikan:** `GroundArt`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `MapData` | — |

- **Memanggil:** `drawSideFaces`, `elevationAt`, `fillPolygon`, `max`, `maxElevation`, `min`, `shader`, `terrainAt`
- **Dipanggil oleh:** `src/world/WorldBuilder.ts:ensureGroundTexture`, `tools/map-editor/src/art.ts:bakeGroundImage`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `drawSideFaces()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/ground.ts` baris 163–201
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `canvas` | `PixelCanvas` | — |
| `topX` | `number` | — |
| `topY` | `number` | — |
| `elevation` | `number` | — |
| `rightNeighbor` | `number | null` | — |
| `leftNeighbor` | `number | null` | — |
| `sideColor` | `Color` | — |
| `tx` | `number` | — |
| `ty` | `number` | — |

- **Memanggil:** `fillPolygon`, `hashNoise`, `jitter`, `shade`
- **Dipanggil oleh:** `src/graphics/art/ground.ts:bakeGround`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `src/graphics/art/groundHd.ts`

### `rgb()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/groundHd.ts` baris 29–33
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `[number, number, number]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `name` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/graphics/art/groundHd.ts:bakeGroundHd`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `put()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/groundHd.ts` baris 35–42
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `out` | `PixelCanvas` | — |
| `x` | `number` | — |
| `y` | `number` | — |
| `c` | `readonly [number, number, number]` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/graphics/art/groundHd.ts:bakeGroundHd`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `blit()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/groundHd.ts` baris 45–63
- **Tujuan:** Tempel frame (hanya piksel tidak transparan). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `out` | `PixelCanvas` | — |
| `sheet` | `TileSheet` | — |
| `frame` | `string` | — |
| `dx` | `number` | — |
| `dy` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/graphics/art/groundHd.ts:bakeGroundHd`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `bottomEdge()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/groundHd.ts` baris 66–75
- **Tujuan:** Baris paling bawah yang terisi untuk tiap kolom frame (untuk menyambung sisi tegak). _(dari komentar kode)_
- **Mengembalikan:** `number[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `sheet` | `TileSheet` | — |
| `frame` | `string` | — |

- **Memanggil:** `push`
- **Dipanggil oleh:** `src/graphics/art/groundHd.ts:bakeGroundHd`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `bakeGroundHd()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/groundHd.ts` baris 77–147
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `GroundArt`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `map` | `MapData` | — |
| `sheet` | `TileSheet` | — |

- **Memanggil:** `blit`, `bottomEdge`, `edgeOf`, `elevAt`, `floor`, `get`, `hashNoise`, `isRoad`, `max`, `maxElevation`, `min`, `put`, `rgb`, `set`, `terrainAt`
- **Dipanggil oleh:** `src/graphics/assets/AtlasLoader.ts:bakeAtlasGround`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/graphics/art/helpers.ts`

### `foliageBlob()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/helpers.ts` baris 16–28
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `canvas` | `PixelCanvas` | — |
| `cx` | `number` | — |
| `cy` | `number` | — |
| `r` | `number` | — |
| `seed` | `number` | — |
| `colors` | `LeafColors` | `DEFAULT_LEAVES` |

- **Memanggil:** `fillCircle`, `hashNoise`, `hypot`, `max`, `min`
- **Dipanggil oleh:** `src/graphics/art/props.ts:paintPlantPot`, `src/graphics/art/structures.ts:paintTrees`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `kettle()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/helpers.ts` baris 31–54
- **Tujuan:** Ceret (teko besar khas angkringan) digambar di ruang layar pada titik (x,y,z). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `IsoPainter` | — |
| `x` | `number` | — |
| `y` | `number` | — |
| `z` | `number` | — |
| `radius` | `number` | — |

- **Memanggil:** `fillEllipse`, `floor`, `hypot`, `line`, `project`, `round`, `setPixel`
- **Dipanggil oleh:** `src/graphics/art/props.ts:paintStove`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `glassBox()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/helpers.ts` baris 57–63
- **Tujuan:** Kaca transparan berbentuk kotak (etalase, toples). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `IsoPainter` | — |
| `x` | `number` | — |
| `y` | `number` | — |
| `z` | `number` | — |
| `w` | `number` | — |
| `d` | `number` | — |
| `h` | `number` | — |
| `tint` | `Color` | `PAL.glass` |

- **Memanggil:** `faceX`, `faceY`, `line3`, `shade`, `top`
- **Dipanggil oleh:** `src/graphics/art/props.ts:paintCart`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `tones()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/helpers.ts` baris 66–68
- **Tujuan:** Tiga warna gradasi untuk satu bahan. _(dari komentar kode)_
- **Mengembalikan:** `{ dark: Color; mid: Color; light: Color }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `base` | `Color` | — |

- **Memanggil:** `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/graphics/art/itemIcons.ts`

### `parseHex()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 12–14
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Color`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `hex` | `string` | — |

- **Memanggil:** `parseInt`, `slice`
- **Dipanggil oleh:** `src/graphics/art/customers.ts:palette`, `src/graphics/art/itemIcons.ts:drawItemIcon`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.sack()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 19–24
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillPolygon`, `fillRect`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.egg()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 25–30
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillEllipse`, `fillRect`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.sausage()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 31–36
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillEllipse`, `fillRect`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.block()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 37–41
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillPolygon`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.skewer()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 42–49
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillEllipse`, `line`, `setPixel`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.ball()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 50–56
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillCircle`, `setPixel`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.packet()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 57–63
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillRect`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.chili()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 64–69
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillPolygon`, `fillRect`, `setPixel`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.onion()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 70–77
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillCircle`, `fillPolygon`, `line`, `setPixel`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.bottle()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 78–84
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillRect`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.bag()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 85–90
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillRect`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.jug()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 91–96
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillEllipse`, `fillRect`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.water()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 97–102
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillRect`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.cube()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 103–109
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillRect`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.plate()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 110–117
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillEllipse`, `fillRect`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.fried()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 118–125
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillEllipse`, `fillPolygon`, `setPixel`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.glass()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 126–132
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `_a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillPolygon`, `fillRect`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.glass_ice()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 133–140
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillPolygon`, `fillRect`, `line`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.cup()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 141–150
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillEllipse`, `fillRect`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.skewer_dish()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 151–162
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillEllipse`, `floor`, `line`, `setPixel`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `SHAPES.bowl()`

- **Jenis:** method
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 163–168
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `c` | _(disimpulkan)_ | — |
| `m` | _(disimpulkan)_ | — |
| `a` | _(disimpulkan)_ | — |

- **Memanggil:** `fillEllipse`, `fillPolygon`, `fillRect`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `drawItemIcon()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/itemIcons.ts` baris 171–178
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `PixelCanvas`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `icon` | `ItemIcon` | — |

- **Memanggil:** `blit`, `outline`, `parseHex`
- **Dipanggil oleh:** `src/graphics/art/customers.ts:paintBubblesAndEmotes`, `src/ui/itemIcon.ts:itemIcon`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/graphics/art/props.ts`

### `paintCart()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/props.ts` baris 32–126
- **Tujuan:** Gerobak angkringan: kabinet kayu, roda, etalase kaca, nasi kucing, gorengan, lampu gantung. _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `variant` | _(disimpulkan)_ | `'basic'` |

- **Memanggil:** `box`, `chance`, `cos`, `discY`, `faceX`, `faceY`, `fillEllipse`, `glassBox`, `line3`, `objectTextureKey`, `paintIsoSprite`, `pixel3`, `project`, `range`, `shade`, `sin`, `textYCentered`, `top`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintCanopy()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/props.ts` baris 129–205
- **Tujuan:** Tenda terpal bergaris dengan spanduk "ANGKRINGAN". _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `variant` | _(disimpulkan)_ | `'orange'` |

- **Memanggil:** `faceY`, `fillEllipse`, `floor`, `line3`, `map`, `noisy`, `objectTextureKey`, `paintIsoSprite`, `poly`, `project`, `shade`, `sin`, `textYCentered`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintStove()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/props.ts` baris 210–236
- **Tujuan:** Meja kecil dengan anglo (tungku arang) dan tiga ceret. _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `faceY`, `hashNoise`, `kettle`, `objectTextureKey`, `paintIsoSprite`, `shade`, `top`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintStoveFireFrames()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/props.ts` baris 239–259
- **Tujuan:** Tiga frame api/bara berkedip di anglo; jangkar sama dengan sprite anglo. _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `chance`, `faceY`, `floor`, `int`, `map`, `objectTextureKey`, `paintIsoSprite`, `project`, `range`, `setPixel`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintBenches()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/props.ts` baris 261–290
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `variant` | _(disimpulkan)_ | `'wood'` |

- **Memanggil:** `box`, `line3`, `objectTextureKey`, `paintIsoSprite`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintSignBoard()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/props.ts` baris 293–326
- **Tujuan:** Papan nama/menu di pinggir jalan dengan lampu sorot kecil. _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `fillRect`, `forEachTextPixel`, `line`, `measureText`, `objectTextureKey`, `paintIsoSprite`, `project`, `round`, `setPixel`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintMat()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/props.ts` baris 329–342
- **Tujuan:** Tikar lesehan anyaman bergaris (tempel di tanah). _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `noisy`, `objectTextureKey`, `paintIsoSprite`, `top`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintLowTable()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/props.ts` baris 344–354
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `objectTextureKey`, `paintIsoSprite`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintTrashBin()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/props.ts` baris 356–364
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `faceX`, `faceY`, `objectTextureKey`, `paintIsoSprite`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintPlantPot()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/props.ts` baris 366–376
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `foliageBlob`, `objectTextureKey`, `paintIsoSprite`, `project`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `drawMotorbike()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/props.ts` baris 378–396
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `IsoPainter` | — |
| `body` | `Color` | — |

- **Memanggil:** `box`, `boxColors`, `discY`, `line3`, `wheel`
- **Dipanggil oleh:** `src/graphics/art/props.ts:paintMotorbikes`, `src/graphics/art/props.ts:paintRiders`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `paintMotorbikes()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/props.ts` baris 398–407
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `drawMotorbike`, `map`, `objectTextureKey`, `paintIsoSprite`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintPlasticChairs()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/props.ts` baris 410–425
- **Tujuan:** Dua kursi plastik lipat merah + meja kecil (upgrade "Kursi plastik lipat"). _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `chair`, `objectTextureKey`, `paintIsoSprite`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintUmbrellaTable()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/props.ts` baris 428–453
- **Tujuan:** Meja bundar dengan payung taman besar bergaris (upgrade "Meja payung taman"). _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `cos`, `discTop`, `objectTextureKey`, `paintIsoSprite`, `poly`, `shade`, `sin`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintRiders()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/props.ts` baris 459–482
- **Tujuan:** Motor + pengendara berhelm + kotak antaran di belakang (pesanan online). _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `boxColors`, `drawMotorbike`, `map`, `paintIsoSprite`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintRescueVehicles()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/props.ts` baris 488–519
- **Tujuan:** Ambulans putih bergaris merah & mobil patroli biru-putih, membujur ke sumbu x seperti motor. _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `boxColors`, `discY`, `map`, `paintIsoSprite`, `shade`, `wheel`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/graphics/art/structures.ts`

### `frontRect()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/structures.ts` baris 18–21
- **Tujuan:** Gambar persegi pada muka depan bangunan. facing 'x' → bidang x = plane, posisi sepanjang sumbu y; facing 'y' → bidang y = plane, sepanjang x. `along` diukur dari kiri layar ke kanan (untuk 'x' artinya dari y besar ke kecil). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `IsoPainter` | — |
| `facing` | `Facing` | — |
| `plane` | `number` | — |
| `span` | `number` | — |
| `along` | `number` | — |
| `z` | `number` | — |
| `length` | `number` | — |
| `h` | `number` | — |
| `color` | `Color` | — |
| `alpha` | _(disimpulkan)_ | `255` |

- **Memanggil:** `faceX`, `faceY`
- **Dipanggil oleh:** `src/graphics/art/structures.ts:paintHouse`, `src/graphics/art/structures.ts:windowOn`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `windowOn()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/structures.ts` baris 23–29
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `IsoPainter` | — |
| `facing` | `Facing` | — |
| `plane` | `number` | — |
| `span` | `number` | — |
| `along` | `number` | — |
| `z` | `number` | — |
| `w` | `number` | — |
| `h` | `number` | — |
| `lit` | `boolean` | — |

- **Memanggil:** `floor`, `frontRect`, `max`, `shade`
- **Dipanggil oleh:** `src/graphics/art/structures.ts:paintCampus`, `src/graphics/art/structures.ts:paintHouse`, `src/graphics/art/structures.ts:paintShops`, `src/graphics/art/structures.ts:paintStation`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `windowLight()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/structures.ts` baris 32–36
- **Tujuan:** Koordinat lampu tepat di depan jendela (untuk cahaya dari dalam rumah). _(dari komentar kode)_
- **Mengembalikan:** `LightAnchor`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `facing` | `Facing` | — |
| `plane` | `number` | — |
| `span` | `number` | — |
| `along` | `number` | — |
| `z` | `number` | — |
| `w` | `number` | — |
| `h` | `number` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/graphics/art/structures.ts:paintCampus`, `src/graphics/art/structures.ts:paintHouse`, `src/graphics/art/structures.ts:paintShops`, `src/graphics/art/structures.ts:paintStation`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `drawPitchedRoof()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/structures.ts` baris 48–88
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `p` | `IsoPainter` | — |
| `w` | `number` | — |
| `d` | `number` | — |
| `H` | `number` | — |
| `R` | `number` | — |
| `o` | `number` | — |
| `ridgeAlong` | `Facing` | — |
| `roof` | `Color` | — |
| `wall` | `Color` | — |
| `bands` | _(disimpulkan)_ | `6` |
| `corrugated` | _(disimpulkan)_ | `false` |

- **Memanggil:** `line3`, `noisy`, `poly`, `shade`
- **Dipanggil oleh:** `src/graphics/art/structures.ts:paintHouse`, `src/graphics/art/structures.ts:paintPosRonda`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `paintHouse()`

- **Jenis:** function
- **Lokasi:** `src/graphics/art/structures.ts` baris 90–129
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `{ art: ReturnType<typeof paintIsoSprite>; lights: LightAnchor[] }`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `o` | `HouseOptions` | — |

- **Memanggil:** `box`, `drawPitchedRoof`, `faceX`, `faceY`, `forEach`, `frontRect`, `paintIsoSprite`, `push`, `shade`, `windowLight`, `windowOn`
- **Dipanggil oleh:** `src/graphics/art/structures.ts:paintHouses`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `paintHouses()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/structures.ts` baris 131–151
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `forEach`, `objectTextureKey`, `paintHouse`, `push`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintShops()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/structures.ts` baris 161–221
- **Tujuan:** Ruko dua lantai dengan rolling door terbuka, papan nama, dan etalase menyala. _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `chance`, `entries`, `faceX`, `faceY`, `forEach`, `hashNoise`, `int`, `map`, `objectTextureKey`, `paintIsoSprite`, `pick`, `push`, `shade`, `textXCentered`, `top`, `windowLight`, `windowOn`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintPosRonda()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/structures.ts` baris 224–254
- **Tujuan:** Pos ronda: balai kayu beratap seng, kentongan, dan lampu bohlam. _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `drawPitchedRoof`, `faceY`, `line3`, `objectTextureKey`, `paintIsoSprite`, `post`, `shade`, `textYCentered`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintStreetLamp()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/structures.ts` baris 256–269
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `faceY`, `objectTextureKey`, `paintIsoSprite`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintPowerPole()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/structures.ts` baris 271–287
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `faceX`, `faceY`, `objectTextureKey`, `paintIsoSprite`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintTrees()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/structures.ts` baris 289–306
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `foliageBlob`, `forEach`, `objectTextureKey`, `paintIsoSprite`, `project`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintCampusVariants()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/structures.ts` baris 319–321
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `keys`, `map`, `paintCampus`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintCampus()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/structures.ts` baris 323–373
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `variant` | _(disimpulkan)_ | `'default'` |

- **Memanggil:** `box`, `chance`, `faceX`, `faceY`, `hashNoise`, `objectTextureKey`, `paintIsoSprite`, `push`, `shade`, `textXCentered`, `top`, `windowLight`, `windowOn`
- **Dipanggil oleh:** `src/graphics/art/structures.ts:paintCampusVariants`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintMarketStalls()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/structures.ts` baris 378–403
- **Tujuan:** Lapak pasar: meja kayu penuh dagangan, terpal miring di atas tiang bambu. Varian warna terpal. _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `entries`, `int`, `line3`, `map`, `objectTextureKey`, `paintIsoSprite`, `pick`, `poly`, `shade`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintRail()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/structures.ts` baris 406–418
- **Tujuan:** Rel kereta (dekal tanah): kerikil, bantalan kayu, dua batang rel baja. Membujur sepanjang sumbu y. _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `hashNoise`, `line3`, `objectTextureKey`, `paintIsoSprite`, `top`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintStation()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/structures.ts` baris 421–462
- **Tujuan:** Stasiun kereta: bangunan kolonial putih-hijau, atap peron, jam besar, papan "STASIUN". _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `chance`, `faceX`, `faceY`, `hashNoise`, `objectTextureKey`, `paintIsoSprite`, `poly`, `push`, `shade`, `textXCentered`, `windowLight`, `windowOn`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintFerrisWheel()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/structures.ts` baris 465–499
- **Tujuan:** Bianglala pasar malam: rangka baja, 8 gondola warna-warni, lampu di ujung jari-jari. Menghadap pemain. _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `cos`, `discY`, `line3`, `objectTextureKey`, `paintIsoSprite`, `pt`, `push`, `shade`, `sin`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintCarousel()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/structures.ts` baris 502–528
- **Tujuan:** Komidi putar: atap kerucut bergaris, kuda-kudaan, lampu bohlam di tepi atap. _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `cos`, `discTop`, `objectTextureKey`, `paintIsoSprite`, `poly`, `push`, `sin`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `paintStringLights()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/art/structures.ts` baris 531–550
- **Tujuan:** Untaian lampu warna-warni antara dua tiang (dekorasi pasar malam), membentang sepanjang sumbu y. _(dari komentar kode)_
- **Mengembalikan:** `ArtEntry`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `box`, `fillEllipse`, `line3`, `objectTextureKey`, `paintIsoSprite`, `project`, `push`, `sin`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/graphics/assets/AtlasLoader.ts`

### `textureKey()`

- **Jenis:** function
- **Lokasi:** `src/graphics/assets/AtlasLoader.ts` baris 15–15
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/graphics/assets/AtlasLoader.ts:bakeAtlasGround`, `src/graphics/assets/AtlasLoader.ts:queueAtlases`, `src/graphics/assets/AtlasLoader.ts:registerAtlases`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `animKey()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/assets/AtlasLoader.ts` baris 17–17
- **Tujuan:** Kunci animasi Phaser untuk nama animasi atlas (mis. "customers/ojol_0/walk_se"). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `name` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/graphics/assets/AtlasLoader.ts:hasAtlasAnim`, `src/graphics/assets/AtlasLoader.ts:registerAtlases`, `src/world/ChallengeLayer.ts:ChallengeLayer.place`, `src/world/CharacterAnimator.ts:CharacterAnimator.set`, `src/world/CharacterAnimator.ts:characterPrefix`, `src/world/LifeLayer.ts:LifeLayer.constructor`, `src/world/LifeLayer.ts:LifeLayer.place`, `src/world/WorldBuilder.ts:buildWorld`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `loadDocs()`

- **Jenis:** function
- **Lokasi:** `src/graphics/assets/AtlasLoader.ts` baris 22–32
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `entries`, `push`, `set`, `validateAtlas`
- **Dipanggil oleh:** `src/graphics/assets/AtlasLoader.ts:bakeAtlasGround`, `src/graphics/assets/AtlasLoader.ts:queueAtlases`, `src/graphics/assets/AtlasLoader.ts:registerAtlases`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `queueAtlases()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/assets/AtlasLoader.ts` baris 35–42
- **Tujuan:** Antrikan gambar atlas (panggil di preload()). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `load` | `Phaser.Loader.LoaderPlugin` | — |

- **Memanggil:** `endsWith`, `entries`, `find`, `image`, `loadDocs`, `push`, `textureKey`, `values`
- **Dipanggil oleh:** `src/scenes/LoadingScene.ts:LoadingScene.preload`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `hexColor()`

- **Jenis:** function
- **Lokasi:** `src/graphics/assets/AtlasLoader.ts` baris 44–46
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `hex` | `string` | — |

- **Memanggil:** `parseInt`, `replace`
- **Dipanggil oleh:** `src/graphics/assets/AtlasLoader.ts:toMeta`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `toMeta()`

- **Jenis:** function
- **Lokasi:** `src/graphics/assets/AtlasLoader.ts` baris 48–56
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `ArtMeta`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `meta` | `AtlasDoc['sprites'][string]['meta']` | — |

- **Memanggil:** `hexColor`, `map`
- **Dipanggil oleh:** `src/graphics/assets/AtlasLoader.ts:registerAtlases`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `registerAtlases()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/assets/AtlasLoader.ts` baris 62–84
- **Tujuan:** Daftarkan frame, sprite, dan animasi atlas. Dipanggil setelah aset lama dibuat: sprite atlas dengan kunci yang sama menggantikan aset lama. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `textures` | `Phaser.Textures.TextureManager` | — |
| `anims` | `Phaser.Animations.AnimationManager` | — |

- **Memanggil:** `add`, `animKey`, `create`, `entries`, `exists`, `frameDurations`, `get`, `has`, `loadDocs`, `map`, `push`, `registerAtlasSprite`, `textureKey`, `toMeta`, `values`
- **Dipanggil oleh:** `src/scenes/LoadingScene.ts:LoadingScene.create`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `hasAtlasAnim()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/assets/AtlasLoader.ts` baris 86–88
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `anims` | `Phaser.Animations.AnimationManager` | — |
| `name` | `string` | — |

- **Memanggil:** `animKey`, `exists`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `bakeAtlasGround()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/assets/AtlasLoader.ts` baris 91–111
- **Tujuan:** Panggang lantai peta dari ubin pixel art. Mengembalikan false jika atlas tanah tidak tersedia (pakai lantai lama). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `textures` | `Phaser.Textures.TextureManager` | — |
| `groundKey` | `string` | — |
| `map` | `MapData` | — |

- **Memanggil:** `bakeGroundHd`, `createElement`, `drawImage`, `exists`, `get`, `getContext`, `getImageData`, `getSourceImage`, `loadDocs`, `push`, `registerGround`, `textureKey`
- **Dipanggil oleh:** `src/world/WorldBuilder.ts:ensureGroundTexture`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `atlasProblems()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/assets/AtlasLoader.ts` baris 114–116
- **Tujuan:** Masalah pemuatan atlas (ditampilkan di panel debug). _(dari komentar kode)_
- **Mengembalikan:** `readonly string[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.updateDebug`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/graphics/assets/atlas.ts`

- **Class `AtlasError`** (baris 83–88) `extends Error`

### `AtlasError.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/graphics/assets/atlas.ts` baris 84–87
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `group` | `string` | — |
| `message` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `isRecord()`

- **Jenis:** function
- **Lokasi:** `src/graphics/assets/atlas.ts` baris 90–90
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `v is Record<string, unknown>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |

- **Memanggil:** `isArray`
- **Dipanggil oleh:** `src/graphics/assets/atlas.ts:validateAtlas`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `validateAtlas()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/assets/atlas.ts` baris 93–125
- **Tujuan:** Periksa atlas: semua frame di dalam gambar, sprite & animasi menunjuk frame yang ada. Melempar error deskriptif. _(dari komentar kode)_
- **Mengembalikan:** `AtlasDoc`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `unknown` | — |

- **Memanggil:** `String`, `entries`, `every`, `isAdSurface`, `isArray`, `isFinite`, `isInteger`, `isRecord`, `values`
- **Dipanggil oleh:** `src/graphics/assets/AtlasLoader.ts:loadDocs`, `tests/assets.test.ts:atlas`, `tools/map-editor/src/art.ts:loadAtlasSprites`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `frameDurations()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/assets/atlas.ts` baris 128–130
- **Tujuan:** Durasi tiap frame animasi (ms). _(dari komentar kode)_
- **Mengembalikan:** `number[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `a` | `AtlasAnimation` | — |

- **Memanggil:** `map`
- **Dipanggil oleh:** `src/graphics/assets/AtlasLoader.ts:registerAtlases`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/graphics/color.ts`

### `rgb()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/color.ts` baris 5–7
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Color`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `r` | `number` | — |
| `g` | `number` | — |
| `b` | `number` | — |

- **Memanggil:** `clampByte`
- **Dipanggil oleh:** `src/graphics/color.ts:divide`, `src/graphics/color.ts:mix`, `src/graphics/color.ts:shade`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `channels()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/color.ts` baris 9–11
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `[number, number, number]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `color` | `Color` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/graphics/PixelCanvas.ts:PixelCanvas.setPixel`, `src/graphics/color.ts:divide`, `src/graphics/color.ts:mix`, `src/graphics/color.ts:shade`, `src/graphics/color.ts:toCss`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `shade()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/color.ts` baris 14–17
- **Tujuan:** Gelap/terangkan warna: factor &lt; 1 menggelapkan, > 1 menerangkan. _(dari komentar kode)_
- **Mengembalikan:** `Color`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `color` | `Color` | — |
| `factor` | `number` | — |

- **Memanggil:** `channels`, `rgb`
- **Dipanggil oleh:** `src/graphics/IsoPainter.ts:boxColors`, `src/graphics/art/customers.ts:palette`, `src/graphics/art/ground.ts:SHADERS.concrete`, `src/graphics/art/ground.ts:SHADERS.grass`, `src/graphics/art/ground.ts:asphaltBase`, `src/graphics/art/ground.ts:drawSideFaces`, `src/graphics/art/helpers.ts:glassBox`, `src/graphics/art/helpers.ts:tones`, `src/graphics/art/itemIcons.ts:SHAPES.bag`, `src/graphics/art/itemIcons.ts:SHAPES.ball`, `src/graphics/art/itemIcons.ts:SHAPES.block`, `src/graphics/art/itemIcons.ts:SHAPES.bottle`, `src/graphics/art/itemIcons.ts:SHAPES.bowl`, `src/graphics/art/itemIcons.ts:SHAPES.chili`, `src/graphics/art/itemIcons.ts:SHAPES.egg`, `src/graphics/art/itemIcons.ts:SHAPES.fried`, `src/graphics/art/itemIcons.ts:SHAPES.glass`, `src/graphics/art/itemIcons.ts:SHAPES.jug`, `src/graphics/art/itemIcons.ts:SHAPES.onion`, `src/graphics/art/itemIcons.ts:SHAPES.packet`, `src/graphics/art/itemIcons.ts:SHAPES.plate`, `src/graphics/art/itemIcons.ts:SHAPES.sack`, `src/graphics/art/itemIcons.ts:SHAPES.sausage`, `src/graphics/art/itemIcons.ts:SHAPES.skewer`, `src/graphics/art/props.ts:paintBenches` … (+21)
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `mix()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/color.ts` baris 20–24
- **Tujuan:** Campur dua warna, t = 0 → a, t = 1 → b. _(dari komentar kode)_
- **Mengembalikan:** `Color`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `a` | `Color` | — |
| `b` | `Color` | — |
| `t` | `number` | — |

- **Memanggil:** `channels`, `rgb`
- **Dipanggil oleh:** `src/world/LightingSystem.ts:LightingSystem.setTimeOfDay`, `src/world/timeOfDay.ts:getAmbientAt`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `jitter()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/color.ts` baris 27–29
- **Tujuan:** Variasi kecerahan ±amount (0..1) memakai nilai noise 0..1. _(dari komentar kode)_
- **Mengembalikan:** `Color`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `color` | `Color` | — |
| `amount` | `number` | — |
| `noise01` | `number` | — |

- **Memanggil:** `shade`
- **Dipanggil oleh:** `src/graphics/IsoPainter.ts:IsoPainter.noisy`, `src/graphics/art/ground.ts:SHADERS.concrete`, `src/graphics/art/ground.ts:SHADERS.dirt`, `src/graphics/art/ground.ts:SHADERS.grass`, `src/graphics/art/ground.ts:SHADERS.paving`, `src/graphics/art/ground.ts:SHADERS.sidewalk`, `src/graphics/art/ground.ts:asphaltBase`, `src/graphics/art/ground.ts:drawSideFaces`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `divide()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/color.ts` baris 32–36
- **Tujuan:** Bagi warna a dengan b per kanal (kebalikan dari multiply), dibatasi 0..255. _(dari komentar kode)_
- **Mengembalikan:** `Color`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `a` | `Color` | — |
| `b` | `Color` | — |

- **Memanggil:** `channels`, `max`, `rgb`
- **Dipanggil oleh:** `src/world/LightingSystem.ts:LightingSystem.setTimeOfDay`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `toCss()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/color.ts` baris 38–41
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `color` | `Color` | — |
| `alpha` | _(disimpulkan)_ | `1` |

- **Memanggil:** `channels`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `clampByte()`

- **Jenis:** function
- **Lokasi:** `src/graphics/color.ts` baris 43–45
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `number` | — |

- **Memanggil:** `max`, `min`, `round`
- **Dipanggil oleh:** `src/graphics/color.ts:rgb`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

## `src/graphics/customArt.ts`

### `customObjectDefs()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/customArt.ts` baris 17–22
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `CustomObjectDef[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `flatMap`, `listObjectTypeIds`, `objectType`
- **Dipanggil oleh:** `src/graphics/customArt.ts:queueCustomImages`, `src/graphics/customArt.ts:registerCustomArt`, `src/world/WorldBuilder.ts:ensureWorldAnimations`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `customImageUrl()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/customArt.ts` baris 24–27
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** `endsWith`, `entries`
- **Dipanggil oleh:** `src/graphics/customArt.ts:queueCustomImages`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `sourceKey()`

- **Jenis:** function
- **Lokasi:** `src/graphics/customArt.ts` baris 29–29
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/graphics/customArt.ts:queueCustomImages`, `src/graphics/customArt.ts:registerCustomArt`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `queueCustomImages()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/customArt.ts` baris 32–37
- **Tujuan:** Antrikan pemuatan semua PNG objek kustom (panggil di preload()). _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `load` | `Phaser.Loader.LoaderPlugin` | — |

- **Memanggil:** `customImageUrl`, `customObjectDefs`, `image`, `sourceKey`
- **Dipanggil oleh:** `src/scenes/LoadingScene.ts:LoadingScene.preload`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `customLights()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/customArt.ts` baris 39–44
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `LightAnchor[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `def` | `CustomObjectDef` | — |

- **Memanggil:** `hexToColor`, `lightOffsetUnits`, `map`
- **Dipanggil oleh:** `src/graphics/customArt.ts:registerCustomArt`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `registerCustomArt()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/customArt.ts` baris 47–72
- **Tujuan:** Potong gambar yang sudah dimuat menjadi tekstur per frame. Objek tanpa gambar diberi kotak pengganti. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `textures` | `Phaser.Textures.TextureManager` | — |

- **Memanggil:** `createElement`, `customLights`, `customObjectDefs`, `drawImage`, `exists`, `forEach`, `get`, `getContext`, `getImageData`, `getSourceImage`, `objectTextureKey`, `placeholderFrame`, `registerArt`, `set`, `sliceFrames`, `sourceKey`
- **Dipanggil oleh:** `src/scenes/LoadingScene.ts:LoadingScene.update`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `placeholderFrame()`

- **Jenis:** function
- **Lokasi:** `src/graphics/customArt.ts` baris 75–85
- **Tujuan:** Kotak ungu bila PNG hilang, supaya peta tetap bisa dibuka. _(dari komentar kode)_
- **Mengembalikan:** `Uint8ClampedArray`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `def` | `CustomObjectDef` | — |

- **Memanggil:** `set`
- **Dipanggil oleh:** `src/graphics/customArt.ts:registerCustomArt`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `customAnimKey()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/customArt.ts` baris 87–87
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `id` | `string` | — |

- **Memanggil:** —
- **Dipanggil oleh:** `src/world/WorldBuilder.ts:buildWorld`, `src/world/WorldBuilder.ts:ensureWorldAnimations`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/graphics/pixelFont.ts`

### `hasGlyph()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/pixelFont.ts` baris 53–55
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ch` | `string` | — |

- **Memanggil:** `toUpperCase`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `glyphFor()`

- **Jenis:** function
- **Lokasi:** `src/graphics/pixelFont.ts` baris 57–61
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `readonly string[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ch` | `string` | — |

- **Memanggil:** `toUpperCase`
- **Dipanggil oleh:** `src/graphics/pixelFont.ts:forEachTextPixel`, `src/graphics/pixelFont.ts:measureText`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `measureText()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/pixelFont.ts` baris 64–71
- **Tujuan:** Lebar teks dalam piksel (tanpa spasi setelah huruf terakhir). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |

- **Memanggil:** `glyphFor`
- **Dipanggil oleh:** `src/graphics/IsoPainter.ts:IsoPainter.textXCentered`, `src/graphics/IsoPainter.ts:IsoPainter.textYCentered`, `src/graphics/art/props.ts:paintSignBoard`, `src/ui/pixelImage.ts:renderPixelTitle`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `forEachTextPixel()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/graphics/pixelFont.ts` baris 74–85
- **Tujuan:** Panggil callback untuk setiap piksel "nyala" pada teks, koordinat relatif kiri-atas. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |
| `callback` | `(x: number, y: number) => void` | — |

- **Memanggil:** `callback`, `forEach`, `glyphFor`
- **Dipanggil oleh:** `src/graphics/IsoPainter.ts:IsoPainter.textX`, `src/graphics/IsoPainter.ts:IsoPainter.textY`, `src/graphics/art/props.ts:paintSignBoard`, `src/ui/pixelImage.ts:renderPixelTitle`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

