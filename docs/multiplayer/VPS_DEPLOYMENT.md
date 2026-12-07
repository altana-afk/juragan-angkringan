# Server Multiplayer di VPS (Node.js + SQLite)

Versi VPS dari server Multiplayer, pengganti Cloudflare Workers + Durable Objects + D1. Logika game, API,
dan protokol WebSocket **sama persis**: kode lobby (`LobbyApi`, `AdminApi`, `LobbyStore`) dan room
(`RoomHost` → `RoomCore`) dipakai bersama oleh kedua server. Yang diganti hanya lapisan platform.

Server Cloudflare **tetap aktif** sampai versi VPS lolos uji; klien baru dipindah dengan mengganti
`VITE_MP_API_URL`.

## Pemetaan Cloudflare → VPS

| Cloudflare | VPS | Kode |
| --- | --- | --- |
| Worker `fetch` | `node:http` di `127.0.0.1:8787`, publik lewat Nginx 443 | `src/node/main.ts` |
| D1 (`env.DB`) | `/var/lib/juragan-mp/lobby.sqlite` (better-sqlite3) | `src/node/sqlite.ts` → `LobbyDb` |
| Migrasi D1 (`wrangler d1 migrations apply`) | otomatis saat start, dicatat di `d1_migrations` | `LobbyDb.migrate` |
| Durable Object `RoomDO` | `NodeRoom`: satu file `rooms/<id>.sqlite` per room | `src/node/rooms.ts` |
| `ctx.storage.sql` / `transactionSync` | `RoomDb` (transaksi bersarang = SAVEPOINT) | `src/node/sqlite.ts` |
| Alarm DO (`setAlarm`) | timer `setTimeout`, waktu disimpan di tabel `_host_alarm` room; dimuat ulang saat start | `NodeRoom.setAlarm` |
| WebSocket Hibernation | paket `ws`; ping protokol tiap 30 dtk untuk membuang koneksi mati | `src/node/main.ts` |
| `setWebSocketAutoResponse` (heartbeat) | dijawab langsung tanpa menyentuh logika room | `NodeRoom.attach` |
| Cron Trigger `17 3 * * *` | timer harian 03:17 UTC (hapus room arsip ≥ 7 hari) | `scheduleCron` |
| PITR (pemulihan titik-waktu) | **tidak ada** → backup harian `sqlite3 .backup` (14 hari) | `deploy/vps/backup.sh` |

Kode Cloudflare tetap ada dan tetap jalan: `RoomDO` sekarang pembungkus tipis di atas `RoomHost`
(`src/room/RoomHost.ts`), perilakunya tidak berubah.

## Jaringan & keamanan

- Aplikasi hanya `listen` di `127.0.0.1` — server menolak start bila `HOST` bukan loopback.
- Publik: hanya **Nginx 443/tcp** (TLS 1.2/1.3, `wss://`). Nginx **tidak** memakai HTTP/3/QUIC, jadi tidak ada UDP.
- ufw: `deny incoming` default; yang dibuka hanya SSH dan `443/tcp`.
- Port 80 **tertutup**. Hanya dibuka sementara oleh hook certbot saat sertifikat diterbitkan/diperpanjang
  (tantangan HTTP-01), lalu ditutup lagi. Opsi `--keep-http` membiarkannya terbuka permanen (redirect ke HTTPS).
- systemd: `SocketBindAllow=tcp:<PORT>` + `SocketBindDeny=any` → proses tidak bisa membuka port lain
  atau soket UDP, walau ada bug. Ditambah `ProtectSystem=strict`, user sistem tanpa shell, tanpa capability.
- Log Nginx tidak menyimpan query string (URL WebSocket membawa tiket masuk room).

## 1. Uji lokal (Windows/macOS/Linux)

```powershell
cd server/multiplayer
npm install
npm run dev:node
```

Server Node berjalan di `http://127.0.0.1:8789` dengan login dev (nilai sama dengan `npm run dev`,
secret dari `.dev.vars`), data di `.node-data/`. Uji E2E yang sama dengan server Cloudflare:

```powershell
$env:MP_BASE='http://127.0.0.1:8789'; node test/e2e-two-clients.mjs
```

Unit test adaptor: `npx vitest run tests/multiplayer/node-server.test.ts` (dari root repo).

## 2. Siapkan VPS (sekali; aman diulang)

Prasyarat: Ubuntu 24.04, akses SSH dengan sudo, domain (mis. `mp.altana.my.id`) dengan record A/AAAA
mengarah ke IP VPS.

```powershell
scp -r server/multiplayer/deploy/vps user@VPS:/tmp/juragan-mp-setup
```

Di VPS:

```bash
sudo bash /tmp/juragan-mp-setup/setup.sh --domain mp.altana.my.id --email email@anda
```

