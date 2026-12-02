# Keamanan Multiplayer

## 1. Identitas

| Langkah | Implementasi |
| --- | --- |
| Login | Akun Firebase yang sudah ada (Google / email). Tidak ada password baru. |
| Bukti ke server | Token ID Firebase di header `Authorization: Bearer`. |
| Verifikasi | Worker memeriksa tanda tangan RS256 dengan kunci publik Google (di-cache sesuai `Cache-Control`), `aud` = project, `iss` = `securetoken.google.com/<project>`, `exp`, `iat`, `sub`. (`auth/identity.ts`) |
| Username | Dibaca server dari Firestore `users/{uid}` — client tidak bisa mengaku sebagai orang lain. |
| Token kedaluwarsa | Client meminta token baru otomatis sekali saat 401. |
| Login dev | Hanya `ENVIRONMENT=development` + `AUTH_MODE=dev`. `parseConfig` menolak kombinasi lain. Client hanya memakainya di `npm run dev` dengan `VITE_MP_DEV_AUTH=1`. |

## 2. Akses room

- **Tiket room** HS256 berisi uid, username, roomId, `exp` (60 dtk), `nonce` acak. Ditandatangani `TICKET_SECRET` (secret Cloudflare).
- Tiket untuk room A ditolak di room B (diuji).
- **Sekali pakai:** room mencatat `nonce`; tiket yang sama ditolak (403) (diuji).
- Durable Object tidak bisa dihubungi dari internet; identitas diteruskan Worker lewat header internal.
  Header `X-MP-*` dari client ditimpa Worker (diuji).
- Password room: PBKDF2-SHA256 + salt 16 byte, perbandingan waktu-konstan. Penguncian 15 menit setelah 5 kali salah.
- Hash password tidak pernah dikirim ke client.

## 3. Validasi

| # | Validasi | Status M1 |
| --- | --- | --- |
| 1 | Autentikasi | ✅ setiap alamat ber-login |
| 2 | Kepemilikan | ✅ pemilik room; (ekonomi M2+) |
| 3 | Room | ✅ tiket terikat room; isolasi database per room |
| 4–9 | Inventaris, saldo, harga, kapasitas, waktu, status transaksi | ⏳ M2+ (desain di `ECONOMY.md`); kapasitas room ✅ |
| 10 | Rate limiting | ✅ HTTP per akun (best-effort per isolate) + WebSocket token bucket per koneksi |
| 11 | Idempotency key | ⏳ M2 (`processed_actions`); tiket sekali pakai ✅ |
| 12 | Audit log | ✅ lobby (D1) & room (SQLite room) |
| 13 | Proteksi replay | ✅ tiket `nonce` + `exp` |
| 14 | Proteksi duplikasi transaksi | ⏳ M2; kapasitas room aman dari balapan ✅ |
| 15 | Validasi input & ukuran payload | ✅ HTTP ≤ 8 KB, WebSocket ≤ 4 KB, skema pesan ketat |

## 4. Apa yang TIDAK bisa dilakukan client (diuji)

- Mengirim pesan `setMoney` / tipe tak dikenal → ditolak (`bad_message`).
- Memalsukan `uid` di pesan atau header → diabaikan; identitas dari tiket.
- Masuk room lain dengan tiket room sendiri → 401.
- Masuk room ber-password tanpa password → 403; menebak berulang → terkunci.
- Menggeser jam dunia dengan jam perangkat → tidak berpengaruh.
- Membanjiri room → dibatasi lalu diputus.

## 5. Rahasia (secret)

| Nama | Di mana | Catatan |
| --- | --- | --- |
| `TICKET_SECRET` | `wrangler secret put TICKET_SECRET --env dev` | ≥ 32 karakter acak. Mengganti = semua tiket aktif batal (aman). |
| `DEV_AUTH_SECRET` | hanya `.dev.vars` lokal | Tidak dipakai di Cloudflare. |
| `.dev.vars` | lokal, diabaikan git | Jangan di-commit. |

Konfigurasi Firebase web (`VITE_FIREBASE_*`) memang publik; keamanan Firebase dijaga aturan Firestore.

## 6. Privasi

Data publik pemain di room: username, online/offline, status, posisi, kapan bergabung, terakhir terlihat.
Saldo dan transaksi pribadi tidak dikirim ke pemain lain (dan nanti hanya ringkasan publik usaha yang dibuka).
