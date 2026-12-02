# Arsitektur Multiplayer

## 1. Gambaran besar

```mermaid
flowchart LR
  subgraph Browser["Game di browser / HP"]
    SP["Single-player\n(offline, LocalStorage v15)"]
    MPUI["Layar Multiplayer\nsrc/ui/multiplayer"]
    CLIENT["MpApi + RoomConnection\nsrc/multiplayer/client"]
    SHARED["Aturan bersama\nsrc/multiplayer/shared"]
    FB["Firebase Auth\n(login yang sudah ada)"]
  end
  subgraph CF["Cloudflare"]
    W["Worker\nserver/multiplayer/src/index.ts\nLobbyApi (HTTP)"]
    D1[("D1 global\nprofil, room, anggota")]
    DO1["RoomDO room A\nWebSocket + SQLite A"]
    DO2["RoomDO room B\nWebSocket + SQLite B"]
  end
  G["Google\nkunci publik token\n+ Firestore users/{uid}"]

  MPUI --> CLIENT
  CLIENT --> SHARED
  CLIENT -- "HTTP + token Firebase" --> W
  CLIENT -- "WebSocket + tiket 60 dtk" --> W
  W --> D1
  W -- "binding ROOM" --> DO1
  W -- "binding ROOM" --> DO2
  W -- "verifikasi token, baca username" --> G
  DO1 -- "jumlah online" --> D1
  FB --> CLIENT
```

Single-player tidak terhubung ke panah mana pun di atas: ia tetap berjalan sendiri seperti sebelumnya.

## 2. Keputusan teknis (dan alasannya)

| # | Keputusan | Alasan | Alternatif yang ditolak |
| --- | --- | --- | --- |
| K1 | **Tetap Cloudflare** (Workers + Durable Objects + D1) | Sesuai permintaan; ada paket gratis; WebSocket + hibernasi cocok untuk room 25 pemain. | Server Node.js sendiri (biaya & perawatan). |
| K2 | **Satu Durable Object per room** (`idFromName(roomId)`) | Isolasi: room A tidak bisa menyentuh data room B. Satu otoritas per room → transaksi tanpa balapan. Tidak ada objek global tunggal. | Satu DO global (bottleneck, tidak terisolasi). |
| K3 | **Data ekonomi per room disimpan di SQLite milik DO**, bukan di D1 | Transaksi sinkron & atomik (`transactionSync`) tanpa lompatan jaringan; room yang sama selalu satu-thread; isolasi alami; PITR 30 hari. D1 tidak punya transaksi interaktif (hanya `batch`). | Semua di D1 (risiko konsistensi transaksi multi-langkah, latensi, kuota tulis global). |
| K4 | **D1 untuk data lintas room**: profil, daftar room, keanggotaan, penguncian password, audit lobby | Daftar room harus bisa dibaca tanpa membangunkan semua room; keanggotaan dicek sebelum tiket dibuat. | KV (bukan sumber kebenaran, eventual consistency). |
| K5 | **R2, KV, Queues tidak dipakai di M1** | Belum ada kebutuhan nyata. R2 nanti untuk ekspor backup jangka panjang (opsional). | — |
| K6 | **Login = token ID Firebase**, diverifikasi di Worker (RS256, kunci publik Google, cache) | Sistem akun sudah ada; tidak membuat password baru; uid tidak pernah dipercaya dari client. | Login baru di server. |
| K7 | **Username dari Firestore `users/{uid}`** (REST publik, cache 1 jam di D1) | "Username Multiplayer = username akun"; tidak bisa dipalsukan client. | Username dikirim client. |
| K8 | **Tiket room HS256 60 detik, sekali pakai** untuk WebSocket | Token Firebase tidak ditaruh di URL (URL bisa tercatat log). Tiket terikat ke satu room & satu akun. | Token Firebase di query string. |
| K9 | **WebSocket Hibernation + auto-response heartbeat** | Room tidur saat sepi tanpa memutus pemain; heartbeat tidak membangunkan room → hemat GB-detik. | `ws.accept()` biasa (room tidak pernah tidur). |
| K10 | **Tidak ada loop per detik di server** | Waktu dihitung dari jangkar (lihat `TIME_SYSTEM.md`); proses ekonomi dihitung saat dibutuhkan atau lewat alarm DO. | `setInterval` di server (memboroskan kuota, tidak tahan hibernasi). |
| K11 | **Kapasitas dijaga database** (trigger + CHECK `member_count <= capacity`) | Aman walau 30 orang bergabung bersamaan. | Cek di kode saja (bisa balapan). |
| K12 | **Kode server tidak bergantung tipe Cloudflare kecuali 2 file** (`index.ts`, `RoomDO.ts`) | `LobbyApi`, `LobbyStore`, `RoomCore` diuji dengan SQLite asli di Vitest. | Logika di dalam DO langsung (sulit diuji). |
| K13 | **Aturan bersama di `src/multiplayer/shared/`** dipakai client & server | Jam dunia, protokol, validasi tidak terduplikasi → tidak ada inkonsistensi. | Dua salinan aturan. |
| K14 | **Kapasitas = jumlah anggota tetap**, bukan jumlah online | Setiap anggota punya usaha permanen di dunia room. Maks 25. | Kapasitas = online (dunia bisa berisi ratusan usaha). |
| K15 | **"Keluar room" = putus koneksi**, keanggotaan tetap | Spesifikasi: masuk kembali tanpa kehilangan data. "Keluar permanen" butuh aturan aset ekonomi → ditunda sampai M2/M6 (perlu keputusanmu). | Keluar = hapus anggota. |

