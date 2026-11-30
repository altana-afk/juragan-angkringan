# Function & Class Registry — src/cloud — akun & simpan awan

> Dibuat dari analisis statis source code (audit 2026-11-30, versi 0.24.0). Nomor baris berlaku untuk versi ini.
> Kembali ke [indeks registry](../04_FUNCTION_AND_CLASS_REGISTRY.md).

**Cara membaca:** "Tujuan" diambil dari komentar dokumentasi di kode (JSDoc) bila ada. Kolom *Memanggil* = semua fungsi/method yang dipanggil di dalam badan fungsi (termasuk bawaan JavaScript/Phaser). *Dipanggil oleh* = hasil penelusuran import; tanda (≈) berarti dicocokkan dari nama method yang unik (PARTIALLY VERIFIED).

## `src/cloud/CloudSync.ts`

- **Class `CloudSync`** (baris 55–354) — Akun & simpan di awan (opsional). Tanpa login, save tetap hanya di LocalStorage seperti biasa. Saat login: save di perangkat dibandingkan dengan save di akun; jika keduanya ada dan berbeda, pemain memilih mana yang dipakai. Selama bermain, save diunggah berkala & saat keluar ke menu.

### `scoreFromSave()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/cloud/CloudSync.ts` baris 23–38
- **Tujuan:** Rekor leaderboard dari teks save; null jika save ditandai diubah di luar game. _(dari komentar kode)_
- **Mengembalikan:** `Omit<import('./firebase').ScoreDoc, 'username'> | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |

- **Memanggil:** `map`, `max`, `parse`, `round`, `sealIntact`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.localTampered`, `src/cloud/CloudSync.ts:CloudSync.submitScore`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `usernameProblem()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/cloud/CloudSync.ts` baris 41–46
- **Tujuan:** Alasan username ditolak, atau null jika boleh. _(dari komentar kode)_
- **Mengembalikan:** `string | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `name` | `string` | — |

- **Memanggil:** `includes`, `some`, `test`, `toLowerCase`, `tr`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.setUsername`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.constructor()`

- **Jenis:** constructor
- **Lokasi:** `src/cloud/CloudSync.ts` baris 69–80
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** _disimpulkan oleh TypeScript_
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ctx` | `GameContext` | — |
| `ui` | `UIManager | null` | `null` |

- **Memanggil:** `addEventListener`, `cloudConfigured`, `getItem`, `load`, `on`, `schedule`, `upload`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Event:** on `save:completed` (baris 75), on `game:return-to-menu` (baris 76), addEventListener `visibilitychange` (baris 77)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.available()`

- **Jenis:** getter
- **Lokasi:** `src/cloud/CloudSync.ts` baris 82–84
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `cloudConfigured`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.setUI()`

- **Jenis:** method
- **Lokasi:** `src/cloud/CloudSync.ts` baris 86–88
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `ui` | `UIManager` | — |

- **Memanggil:** —
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.onChange()`

- **Jenis:** method
- **Lokasi:** `src/cloud/CloudSync.ts` baris 90–93
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `() => void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `cb` | `() => void` | — |

- **Memanggil:** `add`, `delete`
- **Dipanggil oleh:** `server/ads/dashboard/src/main.ts:langSwitch (≈)`, `server/ads/dashboard/src/ui.ts:toggle (≈)`, `src/scenes/MainMenuScene.ts:MainMenuScene.create (≈)`, `src/ui/AccountPanel.ts:openAccountPanel (≈)`, `src/ui/DebugPanel.ts:openDebugPanel (≈)`, `src/ui/LeaderboardPanel.ts:openLeaderboard (≈)`, `src/ui/itemIcon.ts:stepper (≈)`, `tools/map-editor/src/dom.ts:numberInput (≈)`, `tools/map-editor/src/dom.ts:select (≈)`, `tools/map-editor/src/dom.ts:textInput (≈)`, `tools/map-editor/src/panels.ts:clockInput (≈)`, `tools/map-editor/src/studio.ts:openStudio (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `CloudSync.emit()`

- **Jenis:** method (private)
- **Lokasi:** `src/cloud/CloudSync.ts` baris 95–97
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `cb`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.load()`

- **Jenis:** method
- **Lokasi:** `src/cloud/CloudSync.ts` baris 100–123
- **Tujuan:** Muat modul Firebase (sekali). _(dari komentar kode)_
- **Mengembalikan:** `Promise<Fb>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `emit`, `loadProfile`, `reconcile`, `removeItem`, `resolve`, `setItem`, `then`, `watchUser`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.signInGoogle()`

