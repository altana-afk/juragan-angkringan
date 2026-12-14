# Kotak Surat & Kode Redeem (0.29.0)

Dokumen ini menjelaskan Kotak Surat dan Kode Redeem dalam bahasa sederhana: apa yang dilihat pemain, cara
mengurusnya dari halaman admin, dan cara kerjanya di server. Rancangan awal: [`HANDOVER-SURAT-REDEEM-AKUN.md`](HANDOVER-SURAT-REDEEM-AKUN.md).
Perubahan akun di versi yang sama (satu akun = satu perangkat aktif): [`AKUN-CLOUD-SAVE.md`](AKUN-CLOUD-SAVE.md).

---

## 1. Yang dilihat pemain

- **Ikon ✉️ di HUD** (di samping Kabar Kampung) dengan angka merah = surat belum dibaca. Juga ada di **Menu Jeda →
  Kotak Surat**. Pemain tanpa akun melihat ajakan masuk akun.
- **Daftar surat**: judul, tanggal, sisa waktu, ikon hadiah, tanda **Baru**. Membuka surat = menandainya dibaca.
- **Detail surat**: isi (teks biasa), daftar hadiah, tombol **Klaim** (atau **Klaim semua** untuk hadiah season),
  **Hapus** untuk pengumuman / surat yang hadiahnya sudah diklaim.
- **Klaim semua** di bagian atas mengklaim semua surat berhadiah satu per satu, berhenti di kegagalan pertama.
- **Masukkan kode** di bagian bawah Kotak Surat dan di panel **Akun**: huruf besar otomatis, tombol **Tukar**.
- Ponsel: satu kolom; surat yang dibuka tampil penuh dengan tombol "← Semua surat". Desktop (≥ 760px): daftar di kiri,
  isi di kanan.

## 2. Jenis surat

| Jenis | Id | Dibuat oleh | Hadiah diklaim lewat |
| --- | --- | --- | --- |
| Surat admin | `M-…` | Halaman admin, tab **Kotak Surat** | operasi akun `mail_claim` |
| Surat kode redeem | `R-…` | Server, saat pemain menukar kode | operasi akun `mail_claim` |
| Season berakhir 3 hari lagi | `S-end-N` | Otomatis dari jadwal season | – (pengumuman) |
| Season dimulai (7 hari pertama) | `S-start-N` | Otomatis | – |
| Hadiah season lalu belum diklaim | `S-rewards-N` | Otomatis, 30 hari setelah season berakhir | operasi `mp_claim` (sama dengan panel Monthly Pass) |

Surat sistem **tidak disimpan** di database: server menghitungnya dari jadwal season setiap kali daftar surat diminta.

### Hadiah season lalu (keputusan D2)

Hadiah Monthly Pass yang belum diklaim saat season berakhir **pindah ke Kotak Surat selama 30 hari**
(`MONTHLY_SEASON.claimGraceDays` = 30, sebelumnya 7 hari di panel Monthly Pass). Panel Monthly Pass sekarang hanya
menampilkan season berjalan dan tautan "Hadiah season lalu ada di Kotak Surat". Ini juga berlaku untuk Season 1
(berakhir 13 Jan 2027). Lewat 30 hari, hadiah hangus.

## 3. Mengirim surat (admin → tab Kotak Surat)

1. Pilih penerima: **Semua akun** (centang "akun yang dibuat setelah dikirim juga menerima" bila perlu) atau
   **Daftar UID** (tempel, dipisah baris/spasi/koma, maks. 5.000).
2. Isi judul & isi (Indonesia wajib, Inggris boleh kosong). Teks tampil apa adanya: HTML tidak dijalankan.
3. Hadiah boleh kosong (= pengumuman). Isinya sama dengan editor Penawaran: diamond, uang kas, Booster Pass, item, tema.
4. Waktu mulai (kosong = sekarang) dan kedaluwarsa (kosong = tanpa batas).
5. **Pratinjau**, lalu **Kirim** (ada konfirmasi).

Daftar surat menampilkan jumlah dibaca & diklaim. **Tarik** = surat hilang dari kotak surat pemain; hadiah yang sudah
diklaim tetap. Semua tindakan tercatat di Log admin.

## 4. Kode redeem (admin → tab Kode Redeem)

- **Kode bersama**: satu kode yang kamu ketik sendiri (mis. `JURAGAN2026`, 4–32 huruf/angka; spasi & strip dibuang),
  untuk banyak orang. Boleh diberi **batas total** pemakaian (kosong = tanpa batas).
