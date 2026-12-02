# Komunikasi WebSocket (realtime)

Kode: `src/multiplayer/shared/protocol.ts` (format & validasi), `server/multiplayer/src/room/RoomCore.ts`
(server), `src/multiplayer/client/RoomConnection.ts` (client).

## Membuka koneksi

1. `POST /api/rooms/{id}/join` → `wsUrl` berisi tiket (60 detik, sekali pakai, hanya untuk room itu).
2. Buka `wsUrl`. Worker memverifikasi tiket lalu meneruskan ke Durable Object room beserta identitas.
3. Room mengirim `welcome`.

Tiket kedaluwarsa / sudah dipakai / untuk room lain → upgrade ditolak (401/403). Client meminta tiket baru.

## Prinsip

- Semua pesan JSON dengan field `t`. Maks **4 KB** per pesan dari client.
- Identitas pengirim = identitas koneksi (dari tiket). Field seperti `uid` atau `money` di pesan **diabaikan**.
- Server hanya mengirim **perubahan state penting** (masuk, keluar, ganti status, titik tujuan gerak).
  Animasi berjalan dihitung sendiri oleh tiap client.
- Tidak ada polling. Heartbeat `{"t":"hb"}` setiap 25 detik dijawab otomatis Cloudflare dengan
  `{"t":"hb_ok"}` **tanpa membangunkan room** (WebSocket auto-response).

## Pesan client → server

| `t` | Field | Batas | Fungsi |
| --- | --- | --- | --- |
| `hb` | – | 1 / 25 dtk | Heartbeat (dijawab otomatis) |
| `ping` | `c` (jam client ms) | 1 / 5 menit + saat masuk | Sinkronisasi jam tampilan → `pong` |
| `status` | `status` ∈ `idle, stall, market, kitchen, production, away` | – | Status singkat pemain |
| `move` | `x`, `y` (ubin, 0–64) | 4× / detik, dibulatkan ¼ ubin | Titik tujuan avatar |
| `resync` | – | – | Minta snapshot ulang (`welcome`) |

Catatan M1: UI belum memakai `status` dan `move` (dunia bersama tampil di M2), tetapi server sudah
memvalidasi dan menyebarkannya (diuji di `tests/multiplayer/room.test.ts` dan E2E).

## Pesan server → client

| `t` | Isi |
| --- | --- |
| `welcome` | `protocol`, `you` (uid), `room` {id, name, capacity, ownerUid}, `clock` (jangkar jam dunia), `serverNow`, `players` (semua anggota, online/offline), `firstVisit` |
| `player` | `player` (data publik satu pemain yang berubah: online, status, posisi, lastSeenAt) |
| `pong` | `c` (dikembalikan), `s` (jam server) |
| `clock` | jangkar jam baru (jika skala waktu diubah admin; disiapkan) |
| `error` | `code` (`bad_message`, `rate_limited`, `too_large`, `replaced`, …), `message` |

Data publik pemain **tidak** memuat saldo atau transaksi.

## Kode penutupan

| Kode | Arti | Perilaku client |
| --- | --- | --- |
| 1000/1006 | Normal / terputus jaringan | Sambung ulang otomatis |
| 4000 | Pemain keluar sendiri | – |
| 4001 | Akun yang sama masuk dari tab/perangkat lain | Berhenti; tampilkan "Masuk lagi di sini" |
| 4003 | Ditolak (room tidak ada) | Berhenti |
| 4008 | Melanggar batas pesan berulang (20 pelanggaran) | Sambung ulang dengan jeda |

## Pembatas pesan

Token bucket per koneksi: 8 pesan/detik, cadangan 16. Pesan di atas batas dijawab `error rate_limited`
dan dihitung sebagai pelanggaran; 20 pelanggaran → diputus (4008). Pemain normal tidak terkena
(diuji: 5 pesan/detik selama 30 detik tanpa error).

## Sambung ulang

`reconnectDelay`: 1, 2, 4, 8, 16, lalu maks. 30 detik, ditambah acak 0–30% supaya 25 pemain tidak
menyerbu server bersamaan setelah gangguan. Sambung ulang langsung saat tab kembali aktif atau internet
kembali (`online`). Setiap sambung ulang menerima `welcome` lengkap, jadi tidak ada perubahan yang terlewat.

## Satu akun, satu kehadiran

Jika akun yang sama membuka room dari tempat lain, koneksi lama menerima `error replaced`, langsung
dilepas dari daftar online, dan ditutup (oleh client sendiri, atau oleh server pada pesan berikutnya).

## Hemat kuota (ringkas)

| Teknik | Dampak |
| --- | --- |
| Hibernasi + auto-response heartbeat | Room sepi tidak memakan GB-detik |
| Gerak hanya titik tujuan, maks 4×/dtk | Tidak ada pesan per frame |
| Posisi disimpan saat keluar | Tidak ada tulisan database per gerak |
| Statistik pemakaian berkelompok | ±1 tulisan per 100 pesan |
| Snapshot hanya saat masuk/resync | Pesan biasa berukuran kecil (delta) |