Skrip memasang Node.js 24 (NodeSource), Nginx, certbot, ufw, sqlite3; membuat user `juragan-mp`,
`/etc/juragan-mp/env` (TICKET_SECRET acak), sertifikat Let's Encrypt, unit systemd, dan timer backup.
Menjalankan ulang skrip memperbarui konfigurasi tanpa menimpa `/etc/juragan-mp/env` dan tanpa
menerbitkan ulang sertifikat. Opsi lain: `sudo bash setup.sh --help`.

> Port SSH dibaca dari `sshd -T` dan dibuka **sebelum** ufw diaktifkan, jadi sesi SSH tidak terputus.
> Bila SSH Anda di port non-standar dan dijalankan lewat socket activation, beri `--ssh-port <port>`.

Periksa `/etc/juragan-mp/env` (ADMIN_UIDS, ALLOWED_ORIGINS, SP_BOT_SECRET), lalu `sudo systemctl restart juragan-mp`.

## 3. Build & pasang rilis

Di komputer dev:

```powershell
cd server/multiplayer
npm run build:node
scp dist-node/juragan-mp-*.tar.gz user@VPS:/tmp/
```

Di VPS:

```bash
sudo juragan-mp-install /tmp/juragan-mp-<versi>.tar.gz
```

Arsip sudah berisi semua dependensi (termasuk binary better-sqlite3 Linux x64/arm64), jadi VPS tidak
perlu `npm install` atau compiler. Pemasang mem-backup database dulu, mengganti symlink
`/opt/juragan-mp/current`, me-restart layanan, dan **kembali otomatis** ke rilis sebelumnya bila
`/api/health` tidak sehat dalam 30 detik.

## 4. Uji di VPS sebelum pindah (Cloudflare tetap aktif)

1. `curl https://mp.altana.my.id/api/health` → `{"ok":true,...}`.
2. Jalankan game lokal yang mengarah ke VPS: buat `.env.local` berisi
   `VITE_MP_API_URL=https://mp.altana.my.id`, `npm run dev`, login Firebase, buat room, masuk dari dua perangkat.
3. `sudo systemctl restart juragan-mp` saat dua pemain online → keduanya tersambung lagi, data utuh.
4. Panel admin (`npm run mp:admin`, memakai `VITE_MP_API_URL` yang sama): daftar room, pemain, bot
   (tambah bot → bot bermain setelah alarm).
5. Dari komputer lain: `nmap -Pn -p- mp.altana.my.id` hanya menunjukkan SSH dan 443;
   `sudo nmap -sU --top-ports 200 mp.altana.my.id` tidak menunjukkan port UDP terbuka.
6. `sudo -u juragan-mp juragan-mp-backup` lalu cek `/var/backups/juragan-mp/`.

## 5. Pindah dari Cloudflare

Bila data lama ikut dipindah, lakukan bagian 6 dulu.

Build klien dengan `VITE_MP_API_URL=https://mp.altana.my.id` dan rilis seperti biasa. Server Cloudflare
dibiarkan berjalan sebagai cadangan; kembali = build ulang klien dengan URL Worker. Setelah VPS stabil,
Worker bisa dimatikan dari dashboard Cloudflare (tidak dilakukan otomatis).

## 6. Pindahkan data dari Cloudflare

Data lobby (D1) **dan** data tiap room (storage Durable Object) diekspor lewat endpoint baca-saja
`/api/migrate/*` di Worker (`src/api/MigrationApi.ts`), lalu diimpor di VPS. Termasuk: profil, room
(aktif & arsip), anggota, password room (hash), bot & storage bot, bot single player, log admin, serta
seluruh isi room (dompet, ledger, plot, bangunan, angkringan, pasar, pegawai, investasi) dan jadwal
alarm bot. Tidak termasuk: titik pemulihan PITR Cloudflare.

Endpoint hanya aktif bila secret `MIGRATION_SECRET` (≥ 32 karakter) dipasang di Worker; tanpa secret,
semua alamatnya 404.

**Sekali, sebelum pindah** (butuh deploy Worker):

1. Pasang rilis VPS terbaru (memuat `import.mjs`) dan jalankan ulang `setup.sh` agar perintah
   `juragan-mp-import` terpasang.
2. Deploy Worker yang memuat MigrationApi: `npm run mp:deploy`.
   **Perhatian:** deploy mengirim seluruh isi `server/multiplayer/src` di komputer saat itu, termasuk
   perubahan lain yang belum selesai.
3. Pasang secret (nilai acak, disimpan sementara di luar repo):

   ```powershell
   node -e "require('fs').writeFileSync(process.argv[1], require('crypto').randomBytes(32).toString('hex'))" $env:USERPROFILE\migration-secret.txt
   Get-Content $env:USERPROFILE\migration-secret.txt | npx wrangler secret put MIGRATION_SECRET --env dev
   ```

