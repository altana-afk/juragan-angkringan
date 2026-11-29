# Audit Milestone 1: Redesign Pixel Art, Karakter Hidup & NPC Sosial

Juragan Angkringan · audit 29 Nov 2026 · basis kode **v0.18.5** (folder lokal `D:\Ada proyek\juragan-angkringan`)

> Catatan versi: prompt dan dokumen evaluasi menyebut v0.18.3, tetapi folder lokal sudah **v0.18.5** (pintasan keyboard, perbaikan WASD saat mengetik). GitHub masih v0.18.2. Audit ini memakai v0.18.5 karena itu kode terbaru. Isi dokumen evaluasi v0.18.3 tetap berlaku; v0.18.4 dan v0.18.5 hanya mengubah input keyboard.

Kondisi awal (diuji ulang hari ini): `tsc` bersih, **358/358 test lulus**, `vite build` sukses (Phaser 318 kB gzip terpisah).

---

## 1. Ringkasan temuan

1. **Arsitektur aset sudah siap diganti.** Semua grafis dunia lewat satu jalur: `ART_JOBS` → `registerArt(key)` → Phaser memanggil tekstur **berdasarkan kunci** (`obj_cart_basic`, `cust_mahasiswa_0_1`, …). Kode gameplay tidak tahu cara aset dibuat. PNG bisa menggantikan aset per kunci tanpa menyentuh gameplay. Jalur PNG juga sudah ada (objek kustom editor peta: `customArt.ts`, potong frame + jangkar + lampu).
2. **"Prosedural" tidak seragam.** Karakter, kucing, ikon HUD, dan ikon menu sebenarnya sudah **piksel yang ditulis tangan** sebagai pola teks di kode. Bangunan, gerobak, tenda, dan tanah dibuat **geometris** oleh `IsoPainter` (poligon + pola noise). Bagian geometris inilah yang paling terasa "dibuat mesin".
3. **Karakter terlalu kecil dan kaku.** Pelanggan 13×21 px, penjual 13×27 px dengan 2 frame "bernapas", kucing 13×11 px. Pelanggan hanya punya satu arah (menghadap depan, dicerminkan kiri/kanan) dan duduk selalu menghadap depan walau bangku menghadap arah lain. Penjual adalah **objek peta statis**, bukan entitas yang bisa bergerak.
4. **Masalah kenyamanan visual yang terlihat di screenshot:**
   - Zoom default **2,5 (desktop) dan 1,5 (ponsel)**. Zoom pecahan + nearest-neighbor membuat lebar piksel tidak rata (sebagian 2 px, sebagian 3 px) dan berkedip saat kamera digeser. Ini sumber kelelahan mata yang paling besar.
   - **Kabel listrik digambar di atas semua objek** (`DEPTH.cables = 900.000`), memotong area angkringan dan karakter.
   - Tanah (paving, rumput, tanah) memakai bintik noise kontras tinggi di seluruh peta. Ramai saat layar penuh tanah.
   - Teks di dunia ("Habis!", nama pelanggan, angka uang) memakai font sistem halus di tengah pixel art.
   - Garis tepi gelap hampir hitam (`#1b1220`) dipakai merata di karakter.
   - Di ponsel (zoom 1,5) pelanggan tampil ±20×32 px CSS. Terlalu kecil untuk diketuk (target minimum 44 px).
5. **`prefers-reduced-motion` hanya berlaku di CSS.** Asap, hujan, kedip lampu, gelembung naik-turun, dan gerak kamera di kanvas Phaser tidak menghormatinya.
6. **Fakta gameplay yang mengubah desain animasi player:** memasak terjadi di **fase Persiapan** (atau tombol Masak saat berjualan). Saat berjualan, pelanggan membeli **stok matang**. Jendela "memesan" hanya `orderMinutes = 3` menit permainan ≈ **2 detik nyata di 1×** (0,7 detik di 3×). Artinya "animasi memasak saat pelanggan memesan" harus dirancang ulang menjadi animasi **melayani** (ambil, tuang, bakar sebentar, serahkan), dan animasi **memasak** sungguhan diputar saat pemain benar-benar memasak.
7. **Belum ada sistem navigasi.** Pelanggan berjalan lewat titik jalur yang ditulis di peta (`spawns`, `seats[].approach`, `queue`). Tidak ada walkable area, collision, atau pathfinding. Player dan kucing butuh navigasi ringan baru.
8. **Sistem obrolan sudah ada dan bisa diperluas.** `CustomerLayer` punya `TalkHooks` (gelembung "…" yang bisa diketuk) dan `DialoguePanel` mendukung pembicara bukan-pelanggan-bernama (`speaker: {name, portrait, tag}`). Yang **belum ada**: pilihan respons (fitur "dialog 2 pilihan" pernah ditunda) dan identitas untuk pelanggan acak.
9. **Pengaturan visual tidak perlu masuk save.** Kualitas grafis, bahasa, dan gulir otomatis sudah disimpan per perangkat di LocalStorage terpisah. Reduced Motion bisa ikut cara ini **tanpa migrasi save**. Save hanya naik ke v14 untuk riwayat obrolan NPC.

