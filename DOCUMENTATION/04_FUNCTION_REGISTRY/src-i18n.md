# Function & Class Registry — src/i18n — terjemahan

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/i18n/i18n.ts`

### `detectLanguage()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/i18n/i18n.ts` baris 31–45
- **Tujuan:** `?lang=` di alamat → dipakai. Lalu pilihan tersimpan → dipakai. Belum ada pilihan: pemain lama (sudah punya save) tetap Indonesia; pemain baru mengikuti bahasa browser (Indonesia jika browser berbahasa Indonesia, selain itu Inggris). Di luar browser (test) selalu Indonesia. _(dari komentar kode)_
- **Mengembalikan:** `Lang`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `get`, `getItem`, `some`, `test`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `lang()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/i18n/i18n.ts` baris 49–51
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Lang`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/main.ts:bootstrap`, `src/ui/AudioSettingsPanel.ts:languageRow`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `isEnglish()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/i18n/i18n.ts` baris 53–55
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/data/changelog.ts:localizedChangelog`, `src/utils/calendar.ts:formatDateLong`, `src/utils/calendar.ts:formatDateShort`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `locale()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/i18n/i18n.ts` baris 58–60
- **Tujuan:** Kode lokal untuk Intl/toLocale*. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.askConflict`, `src/ui/AccountPanel.ts:openAccountPanel`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `setLanguageForTest()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/i18n/i18n.ts` baris 63–65
- **Tujuan:** Hanya untuk test: ganti bahasa `tr` tanpa memuat ulang. Data JSON tidak ikut berubah. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `next` | `Lang` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `storeLanguage()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/i18n/i18n.ts` baris 68–75
- **Tujuan:** Simpan pilihan bahasa. Kembalikan false jika penyimpanan browser tidak bisa dipakai. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `next` | `Lang` | — |

- **Memanggil:** `setItem`
- **Dipanggil oleh:** `src/i18n/i18n.ts:changeLanguage`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `changeLanguage()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/i18n/i18n.ts` baris 78–94
- **Tujuan:** Simpan pilihan lalu muat ulang halaman supaya seluruh teks memakai bahasa baru. _(dari komentar kode)_
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `next` | `Lang` | — |
| `beforeReload?` | `() => void` | — |

- **Memanggil:** `beforeReload`, `delete`, `has`, `reload`, `replace`, `set`, `storeLanguage`, `toString`
- **Dipanggil oleh:** `src/ui/AudioSettingsPanel.ts:languageRow`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `interpolate()`

- **Jenis:** function
- **Lokasi:** `src/i18n/i18n.ts` baris 100–102
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |
| `params` | `Params` | — |

- **Memanggil:** `String`, `replace`
- **Dipanggil oleh:** `src/i18n/i18n.ts:tr`, `src/i18n/i18n.ts:trc`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `pickPlural()`

- **Jenis:** function
- **Lokasi:** `src/i18n/i18n.ts` baris 104–108
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `entry` | `PluralEntry` | — |
| `params` | `Params | undefined` | — |

- **Memanggil:** `Number`, `String`, `replace`
- **Dipanggil oleh:** `src/i18n/i18n.ts:tr`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `tr()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/i18n/i18n.ts` baris 114–126
- **Tujuan:** Terjemahkan teks pemain. `source` = teks Indonesia (juga kunci kamus), `{nama}` diganti nilai `params`. Teks yang belum ada terjemahannya tetap tampil dalam bahasa Indonesia (dicatat sekali di console saat dev). _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `source` | `string` | — |
| `params?` | `Params` | — |

- **Memanggil:** `add`, `has`, `interpolate`, `pickPlural`, `stringify`, `warn`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.askConflict`, `src/cloud/CloudSync.ts:CloudSync.reconcile`, `src/cloud/CloudSync.ts:CloudSync.setUsername`, `src/cloud/CloudSync.ts:CloudSync.useCloud`, `src/cloud/CloudSync.ts:usernameProblem`, `src/cloud/firebase.ts:authErrorMessage`, `src/core/GameContext.ts:GameContext.constructor`, `src/core/GameContext.ts:GameContext.continueGame`, `src/core/GameContext.ts:GameContext.saveNow`, `src/i18n/i18n.ts:trc`, `src/main.ts:bootstrap`, `src/pwa/pwa.ts:applyWaitingUpdate`, `src/pwa/pwa.ts:initPwa`, `src/pwa/pwa.ts:registerServiceWorker`, `src/scenes/AngkringanScene.ts:AngkringanScene.buildDebugTools`, `src/scenes/AngkringanScene.ts:AngkringanScene.create`, `src/scenes/AngkringanScene.ts:AngkringanScene.onStoryNotice`, `src/scenes/AngkringanScene.ts:AngkringanScene.showEnding`, `src/scenes/LoadingScene.ts:LoadingScene.create`, `src/scenes/LoadingScene.ts:LoadingScene.runJob`, `src/scenes/MainMenuScene.ts:MainMenuScene.create`, `src/scenes/MainMenuScene.ts:MainMenuScene.startGame`, `src/systems/AdvertisingSystem.ts:adById`, `src/systems/AdvertisingSystem.ts:buyAd`, `src/systems/AdvertisingSystem.ts:cancelAd` … (+205)
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `trc()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/i18n/i18n.ts` baris 132–136
- **Tujuan:** Seperti `tr`, untuk teks pendek yang di bahasa Inggris berbeda arti menurut konteks. Contoh: "Tutup" sebagai tombol = "Close", sebagai status cabang = "Closed". Kunci kamusnya `konteks\|teks`, mis. `status\|Tutup`. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `context` | `string` | — |
| `source` | `string` | — |
| `params?` | `Params` | — |

- **Memanggil:** `interpolate`, `tr`
- **Dipanggil oleh:** `src/ui/HistoryPanel.ts:dayBody`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `missingTranslations()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/i18n/i18n.ts` baris 139–141
- **Tujuan:** Teks yang diminta di mode Inggris tetapi belum diterjemahkan (untuk uji & debug). _(dari komentar kode)_
- **Mengembalikan:** `readonly string[]`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `isRecord()`

- **Jenis:** function
- **Lokasi:** `src/i18n/i18n.ts` baris 147–149
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `v is Record<string, Json>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `v` | `unknown` | — |

- **Memanggil:** `isArray`
- **Dipanggil oleh:** `src/i18n/i18n.ts:mergeOverlay`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `mergeOverlay()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/i18n/i18n.ts` baris 159–177
- **Tujuan:** Gabungkan teks terjemahan ke data dasar. Aturan: - objek: digabung per kunci (kunci yang tidak ada di tumpangan tetap dari data dasar); - array berisi objek ber-`id`: digabung per `id` (urutan & angka tetap dari data dasar); - array berisi objek tanpa `id` (mis. daftar area): digabung per urutan, panjangnya harus sama; - array lain (daftar teks) & nilai biasa: diganti utuh oleh tumpangan. Angka/at _(dari komentar kode)_
- **Mengembalikan:** `T`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `base` | `T` | — |
| `overlay` | `unknown` | — |

- **Memanggil:** `entries`, `every`, `filter`, `get`, `isArray`, `isRecord`, `map`, `mergeOverlay`
- **Dipanggil oleh:** `src/i18n/i18n.ts:localizeData`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `localizeData()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/i18n/i18n.ts` baris 180–182
- **Tujuan:** Data JSON dalam bahasa aktif: di mode Inggris digabung dengan tumpangan terjemahannya. _(dari komentar kode)_
- **Mengembalikan:** `T`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `base` | `T` | — |
| `english` | `unknown` | — |

- **Memanggil:** `mergeOverlay`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