- **Jenis:** method (async)
- **Lokasi:** `src/cloud/CloudSync.ts` baris 125–127
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `load`, `signInGoogle`
- **Dipanggil oleh:** `src/ui/AccountPanel.ts:openAccountPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.signInEmail()`

- **Jenis:** method (async)
- **Lokasi:** `src/cloud/CloudSync.ts` baris 128–131
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `email` | `string` | — |
| `password` | `string` | — |
| `create` | `boolean` | — |

- **Memanggil:** `load`, `signInEmail`, `signUpEmail`
- **Dipanggil oleh:** `src/ui/AccountPanel.ts:openAccountPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.resetPassword()`

- **Jenis:** method (async)
- **Lokasi:** `src/cloud/CloudSync.ts` baris 132–134
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `email` | `string` | — |

- **Memanggil:** `load`, `resetPassword`
- **Dipanggil oleh:** `src/ui/AccountPanel.ts:openAccountPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.signOut()`

- **Jenis:** method (async)
- **Lokasi:** `src/cloud/CloudSync.ts` baris 135–138
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `load`, `logOut`, `upload`
- **Dipanggil oleh:** `src/cloud/firebase.ts:logOut (≈)`, `src/ui/AccountPanel.ts:openAccountPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.errorText()`

- **Jenis:** method
- **Lokasi:** `src/cloud/CloudSync.ts` baris 139–142
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `e` | `unknown` | — |

- **Memanggil:** `authErrorMessage`
- **Dipanggil oleh:** `src/ui/AccountPanel.ts:openAccountPanel (≈)`, `src/ui/LeaderboardPanel.ts:openLeaderboard (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.loadProfile()`

