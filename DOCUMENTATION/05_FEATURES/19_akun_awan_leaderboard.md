# Akun, Simpan di Awan & Leaderboard (Firebase)

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED (kode); PARTIALLY VERIFIED (perilaku server Firebase tidak diuji langsung)** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Fitur opsional: pemain bisa login (Google atau email) untuk menyimpan save di awan dan tampil di papan peringkat. Tanpa konfigurasi Firebase, tombol Akun disembunyikan dan game tetap memakai save lokal.

## 2. Cara pemain menggunakannya

Menu utama → **Akun**: login, pilih username (unik, ada jeda ganti), unggah/ambil save, lihat leaderboard.

## 3. Cara kerja di dalam kode (penjelasan teknis)

`cloudConfigured()` (cloud/config.ts:10) membaca variabel build `VITE_FIREBASE_*`. Modul Firebase dimuat hanya saat dibutuhkan (`import()` dinamis di `CloudSync.load()`). Save diunggah ke koleksi Firestore `saves/{uid}` dengan segel SHA-256 `cloudSeal()`; aturan `firestore.rules` menolak dokumen tanpa segel cocok dan angka tak masuk akal. Leaderboard di `scores/{uid}` (`submitScore`, `topScores`, `rankOf`), username unik via dokumen `usernames/{huruf_kecil}`. `reconcile()` menyamakan save perangkat & akun setelah login; bila save perangkat diganti, event `cloud:save-replaced` membuat menu utama menggambar ulang tombol.

## 4. Alur dari awal sampai akhir

```mermaid
flowchart TD
  A{cloudConfigured: VITE_FIREBASE_* terisi?} -- tidak --> Z[Tombol Akun disembunyikan]
  A -- ya --> B[Menu utama → Akun → login]
  B --> C[CloudSync.load: import firebase dinamis]
  C --> D[username unik: usernames/huruf_kecil]
  C --> E[reconcile: bandingkan save perangkat & akun]
  E -->|save akun dipakai| F[SaveSystem.importText → cadangan lama] --> G[cloud:save-replaced → tombol menu digambar ulang]
  H[save:completed] --> H2[schedule: tunggu 30 dtk — UPLOAD_EVERY_MS] --> I[upload: saves/uid + cloudSeal SHA-256<br/>hanya bila isi berubah]
  I --> J{firestore.rules: segel cocok & angka wajar?}
  J -- ya --> K[tersimpan]
  J -- tidak --> L[ditolak]
  K --> N[submitScore scores/uid<br/>ditolak bila tampered / segel rusak] --> O[LeaderboardPanel: topScores, rankOf]
```

## 5. Data yang dipakai & dihasilkan

Firestore: `saves`, `scores`, `users`, `usernames`. LocalStorage: `juragan-angkringan:akun`.

## 6. Hubungan dengan sistem lain

SaveSystem (`exportText`, `importText`, `summarize`), saveSeal.

## 7. UI & aset terkait

`AccountPanel`, `LeaderboardPanel` (dari menu utama).

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Error Firebase diterjemahkan `authErrorMessage()`. Save `tampered` tidak boleh masuk leaderboard (`scoreFromSave` mengembalikan null).

## 9. Potensi bug & risiko perubahan

