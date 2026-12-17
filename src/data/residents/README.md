# Warga kampung: satu file per warga

Setiap warga yang bisa diajak mengobrol punya satu file di folder ini, misalnya `dimas.json`.
File itu berisi profil warga **dan semua obrolannya**. Obrolan hanya diucapkan oleh pemilik file,
jadi tidak ada kalimat milik warga pria yang keluar dari mulut warga wanita.

Game membaca semua file `*.json` di folder ini secara otomatis. Tidak perlu mengubah kode.

## Isi file warga

```json
{
  "id": "dimas",
  "name": "Dimas",
  "role": "Mahasiswa teknik",
  "gender": "m",
  "look": "mahasiswa_0",
  "personality": ["sok tahu", "penasaran"],
  "about": "Mahasiswa teknik yang merasa bisa menjelaskan apa saja pakai ilmu dari internet.",
  "dialogues": [ ... ]
}
```

| Kolom | Arti |
|---|---|
| `id` | Huruf kecil tanpa spasi. **Harus sama dengan nama file** (`dimas` → `dimas.json`). |
| `name` | Nama yang tampil di game. Pakai sapaan yang cocok: Pak/Mas/Bang/Mbah untuk pria, Bu/Mbak untuk wanita. |
| `role` | Pekerjaan atau peran, tampil di bawah nama saat mengobrol. |
| `gender` | `"m"` (pria) atau `"f"` (wanita). |
| `look` | Wajah pelanggan yang dipakai: `<tipe>_<nomor palet>`, misalnya `mahasiswa_0`, `pekerja_2`, `ojol_1`. Satu wajah hanya boleh dipakai warga yang jenis kelaminnya sama. Kalau dua warga memakai wajah yang sama, game memilih salah satunya secara bergantian. |
| `personality` | Catatan kepribadian untuk penulis (bebas, tidak tampil di game). Contoh: `["ceria", "humoris"]`. |
| `about` | Catatan latar belakang untuk penulis (tidak tampil di game). Tulis cara bicaranya juga, misalnya memakai "aku" atau memanggil "kaka". |
| `dialogues` | Daftar obrolan milik warga ini (lihat di bawah). |

## Isi satu obrolan

```json
{
  "id": "dimas_wifi_kampus",
  "category": "daily",
  "label": "Wi-Fi kampus",
  "cooldownDays": 5,
  "lines": [
    "Wi-Fi kampus cuma kencang jam tiga pagi.",
    "Jadi saya kerjakan tugas jam tiga pagi. Siangnya saya tidur di kelas."
  ],
  "responses": [
    { "id": "tidur", "text": "Tidur yang cukup, ya.", "lines": ["Nanti, setelah lulus."] },
    { "id": "pintar", "text": "Strategi yang pintar.", "lines": ["Kan? Dosen saya tidak setuju."] }
  ]
}
```

| Kolom | Arti |
|---|---|
| `id` | Unik di **semua** warga. Untuk obrolan baru pakai `<idWarga>_<topik>`. Jangan mengganti id obrolan lama, karena id dipakai di save pemain. |
| `category` | `daily`, `angkringan`, `gossip`, `humor`, `conspiracy`, `weather`, `event`, `location`, atau `returning`. |
| `label` | Topik singkat. Dipakai saat warga mengingat obrolan ini: "Soal **Wi-Fi kampus** kemarin...". |
| `cooldownDays` | Berapa hari sampai obrolan ini boleh muncul lagi. Biasanya 4 atau 5. |
| `lines` | Kalimat warga, satu baris per gelembung. |
| `responses` | Pilihan jawaban pemain (boleh tidak ada, maksimal 3). `text` = tombol pemain, `lines` = balasan warga. |
| `conditions` | Syarat agar obrolan muncul (boleh tidak ada, lihat di bawah). |

### Syarat (`conditions`)

Obrolan tanpa `conditions` bisa muncul kapan saja. Obrolan bersyarat hanya muncul saat suasananya pas,
dan saat itu lebih sering dipilih.

| Syarat | Contoh | Arti |
|---|---|---|
| `weather` | `["hujan"]` | Cuaca: `cerah`, `berawan`, `hujan`, `panas`. |
| `after` / `before` | `1260` | Jam dalam menit (21.00 = 1260, lewat tengah malam = 1440 ke atas). |
| `locations` | `["stasiun"]` | Id lokasi: `main-street`, `kampus`, `pasar`, `stasiun`, `pasar-malam`, `dekat-stadion-bola`, `dekat-rsj`, `dekat-mabes`. |
| `event` | `["nobar_bola"]` | Id event harian (lihat `src/data/events.json`). |
| `weekend` | `true` | Hanya akhir pekan. |
| `monthEnd` | `true` | Tanggal 25 ke atas. |
| `busy` | `true` / `false` | Angkringan sedang ramai / sepi. |
| `pet` | `true` / `false` | Sudah / belum punya Si Belang. |
| `upgrade` | `"wifi_gratis"` | Pemain punya upgrade ini (id di `src/data/upgrades.json`). |
| `branches` | `true` | Pemain punya cabang yang buka. |
| `minTalks` | `3` | Warga ini sudah diajak bicara minimal 3 kali. |
| `returning` | `true` | Khusus kategori `returning` (lihat di bawah). |

