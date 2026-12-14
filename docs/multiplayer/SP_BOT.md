# Bot single player

Bot yang memainkan mode single player sungguhan (mesin game yang sama, tanpa layar) dan tampil di leaderboard
seperti akun biasa. Dijalankan oleh **runner** di VPS; diatur dari **panel admin** (tombol "Bot single player").

## Cara kerja

```
Panel admin ──► Worker (D1: sp_bots) ◄── runner di VPS ──► Firestore (users, usernames, scores)
   tambah/jeda/persona/hapus     daftar bot tiap 1 menit      rekor setelah tiap hari permainan
                                 laporan tiap 5 menit
```

- **Worker** hanya pusat kendali: daftar bot, persona, status, laporan terakhir. Runner masuk lewat
  `/api/sp-runner/*` dengan `SP_BOT_SECRET` (tanpa secret yang benar → 404).
- **Runner** (`tools/sp-bot/`) memainkan game: belanja → masak → jualan (simulasi pembeli asli) → tutup hari,
  menyimpan save tiap bot di disk VPS, dan menulis rekor ke Firestore lewat firebase-admin.
- **Leaderboard**: dokumen yang sama dengan pemain asli (`users/{uid}`, `usernames/{nama}`, `scores/{uid}`).
  UID bot 28 karakter acak seperti UID Firebase. Rekor hanya dikirim bila naik (tidak pernah turun, juga
  setelah bot bangkrut dan mulai baru).

### Dengan Global Bot Activity Manager (server VPS)

Bila runner terhubung ke server VPS (GBAM aktif, lihat `BOT_ACTIVITY.md`), **jadwal sesi di atas tidak lagi dipakai
runner untuk memutuskan kapan bermain**. Scheduler pusat yang memutuskan (memakai jadwal yang sama sebagai jam
bangun/tidur, ditambah preferensi kehidupan bot). Runner hanya memanggil `playDay()` selama memegang **lease sesi
single player** yang sah (`POST /api/sp-runner/activity`), dan melepasnya saat rencana selesai, diminta berhenti
(bot pindah ke multiplayer), batas harian tercapai, dijeda, atau dihapus. Bot yang sedang main multiplayer dilaporkan
"Main multiplayer". Runner versi lama (tanpa lease) di server GBAM melihat semua bot dijeda: perbarui ke `sp-bot 1.2`.
`SP_BOT_RUNNER_ID` (opsional, default hostname) menamai pemilik lease; harus tetap sama antar-restart.

## Persona & istirahat

Setiap bot punya persona sendiri (`src/multiplayer/shared/spBot.ts`), dari seed acak + template:

| Kelompok | Sifat |
|---|---|
| Cara bermain | keahlian (0.2–0.9), pengali harga, kecenderungan stok, semangat upgrade, uang cadangan |
| Jadwal & istirahat | jam bangun & tidur WIB, sesi per hari (±1 acak), lama sesi, hari libur per minggu |
| Tempo | menit nyata per hari permainan (manusia ±6), peluang rehat 2–15 menit antarhari, **maks. hari permainan per hari nyata** |

- Bot hanya bermain di dalam sesinya. Sesi diacak setiap hari dari seed (jam bangun/tidur bergeser ±45 menit),
  jadi tidak ada pola tetap; panel menampilkan sesi hari ini.
- Di luar sesi bot "tidur" / "istirahat"; pada hari libur tidak bermain sama sekali.
- **Supaya tidak terlalu jago**: keahlian rendah = perkiraan pembeli meleset, kadang lupa memasak satu menu,
  kadang salah pasang harga. Rem utama di leaderboard adalah *maks. hari permainan per hari nyata*.
  Ukuran 30 hari permainan (rekor pendapatan sehari): keahlian 0.25 ≈ Rp0,6–0,8 juta, keahlian 0.9 ≈ Rp1,2–2,1 juta.
- 11 template: acak, santai, pekerja kantoran, mahasiswa, pensiunan, ambisius, harga tinggi, murah meriah,
  pemula, begadang, main seminggu sekali-dua.

## Kontrol admin

Panel → **Bot single player**:
- tambah 1–50 bot sekaligus (template + username opsional untuk 1 bot); total maks. 500;
- status tiap bot (sedang main / rehat / istirahat / tidur / dijeda / menunggu runner / error), hari permainan,
  uang, rekor, hari yang sudah dimainkan hari ini, sesi hari ini;
- **Jeda / Lanjutkan**, **Persona…** (ubah nilai atau ganti template), **Hapus…**.
- Hapus = penuh: runner menghapus `users`, `usernames`, `scores`, `saves` bot di Firestore dan save di VPS,
  lalu baris D1 dihapus. Username bisa dipakai lagi.
- Bila username bot ternyata sudah dipakai akun asli, runner memakai variasi lain dan memperbarui panel.

## Memasang di VPS (Ubuntu 24.04)

1. **Amankan VPS** (sekali): login dengan SSH key, matikan login password root, buat user `jbot`,
   `ufw allow <port-ssh>/tcp && ufw enable`.
2. **Node 20+**: `curl -fsSL https://deb.nodesource.com/setup_22.x | sudo bash - && sudo apt install -y nodejs`.
3. **Secret Worker** (di PC, sekali): buat 48+ karakter acak, lalu
   `cd server/multiplayer && npx wrangler secret put SP_BOT_SECRET --env dev`. Deploy: `npm run mp:deploy`
   (menjalankan migrasi D1 `0005_sp_bots.sql`).
4. **Kunci Firebase**: Firebase Console → Project settings → Service accounts → *Generate new private key*.
   Simpan di VPS `/home/jbot/sp-bot/firebase-key.json`, `chmod 600`, pemilik `jbot`. Jangan di-commit.
5. **Build** (di PC): `npm run spbot:build` → folder `dist-sp-bot/` (main.js, package.json, contoh env, unit systemd).
6. **Salin** ke VPS: `scp -P <port> -r dist-sp-bot/* jbot@<ip>:/home/jbot/sp-bot/`.
7. Di VPS sebagai `jbot`:
   ```
   cd ~/sp-bot && npm install --omit=dev
   cp sp-bot.env.example sp-bot.env && chmod 600 sp-bot.env && nano sp-bot.env
   mkdir -p data
   SP_BOT_DRY_RUN=1 node --env-file=sp-bot.env main.js   # uji coba: leaderboard tidak ditulis
   ```
8. Jalankan permanen (sebagai root): `cp /home/jbot/sp-bot/sp-bot.service /etc/systemd/system/ &&
   systemctl daemon-reload && systemctl enable --now sp-bot`. Log: `journalctl -u sp-bot -f`.

Perbarui runner: ulangi langkah 5–6, lalu `systemctl restart sp-bot` (save & memori bot di `data/` tetap).

## Biaya & beban

- CPU: ±0,4 detik per hari permainan. 100 bot × 15 hari permainan/hari ≈ 10 menit CPU per hari — ringan
  untuk 2 vCPU. Memori < 300 MB.
- Firestore (gratis 20.000 tulis/hari): ±1 tulisan per hari permainan bila rekor naik.
- Worker/D1: runner membaca daftar tiap menit (±1.440 baca/hari) dan menulis laporan tiap 5 menit
  (±288 × jumlah bot baris/hari) — jauh di bawah kuota gratis D1. Tidak memakai Durable Object.