- **Jenis:** method (private) (async)
- **Lokasi:** `src/cloud/CloudSync.ts` baris 144–152
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `emit`, `getProfile`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.load (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.needsUsername()`

- **Jenis:** getter
- **Lokasi:** `src/cloud/CloudSync.ts` baris 155–157
- **Tujuan:** Belum punya username → wajib memilih sebelum tampil di leaderboard. _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `Boolean`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.usernameCooldownDays()`

- **Jenis:** getter
- **Lokasi:** `src/cloud/CloudSync.ts` baris 160–164
- **Tujuan:** Hari tersisa sebelum boleh ganti username lagi (0 = boleh). _(dari komentar kode)_
- **Mengembalikan:** `number`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `ceil`, `max`, `now`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.setUsername()`

- **Jenis:** method (async)
- **Lokasi:** `src/cloud/CloudSync.ts` baris 166–178
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `name` | `string` | — |

- **Memanggil:** `assign`, `claimUsername`, `emit`, `exportText`, `load`, `now`, `submitScore`, `tr`, `usernameProblem`
- **Dipanggil oleh:** `src/ui/AccountPanel.ts:openAccountPanel (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.schedule()`

- **Jenis:** method (private)
- **Lokasi:** `src/cloud/CloudSync.ts` baris 180–186
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `setTimeout`, `upload`
- **Dipanggil oleh:** `src/ads/AdManager.ts:AdManager.flushDiagnostics (≈)`, `src/ads/AdManager.ts:AdManager.notifyOnline (≈)`, `src/ads/AdManager.ts:AdManager.refresh (≈)`, `src/ads/AdManager.ts:AdManager.retryLater (≈)`, `src/ads/AdManager.ts:AdManager.start (≈)`, `src/audio/AudioSystem.ts:AudioSystem.startAmb (≈)`, `src/audio/AudioSystem.ts:AudioSystem.startMusicLoop (≈)`, `src/cloud/CloudSync.ts:CloudSync.constructor (≈)`
- **Risiko perubahan:** TINGGI — dipanggil banyak tempat; ubah tanda tangan/perilakunya hanya bersama semua pemanggil.

### `CloudSync.upload()`

- **Jenis:** method (async)
- **Lokasi:** `src/cloud/CloudSync.ts` baris 189–218
- **Tujuan:** Unggah save perangkat ke akun (jika berubah sejak unggahan terakhir). _(dari komentar kode)_
- **Mengembalikan:** `Promise<boolean>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `force` | _(disimpulkan)_ | `false` |

- **Memanggil:** `authErrorMessage`, `cloudSeal`, `emit`, `exportText`, `max`, `round`, `submitScore`, `summarize`, `toISOString`, `uploadSave`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.askConflict (≈)`, `src/cloud/CloudSync.ts:CloudSync.constructor (≈)`, `src/cloud/CloudSync.ts:CloudSync.reconcile (≈)`, `src/cloud/CloudSync.ts:CloudSync.schedule (≈)`, `src/cloud/CloudSync.ts:CloudSync.signOut (≈)`, `src/ui/AccountPanel.ts:openAccountPanel (≈)`
- **Risiko perubahan:** SEDANG — beberapa pemanggil ikut terdampak.

### `CloudSync.submitScore()`

- **Jenis:** method (private) (async)
- **Lokasi:** `src/cloud/CloudSync.ts` baris 227–249
- **Tujuan:** Kirim rekor ke leaderboard dari save terbaru. Dilewati jika belum punya username atau save pernah diubah di luar game. Nilai yang dikirim = maksimum dengan rekor sebelumnya. _(dari komentar kode)_
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |

- **Memanggil:** `getScore`, `max`, `scoreFromSave`, `submitScore`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.setUsername (≈)`, `src/cloud/CloudSync.ts:CloudSync.upload (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.leaderboard()`

- **Jenis:** method (async)
- **Lokasi:** `src/cloud/CloudSync.ts` baris 252–262
- **Tujuan:** ---------- Leaderboard ---------- _(dari komentar kode)_
- **Mengembalikan:** `Promise<{ rows: import('./firebase').ScoreRow[]; mine: import('./firebase').ScoreDoc | null; myRank: number | null }>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `field` | `import('./firebase').ScoreField` | — |

- **Memanggil:** `find`, `getScore`, `load`, `rankOf`, `topScores`
- **Dipanggil oleh:** `src/ui/LeaderboardPanel.ts:openLeaderboard (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.localTampered()`

- **Jenis:** method
- **Lokasi:** `src/cloud/CloudSync.ts` baris 265–268
- **Tujuan:** Save di perangkat sedang ditandai diubah di luar game (tidak bisa masuk leaderboard). _(dari komentar kode)_
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `Boolean`, `exportText`, `scoreFromSave`
- **Dipanggil oleh:** `src/ui/LeaderboardPanel.ts:openLeaderboard (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.reconcile()`

- **Jenis:** method (async)
- **Lokasi:** `src/cloud/CloudSync.ts` baris 271–311
- **Tujuan:** Setelah login: samakan save perangkat & akun. _(dari komentar kode)_
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `askConflict`, `authErrorMessage`, `cloudSeal`, `downloadSave`, `emit`, `exportText`, `notify`, `summarize`, `toISOString`, `tr`, `upload`, `useCloud`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.load (≈)`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.useCloud()`

- **Jenis:** method (private)
- **Lokasi:** `src/cloud/CloudSync.ts` baris 313–322
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `text` | `string` | — |

- **Memanggil:** `emit`, `importText`, `notify`, `tr`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.askConflict (≈)`, `src/cloud/CloudSync.ts:CloudSync.reconcile (≈)`
- **Event:** emit `cloud:save-replaced` (baris 318)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `CloudSync.askConflict()`

- **Jenis:** method (private)
- **Lokasi:** `src/cloud/CloudSync.ts` baris 324–353
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `local` | `ReturnType<typeof SaveSystem.summarize>` | — |
| `cloud` | `{ day: number; money: number; savedAt: string }` | — |
| `cloudText` | `string` | — |

- **Memanggil:** `emit`, `formatRupiah`, `line`, `locale`, `openModal`, `toISOString`, `toLocaleString`, `tr`, `upload`, `useCloud`, `when`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.reconcile (≈)`
- **Event:** emit `game:return-to-menu` (baris 343)
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/cloud/config.ts`

### `cloudConfigured()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/cloud/config.ts` baris 10–12
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `boolean`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `Boolean`
- **Dipanggil oleh:** `src/cloud/CloudSync.ts:CloudSync.available`, `src/cloud/CloudSync.ts:CloudSync.constructor`
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

## `src/cloud/firebase.ts`

### `toUser()`

- **Jenis:** function
- **Lokasi:** `src/cloud/firebase.ts` baris 38–41
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `CloudUser | null`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `u` | `User | null` | — |

- **Memanggil:** `some`
- **Dipanggil oleh:** `src/cloud/firebase.ts:watchUser`
- **Risiko perubahan:** RENDAH — fungsi internal file ini.

### `watchUser()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/cloud/firebase.ts` baris 43–49
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `() => void`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `cb` | `(u: CloudUser | null) => void` | — |

- **Memanggil:** `cb`, `off`, `onAuthStateChanged`, `then`, `toUser`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `signInGoogle()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `src/cloud/firebase.ts` baris 51–59
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `matchMedia`, `setCustomParameters`, `signInWithPopup`, `signInWithRedirect`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `signInEmail()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `src/cloud/firebase.ts` baris 61–64
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `email` | `string` | — |
| `password` | `string` | — |

- **Memanggil:** `signInWithEmailAndPassword`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `signUpEmail()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `src/cloud/firebase.ts` baris 66–69
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `email` | `string` | — |
| `password` | `string` | — |

- **Memanggil:** `createUserWithEmailAndPassword`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `resetPassword()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `src/cloud/firebase.ts` baris 71–74
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `email` | `string` | — |

- **Memanggil:** `sendPasswordResetEmail`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `logOut()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `src/cloud/firebase.ts` baris 76–78
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

_Tidak menerima parameter._

- **Memanggil:** `signOut`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `downloadSave()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `src/cloud/firebase.ts` baris 90–93
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<CloudSaveDoc | null>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `uid` | `string` | — |

- **Memanggil:** `data`, `doc`, `exists`, `getDoc`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `uploadSave()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `src/cloud/firebase.ts` baris 95–97
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `uid` | `string` | — |
| `data` | `CloudSaveDoc` | — |

- **Memanggil:** `doc`, `serverTimestamp`, `setDoc`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `getScore()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `src/cloud/firebase.ts` baris 115–118
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<ScoreDoc | null>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `uid` | `string` | — |

- **Memanggil:** `data`, `doc`, `exists`, `getDoc`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `submitScore()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `src/cloud/firebase.ts` baris 120–122
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `uid` | `string` | — |
| `score` | `ScoreDoc` | — |

- **Memanggil:** `doc`, `serverTimestamp`, `setDoc`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `topScores()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `src/cloud/firebase.ts` baris 124–127
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<ScoreRow[]>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `field` | `ScoreField` | — |
| `n` | _(disimpulkan)_ | `50` |

- **Memanggil:** `collection`, `data`, `getDocsFromServer`, `limit`, `map`, `orderBy`, `query`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `rankOf()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `src/cloud/firebase.ts` baris 130–133
- **Tujuan:** Peringkat (1 = teratas) untuk nilai tertentu: jumlah skor yang lebih tinggi + 1. _(dari komentar kode)_
- **Mengembalikan:** `Promise<number>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `field` | `ScoreField` | — |
| `value` | `number` | — |

- **Memanggil:** `collection`, `data`, `getCountFromServer`, `query`, `where`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `getProfile()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `src/cloud/firebase.ts` baris 141–146
- **Tujuan:** _Tidak ada komentar; lihat isi fungsi. Nama menjelaskan perannya._ (PARTIALLY VERIFIED)
- **Mengembalikan:** `Promise<Profile | null>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `uid` | `string` | — |

- **Memanggil:** `data`, `doc`, `exists`, `getDoc`, `toMillis`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `claimUsername()`

- **Jenis:** function (async) · diekspor
- **Lokasi:** `src/cloud/firebase.ts` baris 152–161
- **Tujuan:** Pasang / ganti username. Keunikan dijamin dokumen `usernames/{huruf_kecil}` (aturan Firestore melarang dua akun memakai nama yang sama); nama lama dilepas dalam batch yang sama. _(dari komentar kode)_
- **Mengembalikan:** `Promise<void>`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `uid` | `string` | — |
| `username` | `string` | — |
| `previous` | `string | null` | — |

- **Memanggil:** `assign`, `commit`, `data`, `delete`, `doc`, `exists`, `getDoc`, `serverTimestamp`, `set`, `toLowerCase`, `writeBatch`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

### `authErrorMessage()`

- **Jenis:** function · diekspor
- **Lokasi:** `src/cloud/firebase.ts` baris 164–185
- **Tujuan:** Pesan error Firebase dalam bahasa pemain. _(dari komentar kode)_
- **Mengembalikan:** `string`
- **Parameter:**

| Parameter | Tipe | Default |
|---|---|---|
| `error` | `unknown` | — |

- **Memanggil:** `tr`
- **Dipanggil oleh:** _tidak ditemukan pemanggil langsung (bisa dipanggil lewat callback, event, Phaser, atau hanya dari test)_
- **Risiko perubahan:** RENDAH–SEDANG — periksa pemanggil di daftar sebelum mengubah.

