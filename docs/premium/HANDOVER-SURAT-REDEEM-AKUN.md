# Handover: Kotak Surat, Kode Redeem & Satu Perangkat Aktif

> Untuk dikerjakan di Claude Code. Baca sampai habis sebelum mengubah kode.
> Repo `altana-afk/juragan-angkringan`, branch `main` (dasar: commit `af8958b`, versi **0.28.0**, Toko Dinamis selesai).
> Pemilik: Altana (bukan programmer profesional). Komunikasi, komentar kode, dan teks UI dalam **bahasa Indonesia**
> (teks UI juga diterjemahkan ke Inggris di `src/i18n/en/`). Target rilis: **0.29.0**.

## 0. Keputusan Altana (final)

| # | Keputusan |
| --- | --- |
| D1 | Satu akun = **satu perangkat aktif**. Perangkat terbaru yang masuk/menekan Lanjutkan/Mulai Baru menjadi pemegang akun. Perangkat lama punya tombol **"Main di perangkat ini"** untuk mengambil alih (tanpa harus keluar akun). |
| D2 | Hadiah season (Free & Paid) yang belum diklaim **pindah ke kotak surat begitu season berakhir dan season baru dimulai**, bisa diklaim **30 hari**, lalu hangus. Masa klaim 7 hari (K4 di `RENCANA-0.27.md`) **dihapus**. |
| D3 | Kotak surat & kode redeem dikelola dari **halaman admin**. |
| D4 | **Keluar akun** = progres diunggah dulu, lalu save lokal **dihapus bersih** (perangkat jadi tamu dengan permainan kosong). |
| D5 | Save yang dipakai selalu **yang terakhir terunggah ke server** (tidak ada lagi dialog konflik antar perangkat). |

## 1. Bagian A — Satu perangkat aktif (kerjakan PERTAMA, paling berisiko)

### 1.1 Kondisi sekarang (pelajari dulu)

- `src/cloud/CloudSync.ts`: revisi, antrean offline, dialog tautan Kondisi A/B, **dialog konflik** (`status 'conflict'`),
  `signOut()` hanya mengunggah lalu logout (save lokal **tetap**), `deviceId()` (`juragan-angkringan:device`).
- `src/cloud/syncState.ts`: `planLogin` (`link-*`, `push`, `pull`, `conflict`), `SyncStatus`.
- `src/cloud/firebase.ts`: `downloadSave`, `commitSave` (transaksi + `rev`), `logOut`.
- `firestore.rules`: `saves/{uid}` (pemilik, `validSave`, `validRev`).
- `src/scenes/MainMenuScene.ts`: `startGame('new' | 'continue')`.
- Tes: `tests/cloudSync.test.ts`, emulator aturan `tools/firestore-rules/`.
- Dokumen: `docs/premium/AKUN-CLOUD-SAVE.md`.

### 1.2 Rancangan

**Kunci sesi** di Firestore: dokumen `sessions/{uid}` = `{ deviceId, claimedAt (serverTimestamp), label }`
(`label` = nama perangkat ringkas, mis. "Chrome · Windows", hanya untuk pesan).

- **Mengambil kunci** (`claimSession()`): saat login berhasil, saat menekan **Lanjutkan/Mulai Baru**, dan saat menekan
  **"Main di perangkat ini"**. Urutan wajib:
  1. tulis `sessions/{uid}` = perangkat ini;
  2. **unduh save terbaru** dari server dan pakai (cadangkan save lokal lama ke `CLOUD_BACKUP_KEY` dulu);
  3. baru masuk permainan.
- **Memantau kunci**: `onSnapshot(sessions/{uid})` selama login. Bila `deviceId` ≠ perangkat ini:
  hentikan autosave & unggahan, simpan status `'taken'`, **kembalikan ke main menu**, tampilkan pesan
  *"Akunmu sedang dipakai di perangkat lain (label). Progres di perangkat ini tidak disimpan ke akun."*
