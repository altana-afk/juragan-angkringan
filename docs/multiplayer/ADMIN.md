# Kontrol Admin Multiplayer

Kamu (developer) punya kendali penuh atas semua room dan pemain lewat **panel admin terpisah**.
Panel ini tidak ikut dimuat pemain biasa, dan hak admin ditentukan **server**, bukan tombol tersembunyi.

Status: ✅ selesai & diuji lokal (6 Des 2026). Rencana awal disetujui 3 Des 2026.

## 1. Menjadikan akunmu admin (sekali saja)

1. Cari UID akunmu: Firebase Console → **Authentication** → **Users** → kolom *User UID* (akun yang kamu pakai di game).
2. Buka `server/multiplayer/wrangler.toml`, bagian `[env.dev.vars]`, lalu isi
   `ADMIN_UIDS = "UID_KAMU"` (beberapa admin: pisahkan dengan koma).
3. Jalankan `npm run mp:deploy`.

UID bukan rahasia (tidak bisa dipakai untuk masuk), jadi aman ditulis di `wrangler.toml`. Yang menentukan admin
adalah **token login Firebase yang diverifikasi server + UID ada di daftar**. Selain admin, semua alamat
`/api/admin/*` menjawab **404** (seolah tidak ada).

Lokal (`npm run mp:dev`, login dev): isi `ADMIN_UIDS=dev_admin` di `server/multiplayer/.dev.vars`, lalu masuk dengan nama dev `admin`.

## 2. Membuka panel

| Cara | Perintah | Alamat |
| --- | --- | --- |
| Dari komputer (paling mudah) | `npm run mp:admin` | http://localhost:5182 |
| Login dev lokal | `VITE_MP_DEV_AUTH=1 npm run mp:admin` (server: `npm run mp:dev`) | http://localhost:5182 |
| Build statis | `npm run mp:admin:build` → folder `dist-mp-admin/` | upload ke hosting mana pun |

Panel memakai `.env` / `.env.local` yang sama dengan game (`VITE_MP_API_URL`, `VITE_FIREBASE_*`).
Alamat panel harus ada di `ALLOWED_ORIGINS` server (`http://localhost:5182` sudah ditambahkan). Jika panel
di-upload ke hosting lain, tambahkan alamat itu (origin saja, tanpa path: `https://contoh.com`).

## 3. Yang bisa dilakukan

**Room** (daftar kiri di desktop / layar pertama di ponsel)
- **Buat room**: nama, maks. pemain (≤ 25), modal awal per pemain, password opsional. Tidak terkena batas jumlah room.
- **Hapus room**: harus mengetik nama room persis (dicek juga di server). Semua pemain diputus, room hilang dari lobby
  dan tidak bisa dimasuki. Data disimpan **7 hari di tab Arsip** (bisa **Pulihkan**), lalu dihapus permanen otomatis
  oleh Cron harian (03:17 UTC). Tombol "Hapus permanen arsip ≥ 7 hari" menjalankannya sekarang.
- **Log admin** per room: semua aksi admin (siapa, kapan, apa).

**Pemain** (ketuk pemain → lembar detail)
- Lihat: online/terakhir aktif, saldo, gudang, angkringan, plot & bangunan, 30 transaksi terakhir.
- **Uang**: tambah/kurangi (dengan catatan). Lewat ledger alasan `admin`; saldo tidak bisa minus.
- **Plot & bangunan**: beri plot gratis, lepas plot, ubah level bangunan (1–3), hapus bangunan.
- **Keluarkan**: *Putus saja* (boleh masuk lagi), *Larang 24 jam*, *Larang permanen* (slot anggota dikosongkan) — dengan
  alasan opsional yang terlihat pemain. *Cabut larangan* kapan saja. Larangan dicek server saat pemain menyambung.
- **Reset progres** (harus mengetik nama pemain): saldo kembali ke modal awal room; plot, bangunan, gudang, etalase,
  angkringan dikosongkan; kontrak dibatalkan dan escrow milik pemain lain dikembalikan. Satu transaksi.

**Event dunia** (tombol *Event dunia…* di detail room)
- Lihat event yang sedang berlangsung & akan datang (otomatis maupun buatan admin).
- **Picu event**: festival (pilih lokasi), hujan, kelangkaan / pasokan melimpah / pesanan besar (pilih barang), tarif
  listrik. Lama 1–7 hari game, mulai sekarang atau dalam ≤ 7×24 jam game. Maks. 10 event admin aktif.
- **Hentikan** event admin yang berjalan (jam yang sudah lewat tetap memakai efeknya) atau **Batalkan** yang belum mulai.
- **Jadwal event otomatis** bisa dimatikan/nyalakan per room.

**Pulihkan ke waktu…** (darurat, mis. bug merusak ekonomi): seluruh isi room kembali ke waktu yang dipilih (≤ 30 hari).
Harus mengetik nama room. Pemain online diputus sebentar lalu tersambung lagi. Membatalkan = pulihkan lagi ke waktu sesaat
sebelum pemulihan (waktunya ada di log admin). Hanya berjalan di Cloudflare, bukan server lokal.

Pemain yang sedang online langsung melihat perubahan (saldo, peta, gudang, event).

**Aktivitas bot** (tombol di bilah atas; server VPS) — satu tempat untuk semua bot SP & MP (`BOT_ACTIVITY.md`):
- statistik (istirahat / single player / multiplayer / dijeda, bot per room, penghitung), waktu putaran scheduler;
- per bot: mode, room, mulai & durasi, rencana selesai, lock & pemilik lease, aktivitas sebelumnya, keputusan berikutnya
  & alasannya, preferensi SP/MP;
- **Hentikan**, **Jeda / Lanjutkan**, **Preferensi…** (arketipe & 9 nilai 0–1), **Riwayat**, **Izinkan multiplayer /
  single player** (memberi bot mode yang belum dimiliki). Semua tercatat di log admin.

## 4. Keamanan

- Otorisasi di server: token Firebase diverifikasi (RS256) → UID dicek terhadap `ADMIN_UIDS`. Durable Object room hanya
  bisa diperintah lewat Worker (tidak bisa dihubungi langsung dari internet).
- Semua perubahan uang lewat ledger → jumlah saldo selalu sama dengan jumlah ledger (diuji).
- Aksi berbahaya minta konfirmasi; hapus room & reset harus mengetik nama.
- Setiap aksi tercatat di D1 `admin_log` dan `audit_log` room.

## 5. Teknis

| Bagian | File |
| --- | --- |
| API Worker `/api/admin/*` | `server/multiplayer/src/api/AdminApi.ts` (dirutekan dari `LobbyApi`) |
| Aksi di dalam room | `server/multiplayer/src/room/RoomAdmin.ts`, rute `/admin/*` di `RoomDO.ts` |
| Larangan & status arsip | tabel room `bans`, meta `archived`; dicek di `RoomCore.admit()` |
| D1 | migrasi `0002_admin.sql`: `rooms.archived_at`, tabel `admin_log` |
| Cron | `wrangler.toml` `[triggers]` → `scheduled()` di `src/index.ts` |
| Tipe bersama | `src/multiplayer/shared/admin.ts` |
| Panel | `tools/mp-admin/` (`index.html`, `main.ts`, `admin.css`), `vite.mpadmin.config.ts` |
| Test | `tests/multiplayer/admin.test.ts` (11), `tests/e2e/mp_admin.py` (27, ponsel & desktop) |

Alamat API admin: lihat `API.md`.
