# Tantangan Kampung (kucing liar, ODGJ, ormas) & Minigame

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Sesekali muncul gangguan: kucing liar mencuri porsi, ODGJ membuat pelanggan menjauh, atau ormas meminta "uang keamanan". Pemain menghadapinya lewat pilihan dan minigame (ikuti irama, telepon, kumpulkan warga). Dua kenalan (nakes & polisi) bisa membantu bila hubungannya penuh.

## 2. Cara pemain menggunakannya

Saat tantangan muncul, panel tantangan terbuka dengan pilihan (tenangkan, panggil warga, bayar, adu gertak, dll.). Tebak menu kesukaan kenalan di kuis untuk menaikkan hati.

## 3. Cara kerja di dalam kode (penjelasan teknis)

`planChallengeDay()` (ChallengeEventSystem.ts:75) menyusun tantangan saat mulai berjualan (tidak di hari awal & selama tutorial; deterministik per hari). `SalesController.tickChallenges()` memicunya per menit; aksi pemain lewat `ctx.actions.challengeCat/odgjCalm/odgjNeighbors/ormasPay/ormasDuel/allyHandles/allyTalk`. Logika minigame murni di `MinigameSystem.ts` (rhythmSetup, gradeTap, phoneSetup, gatherSetup, favoriteRound). `ChallengeLayer` menggambar tokohnya.

## 4. Alur dari awal sampai akhir

```mermaid
flowchart TD
  A[actions.startSelling] --> B[planChallengeDay<br/>bukan hari awal / tutorial; deterministik]
  B --> C[SalesController.tickChallenges per menit]
  C --> D{jenis}
  D -- kucing --> K[actions.challengeCat]
  D -- ODGJ --> O[ChallengePanel: tenangkan / panggil warga<br/>odgjCalm, odgjNeighbors]
  D -- ormas --> R[ChallengePanel: bayar / tagih / adu gertak<br/>ormasPay, ormasCollect, ormasDuel]
  O & R --> M[Minigame di ChallengePanel sesuai pilihan<br/>rhythmSetup / phoneSetup / gatherSetup — MinigameSystem]
  M --> P[hasil → ChallengeLogEntry, kas/popularitas berubah]
  K --> P
  Q[Kenalan nakes/polisi] --> S[FavoriteQuiz: tebak menu kesukaan → hati naik]
```

## 5. Data yang dipakai & dihasilkan

`state.challenges` (`ChallengeState`), `challengeEvents.json`, `allies.json`.

## 6. Hubungan dengan sistem lain

Penjualan, Inventaris (porsi), Tutup hari (ormas menagih, laporan `challenges`), Cerita (hati kenalan).

## 7. UI & aset terkait

`ChallengePanel`, `FavoriteQuiz`, `ChallengeLayer`; tombol keyboard dikunci untuk panel (`overlayActive()` di core/keys.ts).

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Ormas dibiarkan terlalu lama → menagih sendiri 15–20% hasil kemarin.

## 9. Potensi bug & risiko perubahan

