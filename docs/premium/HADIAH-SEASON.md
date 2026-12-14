# Mengatur Hadiah Season Monthly Pass

Setiap season berlangsung 30 hari. Hadiahnya = **hadiah dasar** (58–60 level yang sama setiap season) + **hadiah khusus**
yang kamu tulis per season (biasanya tema baru). Kamu hanya perlu menyunting dua file.

## Langkah untuk season berikutnya

1. **Cek tanggal.** Buka halaman admin → tab **Hadiah season**. Season yang belum diatur bertanda *belum diatur*.
2. **Buat tema baru** (kalau ada) di `src/config/seasonThemes.ts`: salin satu blok tema, ganti `id`, nama &
   deskripsi (Indonesia + Inggris), dan 11 warnanya. Tidak perlu menyunting file lain: tema otomatis masuk daftar tema,
   menjadi hadiah eksklusif (tidak bisa dibeli), dan dikenal server.
3. **Pasang hadiah** di `src/config/monthlySeasons.ts`:

   ```ts
   2: {
     title: { id: 'Pasar Malam', en: 'Night Market' },
     paid: {
       30: { kind: 'theme', themeId: 'pasar_malam' },
       60: { kind: 'theme', themeId: 'fajar_pagi' },
     },
     free: {
       60: { kind: 'diamonds', amount: 300 },
     },
   },
   ```

   Level yang tidak ditulis memakai hadiah dasar. Jenis hadiah: `cash`, `diamonds`, `item`, `theme`.
4. **Periksa:** `npm test`. Kalau ada yang salah (tema belum dibuat, level di luar 1–60, nama item salah, lupa
   terjemahan Inggris, level 50 Paid yang khusus untuk lencana), tes menyebut season & level yang bermasalah.
5. **Rilis** seperti biasa (push ke GitHub untuk game **dan** `npm run deploy:production` di `server/payments`,
   karena server memakai daftar hadiah yang sama untuk memberi hadiah).
6. Cek lagi tab **Hadiah season** di halaman admin: season itu sekarang menampilkan judul & hadiah khususnya.

Lakukan **sebelum** season itu dimulai. Pemain baru melihat hadiah baru setelah game & server diperbarui.

## Aturan penting

- **Jangan ubah hadiah season yang sudah berjalan.** Pemain yang sudah mengklaim tetap memegang hadiah lama, pemain
  lain mendapat hadiah baru: tidak adil dan membingungkan. Kalau terpaksa (salah ketik), umumkan ke pemain.
- **Jangan ganti `id` tema yang sudah dirilis.** Pemain menyimpan id itu; menggantinya membuat tema mereka hilang.
- Lupa mengisi season? Tidak apa-apa: season tetap jalan dengan hadiah dasar (diamond di level 30 & 60 Paid).
- Hadiah dasar (`FREE_TRACK`, `PAID_TRACK` di `src/config/monthlyPassConfig.ts`) berlaku untuk semua season yang
  belum dimulai juga, jadi ubah dengan hati-hati.

## File

| File | Isi |
| --- | --- |
| `src/config/seasonThemes.ts` | Daftar tema hadiah season (warna, nama 2 bahasa) |
| `src/config/monthlySeasons.ts` | Judul & hadiah khusus per season |
| `src/config/monthlyPassConfig.ts` | Hadiah dasar, kurva level, poin, tanggal Season 1 |
| `tests/monthlySeasons.test.ts` | Pemeriksa otomatis konfigurasi di atas |