## 3. Struktur folder

```
src/multiplayer/
  shared/            Aturan bersama client & server (tanpa Phaser/DOM/Cloudflare)
    config.ts          Angka konfigurasi: kapasitas, skala waktu, batas pesan
    worldClock.ts      Jam dunia: jangkar, konversi, jadwal harian, catch-up
    protocol.ts        Format pesan WebSocket + validasi pesan client
    lobby.ts           Bentuk data HTTP lobby + validasi nama/password/kapasitas
  client/            Hanya di browser
    MpApi.ts           HTTP lobby (Bearer token), login dev lokal
    RoomConnection.ts  WebSocket + sambung ulang + jam tampilan
src/ui/multiplayer/
  MultiplayerScreen.ts Layar lobby & room (DOM)
src/styles/multiplayer.css  Gaya lobby & room (dimuat bersama layar)

server/multiplayer/      Server Cloudflare (paket npm terpisah)
  wrangler.toml          Konfigurasi lokal + lingkungan "dev" (tidak deploy otomatis)
  migrations/0001_init.sql  Skema D1
  src/
    index.ts             Entry Worker (merangkai dependensi asli)
    env.ts               Tipe binding (DB, ROOM)
    config.ts            Validasi variabel lingkungan (tolak login dev di produksi)
    http.ts              JSON, CORS, batas body, pembatas frekuensi
    api/LobbyApi.ts      Semua alamat HTTP /api/*
    auth/jwt.ts          Base64url, HS256, RS256 (Web Crypto)
    auth/identity.ts     Verifikasi token Firebase & token dev
    auth/ticket.ts       Tiket room 60 detik sekali pakai
    auth/username.ts     Ambil username dari Firestore
    crypto/password.ts   PBKDF2 password room
    db/types.ts          Antarmuka D1 & SQL DO (untuk test)
    lobby/LobbyStore.ts  Query D1
    room/RoomCore.ts     Logika room (kehadiran, pesan, batas, statistik)
    room/RoomDO.ts       Durable Object (penghubung WebSocket ↔ RoomCore)
    room/schema.ts       Migrasi SQLite per room
  test/e2e-two-clients.mjs  Uji E2E dua klien terhadap server lokal

tests/multiplayer/       Test Vitest (SQLite asli lewat node:sqlite)
tests/e2e/multiplayer.py Uji browser dua perangkat (Playwright)
docs/multiplayer/        Dokumentasi ini
```

## 4. Hubungan antarfile & class

```mermaid
flowchart TB
  MainMenuScene -->|"import() saat tombol ditekan"| MultiplayerScreen
  MultiplayerScreen --> MpApi
  MultiplayerScreen --> RoomConnection
  MultiplayerScreen --> CloudSync
  CloudSync --> firebase
  RoomConnection --> protocol & worldClock
  MpApi --> lobby

  Worker["index (Worker)"] --> LobbyApi
  Worker --> RoomDO
  LobbyApi --> LobbyStore & identity & ticket & password & username
  RoomDO --> RoomCore
  RoomCore --> schema & protocol & worldClock
  RoomDO --> LobbyStore
```