Banyak cabang logika berbasis waktu; uji dengan `?debug` (DebugPanel punya pemicu tantangan).

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/ChallengeEventSystem.ts` | 406 | — | DayCloseSystem, GameActions, SalesSimulation, DaySummary, GuidePanel, SalesController, challenges.test |
| `src/systems/MinigameSystem.ts` | 203 | — | ChallengePanel, FavoriteQuiz, SalesController, challenges.test |
| `src/data/challenges.ts` | 95 | — | story, customers, ChallengeEventSystem, MinigameSystem, StorySystem, ChallengePanel, DebugPanel, GuidePanel, SalesController, assets.test (+2) |
| `src/ui/ChallengePanel.ts` | 553 | — | SalesController |
| `src/ui/FavoriteQuiz.ts` | 82 | — | SalesController |
| `src/world/ChallengeLayer.ts` | 447 | — | SalesController |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `fameTier()` | `src/systems/ChallengeEventSystem.ts`:31 | ---------- dasar ---------- |
| `tierOf()` | `src/systems/ChallengeEventSystem.ts`:37 | — |
| `hasPetCat()` | `src/systems/ChallengeEventSystem.ts`:39 | — |
| `yesterdayRevenue()` | `src/systems/ChallengeEventSystem.ts`:44 | Hasil dagang kemarin di toko utama (dasar uang keamanan). |
| `ormasAmount()` | `src/systems/ChallengeEventSystem.ts`:53 | — |
| `planChallengeDay()` | `src/systems/ChallengeEventSystem.ts`:75 | Susun tantangan hari ini saat mulai berjualan. Tanpa tantangan di hari-hari awal dan selama tutorial. Hasilnya ditentukan oleh hari (seed), jadi memuat ulang permainan ti |
| `startChallengeDay()` | `src/systems/ChallengeEventSystem.ts`:104 | Dipanggil saat mulai berjualan. |
| `catArrives()` | `src/systems/ChallengeEventSystem.ts`:119 | Kucing liar sampai di gerobak: ambil 1–2 porsi (FEFO), kecuali ada kucing peliharaan. |
| `odgjPresent()` | `src/systems/ChallengeEventSystem.ts`:149 | ---------- ODGJ ---------- |
| `ormasPresent()` | `src/systems/ChallengeEventSystem.ts`:154 | — |
| `arrivalFactor()` | `src/systems/ChallengeEventSystem.ts`:160 | Pengali peluang kedatangan pelanggan (ODGJ di dekat gerobak = lebih sepi). |
| `markArrived()` | `src/systems/ChallengeEventSystem.ts`:164 | — |
| `giftFor()` | `src/systems/ChallengeEventSystem.ts`:181 | Porsi yang bisa diberikan untuk menenangkan: 'minum' = minuman hangat/apa saja, 'makan' = makanan. |
| `odgjCalmed()` | `src/systems/ChallengeEventSystem.ts`:193 | ODGJ pergi dengan tenang setelah ditawari yang hangat. `gifts` = porsi yang diberikan. |
| `odgjNeighbors()` | `src/systems/ChallengeEventSystem.ts`:206 | Warga mengantar ODGJ pergi (berhasil) atau terjadi keributan (gagal). |
| `odgjCalmFailed()` | `src/systems/ChallengeEventSystem.ts`:218 | Cara halus gagal: ODGJ tetap di tempat (porsi yang sudah diberikan tetap berkurang). |
| `odgjLeaves()` | `src/systems/ChallengeEventSystem.ts`:230 | Jam 22.00: ODGJ pergi sendiri. |
| `ormasPay()` | `src/systems/ChallengeEventSystem.ts`:246 | Bayar uang keamanan (juga dipakai tombol Lewati & saat ormas dibiarkan menunggu terlalu lama). |
| `ormasDuel()` | `src/systems/ChallengeEventSystem.ts`:256 | Hasil adu gertak. Kalah = bayar 20% dari hasil dagang kemarin. |
| `ormasLateRate()` | `src/systems/ChallengeEventSystem.ts`:272 | Ormas dibiarkan menunggu terlalu lama (atau sampai tutup): mereka mengambil sendiri 15–20% dari hasil dagang kemarin. Persen ditentukan hari (seed) supaya sama walau dimu |
| `ormasCollect()` | `src/systems/ChallengeEventSystem.ts`:277 | — |
| `allyState()` | `src/systems/ChallengeEventSystem.ts`:287 | ---------- kenalan nakes & polisi ---------- |
| `allyHeart()` | `src/systems/ChallengeEventSystem.ts`:295 | — |
| `allyReady()` | `src/systems/ChallengeEventSystem.ts`:299 | — |
| `planAllyVisits()` | `src/systems/ChallengeEventSystem.ts`:304 | Kenalan yang mampir hari ini. Hati belum penuh: hanya di lokasi asalnya. Hati penuh: di mana saja. |
| `allyArrived()` | `src/systems/ChallengeEventSystem.ts`:318 | — |
| `canTalkAlly()` | `src/systems/ChallengeEventSystem.ts`:323 | — |
| `allyTalkLines()` | `src/systems/ChallengeEventSystem.ts`:327 | — |
| `allyTalk()` | `src/systems/ChallengeEventSystem.ts`:338 | Mengobrol (sekali sehari) lalu menebak pesanan kesukaannya: benar = hati +2, salah/tanpa tebakan = +1. Maksimal 5. Mengembalikan hati baru jika naik. |
| `allyHandles()` | `src/systems/ChallengeEventSystem.ts`:351 | Kenalan yang hatinya penuh menangani ODGJ (ambulans) atau ormas (mobil polisi). |
| `challengeReport()` | `src/systems/ChallengeEventSystem.ts`:361 | ---------- laporan ---------- |
| `describeLog()` | `src/systems/ChallengeEventSystem.ts`:370 | Satu baris ringkas untuk laporan & notifikasi. |
| `rhythmSetup()` | `src/systems/MinigameSystem.ts`:63 | — |
| `gradeTap()` | `src/systems/MinigameSystem.ts`:94 | Nilai satu ketukan terhadap not terdekat yang belum dinilai. |
| `meterAfter()` | `src/systems/MinigameSystem.ts`:101 | — |
| `phoneSetup()` | `src/systems/MinigameSystem.ts`:134 | — |
| `contactOnlineChance()` | `src/systems/MinigameSystem.ts`:137 | Peluang kontak online: dasar 35%, +12% per tahap hubungan (maks. 0–3). |
| `nextStatus()` | `src/systems/MinigameSystem.ts`:141 | — |
| `gatherSetup()` | `src/systems/MinigameSystem.ts`:167 | — |
| `autoSupporters()` | `src/systems/MinigameSystem.ts`:170 | Pelanggan bernama dengan hubungan tahap 2+ langsung berdiri membela (tanpa diketuk). |
| `gatherAfter()` | `src/systems/MinigameSystem.ts`:175 | Menekan tangan: warga asli +1, tangan merah −1 (tidak di bawah 0). |
| `favoriteRound()` | `src/systems/MinigameSystem.ts`:188 | Satu tebakan: petunjuk dari kenalan + 3 kartu menu (1 benar, 2 pengecoh dari menu terbuka). |
| `allyById()` | `src/data/challenges.ts`:82 | — |
| `allyOfKind()` | `src/data/challenges.ts`:86 | — |
| `isAlly()` | `src/data/challenges.ts`:92 | — |
| `isChallengeOpen()` | `src/ui/ChallengePanel.ts`:58 | — |
| `closeChallenge()` | `src/ui/ChallengePanel.ts`:62 | — |
| `openChallenge()` | `src/ui/ChallengePanel.ts`:66 | — |
| `openFavoriteQuiz()` | `src/ui/FavoriteQuiz.ts`:17 | — |
| `ChallengeLayer.constructor()` | `src/world/ChallengeLayer.ts`:75 | — |
| `ChallengeLayer.cat()` | `src/world/ChallengeLayer.ts`:182 | Kucing liar berlari ke gerobak. `onReach` dipanggil saat sampai; `blocked` = kucing peliharaan mengusir. |
| `ChallengeLayer.hasGuest()` | `src/world/ChallengeLayer.ts`:202 | ---------- tamu tantangan (ODGJ & ormas) ---------- |
| `ChallengeLayer.guest()` | `src/world/ChallengeLayer.ts`:207 | Tamu datang dan berdiri di dekat lapak dengan balon "!!!" yang bisa diketuk. |
| `ChallengeLayer.dismiss()` | `src/world/ChallengeLayer.ts`:244 | Tamu pergi lewat jalan masuk (tenang/diantar warga/selesai). |
| `ChallengeLayer.rescue()` | `src/world/ChallengeLayer.ts`:281 | Kenalan menolong: ambulans (nakes) atau mobil patroli (polisi) berhenti di samping gerobak, dua orang turun, membawa tamu ke kendaraan, lalu pergi. |
| `ChallengeLayer.focusGuest()` | `src/world/ChallengeLayer.ts`:357 | Geser kamera supaya tamu & petunjuk di atas kepalanya terlihat di atas panel (layar sempit). `panelTop` = tepi atas panel dalam piksel layar. |
| `ChallengeLayer.guestScreenPositions()` | `src/world/ChallengeLayer.ts`:372 | Posisi layar balon "!!!" (untuk uji & petunjuk). |
| `ChallengeLayer.update()` | `src/world/ChallengeLayer.ts`:389 | Dipanggil tiap frame. `deltaMs` = waktu terlihat (0 saat jeda). |
| `ChallengeLayer.clear()` | `src/world/ChallengeLayer.ts`:433 | — |
| `ChallengeLayer.destroy()` | `src/world/ChallengeLayer.ts`:441 | — |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.startSelling()` | src/systems/GameActions.ts:125 | `mulai-jualan` |
| `ctx.actions.storyArrive()` | src/systems/GameActions.ts:349 | `cerita-tiba` |
| `ctx.actions.challengeStart()` | src/systems/GameActions.ts:359 | `tantangan-mulai` |
| `ctx.actions.challengeCat()` | src/systems/GameActions.ts:368 | `tantangan-kucing` |
| `ctx.actions.challengeArrive()` | src/systems/GameActions.ts:380 | `tantangan-datang` |
| `ctx.actions.odgjCalm()` | src/systems/GameActions.ts:384 | `odgj-halus` |
| `ctx.actions.odgjNeighbors()` | src/systems/GameActions.ts:388 | `odgj-warga` |
| `ctx.actions.odgjLeaves()` | src/systems/GameActions.ts:392 | `odgj-pergi` |
| `ctx.actions.ormasPay()` | src/systems/GameActions.ts:400 | `ormas-bayar` |
| `ctx.actions.ormasCollect()` | src/systems/GameActions.ts:405 | `ormas-tagih` |
| `ctx.actions.ormasDuel()` | src/systems/GameActions.ts:409 | `ormas-gertak` |
| `ctx.actions.allyHandles()` | src/systems/GameActions.ts:413 | `kenalan-tangani` |
| `ctx.actions.debugChallengeAt()` | src/systems/GameActions.ts:418 | `debug-tantangan` |
| `ctx.actions.allyTalk()` | src/systems/GameActions.ts:441 | `kenalan-obrol` |

