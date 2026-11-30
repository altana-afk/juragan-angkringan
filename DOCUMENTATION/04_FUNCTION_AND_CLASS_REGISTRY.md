# 04 — Function and Class Registry

> Audit 2026-11-30 · versi game 0.24.0. Status: **VERIFIED** untuk lokasi, baris, parameter, tipe, dan daftar pemanggilan (hasil analisis statis memakai parser TypeScript). Kolom "Tujuan" bersumber dari komentar kode; fungsi tanpa komentar ditandai PARTIALLY VERIFIED.

## Penjelasan sederhana

**Function** adalah "resep kecil" berisi langkah-langkah yang bisa dipanggil berulang kali. **Class** adalah cetakan untuk membuat sebuah "benda" di program (misalnya `GameStore`, wadah data permainan) yang punya data sendiri dan kumpulan function miliknya (disebut **method**). Registry ini adalah buku telepon: untuk setiap function kamu bisa melihat di file mana ia berada, baris berapa, apa masukannya, apa yang ia panggil, dan siapa yang memanggilnya.

## Cara memakai registry

1. Cari nama function dengan Ctrl+F di file area yang sesuai (tabel di bawah).
2. Lihat **Dipanggil oleh** untuk tahu siapa saja yang akan terdampak bila function itu diubah.
3. Lihat **Memanggil** untuk tahu function lain yang harus kamu pahami dulu.
4. Function dengan risiko TINGGI sebaiknya tidak diubah tanda tangannya (nama, parameter) tanpa memperbarui semua pemanggil dan menjalankan `npm run check`.

## Batasan penelusuran (jujur)

- Pemanggilan lewat **callback** (fungsi dikirim sebagai nilai), **event bus**, dan **Phaser** (mis. `create()`, `update()` dipanggil otomatis oleh engine) tidak terlihat sebagai pemanggilan langsung. Untuk itu lihat [06_EVENT_SYSTEM.md](06_EVENT_SYSTEM.md) dan [10_GAME_FLOW.md](10_GAME_FLOW.md).
- Pemanggilan method lewat objek (`ctx.actions.buyIngredients(...)`) dicocokkan dengan nama method. Bila nama method muncul di lebih dari satu class (mis. `open`, `update`, `destroy`), pemanggil tidak dicantumkan agar tidak menebak — tandai UNKNOWN untuk kasus itu.
- Kode di tingkat modul (di luar function, mis. `bootstrap()` di `src/main.ts`) tidak dihitung sebagai pemanggil.

## Indeks per area

| Area | File | Jumlah function/method | Dokumen |
|---|---|---|---|
| Konfigurasi root (vite/vitest) | 3 | 6 | [root.md](04_FUNCTION_REGISTRY/root.md) |
| server/ads — backend iklan | 21 | 109 | [server.md](04_FUNCTION_REGISTRY/server.md) |
| src/ads — sistem iklan billboard | 16 | 132 | [src-ads.md](04_FUNCTION_REGISTRY/src-ads.md) |
| src/analytics | 1 | 7 | [src-analytics.md](04_FUNCTION_REGISTRY/src-analytics.md) |
| src/audio — suara | 4 | 25 | [src-audio.md](04_FUNCTION_REGISTRY/src-audio.md) |
| src/cloud — akun & simpan awan | 3 | 42 | [src-cloud.md](04_FUNCTION_REGISTRY/src-cloud.md) |
| src/config — konfigurasi | 4 | 16 | [src-config.md](04_FUNCTION_REGISTRY/src-config.md) |
| src/core — inti (event bus, state, store) | 5 | 35 | [src-core.md](04_FUNCTION_REGISTRY/src-core.md) |
| src/data — data & validator | 10 | 37 | [src-data.md](04_FUNCTION_REGISTRY/src-data.md) |
| src/graphics — grafis & pixel art | 17 | 184 | [src-graphics.md](04_FUNCTION_REGISTRY/src-graphics.md) |
| src/i18n — terjemahan | 1 | 15 | [src-i18n.md](04_FUNCTION_REGISTRY/src-i18n.md) |
| src/iso — matematika isometrik | 1 | 8 | [src-iso.md](04_FUNCTION_REGISTRY/src-iso.md) |
| src/pwa | 1 | 12 | [src-pwa.md](04_FUNCTION_REGISTRY/src-pwa.md) |
| src/ (entry point) | 1 | 3 | [src-root.md](04_FUNCTION_REGISTRY/src-root.md) |
| src/scenes — scene Phaser | 5 | 33 | [src-scenes.md](04_FUNCTION_REGISTRY/src-scenes.md) |
| src/systems — sistem gameplay | 39 | 444 | [src-systems.md](04_FUNCTION_REGISTRY/src-systems.md) |
| src/ui — antarmuka DOM | 40 | 208 | [src-ui.md](04_FUNCTION_REGISTRY/src-ui.md) |
| src/utils | 3 | 19 | [src-utils.md](04_FUNCTION_REGISTRY/src-utils.md) |
| src/world — dunia isometrik | 22 | 201 | [src-world.md](04_FUNCTION_REGISTRY/src-world.md) |
| tests — pengujian otomatis | 29 | 61 | [tests.md](04_FUNCTION_REGISTRY/tests.md) |
| tools/map-editor — editor peta | 21 | 234 | [tools-map-editor.md](04_FUNCTION_REGISTRY/tools-map-editor.md) |
| tools/assets & scripts | 2 | 10 | [tools-other.md](04_FUNCTION_REGISTRY/tools-other.md) |
| python | 25 | 279 | [python.md](04_FUNCTION_REGISTRY/python.md) |

