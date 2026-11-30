# Function Registry — skrip Python (tools/pixel-art, tools/map-editor, tests/e2e)

> Audit 2026-11-30. Kembali ke [indeks](../04_FUNCTION_AND_CLASS_REGISTRY.md).

## `tests/e2e/admin_dashboard.py` (302 baris)

> E2E dashboard admin iklan (Milestone 5), di desktop (1280×800) dan HP (390×844, sentuh).      npm run admin:build     node --experimental-strip-types tests/e2e/admin_server.ts 8799      # terminal lain     python tests/e2e/admin_dashboard.py [http://127.0.0.1:8799] [folder-screenshot]  Memeriksa: lo

Import: `asyncio`, `json`, `os`, `playwright.async_api`, `sys`, `urllib.request`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `check` | function | 23–25 | name, ok, detail | — |
| `api` | function | 28–32 | method, path, body, token | — |
| `login` | function | 35–40 | page, user, pw | — |
| `go` | function | 43–53 | page, path, mobile | — |
| `no_overflow` | function | 56–58 | page, label | — |
| `shot` | function | 61–64 | page, name | — |
| `run` | function | 70–286 | p, label, viewport, mobile | — |
| `main` | function | 289–298 |  | — |

## `tests/e2e/ads.py` (153 baris)