---

## 2. Inventaris aset

### 2.1 Tekstur dunia (dibuat saat loading, `src/graphics/art/catalog.ts`)

Total **211 tekstur** dalam 22 kelompok, ditambah 8 tekstur lantai peta yang dipanggang per lokasi.

| Kelompok | Kunci tekstur | Ukuran (px) | Teknik sekarang |
| --- | --- | --- | --- |
| Efek | `fx_light` 128², `fx_glow` 32², `fx_smoke` 6², `fx_pixel` 4², `fx_tile_cursor` 32×16 | | geometris, filter LINEAR untuk cahaya |
| Gerobak | `obj_cart_{basic,standar,modern,premium}` | 57×76 | IsoPainter |
| Tenda | `obj_canopy_{orange,lights}` | 88×59 / 88×64 | IsoPainter, 4 lampu |
| Anglo & api | `obj_stove_anglo` + api 3 frame | 28×41, api 50×77 | IsoPainter + frame |
| Bangku & tikar | `bench_{x,y}_{wood,premium}`, `mat_striped`, `low_table_wood` | 40×28 … 56×27 | IsoPainter |
| Perabot jalan | tong sampah, pot, papan nama, motor merah/biru | 15×19 … 33×33 | IsoPainter |
| Penjual | `obj_seller_default_{0,1}` | **13×27** | pola piksel tulis tangan, 2 frame |
| Rumah | `house_x_{cream,mint,peach}`, `house_y_{blue,cream}` | 130×94 | IsoPainter |
| Ruko | `shop_{warung,laundry,pulsa,fotokopi}` | 130×120 | IsoPainter + font 3×5 |
| Pos ronda | `pos_ronda_default` | 78×67 | IsoPainter |
| Kampus/RSJ/Mabes | `campus_{default,rsj,mabes}` | 242×197 | IsoPainter |
| Lapak pasar | `market_stall_{merah,biru,hijau,kuning}` | 66×60 | IsoPainter |
| Stasiun & rel | `station_default`, `rail_default` | 253×169, 78×40 | IsoPainter |
| Pasar malam | bianglala, komidi putar, lampu hias | 106×125, 70×68, 66×64 | IsoPainter |
| Tempat duduk tambahan | kursi plastik, meja payung | 34×30, 44×43 | IsoPainter |
| Lampu & tiang | `street_lamp_default`, `power_pole_concrete` | 27×76, 22×91 | IsoPainter |
| Pohon | `tree_{round,tall}` | 37×60, 27×76 | geometris + noise |
| Pelanggan | 7 tipe × 2–3 palet × 4 frame + 6 tokoh (4 pelanggan bernama + 2 kenalan) × 4 frame = **92** | **13×21** | pola piksel + palet |
| Pengantar online | `rider-ojol`, `rider-kurir` | 30×31 | IsoPainter + pola |
| Tantangan | ODGJ, ormas ×2, nakes, polisi (3 frame), kucing liar & belang (3 frame), ambulans, mobil patroli | 13×21, **13×11**, 46×42 | pola piksel |
| Ikon pesanan | `fx_bubble` 24², 6 emote 11×10, 31 ikon menu 18² | | pola piksel |

### 2.2 Aset di luar katalog