- **Di main menu saat status `'taken'`**: tombol Lanjutkan & Mulai Baru tetap tampil, tapi menekannya memunculkan
  dialog larangan: *"Akun sedang dipakai di perangkat lain."* dengan tombol **"Main di perangkat ini"** (ambil alih →
  perangkat lain gantian ditendang) dan **"Keluar akun"**.
- **Aturan Firestore** (penjaga utama, bukan hanya UI): `saves/{uid}` hanya boleh ditulis bila
  `get(/databases/$(database)/documents/sessions/$(uid)).data.deviceId == request.resource.data.device`.
  Tambahkan `device` ke dokumen save (sudah ada `deviceId()` di klien). `sessions/{uid}`: hanya pemilik yang
  boleh membaca/menulis, field terbatas (`deviceId` string ≤ 64, `label` ≤ 60, `claimedAt == request.time`).
  Akun lama tanpa dokumen `sessions`: tulisan save pertama boleh bila sesi belum ada **dan** klien membuat sesi
  dalam batch yang sama (atau wajibkan `claimSession()` sebelum unggahan pertama).
- **Kode skor leaderboard** (`scores/{uid}`) ikut aturan yang sama bila ditulis dari perangkat (cek `submitScore`).
- **Hapus dialog konflik**: dengan satu penulis, `planLogin` cukup: tamu+akun kosong → unggah; tamu+akun berisi →
  dialog Kondisi B yang sudah ada (LANJUTKAN/BATALKAN); sudah tertaut → **selalu pakai save server** saat mengambil
  kunci. Hapus status `'conflict'` beserta dialog & teksnya (ingat terjemahan EN & `tests/i18n.test.ts`).
  `RevisionConflict` tetap dipakai sebagai pengaman: bila tetap terjadi → perlakukan sebagai "kunci diambil
  perangkat lain".
- **Offline**: perangkat yang sedang memegang kunci tetap bisa bermain offline (antrean unggahan seperti sekarang).
  Bila saat online kembali ternyata kunci sudah diambil perangkat lain → progres offline **tidak** diunggah;
  simpan sebagai cadangan lokal dan tampilkan pesan (jangan diam-diam hilang).
- **Biaya**: tidak ada heartbeat. Tulisan hanya saat mengambil kunci; listener hanya membaca saat berubah.

### 1.3 Keluar akun (D4)

`signOut()` baru:
1. Bila tertaut & ada perubahan: unggah. Bila gagal/offline → dialog: *"Progres sejak (waktu) belum tersimpan ke
   akun. Tetap keluar? Progres itu akan hilang dari perangkat ini."* (Batal / Tetap keluar).
2. Hapus dari localStorage: save utama, cadangan (`CLOUD_BACKUP_KEY`), meta sinkron (`SYNC_META_KEY`), cache akun
   premium (dompet/Monthly Pass/kotak surat milik akun), antrean penutupan hari. **Jangan** hapus pengaturan
   (bahasa, audio, grafis) & `deviceId`.
3. Bila perangkat ini pemegang kunci: hapus/kosongkan `sessions/{uid}` (agar tidak ada yang "terkunci" percuma).
4. Logout Firebase, kembali ke main menu sebagai tamu (permainan kosong).
Cari semua kunci localStorage yang terkait akun (`grep -rn "juragan-angkringan:" src`) dan buat satu fungsi
`clearAccountData()` yang terdokumentasi, plus tes yang memastikan pengaturan tidak ikut terhapus.

### 1.4 Tes wajib (Bagian A)

- Unit (`tests/cloudSync.test.ts` dengan Firebase tiruan): ambil kunci → unduh save terbaru dipakai; kunci diambil
  perangkat lain → autosave berhenti, event "taken"; Lanjutkan saat "taken" → ditolak; "Main di perangkat ini" →
  kunci kembali + save terbaru; offline lalu kunci diambil → progres offline tidak diunggah tapi dicadangkan;
  logout → semua data akun lokal terhapus, pengaturan tetap; logout offline → butuh konfirmasi.