- **Kode unik**: buat **N kode acak** sekali pakai (maks. 1.000 per pembuatan, 12 huruf tanpa O/0/I/1). Setelah dibuat,
  file **CSV langsung terunduh**: simpan baik-baik. Kode unik dikelompokkan per batch (`B-…`) di daftar.
- Setiap kode punya judul surat hadiah, isi hadiah (minimal 1), masa berlaku, dan tombol **Aktifkan / Nonaktifkan**.
- **Pemakai** menampilkan UID, waktu, dan id surat hadiahnya.

### Alur tukar kode

1. Pemain mengetik kode → `POST /v1/redeem {code}` (wajib login).
2. Server menormalkan kode (huruf besar, tanpa spasi/strip), lalu dalam **satu transaksi**: memeriksa kode aktif,
   masa berlaku, sisa batas pemakaian, dan akun belum pernah memakai kode itu; bila lolos, mencatat pemakaian dan
   membuat **surat pribadi** `R-…` berisi hadiah kode.
3. Pemain melihat "Kode berhasil! Hadiah dikirim ke Kotak Surat." lalu mengklaim hadiah dari surat itu.

Satu akun hanya bisa memakai satu kode sekali. Batas pemakaian diperiksa di dalam transaksi, jadi banyak pemain yang
menukar bersamaan tidak bisa melewati batas.

### Anti tebak

- Per akun: **5 percobaan gagal per 10 menit**. Lewat itu, semua percobaan ditolak sampai jendela berikutnya.
- Per IP: **20 percobaan per 10 menit**.
- Pesan gagal **seragam**: "Kode tidak valid atau sudah tidak berlaku." (kode tidak ada, nonaktif, belum mulai,
  kedaluwarsa, habis). Satu-satunya pesan lain: "Kode ini sudah kamu pakai."
- Kode unik dibuat dengan `crypto.getRandomValues` (32^12 kemungkinan).

## 5. Keamanan & data

- Semua hadiah diputuskan **server**. Game hanya meminta; klaim memakai kunci idempotensi dan dicatat tepat sekali
  (`mail_state.claimed_at`), uang kas masuk save tepat sekali (`appliedOps`).
- Teks surat selalu dipasang sebagai teks (bukan HTML).
- Rate limit: tulis surat (dibaca/hapus) 30/menit per akun; tukar kode seperti di atas; semua rute login 60/menit.
- **Hapus akun**: status surat, target surat, dan surat pribadi akun dihapus. Pemakaian kode **dianonimkan**
  (`uid` diganti `deleted:<id surat>`), tetap dihitung untuk batas pemakaian.
- Daftar surat terakhir disimpan di perangkat (`juragan-angkringan:surat`) supaya angka di HUD langsung tampil; dihapus
  saat keluar akun.

## 6. Server & file

Migrasi `server/payments/migrations/0007_mailbox_redeem.sql`: `mail`, `mail_targets`, `mail_state`,
`premium_accounts.created_at`, `redeem_codes`, `redeem_uses`.

| Rute | Isi |
| --- | --- |
| `GET /v1/mail` | Surat admin/redeem + surat sistem, jumlah belum dibaca |
| `POST /v1/mail/:id/read` · `/delete` | Tandai dibaca / sembunyikan |
| `POST /v1/account/ops` op `mail_claim` | Klaim hadiah surat admin/redeem |
| `POST /v1/redeem` | Tukar kode |
| `GET/POST /v1/admin/mail…` | Admin Kotak Surat |
| `GET/POST /v1/admin/redeem…` | Admin Kode Redeem |

| File | Isi |
| --- | --- |
| `src/premium/mail.ts` | Kontrak surat bersama (bentuk data, surat sistem, formulir admin) |
| `src/premium/redeem.ts` | Aturan kode bersama (normalisasi, alfabet, formulir admin, batas) |
| `src/premium/MailBox.ts` | Kotak Surat di game (muat, baca, klaim, hapus, tukar kode, salinan perangkat) |
| `src/ui/premium/MailPanel.ts`, `RedeemForm.ts` | Panel Kotak Surat & kolom kode |
| `server/payments/src/mail.ts`, `redeem.ts` | Layanan server |
| `server/payments/src/admin.ts`, `adminPage.ts` | Halaman admin |
| `tests/mailRepo`, `mailServer`, `mailAdmin`, `mailGame`, `redeem` `.test.ts` | Tes (Memory + SQLite sungguhan) |
