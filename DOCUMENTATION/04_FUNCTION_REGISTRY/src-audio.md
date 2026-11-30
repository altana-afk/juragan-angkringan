# Function & Class Registry — src/audio — suara

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/audio/AudioSettings.ts`

### `clamp01()`

- **Jenis:** function
- **Lokasi:** `src/audio/AudioSettings.ts` baris 12–12
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |
| `d` | `number` | — |

- **Memanggil:** `isFinite`, `max`, `min`
- **Dipanggil oleh:** `src/audio/AudioSettings.ts:parseAudioSettings`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `parseAudioSettings()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/audio/AudioSettings.ts` baris 14–27
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AudioSettings`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `raw` | `string | null` | — |

- **Memanggil:** `clamp01`, `parse`
- **Dipanggil oleh:** `src/audio/AudioSettings.ts:loadAudioSettings`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `loadAudioSettings()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/audio/AudioSettings.ts` baris 29–35
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `AudioSettings`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `getItem`, `parseAudioSettings`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `saveAudioSettings()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/audio/AudioSettings.ts` baris 37–43
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `s` | `AudioSettings` | — |

- **Memanggil:** `setItem`, `stringify`
- **Dipanggil oleh:** `src/audio/AudioSystem.ts:AudioSystem.update`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/audio/AudioSystem.ts`

- **Class `AudioSystem`** (baris 16–309) — Suara dibuat prosedural dengan Web Audio: efek suara, musik gamelan malam, dan hujan. Jangkrik memakai sampel rekaman (`assets/audio/jangkrik.mp3`, 3 kicauan berjarak 0,6 detik). Konteks audio baru dibuat setelah gestur pertama pengguna (aturan autoplay browser).

### `AudioSystem.unlock()`

- **Jenis:** method
- **Lokasi:** `src/audio/AudioSystem.ts` baris 34–63
- **Tujuan:** Panggil dari gestur pengguna pertama. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `applyVolumes`, `arrayBuffer`, `catch`, `connect`, `createBuffer`, `createDynamicsCompressor`, `createGain`, `decodeAudioData`, `fetch`, `getChannelData`, `random`, `resume`, `startAmb`, `startMusicLoop`, `then`
- **Dipanggil oleh:** `src/audio/SoundDirector.ts:attachSoundDirector (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AudioSystem.ready()`

- **Jenis:** getter
- **Lokasi:** `src/audio/AudioSystem.ts` baris 65–67
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AudioSystem.update()`

- **Jenis:** method
- **Lokasi:** `src/audio/AudioSystem.ts` baris 69–73
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `patch` | `Partial<AudioSettings>` | — |

- **Memanggil:** `applyVolumes`, `saveAudioSettings`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AudioSystem.applyVolumes()`

- **Jenis:** method (private)
- **Lokasi:** `src/audio/AudioSystem.ts` baris 75–83
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `setTargetAtTime`
- **Dipanggil oleh:** `src/audio/AudioSystem.ts:AudioSystem.unlock (≈)`, `src/audio/AudioSystem.ts:AudioSystem.update (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AudioSystem.play()`

- **Jenis:** method
- **Lokasi:** `src/audio/AudioSystem.ts` baris 86–124
- **Tujuan:** ---------- efek suara ---------- _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `name` | `SfxName` | — |

- **Memanggil:** `bell`, `forEach`, `get`, `noiseBurst`, `set`, `tone`
- **Dipanggil oleh:** `src/audio/SoundDirector.ts:attachSoundDirector (≈)`, `src/ui/AudioSettingsPanel.ts:openAudioSettings (≈)`, `src/world/ChallengeLayer.ts:ChallengeLayer.place (≈)`, `src/world/CharacterAnimator.ts:CharacterAnimator.set (≈)`, `src/world/LifeLayer.ts:LifeLayer.place (≈)`, `src/world/SalesController.ts:SalesController.alert (≈)`, `src/world/SalesController.ts:SalesController.openChallengePanel (≈)`, `src/world/SalesController.ts:SalesController.ormasCollects (≈)`, `src/world/SalesController.ts:SalesController.talk (≈)`, `src/world/SalesController.ts:SalesController.talkResident (≈)`, `src/world/SalesController.ts:SalesController.tickOnline (≈)`, `src/world/WorldBuilder.ts:buildWorld (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `AudioSystem.hum()`

- **Jenis:** method
- **Lokasi:** `src/audio/AudioSystem.ts` baris 127–133
- **Tujuan:** Senandung lembut satu nada (minigame Ikuti iramanya). Tidak berbunyi jika suara dimatikan. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `freq` | `number` | — |
| `dur` | _(disimpulkan)_ | `0.35` |

- **Memanggil:** `tone`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AudioSystem.tick()`

- **Jenis:** method
- **Lokasi:** `src/audio/AudioSystem.ts` baris 136–140
- **Tujuan:** Ketukan pemain: klik kayu pendek. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `good` | `boolean` | — |

- **Memanggil:** `tone`
- **Dipanggil oleh:** `src/ui/ChallengePanel.ts:openChallenge (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AudioSystem.tone()`

- **Jenis:** method (private)
- **Lokasi:** `src/audio/AudioSystem.ts` baris 142–155
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `freq` | `number` | — |
| `dur` | `number` | — |
| `type` | `OscillatorType` | — |
| `vel` | `number` | — |
| `at` | `number` | — |
| `opts` | `{ to?: number; out?: AudioNode }` | `{}` |

- **Memanggil:** `connect`, `createGain`, `createOscillator`, `exponentialRampToValueAtTime`, `linearRampToValueAtTime`, `setValueAtTime`, `start`, `stop`
- **Dipanggil oleh:** `src/audio/AudioSystem.ts:AudioSystem.bell (≈)`, `src/audio/AudioSystem.ts:AudioSystem.hum (≈)`, `src/audio/AudioSystem.ts:AudioSystem.play (≈)`, `src/audio/AudioSystem.ts:AudioSystem.scheduleLoop (≈)`, `src/audio/AudioSystem.ts:AudioSystem.tick (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `AudioSystem.bell()`

- **Jenis:** method (private)
- **Lokasi:** `src/audio/AudioSystem.ts` baris 158–162
- **Tujuan:** Nada logam (bonang/lonceng): sinus + parsial tak harmonis. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `freq` | `number` | — |
| `dur` | `number` | — |
| `vel` | `number` | — |
| `at` | `number` | — |
| `out?` | `AudioNode` | — |

- **Memanggil:** `tone`
- **Dipanggil oleh:** `src/audio/AudioSystem.ts:AudioSystem.play (≈)`, `src/audio/AudioSystem.ts:AudioSystem.scheduleLoop (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AudioSystem.noiseBurst()`

- **Jenis:** method (private)
- **Lokasi:** `src/audio/AudioSystem.ts` baris 164–177
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `dur` | `number` | — |
| `cutoff` | `number` | — |
| `vel` | `number` | — |
| `at` | `number` | — |
| `kind` | `BiquadFilterType` | `'bandpass'` |
| `out?` | `AudioNode` | — |

- **Memanggil:** `connect`, `createBiquadFilter`, `createBufferSource`, `createGain`, `exponentialRampToValueAtTime`, `random`, `setValueAtTime`, `start`, `stop`
- **Dipanggil oleh:** `src/audio/AudioSystem.ts:AudioSystem.play (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AudioSystem.setMusic()`

- **Jenis:** method
- **Lokasi:** `src/audio/AudioSystem.ts` baris 180–185
- **Tujuan:** ---------- musik ---------- _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `on` | `boolean` | — |

- **Memanggil:** `startMusicLoop`, `stopMusicLoop`
- **Dipanggil oleh:** `src/audio/SoundDirector.ts:attachSoundDirector (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AudioSystem.startMusicLoop()`

- **Jenis:** method (private)
- **Lokasi:** `src/audio/AudioSystem.ts` baris 187–201
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `buildLoop`, `schedule`, `scheduleLoop`, `setInterval`
- **Dipanggil oleh:** `src/audio/AudioSystem.ts:AudioSystem.setMusic (≈)`, `src/audio/AudioSystem.ts:AudioSystem.unlock (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AudioSystem.stopMusicLoop()`

- **Jenis:** method (private)
- **Lokasi:** `src/audio/AudioSystem.ts` baris 203–206
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `clearInterval`
- **Dipanggil oleh:** `src/audio/AudioSystem.ts:AudioSystem.setMusic (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AudioSystem.scheduleLoop()`

- **Jenis:** method (private)
- **Lokasi:** `src/audio/AudioSystem.ts` baris 208–221
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `notes` | `readonly Note[]` | — |
| `start` | `number` | — |

- **Memanggil:** `bell`, `tone`
- **Dipanggil oleh:** `src/audio/AudioSystem.ts:AudioSystem.startMusicLoop (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AudioSystem.setAmbience()`

- **Jenis:** method
- **Lokasi:** `src/audio/AudioSystem.ts` baris 224–230
- **Tujuan:** ---------- suasana ---------- _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `Ambience` | — |
| `on` | `boolean` | — |

- **Memanggil:** `add`, `delete`, `startAmb`, `stopAmb`
- **Dipanggil oleh:** `src/scenes/AngkringanScene.ts:AngkringanScene.cleanup (≈)`, `src/scenes/AngkringanScene.ts:AngkringanScene.create (≈)`, `src/scenes/MainMenuScene.ts:MainMenuScene.create (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `AudioSystem.startAmb()`

- **Jenis:** method (private)
- **Lokasi:** `src/audio/AudioSystem.ts` baris 232–297
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `Ambience` | — |

- **Memanggil:** `add`, `chirp`, `clear`, `clearTimeout`, `connect`, `createBiquadFilter`, `createBufferSource`, `createGain`, `createStereoPanner`, `delete`, `disconnect`, `floor`, `has`, `linearRampToValueAtTime`, `map`, `random`, `schedule`, `set`, `setTimeout`, `setValueAtTime`, `start`, `stop`
- **Dipanggil oleh:** `src/audio/AudioSystem.ts:AudioSystem.setAmbience (≈)`, `src/audio/AudioSystem.ts:AudioSystem.unlock (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `AudioSystem.stopAmb()`

- **Jenis:** method (private)
- **Lokasi:** `src/audio/AudioSystem.ts` baris 299–308
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `kind` | `Ambience` | — |

- **Memanggil:** `delete`, `disconnect`, `get`, `setTargetAtTime`, `setTimeout`, `stop`
- **Dipanggil oleh:** `src/audio/AudioSystem.ts:AudioSystem.setAmbience (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/audio/SoundDirector.ts`

### `soundsForChange()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/audio/SoundDirector.ts` baris 6–21
- **Tujuan:** Pilih efek suara dari perubahan state (murni, mudah diuji). _(dari komentar kode)_
- **Mengembalikan:** `SfxName[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `reason` | `string` | — |
| `prev` | `Readonly<GameState>` | — |
| `next` | `Readonly<GameState>` | — |

- **Memanggil:** `disappointed`, `push`, `startsWith`
- **Dipanggil oleh:** `src/audio/SoundDirector.ts:attachSoundDirector`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `attachSoundDirector()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/audio/SoundDirector.ts` baris 24–44
- **Tujuan:** Menghubungkan event permainan & UI ke AudioSystem. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `audio` | `AudioSystem` | — |
| `uiRoot` | `HTMLElement` | — |

- **Memanggil:** `addEventListener`, `closest`, `on`, `play`, `setMusic`, `soundsForChange`, `unlock`
- **Dipanggil oleh:** `src/main.ts:bootstrap`
- **Event:** addEventListener `pointerdown` (baris 29), addEventListener `keydown` (baris 30), on `state:changed` (baris 32), on `achievement:unlocked` (baris 35), on `notify` (baris 36), addEventListener `click` (baris 40)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/audio/music.ts`

### `scaleFreq()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/audio/music.ts` baris 21–26
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `number`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `step` | `number` | — |
| `base` | _(disimpulkan)_ | `BASE_HZ` |

- **Memanggil:** `floor`
- **Dipanggil oleh:** `src/audio/music.ts:buildLoop`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `buildLoop()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/audio/music.ts` baris 29–50
- **Tujuan:** Pola satu putaran (32 ketukan) — deterministik dari seed bagian. _(dari komentar kode)_
- **Mengembalikan:** `Note[]`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `section` | `number` | — |

- **Memanggil:** `forEach`, `push`, `scaleFreq`
- **Dipanggil oleh:** `src/audio/AudioSystem.ts:AudioSystem.startMusicLoop`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