Mengubah `SEAL_SALT` membuat semua save awan lama ditolak aturan Firestore (aturan memakai salt yang sama tertulis di `firestore.rules`).

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/cloud/CloudSync.ts` | 355 | — | main, AccountPanel, LeaderboardPanel, MainMenuUI, saveSystem.extra.test |
| `src/cloud/firebase.ts` | 186 | Firebase (dimuat hanya saat dibutuhkan, lewat import dinamis) — login Google / email dan penyimpanan save di Firestore: koleksi `saves`, dokumen = uid pemain. | CloudSync, LeaderboardPanel |
| `src/cloud/config.ts` | 13 | Konfigurasi Firebase dari variabel build (VITE_FIREBASE_*). Kosong = fitur akun disembunyikan. | CloudSync, firebase |
| `src/ui/AccountPanel.ts` | 203 | — | MainMenuScene, LeaderboardPanel, MainMenuUI |
| `src/ui/LeaderboardPanel.ts` | 115 | — | MainMenuUI |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `scoreFromSave()` | `src/cloud/CloudSync.ts`:23 | Rekor leaderboard dari teks save; null jika save ditandai diubah di luar game. |
| `usernameProblem()` | `src/cloud/CloudSync.ts`:41 | Alasan username ditolak, atau null jika boleh. |
| `CloudSync.constructor()` | `src/cloud/CloudSync.ts`:69 | — |
| `CloudSync.setUI()` | `src/cloud/CloudSync.ts`:86 | — |
| `CloudSync.onChange()` | `src/cloud/CloudSync.ts`:90 | — |
| `CloudSync.load()` | `src/cloud/CloudSync.ts`:100 | Muat modul Firebase (sekali). |
| `CloudSync.signInGoogle()` | `src/cloud/CloudSync.ts`:125 | — |
| `CloudSync.signInEmail()` | `src/cloud/CloudSync.ts`:128 | — |
| `CloudSync.resetPassword()` | `src/cloud/CloudSync.ts`:132 | — |
| `CloudSync.signOut()` | `src/cloud/CloudSync.ts`:135 | — |
| `CloudSync.errorText()` | `src/cloud/CloudSync.ts`:139 | — |
| `CloudSync.setUsername()` | `src/cloud/CloudSync.ts`:166 | — |
| `CloudSync.upload()` | `src/cloud/CloudSync.ts`:189 | Unggah save perangkat ke akun (jika berubah sejak unggahan terakhir). |
| `CloudSync.leaderboard()` | `src/cloud/CloudSync.ts`:252 | ---------- Leaderboard ---------- |
| `CloudSync.localTampered()` | `src/cloud/CloudSync.ts`:265 | Save di perangkat sedang ditandai diubah di luar game (tidak bisa masuk leaderboard). |
| `CloudSync.reconcile()` | `src/cloud/CloudSync.ts`:271 | Setelah login: samakan save perangkat & akun. |
| `watchUser()` | `src/cloud/firebase.ts`:43 | — |
| `signInGoogle()` | `src/cloud/firebase.ts`:51 | — |
| `signInEmail()` | `src/cloud/firebase.ts`:61 | — |
| `signUpEmail()` | `src/cloud/firebase.ts`:66 | — |
| `resetPassword()` | `src/cloud/firebase.ts`:71 | — |
| `logOut()` | `src/cloud/firebase.ts`:76 | — |
| `downloadSave()` | `src/cloud/firebase.ts`:90 | — |
| `uploadSave()` | `src/cloud/firebase.ts`:95 | — |
| `getScore()` | `src/cloud/firebase.ts`:115 | — |
| `submitScore()` | `src/cloud/firebase.ts`:120 | — |
| `topScores()` | `src/cloud/firebase.ts`:124 | — |
| `rankOf()` | `src/cloud/firebase.ts`:130 | Peringkat (1 = teratas) untuk nilai tertentu: jumlah skor yang lebih tinggi + 1. |
| `getProfile()` | `src/cloud/firebase.ts`:141 | — |
| `claimUsername()` | `src/cloud/firebase.ts`:152 | Pasang / ganti username. Keunikan dijamin dokumen `usernames/{huruf_kecil}` (aturan Firestore melarang dua akun memakai nama yang sama); nama lama dilepas dalam batch yan |
| `authErrorMessage()` | `src/cloud/firebase.ts`:164 | Pesan error Firebase dalam bahasa pemain. |
| `cloudConfigured()` | `src/cloud/config.ts`:10 | — |
| `openAccountPanel()` | `src/ui/AccountPanel.ts`:10 | Panel Akun: login Google / email agar progres tersimpan di akun dan bisa dilanjutkan di perangkat lain. Tanpa login, permainan tetap menyimpan di perangkat ini saja. |
| `openLeaderboard()` | `src/ui/LeaderboardPanel.ts`:21 | Leaderboard: 3 kategori, 50 teratas, baris sendiri disorot + peringkatmu bila di luar 50 besar. |

### Event di file fitur

- on `save:completed` — `src/cloud/CloudSync.ts`:75
- on `game:return-to-menu` — `src/cloud/CloudSync.ts`:76
- addEventListener `visibilitychange` — `src/cloud/CloudSync.ts`:77
- emit `cloud:save-replaced` — `src/cloud/CloudSync.ts`:318
- emit `game:return-to-menu` — `src/cloud/CloudSync.ts`:343
- addEventListener `submit` — `src/ui/AccountPanel.ts`:49
- addEventListener `submit` — `src/ui/AccountPanel.ts`:140

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