> E2E iklan dinamis (Milestone 2) dengan sumber demo lokal (?adsdemo, DEMO DATA).  Memeriksa:   1. Iklan lokal berhasil dimuat & tampil di billboard (desktop & ponsel, WebGL & Canvas)   2. Iklan berganti otomatis (rotasi)   3. Materi dari cache dipakai saat sumber iklan tidak bisa dihubungi (muat ulan

Import: `asyncio`, `os`, `playwright.async_api`, `sys`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `open_game` | function | 34–47 | ctx, query | — |
| `wait_creative` | function | 50–57 | page, timeout_s | — |
| `main` | function | 60–148 |  | — |

## `tests/e2e/ads_backend.py` (75 baris)

> E2E game ↔ backend iklan (Milestone 3).  Butuh: backend berjalan (npm run ads:server, provider mock) dan game di-build dengan VITE_ADS_CONFIG_URL=/api/ads/config lalu `npx vite preview` (proxy /api/ads → backend).      python tests/e2e/ads_backend.py [http://localhost:4173] [admin] [sandi] [http://1

Import: `asyncio`, `json`, `playwright.async_api`, `sys`, `urllib.request`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `api` | function | 28–32 | method, path, body, token | — |
| `main` | function | 35–71 |  | — |

## `tests/e2e/billboards.py` (82 baris)

> E2E billboard iklan (Milestone 1): semua lokasi × desktop/ponsel × WebGL/Canvas. Memeriksa: area iklan billboard tergambar di setiap peta, disembunyikan saat di luar kamera, tidak ada error console, dan game tetap jalan. Tangkapan layar disimpan ke folder keluaran.  Pakai:     npm run build && npx v

Import: `asyncio`, `os`, `playwright.async_api`, `sys`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `run` | function | 35–63 | browser, renderer, name, viewport, mobile | — |
| `main` | function | 66–77 |  | — |

## `tests/e2e/english.py` (265 baris)

> Uji end-to-end bahasa Inggris (Chrome + Playwright).  Alur: buka game dalam bahasa Indonesia → Pengaturan → pilih English → game dimuat ulang dalam bahasa Inggris → buka semua layar (menu utama, panduan semua tab, belanja, dapur, gudang, usaha: upgrade/promosi/pengantaran/ cabang/statistik/bank, lok

Import: `asyncio`, `json`, `os`, `playwright.async_api`, `re`, `sys`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `audit` | function | 48–55 | text | — |
| `flow` | function | 58–247 | browser, name, viewport, mobile | — |
| `main` | function | 250–261 |  | — |

## `tests/e2e/locations.py` (66 baris)

> QA visual per lokasi (M7): semua peta × desktop/ponsel × WebGL/Canvas × siang/malam. Menyimpan tangkapan layar ke folder keluaran dan gagal bila ada error console.  Pakai:     npm run build && npx vite preview --port 4173     python tests/e2e/locations.py [http://localhost:4173] [folder-keluaran]

Import: `asyncio`, `os`, `playwright.async_api`, `sys`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `run` | function | 21–45 | browser, renderer, name, viewport, mobile, prefs | — |
| `main` | function | 48–63 |  | — |

## `tests/e2e/smoke.py` (134 baris)

> Uji asap end-to-end (Chrome + Playwright) untuk Juragan Angkringan.  Menjalankan alur nyata di desktop (1280x800) & ponsel (390x844): menu → tutorial → belanja → masak → atur harga → berjualan sampai tutup → laporan → hari 2 → upgrade (dunia dibangun ulang) → pengaturan → kembali ke menu → lanjutkan

Import: `asyncio`, `json`, `playwright.async_api`, `sys`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `flow` | function | 24–116 | browser, name, viewport, mobile | — |
| `main` | function | 119–130 |  | — |

## `tools/pixel-art/actions.py` (296 baris)

> Pose kerja penjual (Milestone 4): melayani, menuang, menggoreng, membakar, mengelap, meregang, mengobrol.  Setiap frame = tubuh dari `people.person` dengan lengan dilepas, lalu lengan & barang digambar ulang. Arah 'se' (depan) dan 'ne' (belakang); sw/nw dicerminkan di game.

Import: `__future__`, `people`, `px`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `_strip_arms` | function | 14–28 | cv, facing, bob | Lepas lengan bawah (kulit) di kedua sisi; lengan baju pendek tetap. |
| `_limb` | function | 31–40 | pts, w, h | Lengan 2 px (kulit terang di atas/kiri, gelap di bawah) dengan garis tepi tinta. |
| `_hand` | function | 43–45 | cv, x, y | — |
| `plate` | function | 50–58 | cv, x, y, food | Piring 8x3 dengan isi (nasi kucing / gorengan). |
| `glass` | function | 61–68 | cv, x, y, tea | — |
| `kettle` | function | 71–88 | cv, x, y, tilt | Ceret aluminium; tilt 0 tegak, 1 miring menuang. |
| `wok` | function | 91–98 | cv, x, y | — |
| `spatula` | function | 101–103 | cv, x0, y0, x1, y1 | — |
| `fan` | function | 106–116 | cv, x, y | Kipas bambu anyam. |
| `cloth` | function | 119–120 | cv, x, y | — |
| `_base` | function | 126–129 | look, facing, bob | — |
| `_arms` | function | 132–147 | cv, left, right, behind | Gambar lengan. behind=True: lengan di belakang tubuh (pandangan punggung), hanya terlihat di luar siluet. |
| `_rest_left` | function | 150–151 | cv | — |
| `_rest_right` | function | 154–155 | cv | — |
| `serve` | function | 158–184 | look, facing, step | 0 = ambil (tangan turun ke etalase), 1 = bawa piring di depan dada, 2 = sodorkan. |
| `pour` | function | 187–200 | look, facing, step | Menuang teh dari ceret ke gelas: 0 angkat, 1 tuang, 2 tuang (aliran). |
| `fry` | function | 203–213 | look, facing, step | Mengaduk wajan dengan sutil (3 langkah). |
| `grill` | function | 216–228 | look, facing, step | Mengipas anglo: kipas naik-turun. |
| `wipe` | function | 231–242 | look, facing, step | Mengelap meja gerobak dengan lap. |
| `stretch` | function | 245–250 | look, facing, step | Meregangkan badan: 0 tangan naik setengah, 1 penuh ke atas. |
| `talk` | function | 253–262 | look, facing, step | Mengobrol: satu tangan bergerak menjelaskan. |
| `action_frames` | function | 276–282 | look | — |
| `action_anims` | function | 285–295 | prefix | — |

## `tools/pixel-art/billboards.py` (402 baris)

> Billboard iklan (density 2x): papan kecil, papan besar (standar & lebar), papan digital, dan iklan dinding.  Setiap jenis digambar langsung untuk dua arah (bukan dicerminkan, supaya arah cahaya tetap benar):   * sumbu x  → papan memanjang di sumbu x, muka menghadap kiri-bawah layar (sw)   * sumbu y 

Import: `__future__`, `font`, `os`, `props`, `px`, `sys`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `shear_top` | function | 36–38 | j, w, skew | Pergeseran kolom j (piksel ke bawah). Harus sama dengan shearOffset() di shear.ts. |
| `shear_rect` | function | 41–49 | cv, x, y, w, h, skew, color | Persegi panjang w×h yang digeser per kolom. color: warna atau fungsi (i, j) -> warna\|None. |
| `stage_for` | function | 52–54 | axis, length, depth, height, margin | Kanvas cukup untuk alas length×depth di sepanjang sumbu papan. |
| `Board` | class | 57–100 |  | Proyeksi koordinat lokal papan: a = sepanjang papan, b = tegak lurus (ke arah muka), z = tinggi. axis 'x': u = a, v = b (muka = sisi y+). axis 'y': u = b, v = a (muka = sisi x+). |
| `Board.__init__` | method | 63–65 | self, iso, axis | — |
| `Board.uv` | method | 67–68 | self, a, b | — |
| `Board.box` | method | 70–75 | self, a0, b0, a1, b1, z0, z1, top, side_lit, side_dark | Kotak; side_lit = sisi kiri layar (lebih terang), side_dark = sisi kanan layar. |
| `Board.shadow` | method | 77–80 | self, a0, b0, a1, b1 | — |
| `Board.quad` | method | 82–83 | self, pts, color | — |
| `Board.line` | method | 85–86 | self, p, q, color | — |
| `Board.face_rect` | method | 88–94 | self, a0, a1, bf, zt | Kiri-atas kotak pembatas muka di bidang b = bf (a0..a1, puncak zt) → (x, y, lebar) piksel kanvas. |
| `Board.front` | method | 96–100 | self, a0, a1, bf, zb, zt, color | — |
| `framed` | function | 103–115 | border, frame, inner, hi, lo | Warna muka papan: bingkai + isi. hi/lo = garis terang (atas) & gelap (bawah) bingkai. |
| `board_slab` | function | 118–122 | bd, a0, a1, bf, t, zb, zt, top, side, face_w, face_h, face_color | Papan tebal t: tepi atas & ujung yang terlihat lewat iso, muka lewat geser persis. Kembalikan surface. |
| `surface_meta` | function | 125–137 | bd, frame_rect, border | adSurface (piksel kanvas, belum relatif jangkar) untuk area di dalam bingkai. |
| `finish` | function | 140–146 | cv, iso, surface, lights, keep_inner | — |
| `check_surface` | function | 149–155 | cv, s, backing | Pastikan area iklan benar-benar terisi warna latar (rumus geser = gambar) dan ukurannya baku. |
| `paint_small` | function | 163–174 | axis | Papan iklan kecil di dua kaki besi (area iklan 48×24). |
| `paint_large` | function | 177–210 | axis, wide | Baliho besar di kaki baja + jalan servis + dua lampu sorot (area iklan 96×48 / 144×48). |
| `paint_digital` | function | 213–233 | axis | Layar LED di satu tiang (area iklan 64×36, 16:9). |
| `paint_wall` | function | 236–274 | axis, long, style | Iklan dinding. tembok = tembok bata berplester dengan iklan dicat (bisa berdiri sendiri); tempel = pelat iklan berbaut untuk ditempel rapat ke dinding bangunan (letakkan tepat di depan dinding). Area iklan 56×28 (standar) / 96×32 (panjang). |
| `text_w` | function | 293–294 | text, scale | — |
| `poster` | function | 297–320 | w, h, design | — |
| `pad` | function | 336–345 | items | — |
| `export` | function | 348–374 |  | — |
| `previews` | function | 377–393 | path | Pratinjau diperbesar (pemeriksaan visual saja). |

## `tools/pixel-art/build_all.py` (340 baris)

> Ekspor semua lembar sprite induk ke src/assets/art/&lt;grup>/&lt;nama>.png + .json.  Pakai:  python tools/pixel-art/build_all.py            (menolak menimpa PNG yang sudah disunting tangan)         python tools/pixel-art/build_all.py --force    (timpa semuanya)  Setelah itu jalankan `npm run assets:pack` 

Import: `__future__`, `actions`, `billboards`, `buildings`, `cats`, `decor`, `icons`, `json`, `looks`, `os`, `people`, `props`, `px`, `street`, `sys`, `tiles`, `upgrade_props`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `human_anims` | function | 39–45 | prefix | — |
| `human_rows` | function | 48–53 | looks | — |
| `export_humans` | function | 59–100 |  | — |
| `export_cats` | function | 103–123 |  | — |
| `pad_all` | function | 126–136 | items | Samakan ukuran frame dalam satu lembar; jangkar per sprite disimpan terpisah. |
| `export_icons` | function | 139–149 |  | — |
| `export_props` | function | 152–184 |  | — |
| `export_tiles` | function | 187–199 |  | — |
| `_sheet` | function | 202–208 | group, name, items, usage, keys, metas, columns | items: [(nama frame, (kanvas, ax, ay))]; keys: {kunci sprite: nama frame}. |
| `export_world` | function | 211–309 |  | — |
| `export_decor` | function | 312–325 |  | — |

## `tools/pixel-art/buildings.py` (456 baris)

> Objek dunia (density 2x) bagian 2: bangunan & wahana. Alas sama dengan aset lama. Dinding tanpa noise acak: bidang rata dengan pita dasar, bingkai jendela, dan atap genteng berpola.

Import: `__future__`, `font`, `math`, `props`, `px`, `street`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `Front` | class | 23–49 |  | Bidang muka bangunan: facing 'x' (u = plane, sepanjang v) atau 'y' (v = plane, sepanjang u). |
| `Front.__init__` | method | 26–27 | self, iso, facing, plane, span | — |
| `Front.rect` | method | 29–34 | self, along, z, length, h, color, eps | — |
| `Front.window` | method | 36–44 | self, along, z, w, h, lit | — |
| `Front.light` | method | 46–49 | self, along, z, w, h | — |
| `tile_roof` | function | 52–61 | base, dark, line | Pola genteng di layar: baris 3 px, sambungan bergeser tiap baris. |
| `zinc_roof` | function | 64–65 | base, rib | — |
| `pitched_roof` | function | 68–84 | iso, w, d, H, R, o, ridge, roof_fn, back, gable, edge | — |
| `walls` | function | 87–92 | iso, w, d, H, ramp, base | — |
| `paint_house` | function | 97–128 | axis, variant | — |
| `paint_shop` | function | 142–182 | variant | — |
| `paint_pos_ronda` | function | 185–209 |  | — |
| `paint_campus` | function | 221–278 | variant | — |
| `paint_stall` | function | 287–313 | variant | — |
| `paint_rail` | function | 318–329 |  | — |
| `paint_station` | function | 332–369 |  | — |
| `paint_ferris_wheel` | function | 377–403 |  | — |
| `paint_carousel` | function | 406–433 |  | — |
| `paint_string_lights` | function | 436–455 |  | — |

## `tools/pixel-art/cats.py` (200 baris)

> Kucing 24x18 (density 2x, tampil 12x9). Jangkar kaki (12, 16). Pola diketik tangan.

Import: `px`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `frame` | function | 182–185 | rows, look | — |
| `walk` | function | 188–191 | look, i | — |
| `frames` | function | 194–199 | look | — |

## `tools/pixel-art/decor.py` (228 baris)

> Dekorasi khas lokasi (density 2x) supaya tiap lokasi punya identitas, bukan sekadar beda warna.

Import: `__future__`, `font`, `math`, `props`, `px`, `street`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `_done` | function | 16–18 | cv, iso | — |
| `notice_board` | function | 21–39 |  | Papan pengumuman kampus penuh selebaran (Dekat Kampus). |
| `bicycle` | function | 42–52 | iso, u, v, col | — |
| `bike_rack` | function | 55–65 |  | Parkir sepeda mahasiswa (Dekat Kampus). |
| `produce_baskets` | function | 68–80 |  | Keranjang sayur & karung bawang di pinggir pasar (Pinggir Pasar). |
| `timetable_board` | function | 83–102 |  | Papan jadwal kereta berdiri (Depan Stasiun). |
| `balloon_cart` | function | 105–121 |  | Gerobak penjual balon warna-warni (Pasar Malam). |
| `fence` | function | 124–136 | variant | Pagar besi bercat sepanjang sumbu y (RSJ hijau, Mabes hitam). |
| `flower_bed` | function | 139–152 |  | Taman bunga berbatas bata (Seberang RSJ). |
| `guard_post` | function | 155–169 |  | Pos jaga dengan palang pintu (Depan Mabes). |
| `stadium` | function | 172–198 |  | Tribun stadion: dinding beton berlengkung, papan nama, menara lampu sorot (Dekat Stadion Bola). |
| `team_flags` | function | 201–212 |  | Umbul-umbul suporter merah-putih & hijau di tiang bambu, sepanjang sumbu y. |

## `tools/pixel-art/decorate_maps.py` (66 baris)

> Identitas visual per lokasi: tambah dekorasi khas, tata ulang Seberang RSJ & Depan Mabes, buat peta Dekat Stadion Bola dari tata letak lapak Dekat Kampus. Sekali jalan; idempoten (objek "dek-" diganti). Setelah ini jalankan place_upgrades.py agar objek upgrade menghindari dekorasi baru.

Import: `__future__`, `copy`, `place_upgrades`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `deco` | function | 13–19 | mid, items, remove | — |
| `main` | function | 22–61 |  | — |

## `tools/pixel-art/font.py` (62 baris)

> Huruf papan nama 5 baris (lebar 3, kecuali M/N/W/V lebih lebar agar tidak tertukar dengan H).

Import: —

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `spans` | function | 20–29 | text | Kolom-kolom teks: (huruf, kolom glyph) atau None untuk jarak antarhuruf. |
| `pixel` | function | 32–36 | text_spans, col, row | — |
| `text_on_y` | function | 39–42 | iso, v, u_center, z_top, text, color | — |
| `text_on_x` | function | 45–49 | iso, u, v_center, z_top, text, color | Teks di sisi x+ dibaca dari kiri ke kanan layar (v menurun). |
| `text_flat` | function | 52–61 | cv, x, y, text, color, scale | Teks lurus menghadap kamera (papan billboard). |

## `tools/pixel-art/icons.py` (436 baris)

> Ikon menu di gelembung pesanan, ikon emosi, gelembung bicara, asap & kursor ubin (Milestone 6).  Density 2: ikon menu 36x36 (tampil 18x18), emosi 22x20, gelembung 48x48, asap 12x12, kursor 64x32. Setiap menu digambar sendiri supaya mudah dikenali walau kecil: piring, gelas, cangkir, mangkuk, tusuk s

Import: `__future__`, `math`, `px`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `_outline` | function | 15–17 | cv | — |
| `_plate` | function | 20–23 | cv, cy | — |
| `_steam` | function | 26–29 | cv, x, y | — |
| `_glass` | function | 32–55 | cv, liquid, top, ice, foam | Gelas tinggi bening. liquid = (terang, gelap). |
| `_cup` | function | 58–76 | cv, liquid, body, handle | Gelas kecil / cangkir dengan tatakan. |
| `_bowl` | function | 79–84 | cv, soup | — |
| `_skewers` | function | 87–96 | cv, chunk, n, sauce | Dua tusuk diagonal dengan potongan; chunk(cv, cx, cy, i). |
| `_parcel` | function | 99–107 | cv, leaf, top | Bungkus daun pisang + kertas cokelat (nasi kucing). |
| `nasi_goreng` | function | 112–121 | cv | — |
| `mi_goreng` | function | 124–134 | cv | — |
| `bihun_goreng` | function | 137–148 | cv | — |
| `sego_bakar` | function | 151–158 | cv | — |
| `nasi_kucing` | function | 161–162 | cv | — |
| `sego_sambal_sri` | function | 165–167 | cv | — |
| `_fried_pieces` | function | 170–178 | cv, pieces, light, dark, spot | — |
| `tempe_goreng` | function | 181–182 | cv | — |
| `tahu_goreng` | function | 185–187 | cv | — |
| `pisang_goreng` | function | 190–199 | cv | — |
| `kacang_rebus` | function | 202–207 | cv | — |
| `mi_rebus` | function | 210–218 | cv | — |
| `es_teh` | function | 221–222 | cv | — |
| `es_sirup` | function | 225–226 | cv | — |
| `es_jeruk` | function | 229–232 | cv | — |
| `es_kopi_susu` | function | 235–239 | cv | — |
| `teh_hangat` | function | 242–244 | cv | — |
| `teh_tarik` | function | 247–249 | cv | — |
| `kopi_panas` | function | 252–254 | cv | — |
| `kopi_joss` | function | 257–261 | cv | — |
| `kopi_susu` | function | 264–267 | cv | — |
| `wedang_jahe` | function | 270–273 | cv | — |
| `susu_jahe` | function | 276–278 | cv | — |
| `air_mineral` | function | 281–289 | cv | — |
| `roti_bakar` | function | 292–300 | cv | — |
| `_meat` | function | 303–308 | color, dark | — |
| `sate_ayam` | function | 311–312 | cv | — |
| `sate_usus` | function | 315–319 | cv | — |
| `sate_ati_ampela` | function | 322–323 | cv | — |
| `bakso_bakar` | function | 326–331 | cv | — |
| `sosis_bakar` | function | 334–339 | cv | — |
| `jagung_bakar` | function | 342–353 | cv | — |
| `pisang_bakar` | function | 356–363 | cv | — |
| `menu_icon` | function | 378–381 | recipe_id | — |
| `bubble` | function | 386–394 |  | — |
| `_emote` | function | 397–403 | rows, pal | — |
| `emote` | function | 416–418 | name | — |
| `smoke` | function | 421–425 |  | — |
| `tile_cursor` | function | 428–435 |  | — |

## `tools/pixel-art/looks.py` (59 baris)

> Tampilan semua karakter manusia: penjual, 7 tipe pelanggan (per palet di customers.json), tokoh cerita, tokoh tantangan.

Import: `people`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|

## `tools/pixel-art/people.py` (674 baris)

> Karakter manusia 32x56 (density 2x, tampil 16x28 di dunia). Jangkar kaki: (16, 55).  Semua bagian tubuh di bawah ini adalah pola piksel yang diketik tangan. Satu karakter disusun dari kepala + badan + kaki (paper doll), lalu warnanya diganti per tipe pelanggan. Arah: 'se' (depan, menghadap kanan-baw

Import: `__future__`, `px`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `_head` | function | 609–612 | cv, style, facing, legend, dy | — |
| `person` | function | 618–629 | look, facing, pose, bob | Susun satu frame. look = dict hasil `make_look`. |
| `make_look` | function | 660–673 |  | — |

## `tools/pixel-art/place_billboards.py` (76 baris)

> Penempatan awal billboard iklan di peta lokasi (objek ber-id "bb-&lt;peta>-&lt;n>"). Idempoten: billboard lama dengan awalan itu diganti. Jumlah per lokasi sengaja berbeda mengikuti suasana tempatnya:   - Jalan Kampung: papan besar di lapangan, iklan tempel di rumah warga, papan kecil di ujung jalan   - D

Import: `__future__`, `place_upgrades`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `main` | function | 58–71 |  | — |

## `tools/pixel-art/place_upgrades.py` (198 baris)

> Tempatkan objek upgrade baru di setiap peta (sekali jalan; hasilnya ditulis ke src/data/maps/*.json). Cari tempat kosong di sekitar gerobak: tidak menutupi kursi, jalur pelanggan, antrean, jalan raya, pintu masuk, posisi penjual, atau objek lain. Objek dapur diutamakan di belakang gerobak (lebih jau

Import: `__future__`, `json`, `math`, `os`, `sys`, `upgrade_props`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `_js` | function | 58–59 | v | — |
| `format_map` | function | 62–76 | value, indent, parent | Sama dengan tools/map-editor/src/format.ts (diff git kecil). |
| `save` | function | 79–81 | mid, m | — |
| `load` | function | 84–85 | mid | — |
| `terrain` | function | 88–91 | m, x, y | — |
| `seg_dist` | function | 94–100 | p, a, b | — |
| `place` | function | 103–189 | mid, dry | — |

## `tools/pixel-art/props.py` (273 baris)

> Properti angkringan (density 2x): gerobak 4 varian, bangku, meja lesehan, tikar. Geometri alas sama dengan aset lama (unit: 16 = 1 ubin) supaya tenda, lampu, kursi pelanggan, dan titik asap tetap pas. Detail kecil diletakkan per piksel.

Import: `__future__`, `font`, `math`, `px`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `sel_out` | function | 24–40 | cv | Garis tepi selektif: piksel luar memakai versi gelap warna tetangganya (bukan hitam rata). |
| `trim` | function | 43–51 | cv, ax, ay, pad | — |
| `stage` | function | 54–60 | foot_w, foot_d, height, margin | — |
| `pole` | function | 76–81 | iso, u, v, z0, z1, col, ring | — |
| `paint_cart` | function | 84–189 | variant | — |
| `paint_bench` | function | 192–242 | axis, variant, back, part | Bangku panjang. Premium punya sandaran di satu sisi panjang: back='far'  = sandaran di sisi jauh dari kamera (utara untuk x, barat untuk y), digambar bersama dudukan; back='near' = sandaran di sisi dekat kamera (selatan / timur). Untuk 'near', dudukan (part='seat') dan sandaran (part='back') diekspo |
| `paint_low_table` | function | 245–256 |  | — |
| `paint_mat` | function | 259–272 |  | — |

## `tools/pixel-art/px.py` (358 baris)

> Alat bantu menggambar pixel art untuk Juragan Angkringan.  Ini BUKAN generator aset di dalam game. Skrip di folder ini dipakai sekali untuk menyusun lembar sprite (PNG) yang kemudian menjadi berkas induk di src/assets/art/. Setelah diekspor, PNG itulah sumber kebenarannya: boleh dibuka dan disunting

Import: `PIL`, `__future__`, `hashlib`, `json`, `os`, `typing`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `Canvas` | class | 36–194 |  | — |
| `Canvas.__init__` | method | 37–39 | self, w, h | — |
| `Canvas.put` | method | 42–46 | self, x, y, c | — |
| `Canvas.get` | method | 48–49 | self, x, y | — |
| `Canvas.rect` | method | 51–54 | self, x, y, w, h, c | — |
| `Canvas.line` | method | 56–70 | self, x0, y0, x1, y1, c | — |
| `Canvas.grid` | method | 72–86 | self, x, y, rows, legend, width | Tempel pola piksel tulis tangan. '.' = transparan, '_' = biarkan isi lama. |
| `Canvas.paste` | method | 88–93 | self, other, x, y | — |
| `Canvas.mirrored` | method | 95–99 | self | — |
| `Canvas.copy` | method | 101–104 | self | — |
| `Canvas.recolor` | method | 106–113 | self, mapping | — |
| `Canvas.shifted` | method | 115–118 | self, dx, dy | — |
| `Canvas.fill_where` | method | 120–127 | self, test, box | Isi piksel di dalam kotak bila test(cx, cy) mengembalikan warna (cx, cy = titik tengah piksel). |
| `Canvas.poly` | method | 129–151 | self, pts, color | Isi poligon 2D (titik tengah piksel di dalam). color boleh fungsi (x, y) -> warna. |
| `Canvas.ellipse` | method | 153–162 | self, cx, cy, rx, ry, color | — |
| `Canvas.outline_outside` | method | 164–175 | self, c, only_below | Garis tepi 1 px di luar siluet (untuk karakter). |
| `Canvas.bbox` | method | 177–180 | self | — |
| `Canvas.to_image` | method | 182–194 | self | — |
| `Iso` | class | 199–287 |  | Proyeksi ke kanvas: titik (u, v, z) dalam unit (z = piksel dunia) relatif ke titik asal (ox, oy). |
| `Iso.__init__` | method | 202–203 | self, cv, ox, oy | — |
| `Iso.p` | method | 205–206 | self, u, v, z | — |
| `Iso._box` | method | 208–210 | self, pts | — |
| `Iso.top` | method | 212–224 | self, u0, v0, u1, v1, z, color | Bidang datar pada ketinggian z. color boleh fungsi (u, v) -> warna. |
| `Iso.side_x` | method | 226–238 | self, u, v0, v1, z0, z1, color | Sisi tegak menghadap x+ (kanan-bawah layar) pada u tetap. color(v, z). |
| `Iso.side_y` | method | 240–252 | self, v, u0, u1, z0, z1, color | Sisi tegak menghadap y+ (kiri-bawah layar) pada v tetap. color(u, z). |
| `Iso.box` | method | 254–258 | self, u0, v0, u1, v1, z0, z1, top, right, left | Kotak isometrik: top = bidang atas, right = sisi x+, left = sisi y+. |
| `Iso.quad` | method | 260–262 | self, pts3, color | Poligon datar sembarang di ruang 3D (atap miring, terpal, segitiga gable). |
| `Iso.disc_y` | method | 264–267 | self, uc, zc, v, r, color | Lingkaran tegak di bidang v tetap (roda, jam dinding). color(u, z) atau warna. |
| `Iso.disc_x` | method | 269–271 | self, vc, zc, u, r, color | — |
| `Iso.disc_top` | method | 273–275 | self, uc, vc, z, r, color | — |
| `Iso.put` | method | 277–279 | self, u, v, z, c | — |
| `Iso.line` | method | 281–284 | self, a, b, c | — |
| `Iso.shadow` | method | 286–287 | self, u0, v0, u1, v1 | — |
| `_hash_png` | function | 292–293 | path | — |
| `export_sheet` | function | 296–338 | group, name, frames, meta, columns, force | Simpan lembar sprite induk src/assets/art/&lt;group>/&lt;name>.png + &lt;name>.json. Menolak menimpa PNG yang isinya berbeda dari ekspor terakhir (berarti sudah disunting tangan), kecuali force=True. |
| `preview` | function | 341–357 | frames, path, scale, bg, cols, night | Lembar pratinjau diperbesar (untuk pemeriksaan visual, tidak dipakai game). |

## `tools/pixel-art/street.py` (391 baris)

> Objek dunia (density 2x) bagian 1: tenda, anglo & api, perabot jalan, kendaraan, lampu, tiang, pohon. Alas & titik metadata (lampu, asap, kabel) sama dengan aset lama supaya peta & cahaya tetap pas. Setiap fungsi mengembalikan (kanvas, jangkarX, jangkarY) dan, bila perlu, metadata.

Import: `__future__`, `font`, `math`, `props`, `px`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `lamp_hex` | function | 23–26 | name | — |
| `paint_canopy` | function | 31–72 | variant | — |
| `kettle` | function | 75–97 | cv, x, y, big | Ceret aluminium, diketik tangan (x, y = titik alas di layar). |
| `paint_stove` | function | 100–119 |  | — |
| `paint_fire_frames` | function | 129–143 | stove_canvas, ax, ay | Frame api dengan ukuran & jangkar sama dengan anglo; hanya piksel api & lubang angin menyala. |
| `paint_trash_bin` | function | 148–157 |  | — |
| `leaves` | function | 160–175 | cv, cx, cy, blobs, ramp, seed | Rimbun daun dari beberapa gumpal. Cahaya dari kiri-atas, 3 nada + bintik sorot jarang. |
| `paint_plant_pot` | function | 178–186 |  | — |
| `paint_sign_board` | function | 189–216 |  | — |
| `wheel` | function | 221–222 | iso, u, v, r | — |
| `motorbike` | function | 225–238 | iso, body | — |
| `paint_motorbike` | function | 241–247 | color | — |
| `paint_rider` | function | 250–266 | kind | — |
| `paint_vehicle` | function | 269–291 | kind | — |
| `paint_plastic_chairs` | function | 296–320 | part | Dua kursi plastik saling berhadapan dengan meja kecil di tengah (pelanggan menghadap meja). Sandaran kursi kanan ada di sisi dekat kamera, jadi diekspor terpisah (part='back') dan digambar di depan pelanggan yang duduk; part='main' = semua kecuali sandaran itu. |
| `paint_umbrella_table` | function | 323–336 |  | — |
| `paint_street_lamp` | function | 341–351 |  | — |
| `paint_power_pole` | function | 354–367 |  | — |
| `bark` | function | 370–372 | iso, u, v, w, h | — |
| `paint_tree` | function | 375–390 | kind | — |

## `tools/pixel-art/tiles.py` (157 baris)

> Ubin tanah 64x32 (density 2x). Setiap ubin = belah ketupat penuh; piksel di luar belah ketupat transparan. Tekstur sengaja tenang: gugus piksel kecil yang jarang, kontras rendah, jauh dari tepi supaya sambungan antar-ubin tidak terlihat. Tempelan (overlay) marka jalan digambar terpisah.

Import: `__future__`, `px`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `tile` | function | 13–15 |  | — |
| `fill` | function | 18–31 | base, marks, grid | — |
| `grass` | function | 40–47 | variant | — |
| `dirt` | function | 50–57 | variant | — |
| `blocks` | function | 60–74 | size, mortar, face, hi, lo, offset_rows, wear | Pola blok di sepanjang sumbu isometrik. Nat tipis berwarna dekat dengan blok; sorot hanya di tepi atas. |
| `paving` | function | 77–79 | variant | — |
| `sidewalk` | function | 82–84 | variant | — |
| `asphalt` | function | 87–94 | variant | — |
| `concrete` | function | 97–106 | variant | — |
| `zebra` | function | 109–117 |  | — |
| `overlay` | function | 120–123 | test | — |
| `edge_lines` | function | 126–134 |  | — |
| `all_tiles` | function | 137–147 |  | — |

## `tools/pixel-art/upgrade_props.py` (331 baris)

> Objek baru untuk upgrade yang sebelumnya tidak punya wujud di dunia (density 2x). Setiap entri: (id jenis objek, varian, alas w x d unit, fungsi gambar). Ukuran kecil, warna mengikuti palet master, garis tepi selektif.

Import: `__future__`, `font`, `math`, `props`, `px`, `street`

| Nama | Jenis | Baris | Parameter | Tujuan (docstring) |
|---|---|---|---|---|
| `_done` | function | 16–18 | cv, iso | — |
| `legs4` | function | 21–23 | iso, u0, v0, u1, v1, h, ramp, t | — |
| `gas_stove` | function | 26–40 |  | Kompor gas dua tungku di meja kecil + tabung elpiji hijau 3 kg (kompor_tambahan). |
| `wok_stand` | function | 43–52 |  | Wajan besar di atas tungku arang kecil (wajan_besar). |
| `cooler` | function | 55–70 |  | Lemari pendingin kaca berisi botol (lemari_pendingin). |
| `fridge` | function | 73–83 |  | Kulkas kecil dua pintu (kulkas). |
| `storage_shelf` | function | 86–111 | variant | Rak kayu bertingkat berisi toples & karung (rak_penyimpanan / rak_dinding). |
| `drink_station` | function | 114–129 |  | Meja minuman: galon dispenser, termos, gelas (peralatan_minuman). |
| `fan` | function | 132–145 |  | Kipas angin berdiri (kipas_angin). |
| `rain_curtain` | function | 148–156 |  | Tirai plastik bening tergulung di sisi tenda + talinya (terpal_hujan). |
| `wifi_sign` | function | 159–181 |  | Papan kecil 'WIFI GRATIS' berdiri + router (wifi_gratis). |
| `radio` | function | 184–193 |  | Radio tua di atas peti kayu (radio_musik). |
| `mosquito_coil` | function | 196–205 |  | Obat nyamuk bakar di atas tatakan, asap tipis (obat_nyamuk). |
| `queue_bench` | function | 208–218 |  | Bangku tunggu plastik biru untuk antrean (kursi_tunggu). |
| `toilet` | function | 221–232 |  | Toilet umum portabel dengan tulisan WC (toilet_umum). |
| `courier_bike` | function | 235–242 |  | Motor kurir terparkir dengan kotak antaran (motor_kurir). |
| `thermal_box` | function | 245–253 |  | Kotak termos antaran berinsulasi (kotak_termos). |
| `storage_crates` | function | 256–266 |  | Tumpukan peti & karung beras (gudang_besar). |
| `ice_chest` | function | 269–277 |  | Kotak es besar berpendingin (gudang_pendingin). |
| `supply_cart` | function | 280–292 |  | Gerobak dorong berisi karung belanjaan dari gudang sewaan (gudang_sewaan). |
| `order_stand` | function | 295–306 | variant | Ponsel pesanan online di dudukan + kode QR (sistem_pemesanan / _2). |