| Aset | Lokasi kode | Jumlah |
| --- | --- | --- |
| Lantai peta (paving, aspal, marka, zebra, trotoar, rumput, tanah, beton, tepi diorama) | `graphics/art/ground.ts` → `ground_<peta>` | 8 peta (stadion kosong) |
| Ikon HUD & tombol 9×9 | `ui/icons.ts` | 23 |
| Ikon bahan (bentuk + warna) | `graphics/art/itemIcons.ts`, `ui/itemIcon.ts` | 21 bentuk |
| Potret dialog tokoh bernama | `namedPortrait()` lewat `pixelDataUrl` | 6 (4 tokoh + 2 kenalan) |
| Judul piksel menu utama | `ui/MainMenuUI.ts`, `pixelFont.ts` 3×5 | 1 |
| Cahaya & suasana | `world/timeOfDay.ts`, `LightingSystem.ts` | keyframe 15.00–05.00 |
| Hujan & kabut panas | `world/WeatherFx.ts` (garis `Graphics`) | prosedural murni |
| Kabel listrik | `WorldBuilder.ts` (kurva bezier) | prosedural murni |
| Teks dunia | `add.text` font sistem | nama, "Habis!", uang melayang |

### 2.3 Celah aset (disebut di prompt tetapi belum ada di game)

Upgrade berikut **tidak punya wujud di dunia**: kompor tambahan, wajan besar, lemari pendingin, kulkas, rak penyimpanan, peralatan minuman, kipas angin, terpal hujan, Wi-Fi, radio, obat nyamuk, **kursi tunggu (bangku antre)**, toilet umum, motor kurir, kotak termos, semua gudang. Prompt meminta "kompor", "tempat penyimpanan", dan "bangku antre", jadi ini **aset baru**, bukan penggantian. Perlu keputusan apakah ikut redesign (lihat bagian 9).

Peta: Seberang RSJ dan Depan Mabes masih salinan tata letak Dekat Kampus. **Dekat Stadion Bola** berkas petanya ada tetapi kosong (0 objek, tanpa titik pelanggan), jadi itu pekerjaan desain peta baru, bukan redesign.

---

## 3. Arsitektur yang terkait

| Sistem | Berkas | Dampak redesign |
| --- | --- | --- |
| Registri tekstur | `TextureFactory.ts` (`registerArt`, `getArtInfo`, `applyAnchor`) | Titik masuk PNG; jangkar & metadata (lampu, asap, kabel) ikut pindah ke JSON |
| Loading | `LoadingScene.ts` | Tambah `preload` sprite sheet; generator lama jadi cadangan per kunci |
| Isometrik & depth | `IsoMath.ts` (ubin 32×16), `depth.ts` (center/front/ground) | Dipertahankan; kabel perlu depth baru |
| Dunia | `WorldBuilder.ts`, `objectTypes.ts`, `MapData.ts` | Penjual dari objek statis menjadi entitas; zona jalan baru di JSON peta |
| Pelanggan | `SalesSimulation.ts` (logika murni), `CustomerLayer.ts` (tampilan) | Animasi arah & duduk; NPC sosial lewat `TalkHooks` |
| Tantangan & kucing | `ChallengeLayer.ts`, `hasPetCat()` | Si Belang kini sprite diam yang menoleh tiap 2,6 dtk; reaksi "Hus!" harus tetap |
| Cerita | `StorySystem.ts`, `DialoguePanel.ts` | Tidak diubah; NPC acak memakai jalur data terpisah |
| Cahaya | `LightingSystem.ts` (WebGL + cadangan Canvas) | Penyetelan intensitas/falloff, bukan penggantian |
| Pengaturan | `graphicsSettings.ts`, `uiSettings.ts` (LocalStorage) | Tempat Reduced Motion & zoom piksel-pas |
| Save | `SaveSystem.ts` v13 | v14 hanya untuk riwayat obrolan NPC |
| i18n | `tr()`, `src/i18n/en/data/*.json` (tumpangan per `id`) | Dialog NPC ikut pola ini |

---

## 4. Art direction: Cozy Indonesian Pixel Night

**Rasa yang dituju:** jalan kampung hangat jam 20.00, lampu gerobak kuning, sisa cahaya biru di langit, tanah dan bangunan kalem, karakter dan gerobak jadi pusat perhatian.

**Hierarki visual (dari paling terang/kontras):**
1. Gerobak, penjual, pelanggan, gelembung pesanan.
2. Tempat duduk dan perabot angkringan.
3. Bangunan dekat dan pohon.
4. Jalan, trotoar, tanah: kontras paling rendah, tekstur paling tenang.