- Aturan Firestore (`tools/firestore-rules/rules.test.mjs`, dijalankan Altana dengan emulator): tulis save dari
  perangkat bukan pemegang kunci → **ditolak**; pemegang → boleh; orang lain menulis `sessions/{uid}` → ditolak.
- Uji manual dua tab browser (catat langkahnya di dokumen).

## 2. Bagian B — Kotak surat

### 2.1 Data (migrasi D1 `0007_mailbox_redeem.sql`)

```sql
CREATE TABLE IF NOT EXISTS mail (
  id          TEXT PRIMARY KEY,              -- 'M-<acak>'
  audience    TEXT NOT NULL CHECK (audience IN ('all','uids')),
  title       TEXT NOT NULL,                 -- JSON {"id","en"}
  body        TEXT NOT NULL,                 -- JSON {"id","en"} (teks biasa, tanpa HTML)
  contents    TEXT NOT NULL DEFAULT '[]',    -- JSON OfferContent[] (boleh kosong = pengumuman)
  starts_at   INTEGER NOT NULL,
  expires_at  INTEGER,                       -- NULL = tidak kedaluwarsa
  new_accounts INTEGER NOT NULL DEFAULT 1,   -- 'all': 1 = akun yang dibuat setelah kirim juga menerima
  created_at  INTEGER NOT NULL,
  revoked_at  INTEGER                        -- ditarik admin (yang sudah diklaim tetap)
);
CREATE TABLE IF NOT EXISTS mail_targets (    -- hanya untuk audience 'uids'
  mail_id TEXT NOT NULL, uid TEXT NOT NULL, PRIMARY KEY (mail_id, uid)
);
CREATE TABLE IF NOT EXISTS mail_state (      -- dibuat saat dibaca/diklaim/dihapus pemain
  mail_id TEXT NOT NULL, uid TEXT NOT NULL,
  read_at INTEGER, claimed_at INTEGER, deleted_at INTEGER, stamp TEXT,
  PRIMARY KEY (mail_id, uid)
);
```

Akun "dibuat setelah kirim" untuk `new_accounts = 0`: bandingkan dengan waktu pertama akun muncul di
`premium_accounts` (atau simpan `created_at` akun bila belum ada).

### 2.2 Surat sistem (otomatis, tidak disimpan di tabel)

Dihitung server saat `GET /v1/mail` dari jadwal season (`src/premium/monthly.ts`):
- **"Season N berakhir 3 hari lagi"** (tampil H-3 sampai season berakhir) — hanya pengumuman.
- **"Season N+1 dimulai"** (7 hari pertama season baru) — pengumuman.
- **"Hadiah Season N yang belum diklaim"** (D2): tampil sejak season N berakhir sampai **+30 hari**, berisi daftar
  hadiah yang masih bisa diklaim (`availableRewards` season N: Free, dan Paid bila memiliki Monthly Pass season N).
  Klaim → operasi `mp_claim` yang sudah ada (satu per hadiah; "Klaim semua" mengulang) — **tidak** menyalin hadiah ke
  tabel surat, supaya tidak ada dua jalur hadiah untuk satu level.

Perubahan Monthly Pass untuk D2:
- `MONTHLY_SEASON.claimGraceDays` 7 → **30**; `seasonInfo().claimUntil` = akhir + 30 hari.
- `MonthlyPassPanel`: hapus banner/tampilan "masa klaim season lalu"; ganti dengan tautan "Hadiah season lalu ada di
  Kotak Surat" bila ada.
- Perbarui teks yang menyebut "7 hari" (UI, `MONTHLY-PASS.md`, `HADIAH-SEASON.md`, tes `tests/monthlyPass.test.ts`).
- `server/payments/src/monthly.ts` `view()`: `previous` tetap dikirim (dipakai surat).

### 2.3 Klaim surat

Operasi akun baru `{ type: 'mail_claim', mailId }` di `src/premium/ops.ts` (ikuti pola `offer_claim`):
server memastikan surat berlaku untuk akun ini, belum kedaluwarsa/ditarik, belum diklaim; kredit isi
(diamond/item/booster/tema ke dompet, `cash` kembali di outcome → game memasukkan ke save **sekali** lewat
`applyEffect` + `appliedOps`); tulis `mail_state.claimed_at` dalam commit yang sama (pola stamp). Mode tamu: tolak.