**Total:** 2120 function/method (termasuk 713 method TS dan fungsi Python), 74 class TypeScript.

## 40 function paling banyak dipanggil (paling berisiko diubah)

| Function | Jumlah pemanggil |
|---|---|
| `src/i18n/i18n.ts#tr` | 230 |
| `src/ui/dom.ts#el` | 86 |
| `src/utils/formatting.ts#formatRupiah` | 75 |
| `src/graphics/color.ts#shade` | 46 |
| `src/graphics/PixelCanvas.ts#PixelCanvas.trim` | 40 |
| `src/world/objectTypes.ts#objectType` | 40 |
| `src/systems/InventorySystem.ts#totalQty` | 40 |
| `src/world/objectTypes.ts#objectTextureKey` | 39 |
| `src/core/GameStore.ts#GameStore.replace` | 38 |
| `src/core/GameContext.ts#GameContext.notify` | 38 |
| `src/ui/UIManager.ts#UIManager.openModal` | 38 |
| `tools/map-editor/src/main.ts#storage.remove` | 35 |
| `server/ads/dashboard/src/dom.ts#h` | 31 |
| `src/graphics/IsoPainter.ts#paintIsoSprite` | 28 |
| `src/graphics/PixelCanvas.ts#PixelCanvas.fillRect` | 24 |
| `src/iso/IsoMath.ts#tileToWorld` | 22 |
| `server/ads/dashboard/src/i18n.ts#t` | 22 |
| `src/graphics/PixelCanvas.ts#PixelCanvas.setPixel` | 21 |
| `src/systems/SaveSystem.ts#MemoryStorage.getItem` | 20 |
| `src/ui/BusinessSheet.ts#BusinessSheet.toggle` | 20 |
| `tools/map-editor/src/dom.ts#h` | 20 |
| `src/systems/SaveSystem.ts#MemoryStorage.setItem` | 19 |
| `src/data/locations.ts#locationById` | 18 |
| `src/utils/random.ts#hashNoise` | 18 |
| `src/systems/UpgradeSystem.ts#effectsOf` | 18 |
| `src/core/GameState.ts#createInitialState` | 16 |
| `src/utils/random.ts#SeededRandom.chance` | 16 |
| `tools/map-editor/src/state.ts#EditorState.checkpoint` | 16 |
| `tools/map-editor/src/state.ts#EditorState.touched` | 16 |
| `src/utils/random.ts#SeededRandom.range` | 15 |
| `src/graphics/PixelCanvas.ts#PixelCanvas.fillEllipse` | 14 |
| `src/graphics/IsoPainter.ts#IsoPainter.faceY` | 14 |
| `src/data/events.ts#eventById` | 14 |
| `src/graphics/IsoPainter.ts#IsoPainter.project` | 13 |
| `src/graphics/IsoPainter.ts#IsoPainter.poly` | 13 |
| `src/ui/UIManager.ts#UIManager.hasOpenModal` | 13 |
| `src/utils/random.ts#SeededRandom.next` | 13 |
| `src/world/MapData.ts#terrainAt` | 12 |
| `src/audio/AudioSystem.ts#AudioSystem.play` | 12 |
| `src/graphics/PixelCanvas.ts#PixelCanvas.fillPolygon` | 12 |