**Aturan gambar:**
- **Satu arah cahaya** untuk semua aset: kunci dari kiri-atas, sisi y+ (kiri) terang, sisi x+ (kanan) setengah gelap. Malam ditambah cahaya lokal hangat dari runtime, bukan digambar di sprite.
- **Garis tepi selektif (sel-out):** tepi luar memakai warna gelap dari hue bahan itu sendiri, bukan hitam. Hanya karakter dan objek interaktif yang boleh garis tepi gelap penuh di bagian bawah siluet agar terbaca.
- **Tanpa anti-aliasing otomatis**, tanpa gradasi halus, tanpa piksel semi-transparan kecuali bayangan tanah (satu tingkat alpha tetap) dan efek cahaya.
- **Dithering hemat:** hanya untuk transisi besar (langit, bayangan tenda). Tanah memakai gugus piksel besar beraturan, bukan bintik acak.
- **Saturasi:** warna jenuh hanya untuk aksen kecil (terpal, papan nama, lampu). Bidang besar memakai versi desaturasi.
- **Hue shifting:** bayangan bergeser ke ungu/biru, highlight bergeser ke kuning, supaya malam terasa hangat tanpa harus gelap.
- **Siluet dulu:** setiap karakter harus bisa dikenali dari siluet hitam (peci penjual, helm ojol, ransel mahasiswa, jilbab, dll.).

Lembar perbandingan ukuran dan draf palet: `art-direction-sheet.png` (dilampirkan bersama dokumen ini).

---

## 5. Panduan palet (draf, ±40 warna)

Satu palet master untuk semua aset (`assets/palette/cozy-night.gpl`, bisa dibuka Aseprite). Validator test menolak warna di luar palet.

| Ramp | Warna (gelap → terang) |
| --- | --- |
| Garis & bayangan | `2a1f2d` `3b2e3f` `544457` |
| Kayu | `3d2a22` `5e3d2b` `87583a` `b07a4e` `d3a476` |
| Terpal | `8c3b2a` `c0583a` `de7d52` `f0b089` `f2e2c2` |
| Batu / paving | `4a4650` `6b6670` `8d8790` `b0a9a8` |
| Aspal | `2f3038` `3c3d47` `4b4c57` |
| Rumput | `2e4a2f` `41643a` `587f45` `759c55` |
| Kulit (3 nada × 3 tingkat) | `6e4630` `9a6644` `c68a5a` `e2b48a` (+ ramp terang & gelap) |
| Cahaya hangat | `e86a33` `ffb85c` `ffcf7a` `ffe9bf` |
| Langit malam | `1f2340` `2c3158` `434a78` `6a6f9c` |
| Aksen | `3f8a86` `5fb8b0` `d8584a` `e9c25a` |

Ramp tembok rumah (krem, mint, persik, biru), kaca, dan seng akan ditambahkan dari palet lama `PAL` dengan saturasi diturunkan ±15%.

---

## 6. Panduan ukuran sprite

**Usulan: Opsi A, density tetap** (ubin 32×16 tidak berubah, karakter diperbesar). Opsi B (density 2×) dijelaskan di bagian 9.

| Jenis | Kanvas per frame | Jangkar (pivot) | Catatan |
| --- | --- | --- | --- |
| Player (penjual) | 16×32 | tengah-bawah (8, 31) | naik dari 13×27 |
| Pelanggan dewasa | 16×28 | (8, 27) | naik dari 13×21; tinggi badan bervariasi 24–27 px |
| Tokoh bernama & NPC tantangan | 16×28 | (8, 27) | siluet khas per tokoh |
| Kucing | 16×12 | (8, 11) | naik dari 13×11 |
| Pengantar motor | 32×32 | (16, 30) | |
| Objek kecil (pot, tong, ceret) | kelipatan 8, maks 16×24 | tengah alas | |
| Perabot (bangku, meja, tikar) | lebar = alas iso + 4 px | tengah alas | |
| Gerobak & tenda | ≈ ukuran sekarang (57×76, 88×64) | tengah alas | sudah proporsional |
| Bangunan | mengikuti alas iso (130×94 … 253×169) | tengah alas | |
| Ubin tanah | 32×16 (+ sisi tegak 2–10 px) | | atlas ubin, bukan noise |
| Ikon menu & bahan (dunia & UI) | 16×16 | | dari 18×18 dan 9×9 |
| Ikon HUD | 12×12 (tampil ×2/×3 CSS) | | dari 9×9 |
| Gelembung | 20×20, emote 9×9 | | |