### 2.4 API

| Rute | Siapa | Isi |
| --- | --- | --- |
| `GET /v1/mail` | login | Surat aktif (biasa + sistem), status baca/klaim, jumlah belum dibaca |
| `POST /v1/mail/:id/read` | login | Tandai dibaca |
| `POST /v1/mail/:id/delete` | login | Sembunyikan (hanya surat tanpa hadiah atau yang sudah diklaim) |
| `POST /v1/account/ops` | login | `mail_claim` |
| `GET/POST /v1/admin/mail…` | admin | daftar, kirim (semua / daftar UID, boleh tempel banyak UID), pratinjau, tarik, statistik (terkirim, dibaca, diklaim) |

### 2.5 UI game

- Ikon surat di HUD (dekat ikon kabar/diamond) dengan **badge angka belum dibaca**; juga di Menu Jeda.
- Panel **Kotak Surat**: daftar (judul, tanggal, ikon hadiah, "Baru"), detail surat (isi + daftar hadiah + tombol
  **Klaim**), **"Klaim semua"**, sisa waktu kedaluwarsa. Tamu: ajakan masuk akun.
- Desain bersih & lega di ponsel (daftar satu kolom, detail sebagai lembar penuh), dua kolom di desktop
  (daftar kiri, detail kanan). Semua warna pakai variabel tema (`--c-*`, `--c-btn-*`).

## 3. Bagian C — Kode redeem

### 3.1 Data (migrasi yang sama, 0007)

```sql
CREATE TABLE IF NOT EXISTS redeem_codes (
  code        TEXT PRIMARY KEY,              -- huruf besar, tanpa spasi; disimpan apa adanya (bukan rahasia tingkat tinggi)
  batch_id    TEXT,                          -- kode unik hasil "buat N kode" berbagi batch
  kind        TEXT NOT NULL CHECK (kind IN ('shared','single')),
  contents    TEXT NOT NULL,                 -- JSON OfferContent[]
  title       TEXT NOT NULL,                 -- JSON {"id","en"} (judul surat hadiah)
  max_uses    INTEGER,                       -- 'shared': batas total (NULL = tanpa batas); 'single': 1
  starts_at   INTEGER, expires_at INTEGER,
  active      INTEGER NOT NULL DEFAULT 1,
  created_at  INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS redeem_uses (
  code TEXT NOT NULL, uid TEXT NOT NULL, used_at INTEGER NOT NULL, mail_id TEXT NOT NULL,
  PRIMARY KEY (code, uid)
);
```

### 3.2 Alur

`POST /v1/redeem { code }` (login): normalisasi (huruf besar, buang spasi/strip), cek ada, aktif, masa berlaku,
`max_uses` belum habis (hitung di batch atomik), akun belum pernah memakai (PK `code, uid`). Bila lolos →
**buat surat pribadi** berisi hadiah kode itu (judul dari kode) dan catat `redeem_uses` dalam **satu batch**.
Jawaban: "Kode berhasil! Hadiah dikirim ke Kotak Surat." Hadiah diklaim lewat surat (satu jalur hadiah).

**Anti tebak**: rate limit `redeem:<uid>` 5 percobaan gagal / 10 menit dan `redeem-ip:<ip>` 20 / 10 menit
(pakai `hitRateLimit`); pesan gagal seragam ("Kode tidak valid atau sudah tidak berlaku") kecuali "sudah kamu
pakai". Kode unik dibuat dari alfabet tanpa huruf mirip (tanpa O/0/I/1), panjang ≥ 10, `crypto.getRandomValues`.

### 3.3 Admin & UI

- Admin tab **"Kode Redeem"**: buat kode bersama (ketik sendiri), buat **N kode unik** (unduh CSV), isi hadiah
  (editor isi yang sama dengan Penawaran), masa berlaku, batas, aktif/nonaktif, daftar pemakai.