4. Uji coba ekspor + impor (Cloudflare tetap jalan, pemain tidak terganggu):

   ```powershell
   cd server/multiplayer
   node scripts/export-cloudflare.mjs --url https://<worker>.workers.dev --secret-file $env:USERPROFILE\migration-secret.txt
   scp dist-node/juragan-mp-export-*.json.gz user@VPS:/tmp/
   ```

   ```bash
   sudo juragan-mp-import /tmp/juragan-mp-export-<waktu>.json.gz            # VPS masih kosong
   sudo juragan-mp-import /tmp/juragan-mp-export-<waktu>.json.gz --replace  # menimpa uji coba sebelumnya
   ```

   `--url` = alamat yang sekarang dipakai klien (`VITE_MP_API_URL`). Impor menghentikan layanan,
   mem-backup, membangun database di folder sementara, memindah data lama ke
   `/var/lib/juragan-mp/pre-import-<waktu>/` (tidak dihapus), lalu menyalakan lagi.

**Saat pindah:** ekspor terakhir → impor `--replace` → rilis klien dengan URL VPS, sesegera mungkin
berurutan. Progres pemain di Cloudflare **setelah** ekspor terakhir tidak ikut, jadi lakukan di jam sepi
(atau umumkan perawatan singkat).

**Sesudahnya:** hapus secret (endpoint kembali 404) dan file ekspor — isinya data pemain dan hash password room.

```powershell
npx wrangler secret delete MIGRATION_SECRET --env dev
Remove-Item $env:USERPROFILE\migration-secret.txt, server/multiplayer/dist-node/juragan-mp-export-*.json.gz
```

Bila memakai runner bot single player, arahkan ke URL VPS dan salin `SP_BOT_SECRET` ke `/etc/juragan-mp/env`.

## Operasional

| Tugas | Perintah |
| --- | --- |
| Log aplikasi | `journalctl -u juragan-mp -f` |
| Restart (pemain otomatis menyambung ulang) | `sudo systemctl restart juragan-mp` |
| Ubah konfigurasi | `sudoedit /etc/juragan-mp/env` lalu restart |
| Rilis baru | `sudo juragan-mp-install <tar.gz>` |
| Backup manual | `sudo -u juragan-mp juragan-mp-backup` |
| Cek perpanjangan sertifikat | `sudo certbot renew --dry-run` |
| Status firewall | `sudo ufw status verbose` |
| Soket yang terbuka | `sudo ss -tulpn` |

**Pulihkan backup:**

```bash
sudo systemctl stop juragan-mp
mkdir /tmp/restore && tar -xzf /var/backups/juragan-mp/juragan-mp-<waktu>.tar.gz -C /tmp/restore
sudo rm -f /var/lib/juragan-mp/lobby.sqlite* /var/lib/juragan-mp/rooms/*.sqlite*
sudo cp -r /tmp/restore/. /var/lib/juragan-mp/
sudo chown -R juragan-mp:juragan-mp /var/lib/juragan-mp
sudo systemctl start juragan-mp
```

Backup tersimpan di VPS yang sama; salin berkala ke tempat lain (mis. `scp`/`rclone`) bila VPS bisa hilang.

## Perbedaan perilaku yang perlu diketahui

- **Pemulihan titik-waktu** (menu admin "Rewind") mengembalikan 501 — fitur khusus Durable Object.
  Gantinya backup harian.
- **Jatah tulis bot** (`BOT_DAILY_WRITES`, `ROOM_WRITE_GUARD`) tetap berlaku dan dihitung dari baris yang
  diubah SQLite. Di VPS tidak ada kuota Cloudflare, jadi angkanya boleh dinaikkan.
- **SQLite `synchronous=NORMAL`** (mode WAL): aman bila proses crash; bila VPS mati listrik mendadak,
  beberapa transaksi terakhir bisa hilang (database tetap utuh).
- Room tanpa pemain online dan tanpa alarm bot dilepas dari memori setelah 15 menit (seperti hibernasi DO);
  datanya tetap di disk.
- Satu proses Node melayani semua room. Kapasitas dibatasi `MAX_ACTIVE_ROOMS`.

## Pemecahan masalah

- **`config_error` di journal**: variabel di `/etc/juragan-mp/env` kurang/salah (mis. `TICKET_SECRET` < 32 karakter).
- **Login gagal, log berisi error jaringan ke Google**: server perlu akses keluar HTTPS ke
  `googleapis.com` (sertifikat Firebase & Firestore). ufw mengizinkan semua koneksi keluar; periksa
  firewall penyedia VPS. Bila penyebabnya pembatasan soket systemd, hapus sementara baris
  `SocketBindDeny=any` dari unit, `systemctl daemon-reload`, restart, dan laporkan.
- **`https://domain` gagal tetapi `curl http://127.0.0.1:8787/api/health` sehat**: `sudo nginx -t`,
  `/var/log/nginx/juragan-mp.error.log`.
- **Sertifikat gagal terbit**: DNS belum mengarah ke VPS, atau firewall penyedia memblokir port 80
  (dibutuhkan sesaat untuk tantangan HTTP-01).
