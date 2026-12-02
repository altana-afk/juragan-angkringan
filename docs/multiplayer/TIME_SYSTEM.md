# Sistem Waktu Multiplayer

Kode: `src/multiplayer/shared/worldClock.ts` (dipakai server dan client), konfigurasi di
`src/multiplayer/shared/config.ts` (`MP_CONFIG.time`) dan variabel server `TIME_SCALE`.

## Aturan dasar

- **Sumber kebenaran = jam server** (`Date.now()` di Cloudflare). Jam HP/komputer pemain tidak pernah dipakai
  untuk menentukan waktu dunia, produksi, atau pembagian keuntungan.
- Dunia berjalan terus 24 jam, juga saat semua pemain offline. Tidak ada fase Persiapan → Berjualan → Laporan.
  (Single-player tetap memakai siklus harinya sendiri.)
- **Skala awal: 1 jam nyata = 4 hari game** (`scale = 96`) → **1 hari game = 15 menit nyata**,
  1 jam game = 37,5 detik nyata.
- Room baru mulai **Hari 1, 06:00**.

## Jangkar (anchor)

Setiap room menyimpan satu jangkar di `meta.clock`:

```
{ realMs: <jam server saat jangkar dibuat>, gameMs: <waktu game saat itu>, scale: 96 }
waktuGame(sekarang) = gameMs + (jamServerSekarang − realMs) × scale
```

- Tidak ada timer yang "menghitung maju" — waktu selalu dihitung dari rumus, jadi tetap benar setelah
  room hibernasi berjam-jam atau server di-restart.
- Mengganti skala (`rescale`) membuat jangkar baru di titik sekarang → waktu tidak melompat.
- Skala dibatasi 1–1440. Nilai awal per room diambil dari `TIME_SCALE` saat room dibuat
  (disimpan juga di D1 `rooms.time_scale`). Mengubah `TIME_SCALE` tidak mengubah room lama.

## Di client (hanya tampilan)

`welcome` membawa jangkar dan `serverNow`. Client mengukur selisih jam dengan ping/pong (metode NTP
sederhana, `estimateClockOffset`) saat masuk dan tiap 5 menit, lalu menampilkan `Hari N · HH:MM`
yang diperbarui tiap detik. Timer browser ini **hanya** memperbarui tulisan jam.

## Pemrosesan offline (dipakai mulai M2/M4)

Prinsip yang sudah disiapkan di `worldClock.ts` dan akan dipakai sistem ekonomi:

1. Simpan "sudah diproses sampai" (`processed_until_game_ms`) per sistem (produksi, kedaluwarsa, kontrak, bagi hasil).
2. Saat data dibutuhkan (pemain membuka gudang, transaksi, alarm room), hitung rentang
   `(processed_until, sekarang]` dan proses kejadian yang jatuh tempo di rentang itu.
3. Simpan hasil + `processed_until` baru **dalam satu transaksi** → jika diulang (retry), rentang yang sama
   sudah tercatat sehingga tidak diproses dua kali (**idempotent**).
4. **Batas catch-up:** `dailyOccurrences(..., limit = 64)` membatasi jumlah kejadian per pemrosesan;
   produksi dihitung dengan rumus (jumlah siklus = ⌊selisih ÷ durasi⌋, dibatasi kapasitas gudang),
   bukan diulang satu per satu.

Contoh produksi: durasi 2 jam game, pemilik offline 5 jam game → `⌊5/2⌋ = 2` siklus selesai, sisa
1 jam berjalan sebagai siklus ketiga. Jika gudang hanya muat 1 siklus, aturan kapasitas berlaku
(produksi berhenti, sisa tidak dibuat). Lihat `ECONOMY.md`.

## Jadwal 17.00 (bagi hasil, M6)

`nextGameTimeAtHour(from, 17)` memberi 17.00 berikutnya **setelah** `from`; jika tepat 17.00, hasilnya hari
berikutnya. Room memasang **alarm Durable Object** pada `realMsFor(anchor, t17)` (bukan Cron, karena
paket Free hanya 5 Cron per akun). Setiap pembagian dicatat dengan kunci unik (`business_id`, `game_day`)
sehingga alarm yang terpanggil dua kali tidak membagi dua kali.

Dengan skala 96, 17.00 terjadi setiap 15 menit nyata → ±96 alarm/hari/room (ringan).

## Diuji

`tests/multiplayer/shared.test.ts`: mulai 06:00 hari 1; 1 jam nyata = 4 hari; jam mundur tidak memundurkan dunia;
rescale tanpa lompatan; `realMsFor` kebalikan `gameMsAt`; 17.00 tidak dobel; catch-up dibatasi 64;
perkiraan selisih jam. `room.test.ts`: jam client di pesan `ping` tidak memengaruhi jam dunia.