- Game: kolom **"Masukkan kode"** di panel Akun dan di Kotak Surat (huruf besar otomatis, tombol Tukar, pesan hasil).

## 4. Keamanan & data

- Semua hadiah/klaim **hanya** diputuskan server; idempoten (PK, `INSERT OR IGNORE`, stamp, `claimed_at IS NULL`).
- Teks surat ditampilkan sebagai **teks**, jangan `innerHTML` (cegah HTML dari admin/kode merusak UI).
- Hapus akun (`deleteAccountData`): hapus `mail_state`, `mail_targets` milik akun, surat pribadinya; `redeem_uses`
  dihapus atau dianonimkan (bukan catatan keuangan).
- Rate limit untuk rute baru; semua tindakan admin tercatat di `admin_log`.

## 5. Langkah kerja (satu commit per langkah, `npm run check` setiap langkah)

1. **A1** Kunci sesi: `sessions/{uid}`, `claimSession`, listener, status `'taken'`, aturan Firestore + tes emulator.
2. **A2** Main menu & dialog "Main di perangkat ini", hapus dialog konflik, tes.
3. **A3** Keluar akun bersih (`clearAccountData`) + konfirmasi offline + tes.
4. **B1** Migrasi 0007 + repo (Memory & D1) + tes.
5. **B2** Server kotak surat: `GET /v1/mail`, surat sistem, `mail_claim`, D2 (grace 30 hari) + tes.
6. **B3** Admin kotak surat + tes.
7. **B4** UI Kotak Surat di game + badge HUD; ubah Monthly Pass panel (D2) + tes.
8. **C1** Server & admin kode redeem + tes (termasuk anti tebak & balapan `max_uses`).
9. **C2** UI tukar kode di game.
10. Dokumentasi: perbarui `AKUN-CLOUD-SAVE.md`, `MONTHLY-PASS.md`, `HADIAH-SEASON.md`, `ADMIN.md`; dokumen baru
    `KOTAK-SURAT-REDEEM.md`; changelog **0.29.0** (ID & EN); `docs/PROGRESS.md`.
11. Deploy: `firebase deploy --only firestore:rules` (**wajib bersamaan** dengan game baru — game lama tanpa `device`
    di save akan ditolak aturan baru; siapkan masa transisi: aturan menerima save tanpa `device` selama X hari, atau
    paksa muat ulang); `cd server/payments && npm run deploy:production` (migrasi 0007). Produksi = minta izin Altana.

## 6. Catatan untuk Claude Code

- Altana di Windows (`D:\Ada proyek\juragan-angkringan`, PowerShell). Pastikan branch `main` sebelum mulai.
- Midtrans produksi belum aktif (`PURCHASES_ENABLED="false"`). Tidak memengaruhi fitur ini.
- Season 1 sedang berjalan sejak 14 Des 2026; jangan ubah `epochMs`. Perubahan D2 berlaku untuk Season 1 juga
  (berakhir 13 Jan 2027 → hadiahnya masuk kotak surat).
- Jangan baca/stage `.env`/`.env.local`; jangan taruh rahasia di frontend.
- Ikuti instruksi proyek: UI bersih & tidak ramai di ponsel, versi desktop relevan; cek tampilan 390×844 & 1280×800.
- Dokumen terkait: `AKUN-CLOUD-SAVE.md`, `MONTHLY-PASS.md`, `HADIAH-SEASON.md`, `ADMIN.md`, `TOKO-DINAMIS.md`.

## 7. Prompt pembuka untuk Claude Code

```
Baca docs/premium/HANDOVER-SURAT-REDEEM-AKUN.md sampai habis, lalu pelajari file yang disebut di bagian 1.1, 2 dan 3.
Kerjakan langkah 1–10 di bagian 5 berurutan, satu commit per langkah, jalankan npm run check setiap langkah.
Mulai dari Bagian A (akun). Jelaskan ke saya dalam bahasa Indonesia yang sederhana, dan tanyakan dulu sebelum
deploy aturan Firestore atau deploy produksi.
```