Fungsi penting:

| Fungsi / method | File | Dipanggil oleh | Tugas |
| --- | --- | --- | --- |
| `LobbyApi.handle(req)` | `api/LobbyApi.ts` | Worker `fetch` | Routing, CORS, error → JSON |
| `LobbyApi.authenticate` | `api/LobbyApi.ts` | semua alamat ber-login | Verifikasi token → uid; username dari D1/Firestore |
| `LobbyStore.createRoom` | `lobby/LobbyStore.ts` | `POST /api/rooms` | Batch: room + anggota pemilik + audit |
| `LobbyStore.addMember` | `lobby/LobbyStore.ts` | `POST /join` | Tambah anggota; kapasitas dijaga trigger + CHECK |
| `issueTicket` / `verifyTicket` | `auth/ticket.ts` | join / WebSocket | Tiket 60 dtk, satu room, nonce |
| `RoomCore.admit` | `room/RoomCore.ts` | `RoomDO.fetch('/connect')` | Tolak tiket dipakai ulang / room belum ada |
| `RoomCore.accept` | `room/RoomCore.ts` | `RoomDO` | Catat pemain, kirim `welcome`, umumkan online, gantikan koneksi lama |
| `RoomCore.message` | `room/RoomCore.ts` | `webSocketMessage` | Pembatas pesan, validasi, ping/status/move/resync |
| `RoomCore.closed` | `room/RoomCore.ts` | `webSocketClose` | Simpan posisi/status, umumkan offline |
| `gameMsAt(anchor, now)` | `shared/worldClock.ts` | server & client | Waktu dunia dari jam server |
| `RoomConnection.connect` | `client/RoomConnection.ts` | konstruktor / retry | Minta tiket → buka WebSocket |
| `reconnectDelay(n)` | `client/RoomConnection.ts` | retry | 1, 2, 4 … 30 detik + acak |

## 5. Alur data

### Masuk room

```mermaid
sequenceDiagram
  participant G as Game
  participant F as Firebase
  participant W as Worker
  participant D as D1
  participant R as RoomDO
  G->>F: getIdToken()
  G->>W: POST /api/rooms/{id}/join (Bearer token, password?)
  W->>W: verifikasi token (kunci publik Google)
  W->>D: profil, room, anggota? password? kapasitas
  W-->>G: wsUrl (tiket 60 dtk)
  G->>W: WebSocket /api/rooms/{id}/ws?ticket=…
  W->>W: verifikasi tiket (room & tanda tangan)
  W->>R: /connect + identitas (header internal)
  R->>R: admit (nonce) → accept → SQLite players
  R-->>G: welcome (jam dunia, pemain)
  R-->>G2: player online (ke pemain lain)
  R->>D: rooms.online_count
```

### Sambung ulang

Koneksi putus → `RoomConnection` menunggu 1→30 detik (acak) → minta tiket baru (tanpa password karena
sudah anggota) → `welcome` baru berisi snapshot lengkap (jadi tidak ada pembaruan yang terlewat).

## 6. File lama yang diubah (semua perubahan bersifat tambahan)

| File | Perubahan |
| --- | --- |
| `src/cloud/firebase.ts` | + `idToken()` |
| `src/cloud/CloudSync.ts` | + `idToken()` |
| `src/ui/MainMenuUI.ts` | + aksi opsional `onMultiplayer` (tombol 🌐 Multiplayer), + `show()` |
| `src/scenes/MainMenuScene.ts` | + `openMultiplayer()` (import dinamis), tombol hanya jika `VITE_MP_API_URL` diisi |
| `src/i18n/en/strings.ts` | + 71 terjemahan Inggris |
| `.env.example` | + contoh `VITE_MP_API_URL`, `VITE_MP_DEV_AUTH` (dikomentari) |
| `.github/workflows/deploy-pages.yml` | **Belum diubah** (file dilindungi; tambahkan manual, lihat `CLOUDFLARE_DEPLOYMENT.md` §5) |

Tidak ada perubahan pada `GameState`, `SaveSystem`, sistem ekonomi/pelanggan/upgrade Single-player, aturan Firestore, atau aset.
