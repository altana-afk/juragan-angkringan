# API HTTP Multiplayer

Alamat dasar: nilai `VITE_MP_API_URL` (lokal: `http://localhost:8788`). Semua jawaban JSON.
Semua alamat ber-login memakai header `Authorization: Bearer <token ID Firebase>`
(mode dev lokal: token dari `/api/dev/token`).

Kode sumber: `server/multiplayer/src/api/LobbyApi.ts`. Tipe data bersama: `src/multiplayer/shared/lobby.ts`.

## Daftar alamat

| Metode | Alamat | Login | Kegunaan |
| --- | --- | --- | --- |
| GET | `/api/health` | – | Cek server hidup. `{ ok, environment, protocol, serverNow }` |
| GET | `/api/time` | – | Jam server `{ serverNow }` |
| POST | `/api/dev/token` | – | **Hanya** `ENVIRONMENT=development` + `AUTH_MODE=dev`. Body `{ name }` → `{ token }` (berlaku 1 jam). Di lingkungan lain: 404. |
| GET | `/api/me` | ✔ | `{ uid, username, lastRoomId, rooms: [roomId…] }` |
| GET | `/api/rooms` | ✔ | 30 room aktif terbaru + room milikku. `{ rooms: RoomListItem[], serverNow }` |
| POST | `/api/rooms` | ✔ | Buat room. Body `{ name, password?, capacity? }` → `201 { roomId }` |
| POST | `/api/rooms/{id}/join` | ✔ | Gabung / masuk. Body `{ password? }` → `{ roomId, wsUrl, ticketExpiresAt }` |
| GET (Upgrade) | `/api/rooms/{id}/ws?ticket=…` | tiket | Buka WebSocket room (lihat `WEBSOCKET.md`) |
| GET | `/api/admin/me` | ✔ admin | `{ uid, username, admin: true }`. **Semua** `/api/admin/*`: hanya uid di `ADMIN_UIDS`, selain itu 404. Lihat `ADMIN.md`. |
| GET | `/api/admin/rooms?status=active\|archived` | ✔ admin | Semua room (termasuk berpassword) + online, anggota, arsip & jadwal hapus |
| POST | `/api/admin/rooms` | ✔ admin | Buat room. Body `{ name, capacity, startingCapital?, password? }` → `201 { roomId }` |
| POST | `/api/admin/rooms/{id}/archive` | ✔ admin | Body `{ confirmName }` (nama persis) → `{ ok, disconnected }` |
| POST | `/api/admin/rooms/{id}/restore` | ✔ admin | Pulihkan dari arsip |
| POST | `/api/admin/purge-expired` | ✔ admin | Hapus permanen arsip ≥ 7 hari (juga dijalankan Cron harian) → `{ purged }` |
| GET | `/api/admin/rooms/{id}/players` | ✔ admin | Info room + semua pemain (saldo, plot, bangunan, online, larangan) |
| GET | `/api/admin/rooms/{id}/players/{uid}` | ✔ admin | Detail pemain + plot, angkringan, gudang, 30 ledger terakhir |
| POST | `/api/admin/rooms/{id}/players/{uid}` | ✔ admin | Aksi: `{action:'reset'}`, `{action:'money', delta, note?}`, `{action:'plot', op:'grant'\|'release', plotId}`, `{action:'building', op:'remove'\|'level', buildingId, level?}`, `{action:'kick', mode:'disconnect'\|'ban24h'\|'ban', reason?}`, `{action:'unban'}` → `{ ok, code?, player? }` |
| GET | `/api/admin/log?room=&limit=` | ✔ admin | Log aksi admin terbaru |
| GET | `/api/admin/rooms/{id}/usage` | ✔ admin | Pemakaian room 14 hari + online + waktu dunia |
| GET | `/api/admin/bot-activity` | ✔ admin | Global Bot Activity Manager (VPS): statistik, penghitung, semua bot & status lock. Server tanpa GBAM → `{ enabled: false }`. Lihat `BOT_ACTIVITY.md` |
| GET | `/api/admin/bot-activity/{botId}/history?limit=` | ✔ admin | Event aktivitas satu bot (maks. 100) |
| POST | `/api/admin/bot-activity/{botId}/stop` \| `pause` \| `life` \| `provision` | ✔ admin | Hentikan aktivitas; `{paused}`; `{patch}` preferensi (0–1 / `archetype`); `{mode:'mp'\|'sp'}` beri mode baru |
| POST | `/api/admin/bot-activity/link` | ✔ admin | `{ spId, mpUid }` gabungkan bot SP & MP (keduanya harus IDLE) |
| POST | `/api/sp-runner/activity` | secret runner | Lease single player: `{ runnerId, start[], renew[], release[] }` (item `{id, sessionId, reason?}`) → hasil per item + `serverNow`, `leaseMs` |

`RoomListItem`:

```json
{
  "id": "k3m9xq2vwa", "name": "Kampung Melati", "hasPassword": true,
  "capacity": 25, "memberCount": 7, "onlineCount": 3, "ownerName": "Juragan_1",
  "createdAt": 1796188550572, "lastActiveAt": 1796189000000, "isMember": false
}
```

Hash password **tidak pernah** dikirim ke client (diuji).

## Aturan

- **Nama room:** 3–32 karakter; huruf (termasuk beraksen), angka, spasi, `' . _ - ! ? & ( ) #`. Spasi ganda dirapikan.
- **Password room:** opsional, 4–64 karakter, disimpan sebagai hash PBKDF2-SHA256 + salt.
- **Kapasitas:** 2–25 (di luar itu dipotong ke batas terdekat; bawaan 25).
- **Batas akun:** maks. 3 room aktif per akun; maks. `MAX_ACTIVE_ROOMS` room di seluruh server (bawaan 10).
- **Gabung:** anggota lama masuk tanpa password. Bukan anggota: password dicek (jika ada), lalu kapasitas.
  5 password salah dalam 15 menit → terkunci sampai jendela 15 menit berakhir.
- **Username:** diambil dari profil akun Firestore (`users/{uid}`), dicek ulang paling lama tiap 1 jam.
  Belum punya username → `403 no_username`.

## Kode error

Bentuk: `{ "error": "<kode>", "message": "<pesan bahasa Indonesia>" }`. Game menampilkan pesan sesuai bahasa pemain berdasarkan kode.

| HTTP | Kode | Arti |
| --- | --- | --- |
| 400 | `bad_request` | Data tidak valid (nama, password, JSON) |
| 401 | `unauthorized` | Belum login / token tidak valid / tiket tidak valid |
| 403 | `no_username` | Akun belum punya username |
| 403 | `wrong_password` | Password room salah |
| 404 | `not_found` | Room/alamat tidak ada |
| 409 | `room_full` | Room penuh |
| 409 | `too_many_rooms` | Sudah punya 3 room aktif |
| 413 | `payload_too_large` | Body > 8 KB |
| 429 | `rate_limited` | Terlalu banyak permintaan (per akun: 120/menit; buat room 5/jam; gabung 20/menit) |
| 429 | `locked_out` | Terlalu banyak password salah |
| 503 | `server_room_limit` | Batas jumlah room server tercapai |
| 500 | `server_error` | Kesalahan server / konfigurasi |

## CORS

Hanya origin di `ALLOWED_ORIGINS` (dipisah koma) yang mendapat header `Access-Control-Allow-Origin`.
Contoh produksi: `https://altana-afk.github.io`. Tambahkan alamat itch.io jika game dimainkan dari sana.