Zoom kamera dibatasi **bilangan bulat** (1, 2, 3, 4, 5) agar setiap piksel tampil sama besar. Zoom default ponsel 2, desktop 3.

---

## 7. Spesifikasi animasi

Semua animasi diekspor dari Aseprite (PNG sheet + JSON dengan *frame tags*). Arah: **4 arah isometrik** (SE, SW, NE, NW). Yang digambar: arah depan (SE) dan belakang (NE); SW dan NW dicerminkan **hanya jika desainnya simetris aman** (handuk di bahu penjual pindah sisi saat dicerminkan, jadi penjual digambar 4 arah penuh).

### Player (penjual)
| Tag | Frame | ms/frame | Ulang | Prioritas | Bisa disela |
| --- | --- | --- | --- | --- | --- |
| `idle_{dir}` | 4 | 220 | ya | 0 | ya |
| `idle_look` (menoleh), `idle_stretch`, `idle_wipe` (lap meja) | 6 | 160 | tidak | 0 | ya |
| `walk_{dir}` | 6 | 110 | ya | 1 | ya |
| `serve_take` (ambil dari etalase) | 4 | 120 | tidak | 3 | tidak |
| `serve_pour` (tuang minuman) | 6 | 120 | tidak | 3 | tidak |
| `serve_handover` (serahkan) | 4 | 120 | tidak | 3 | tidak |
| `cook_fry` (wajan/aduk) | 6 | 120 | ya | 2 | ya |
| `cook_grill` (kipas sate/jagung di anglo) | 6 | 120 | ya | 2 | ya |
| `cook_boil` (aduk panci, mi rebus) | 6 | 140 | ya | 2 | ya |
| `talk` | 2 | 250 | ya | 4 | ya |

### Kucing (Si Belang & kucing liar)
| Tag | Frame | Catatan |
| --- | --- | --- |
| `idle_{dir}` | 4 | ekor bergerak |
| `walk_{dir}` | 6 | |
| `run_{dir}` | 4 | kucing liar & mengusir |
| `sit_down` → `sit` | 3 → 4 | transisi lalu loop ekor |
| `sleep` | 4 | napas lambat, 400 ms/frame |
| `look` | 4 | |
| `groom` | 6 | menjilat kaki |
| `stretch` | 6 | |
| `hiss` | 4 | saat mengusir kucing liar |

### Pelanggan & NPC
| Tag | Frame | Catatan |
| --- | --- | --- |
| `walk_{dir}` | 6 | |
| `stand_{dir}` | 2 | napas |
| `sit_{SE,SW}` | 2 | sesuai arah bangku |
| `eat` | 4 | suap |
| `drink` | 4 | |
| `talk` | 2 | saat diajak bicara / mengobrol antar-NPC |

Efek: api anglo 4 frame, asap 6 frame (sprite, bukan lingkaran), percikan upgrade 6 frame, koin 6 frame, hujan 3 gaya tetes.

---

## 8. Rencana implementasi konkret

### Prinsip migrasi
- **Kunci tekstur tidak berubah.** PNG baru didaftarkan dengan kunci yang sama. Jika PNG untuk sebuah kunci belum ada, generator lama tetap berjalan. Aset lama dihapus hanya setelah penggantinya lolos validasi.
- **Logika baru tanpa Phaser** (`systems/`), seperti `SalesSimulation`, supaya bisa diuji di Node.
- **Semua perilaku player, kucing, dan NPC bersifat kosmetik:** membaca state, tidak pernah menulis ekonomi, waktu layanan, kursi, atau stok.

### M2 · Pipeline aset pixel art
- `src/assets/sprites/<kelompok>/<nama>.png` + `<nama>.json` (ekspor Aseprite) + `src/assets/manifest.json`: kunci, file, ukuran frame, jangkar, tag animasi, lampu/asap/kabel, status (`legacy` / `new`).
- `AssetLoader` (preload lewat `import.meta.glob`, sama seperti objek kustom) dan `registerSheet()` di `TextureFactory`.
- `AnimationLibrary`: membuat animasi Phaser dari tag Aseprite; `CharacterAnimator`: state, arah, prioritas, bisa-disela, variasi idle, update hanya saat frame berganti atau objek terlihat.
- `assets:check` + test validasi: file ada, ukuran kelipatan frame, jangkar di dalam frame, **semua piksel ada di palet master**, tanpa piksel semi-transparan liar, setiap kunci yang dipakai kode punya entri, tag animasi wajib lengkap.
- Panel debug "Aset": daftar kunci yang masih `legacy` sebagai ukuran kemajuan redesign (target 0).
- Aset prioritas: player, kucing, gerobak 4 varian, bangku & meja, pelanggan (1 tipe dulu sebagai acuan gaya), ubin tanah dasar.