### Event di file fitur

- removeEventListener `keydown` — `src/ui/ChallengePanel.ts`:95
- addEventListener `click` — `src/ui/ChallengePanel.ts`:120
- addEventListener `click` — `src/ui/ChallengePanel.ts`:155
- addEventListener `click` — `src/ui/ChallengePanel.ts`:168
- addEventListener `pointerdown` — `src/ui/ChallengePanel.ts`:277
- addEventListener `click` — `src/ui/ChallengePanel.ts`:282
- addEventListener `click` — `src/ui/ChallengePanel.ts`:362
- addEventListener `pointerdown` — `src/ui/ChallengePanel.ts`:466
- addEventListener `click` — `src/ui/ChallengePanel.ts`:471
- addEventListener `click` — `src/ui/ChallengePanel.ts`:546
- addEventListener `keydown` — `src/ui/ChallengePanel.ts`:547
- removeEventListener `keydown` — `src/ui/FavoriteQuiz.ts`:28
- addEventListener `click` — `src/ui/FavoriteQuiz.ts`:76
- addEventListener `keydown` — `src/ui/FavoriteQuiz.ts`:77
- on `Phaser.Input.Events.GAMEOBJECT_POINTER_UP` — `src/world/ChallengeLayer.ts`:216
- on `Phaser.Input.Events.GAMEOBJECT_POINTER_UP` — `src/world/ChallengeLayer.ts`:227

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