### Sapaan "ingat obrolan kemarin"

Setiap warga butuh minimal satu obrolan `returning`. Obrolan ini dipakai saat warga datang lagi setelah
mengobrol di hari sebelumnya, dan selalu didahulukan. Tulis `{lastTopic}` untuk menyebut topik obrolan terakhir:

```json
{
  "id": "dimas_ingat",
  "category": "returning",
  "label": "obrolan lalu",
  "cooldownDays": 2,
  "conditions": { "returning": true },
  "lines": ["Eh, soal {lastTopic} kemarin, saya sudah baca lagi di internet.", "Ternyata saya benar. Hampir."]
}
```

## Terjemahan Inggris

Setiap file warga punya kembaran di `src/i18n/en/data/residents/<id>.json`. Isinya hanya teks,
dicocokkan lewat `id`:

```json
{
  "id": "dimas",
  "name": "Dimas",
  "role": "Engineering student",
  "dialogues": [
    {
      "id": "dimas_wifi_kampus",
      "label": "campus Wi-Fi",
      "lines": ["Campus Wi-Fi is only fast at three in the morning.", "So I do my assignments at three. Then I sleep in class."],
      "responses": [
        { "id": "tidur", "text": "Get some sleep.", "lines": ["Later, after I graduate."] },
        { "id": "pintar", "text": "Smart strategy.", "lines": ["Right? My lecturer disagrees."] }
      ]
    }
  ]
}
```

## Gambar warga (opsional)

Tanpa gambar, warga memakai wajah pelanggan dari kolom `look`. Kalau mau warga punya tampilan sendiri,
taruh gambar bernama `<id>.png` di folder ini, di sebelah file JSON-nya (misalnya `gusti.png`).
Game memuatnya otomatis. Tidak perlu `npm run assets:pack`.

Template ada di folder `template/`:

| File | Isi |
|---|---|
| `template-pria.png` | Dasar warga pria (12 pose). Salin, ganti nama jadi `<id>.png`, lalu gambar ulang. |
| `template-wanita.png` | Dasar warga wanita. |
| `panduan-frame.png` | Versi besar dengan nama tiap pose dan titik kaki. Hanya untuk dibaca, tidak dimuat game. |

Aturan gambar:

- Ukuran kanvas **384 × 56 piksel**: satu baris berisi 12 frame, masing-masing 32 × 56.
- Urutan frame dari kiri: `idle_se_0`, `idle_se_1`, `walk_se_0`, `walk_se_1`, `walk_se_2`, `sit_se`,
  `idle_ne_0`, `idle_ne_1`, `walk_ne_0`, `walk_ne_1`, `walk_ne_2`, `sit_ne`.
  `se` = menghadap depan, `ne` = membelakangi. Arah kiri dibuat game dengan mencerminkan gambar.
- Kaki menapak di **baris piksel ke-55** (baris paling bawah), di sekitar kolom 16. Kalau kaki lebih tinggi,
  warga akan terlihat melayang.
- Pakai warna dari palet `src/assets/palette/cozy-night.gpl` saja (buka di Aseprite: Palette > Load Palette).
  Tanpa anti-aliasing dan tanpa piksel setengah transparan.
- Simpan sebagai PNG RGBA.

Di game, gambar ini dipakai untuk **pemimpin rombongan** saat warga itu datang, dan juga untuk potret di jendela obrolan.
Teman serombongannya tetap memakai wajah pelanggan biasa. Kolom `look` tetap wajib diisi, karena kolom itu yang
menentukan kapan warga muncul (warga menggantikan pelanggan dengan wajah tersebut) dan cara ia memesan.

Test (`tests/npc.test.ts`) memeriksa ukuran gambar, warna palet, dan bahwa nama file cocok dengan id warga.

## Menambah warga baru

1. Salin salah satu file warga, ganti nama filenya dengan id baru (misalnya `gusti.json`).
2. Isi profilnya, lalu tulis obrolannya: **minimal 5 obrolan tanpa syarat** dan **1 obrolan `returning`**.
3. Buat file terjemahannya di `src/i18n/en/data/residents/gusti.json`.
4. (Opsional) Gambar `gusti.png` dari template di `template/`.
5. Jalankan `npx vitest run tests/npc.test.ts tests/i18n.test.ts`. Test akan memberi tahu kalau ada yang kurang,
   misalnya id ganda, terjemahan yang belum ada, sapaan "Bu" untuk warga pria, atau obrolan yang terlalu sedikit.

Untuk menghapus warga, hapus kedua filenya. Setiap wajah pelanggan (`look`) tetap harus dipakai minimal satu warga.

## Aturan menulis

- Tulis obrolan dari sudut pandang warga itu sendiri: pekerjaan, keluarga, dan cara bicaranya.
- Warga tidak boleh menceritakan hidup yang bukan miliknya. Misalnya, hanya warga pria yang sudah menikah yang boleh bilang "istri saya".
- Kalimat pendek, bahasa sehari-hari, tanpa tanda pisah panjang (—).
- Obrolan tidak memengaruhi uang, stok, atau popularitas. Isinya hanya cerita dan suasana.