### M3 · Redesign dunia
- Seluruh kelompok di bagian 2.1–2.2, per lokasi: Jalan Kampung → Kampus → Pasar → Stasiun → Pasar Malam → RSJ → Mabes.
- Identitas lokasi tidak hanya warna: RSJ (pagar, taman, papan RS), Mabes (gerbang, pos jaga, tiang bendera), Stasiun (peron, papan jadwal), Pasar (keranjang, gerobak sayur), Kampus (papan pengumuman, parkir sepeda).
- Perbaikan kenyamanan: zoom bilangan bulat, kabel di depth yang benar dan transparan di dekat angkringan, tanah tenang, teks dunia dengan font piksel 5×7 baru.

### M4 · AI player & kucing
- **Navigasi ringan** (`systems/NavGrid.ts`): grid 0,25 ubin per peta dari alas objek `blocking` + zona baru di JSON peta: `zones.staff` (area penjual) dan `zones.pet` (area kucing). A* kecil dengan cache, validasi jalur, diuji di Node. Editor peta mendapat kuas zona.
- **VendorBrain** (state prioritas): Interaksi > Melayani > Memasak > Kembali > Jalan santai.
  - Melayani: dipicu event `order` dari simulasi. Penjual selalu berada maks. ±1,5 ubin dari titik layan saat ada rombongan di antrean/memesan, jadi tidak ada jalan jauh. Animasi bisa melewati jendela 2 detik simulasi tanpa memengaruhi hitungan.
  - Memasak: diputar setelah pemain memasak di panel Persiapan/Masak, variasi dari kategori resep (`gorengan` → goreng, `sate` → bakar, `makanan` → aduk, `minuman` → tuang).
  - Jalan santai: hanya saat tidak ada rombongan menunggu; jeda 4–12 dtk; jarak pendek di zona staff.
- **PetBrain** (bobot acak menurut jam): malam awal lebih sering berjalan, lewat 23.00 lebih sering duduk/tidur. Mendekati player, duduk dekat bangku kosong, menoleh ke pelanggan baru. Saat kucing liar datang: lari ke titik gerobak + `hiss` + "Hus!" (perilaku pencegahan pencurian tetap dari `challengeCat`, tidak diubah).
- Tidak ada data AI di save (sesuai aturan "jangan simpan animasi sementara").

### M5 · NPC sosial
- **Identitas NPC acak:** kumpulan ±24 warga tetap per kota (nama, pekerjaan, kepribadian dari 10 tipe, gaya bicara, topik favorit, keramahan). Rombongan acak dipetakan ke warga ini secara deterministik (seed hari + id rombongan), sehingga warga yang sama bisa datang lagi dan **mengingat** obrolan terakhir.
- **Bisa diajak bicara** saat antre, duduk, atau makan; tidak saat sedang memesan atau pergi. Ketuk/klik sprite (area ketuk minimal 44 px di ponsel), indikator kecil "…" muncul hanya untuk NPC yang punya topik baru, agar layar tidak ramai.
- **Database dialog** data-driven: `src/data/npcDialogue/{daily_life,angkringan,gossip,conspiracy,weather,events,location,special}.json` (Indonesia) + `src/i18n/en/data/npcDialogue/*.json` (Inggris, per `id`). Saya usulkan **tidak** memakai kolom `language` per entri, karena game sudah punya pola tumpangan per `id` dan `tests/i18n.test.ts` otomatis menolak dialog tanpa terjemahan.
- Setiap entri: `id`, `category`, `personality[]`, `lines[]`, `responses[]` (opsional, maks 3, bisa ke entri lanjutan), `conditions` (cuaca, jam, event, lokasi, fase cerita, harga bahan naik), `cooldownDays`.
- Target isi awal: 30 sehari-hari, 20 angkringan, 20 gosip & humor, 30 konspirasi fiktif, 10 cuaca & event (110 entri, ±330 baris per bahasa). Konspirasi selalu dalam lore kampung, ada NPC yang percaya, yang membantah, dan yang punya "bukti" konyol.
- `DialoguePanel` ditambah **pilihan respons** (tombol ≥44 px, keyboard 1–3), tanpa mengubah perilaku dialog cerita.
- **Tanpa efek ekonomi** dari obrolan acak (supaya tidak bisa dieksploitasi dan tidak mengganggu keseimbangan).
- NPC yang sudah duduk kadang saling mengobrol (gelembung kosmetik), tanpa memengaruhi kursi.

