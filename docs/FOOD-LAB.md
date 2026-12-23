# Food Lab: resep racikan pemain

Pemain meracik resep sendiri dari bahan yang sudah ada, mengujinya dengan bahan sungguhan, lalu menjualnya lewat
sistem dapur, permintaan, harga, penjualan, online, cabang, dan laporan yang sama dengan resep bawaan.

## Cara pakai

1. Buka **Usaha → Food Lab**, atau tautan "Racik resep sendiri di Food Lab" di Persiapan Dapur.
2. **Racik baru**: beri nama, ketuk bahan, atur takaran per porsi. Analisis berubah langsung.
3. **Simpan draft**. Bahan racikan tersimpan ikut muncul di Belanja walau belum dipakai menu lain.
4. **Uji 1 porsi**: bahan satu porsi terpakai dari gudang. Porsinya habis dicicipi, tidak masuk stok jual.
5. **Jadikan menu**, lalu masak dan atur harganya di Persiapan seperti menu lain.

Mengubah takaran mengembalikan racikan ke draft dan menurunkannya dari menu. Mengganti nama saja tidak.

## Tiga konsep yang dipisah

| Konsep | Pertanyaan | Bergantung pada pelanggan? | Kode |
| --- | --- | --- | --- |
| Profil rasa | Rasanya seperti apa? | Tidak | `flavorProfile` |
| Mutu racikan | Komposisinya masuk akal? | Tidak | `recipeQuality` |
| Kecocokan | Orang ini suka? | Ya, per orang | `matchTaste` |

Di dalam kecocokan, **suka** (preference, −1..1) dan **batas** (tolerance, 0–10) juga dua nilai terpisah.

## Hasil audit: yang dipakai ulang dan celahnya

| Sistem lama | Dipakai untuk |
| --- | --- |
| Bahan (`ingredients.json`, `catalog.ts`) | ID, satuan, harga, isi kemasan, masa simpan |
| `InventorySystem`, `CookingSystem` | Pemeriksaan stok, pengurangan FEFO, produksi porsi |
| `unlockedRecipes`, `PricingSystem` | Menu yang dijual dan harga jual (offline & online) |
| `DemandSystem`, `SalesSystem`, `OnlineOrderSystem`, cabang, event | Pilihan pelanggan, transaksi, kepuasan |
| `story.ts` (pelanggan bernama), `customers.json` | Identitas orang yang diberi selera |
| `GameStore`, `SaveSystem` | Validasi atomik, simpan, migrasi |

Celah yang ditemukan dan ditutup: bahan belum punya data rasa; pelanggan belum punya selera rasa; resep hanya bisa
dibaca dari berkas statis; save belum punya tempat untuk resep pemain; tekstur ikon hanya ada untuk resep bawaan
(racikan memakai ikon resep bawaan yang paling mirip).

Nilai `flavor` bahan adalah penilaian desain (0 = tidak terasa, 3 = sangat kuat), bukan data ukur. Nilai itu
diperiksa terhadap 33 resep bawaan: kategori semuanya tertebak benar dan mutunya di atas 50, kecuali air mineral.

## Arsitektur

| Berkas | Tugas |
| --- | --- |
| `src/data/ingredients.json`, `catalog.ts` | `role` dan `flavor` (0–3 per satuan) untuk tiap bahan. Tidak ada katalog bahan kedua |
| `src/systems/RecipeAnalysis.ts` | Fungsi murni: rasa, mutu, kategori, tag, harga wajar, ikon |
| `src/systems/TasteSystem.ts` | Selera per orang, kecocokan, pengaruh ke minat & kepuasan |
| `src/systems/CustomRecipeCatalog.ts` | Katalog hidup = bawaan + racikan di state; semua sistem lama menerimanya lewat `Catalog` |
| `src/systems/FoodLabSystem.ts` | Aturan simpan, uji, jual, turunkan, hapus |
| `src/systems/CookingSystem.ts` | `cookSample`: uji memakai pemeriksaan & pengurangan bahan yang sama dengan memasak |
| `src/ui/FoodLabPanel.ts` | Panel (buku racikan, meja racik, hasil uji) |

Resep bawaan tidak terpengaruh: tanpa racikan di menu, urutan undian simulasi sama persis seperti sebelumnya.

## Rumus

**Profil rasa** per sumbu (pedas, manis, asin, asam, gurih, pahit, aroma, tekstur):
`min(10, 2 × Σ(rasa × jumlah) / max(1, badan))`. Badan = jumlah satuan berperan pokok, tusuk, isian, atau cair.

**Mutu** 0–100 = `rata-rata berbobot × (0,6 + 0,004 × faktor terlemah)`:

| Faktor | Bobot | Dinilai dari |
| --- | --- | --- |
| Keseimbangan rasa | 0,3 | Kekuatan total, pemerataan (satu rasa > 50% mulai turun), jumlah rasa yang terasa |
| Takaran | 0,2 | Bumbu per badan 0,75–3 = penuh; badan > 5 turun 20 per satuan |
| Kecocokan bahan | 0,3 | Pasangan yang ada di resep bawaan 100, baru 65, lauk gurih + perasa manis/minuman 15 |
| Tidak ada yang berlebihan | 0,2 | Rasa di atas 8 dan satu bahan di atas 50% jumlah |

**Kecocokan** = `55 − 25(1 − kuat) + 70 × suka × kuat − 12 × Σ(rasa di atas batas)`, dijepit 0–100;
`suka` = rata-rata preference berbobot profil rasa, `kuat` = `min(1, total rasa / 6)`. Selera pelanggan bernama
dihitung dari menu favorit dan yang tidak disukainya di data cerita. Selera pelanggan umum tetap per tipe + nama +
urutan rombongan (benih acak), jadi tidak perlu disimpan.

**Minat memilih** (hanya racikan) = minat biasa × `(0,5 + 0,006 × mutu) × (0,4 + 0,012 × kecocokan)`. Kategori favorit,
harga, uang, cuaca, dan stok tetap berlaku. **Kepuasan** ditambah `0,2 × (kecocokan − 55) + 0,2 × (mutu − 70)`.
**Pembeli online** hanya melihat mutu: bobot × `(0,4 + 0,006 × mutu)`.

**Harga wajar** = garis kuadrat terkecil modal → harga resep bawaan sekategori, × `(0,6 + 0,004 × mutu)`, dibulatkan
Rp500. Di atas modal resep bawaan termahal, tambahan modal hanya diganti sebesar modalnya. Jiplakan persis resep
bawaan tidak pernah lebih mahal dari aslinya. Rentang harga jual mengikuti aturan harga yang sudah ada.

## Save v18

```ts
foodLab: {
  nextId: number;
  recipes: { id: 'racikan_N'; name; ingredients: Record<string, number>;
             status: 'draft' | 'teruji' | 'menu' | 'arsip'; createdDay; testedDay: number | null }[];
}
```

- Migrasi 17 → 18 hanya menambah `{ nextId: 1, recipes: [] }`. Tidak ada data yang dihapus.
- Hasil analisis tidak disimpan; selalu dihitung ulang dari komposisi.
- Status `menu` harus sama dengan isi `unlockedRecipes`; save yang tidak cocok ditolak.
- `arsip` = dihapus pemain tetapi idnya masih ada di stok atau laporan. Dibuang otomatis saat ganti hari bila tidak
  disebut lagi.
- Game versi lama menolak save v18 (sama seperti kenaikan versi sebelumnya).

## Batas

40 racikan, takaran 1–20 per bahan, nama 28 huruf dan tidak boleh sama dengan menu lain. Takaran tidak bisa diubah
selama porsi matang, pesanan online, atau borongannya masih ada.

## Keputusan yang perlu diketahui pemilik

- Resep tidak dibatasi, jadi pemain bisa meniru komposisi resep yang masih terkunci (termasuk hadiah khas Lucky Box)
  lebih awal. Tiruannya tidak pernah lebih mahal dari aslinya dan tidak mendapat tag `spesial`.
- **Mass Food Stock** mengisi racikan yang ada di menu (+5 porsi, modal Rp0, batas per menu sama dengan resep bawaan).
  Draft dan racikan teruji yang belum dijual tidak ikut. Harganya tetap 30 diamond berapa pun jumlah menunya, jadi
  dengan 40 racikan di menu pemain menerima sampai 200 porsi tambahan; hasilnya tetap dibatasi jumlah pembeli dan
  masa simpan porsinya.
- Bonus stok **harian** Pass (utama +10, cabang +15) dan Booster Pass (+5 masing-masing) juga mengisi racikan yang ada
  di menu, atas keputusan pemilik. Artinya makin banyak racikan di menu, makin banyak porsi gratis tiap hari; batas
  per menu, sekali per hari, dan jumlah pembeli tetap berlaku.
- Karena bonus itu datang tiap hari, pemain Pass perlu menurunkan racikan dari menu dan menunggu porsinya habis
  sebelum mengubah takarannya.
- Racikan berlaku di permainan utama saja; mode multiplayer punya sistem resepnya sendiri.

## Tes

`tests/recipeAnalysis.test.ts` (rumus, selera, keseimbangan), `tests/foodLab.test.ts` (alur, stok, save, hari jualan).
