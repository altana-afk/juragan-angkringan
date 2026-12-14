# Keamanan & anti-exploit fitur premium (0.26.0, diperbarui 0.26.1)

Jujur dulu: **game ini berjalan di browser pemain.** Semua data yang disimpan di perangkat (save, profil
premium) secara teknis bisa diubah oleh orang yang paham cara membuka DevTools/LocalStorage atau
membongkar kode. Yang bisa dilakukan tanpa server adalah *mempersulit, mendeteksi, dan membatasi
dampaknya*. Pembelian dengan uang sungguhan divalidasi di server.

**0.26.1:** untuk pemain yang login, saldo diamond, item, hadiah harian, dan hadiah tutorial ada di **server**
(dompet akun). Mengedit data perangkat tidak lagi menambah diamond akun. Risiko di bawah yang menyebut "profil
perangkat" kini hanya berlaku untuk pemain tamu.

| # | Risiko | Penanganan | Sisa risiko |
| --- | --- | --- | --- |
| 1 | Manipulasi jam perangkat | **Login: jam server, jam perangkat tidak berpengaruh (diuji).** Tamu: hadiah harian memakai tanggal WIB; profil menyimpan waktu tertinggi yang pernah terlihat. Jam dimundurkan (>10 menit) → klaim diblokir. Trik "majukan jam → klaim → kembalikan" hanya memberi satu klaim lebih awal lalu terkunci sampai waktu sebenarnya menyusul. Jika server pembayaran aktif, game memakai **waktu server** | Tanpa server, memajukan jam tanpa pernah mengembalikannya tetap memberi klaim lebih awal. Pemain yang menghapus profil (LocalStorage) bisa mulai streak baru. Tidak ada klaim ganda di hari yang sama |
| 2 | Klaim hadiah harian berulang | **Login: sekali per akun per hari WIB di server, juga lintas perangkat (diuji).** Tamu: klaim dicatat per tanggal WIB di profil (bukan save) → tutup/buka game, muat ulang, dan "Mulai baru" tidak membuka klaim lagi (diuji) | Menghapus data situs = profil baru |
| 3 | Bonus Pass diberikan berulang | Bonus stok dicatat per hari game & per tujuan (`passStockDay`, `branchStockDays`); batas online dihitung ulang (tidak disimpan); persentase dihitung di satu modul; Pass dibeli/dipulihkan dua kali tidak menumpuk (diuji) | – |
| 4 | Manipulasi saldo diamond | **Login: saldo di server; game hanya mengirim operasi bernama, server memeriksa saldo & harga dari konfigurasi (diuji).** Tamu: profil bersegel. Segel tidak cocok → profil ditandai `tampered`; setiap efek premium dari profil seperti itu menandai save `tampered` (tidak masuk leaderboard). Transaksi divalidasi (saldo tidak boleh negatif) | Dompet tamu tetap data perangkat. Dipindah ke akun hanya sekali per perangkat dan dibatasi (300 diamond, 5 per item, 3 perangkat per akun) |
| 5 | Pembelian tanpa pembayaran | Produk berbayar hanya diterapkan dari data server (`applyVerifiedProduct` dipanggil oleh sinkron pembayaran). Server memberi produk hanya setelah tanda tangan valid + status asli Midtrans + nominal cocok | Mengedit profil agar "punya Pass" hanya berlaku di perangkat itu dan menandai save (lihat 4). Hak resmi tetap di server |
| 6 | Pemakaian ulang callback pembayaran | `order_id` unik; pemberian produk hanya pada perubahan status pertama ke `paid` dalam satu transaksi D1; notifikasi duplikat dijawab `duplicate` (diuji) | – |
| 7 | Duplikasi transaksi | Kunci idempotensi `(uid, idempotencyKey)` unik di server; hibah diamond `order_id` unik dan masuk dompet akun sekali (`account_credited_at`); setiap operasi dompet punya kunci unik (`account_ops`); efek di save dicatat per kunci (`appliedOps`); tulis bersamaan dari dua perangkat dijaga nomor versi (diuji, termasuk di SQLite) | – |
| 8 | Manipulasi save game | Segel save (sudah ada sejak 0.15) → `tampered`, keluar leaderboard. Status Pass di save **selalu ditimpa** dari profil saat dimuat, jadi mengedit `premium.passActive` tidak berefek (diuji) | Sama seperti sebelumnya: segel bisa dipalsukan oleh orang yang membongkar kode |
| 9 | Pembelian berulang karena klik ganda | Diamond Shop: konfirmasi sebelum beli + penjaga aksi sama dalam 0,7 detik (diuji). Toko Premium: tombol nonaktif saat memproses + idempotensi server | – |
| 10 | Entitlement / diamond hilang karena save atau data situs dihapus | **0.26.1:** Pass, tema, diamond, dan item pemain login ada di server per akun; menghapus data situs atau ganti perangkat lalu login lagi mengembalikan semuanya (diuji: beli di A → ada di B) | Tanpa akun, dompet tamu hanya di perangkat |

## Rekomendasi lanjutan

1. **Leaderboard**: Pass (+45% rombongan, +35% pendapatan, stok gratis) dan diamond→kas membuat skor pemain berbayar lebih tinggi. Pilihan: (a) tandai skor "dengan bantuan premium" dan tampilkan papan terpisah; (b) kecualikan uang dari diamond/hadiah (`premiumCash`) dan bonus Pass dari rekor; (c) biarkan (keputusan desain). Belum diubah di 0.26.0, menunggu keputusanmu.
2. ~~Saldo diamond di server~~ — **selesai di 0.26.1** (dompet akun). Konsekuensinya: pemain login butuh internet untuk memakai diamond & mengklaim hadiah harian.
3. **Refund**: tambahkan pencabutan kepemilikan otomatis untuk status `refunded` bila dibutuhkan.
4. **Debt Eraser** (login): server memotong diamond sesuai harga yang dihitung game dari utang di save. Save ada di perangkat, jadi server tidak bisa memeriksa besar utangnya. Mengakali harga ini sama artinya dengan mengedit save (risiko 8), dan save seperti itu ditandai `tampered`.
5. **Keseimbangan Lucky Box** (angka 0.26.1 di `premiumConfig.ts`): nilai rata-rata isi Lucky Box biasa sedikit di atas harganya (±27 vs 25 diamond, termasuk kas & item). Diamond tidak bisa digandakan terus (rata-rata diamond yang kembali ±14 dari 25), tetapi kotak ini sedikit lebih untung daripada tukar ke kas. Setel bobot hadiah besar bila tidak diinginkan.