### M6 · UI & polish
- Panel dialog baru (maks. 34% tinggi layar ponsel, 260 px desktop), indikator interaksi, ikon HUD 12×12, ikon menu 16×16, efek, cahaya.
- **Pengaturan → Animasi:** Normal / Minimal / Kurangi gerak (bawaan mengikuti `prefers-reduced-motion`). Kurangi gerak: asap & hujan ≤25%, tanpa kedip lampu, tanpa gelembung naik-turun, kamera tanpa animasi geser, jalan santai player & kucing lebih jarang. Animasi gameplay (melayani, pelanggan berjalan) tetap. Disimpan di LocalStorage seperti kualitas grafis.

### M7 · QA akhir
- Seluruh test lama + test baru, build, `smoke.py`, `english.py`, screenshot per lokasi (desktop 1280×720, ponsel 360×780) dalam WebGL dan `?renderer=canvas`, mode Hemat, Reduced Motion, save v13 → v14.

### Save v14 (hanya satu tambahan)
```
npcSocial: {
  recent: { dialogueId, day }[]   // maks 60, untuk cooldown
  residents: Record<residentId, { lastTopic, talks, lastDay }>  // maks 24
}
```
Migrasi v13 → v14 mengisi nilai kosong. Pengaturan animasi dan zoom tidak masuk save.

### Test baru (perkiraan ±70)
Aset (manifest, palet, jangkar, kunci hilang → cadangan), NavGrid (batas zona, tabrakan, jalur valid di 7 peta), VendorBrain (prioritas, sela oleh pesanan, tidak mengubah state game), PetBrain (bobot jam, kepemilikan upgrade, reaksi kucing bandit), NPC (pemilihan dialog, kepribadian, cooldown, kondisi cuaca/event, riwayat, lokal ID & EN), save (v13 dimuat, migrasi, batas riwayat).

### Versi
Diusulkan dikerjakan sebagai **v0.19.0** dengan rilis bertahap per milestone (0.19.0 pipeline + karakter, 0.20.0 dunia, dst.), supaya pemain itch.io tidak menunggu semua selesai.

---

## 9. Keputusan yang dibutuhkan sebelum Milestone 2

1. **Siapa yang menggambar aset?** Pilihan:
   - **A.** Kamu menggambar di Aseprite mengikuti dokumen ini; saya membangun pipeline, validator, AI, NPC, dan memasang aset yang kamu kirim.
   - **B.** Saya menyusun piksel satu per satu langsung sebagai PNG terindeks berpalet (bisa dibuka & disunting di Aseprite), lalu kamu memeriksa dan merapikan. Jujur soal batasnya: hasilnya rapi dan konsisten, tetapi bukan setara ilustrator piksel profesional, dan untuk ±250 aset ini butuh banyak sesi.
   - **C. (usulan)** Campuran: saya buat aset acuan gaya (player, kucing, 1 pelanggan, gerobak, ubin) + semua spesifikasi; kamu menyunting acuan itu sampai cocok, lalu sisanya dikerjakan bergantian.
2. **Pixel density:** Opsi A (ubin tetap 32×16, karakter 16×28–16×32) atau Opsi B (semua 2×, karakter ±32×56 sesuai angka di prompt, pekerjaan menggambar ±4 kali lipat dan semua konstanta isometrik, peta, dan radius cahaya ikut berubah). Usulan: **A**.
3. **Arah karakter:** 4 arah (usulan) atau 8 arah (biaya gambar ±2×).
4. **Lingkup tambahan:** apakah upgrade yang belum punya wujud (kompor tambahan, kulkas, kipas, bangku antre, dll.) ikut dibuatkan aset, dan apakah peta Dekat Stadion Bola didesain sekarang atau tetap tersembunyi.
5. **Zoom bilangan bulat:** setuju mengganti langkah zoom 1,5 / 2,5 / 3,5 menjadi 1 / 2 / 3 / 4 / 5?
