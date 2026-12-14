# Mengatur Hadiah Season Monthly Pass

Setiap season berlangsung 30 hari. Hadiahnya = **hadiah dasar** (58–60 level yang sama setiap season) + **hadiah khusus**
yang kamu tulis per season (biasanya tema baru). Kamu hanya perlu menyunting dua file.

## Cara termudah: Studio Tema Season

1. Di folder proyek jalankan `npm run editor`, lalu buka **http://localhost:5180/tools/season-studio/**.
2. Tab **Tema**: pilih tema yang ada atau mulai dari template (Tampilan, Lingkungan Pasar Malam, Event Malam Hantu,
   Musim Salju, Festival Bunga), lalu atur:
   - **Identitas**: ID, jenis hadiah (Tema / Lingkungan / Event), nama & deskripsi 2 bahasa;
   - **Warna antarmuka**: 3 warna dasar → tombol *Buat*, lalu atur tiap warna bila perlu;
   - **Tekstur panel**: gambar (kayu, batik, kertas…) di balik panel, dengan ketebalan warna penutup;
   - **Dunia & lingkungan**: gambar latar di belakang peta, kecerahan/saturasi/kontras/geser warna, lapisan warna,
     partikel (kabut, kunang-kunang, bara, salju, kelopak, cahaya arwah, hujan), kedip lampu;
   - **Pelanggan**: normal atau *hantu* (tembus pandang, pucat, melayang);
   - **Sprite buatanmu**: unduh lembar asli (pelanggan & tokoh, bangunan, properti), gambar ulang tanpa mengubah
     ukuran/letak, unggah kembali (mis. pelanggan jadi pocong & kuntilanak);
   - **Pasang sebagai hadiah**: season, jalur (Free/Paid), level.
3. Pratinjau tab **Game** memakai game asli: masuk ke permainan untuk melihat dunia & pelanggan. Tab **Panel** menampilkan
   contoh panel tanpa perlu masuk game.
4. **Simpan ke proyek**: Studio menulis `src/config/seasonThemes.ts`, `src/config/monthlySeasons.ts`, dan gambar ke
   `public/season/<id>/`. File lama dicadangkan ke `tools/season-studio/backups/`.
5. Tab **Hadiah season**: judul season dan hadiah khusus lain di level mana saja (diamond, uang kas, item, tema).
6. Jalankan `npm test`, lalu rilis (langkah 5 di bawah).

## Langkah manual untuk season berikutnya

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

## Jenis hadiah: Tema, Lingkungan, Event

Ketiganya **sistem yang sama** di kode: satu tema berisi warna panel/tombol + (opsional) gambar & efek dunia, dan
pemain memakai satu tema aktif. Kemampuan teknisnya sama persis; jenis hanya menentukan:

| | Tema | Lingkungan | Event |
| --- | --- | --- | --- |
| Label di Monthly Pass | "Tema …" | "Lingkungan …" | "Event …" |
| Kelompok di Toko Premium > Tema | Tema tampilan | Lingkungan | Event |
| Maksudnya (panduan, bukan aturan) | warna & tekstur panel/tombol | suasana dunia: warna, latar, cuaca/partikel | suasana khusus: horor, festival, hari raya, pelanggan hantu |

Di kode: kolom `category` pada `seasonThemes.ts` (`'tampilan'` bila kosong). Kartu tema juga menampilkan ringkasan
efeknya (mis. "✦ suasana dunia · lampu berkedip · pelanggan hantu").

## Partikel tersedia

Kabut, kunang-kunang, bara api, salju, kelopak bunga, cahaya arwah, hujan, daun gugur, bintang berkelip, gelembung,
konfeti, kilau emas, lampion terbang, abu, debu cahaya.

## Template di Studio

- Tema: Tema Baru, Batik Sogan, Neon Kota, Daun Pisang, Laut Biru
- Lingkungan: Pasar Malam, Musim Salju, Musim Gugur, Malam Berbintang, Kabut Pagi, Hujan Deras, Bawah Laut, Kaki Gunung
- Event: Malam Hantu, Malam Jumat Kliwon, Festival Bunga, Malam Lebaran, Imlek, Agustusan, Tahun Baru, Malam Natal

## Tombol ikut tema

Semua tombol dan permukaan kayu memakai `--c-btn-top` / `--c-btn-bottom`. Tema yang tidak mengisinya mendapat warna
turunan dari panel & aksennya secara otomatis; di Studio keduanya bisa diatur sendiri (bagian Warna antarmuka).

## Batasan efek dunia

- Warna dunia (kecerahan, saturasi, kontras, geser warna) butuh WebGL; di perangkat lama yang memakai Canvas, efek lain
  tetap jalan tetapi warna dunia tidak berubah.
- Partikel ikut pengaturan "Kurangi gerak" & mode hemat daya pemain (lebih sedikit atau berhenti).
- Lembar sprite pengganti harus PNG dengan ukuran sama persis dengan lembar asli. Kalau suatu saat lembar asli berubah
  (aset baru ditambahkan), lembar tema perlu digambar ulang; `npm test` akan memberi tahu.
- Satu tema aktif sekaligus: tema lingkungan/event juga mengatur warna panel.

## Aturan penting

- **Jangan ubah hadiah season yang sudah berjalan.** Pemain yang sudah mengklaim tetap memegang hadiah lama, pemain
  lain mendapat hadiah baru: tidak adil dan membingungkan. Kalau terpaksa (salah ketik), umumkan ke pemain.
- **Jangan ganti `id` tema yang sudah dirilis.** Pemain menyimpan id itu; menggantinya membuat tema mereka hilang.
- Hadiah yang belum diklaim saat season berakhir pindah ke **Kotak Surat** selama 30 hari (0.29.0), lalu hangus.
  Pengumuman "season berakhir 3 hari lagi" dan "season dimulai" juga dikirim otomatis ke Kotak Surat; tidak perlu
  dikirim dari admin. Lihat [`KOTAK-SURAT-REDEEM.md`](KOTAK-SURAT-REDEEM.md).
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
