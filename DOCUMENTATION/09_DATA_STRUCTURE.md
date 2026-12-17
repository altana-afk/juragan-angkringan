# 09 — Struktur Data & Penyimpanan

> Audit 2026-11-30 · versi 0.24.0 · save versi 14. Semua tipe (interface/type) beserta field-nya tercatat otomatis di [09a_TYPE_REFERENCE.md](09a_TYPE_REFERENCE.md). Dokumen ini menjelaskan **yang penting** dan alurnya.

## 1. Penjelasan sederhana

Data game ada di **tiga tempat**:

1. **Data isi game (statis)** — file JSON di `src/data/` (resep, bahan, upgrade, lokasi, cerita…). Sama untuk semua pemain, ikut di dalam build. Mengubahnya = mengubah game.
2. **Data permainan pemain (dinamis)** — satu objek besar `GameState` di memori, dijaga `GameStore`, disalin ke **LocalStorage** browser (autosave). Ini yang hilang bila pemain menghapus data browser.
3. **Data pendukung** — pengaturan suara/grafis/bahasa, cache iklan, akun awan; disimpan terpisah dari save.

## 2. GameState — buku catatan permainan — VERIFIED

Definisi: `src/core/GameState.ts` baris 481–527. Nilai awal: `createInitialState()` baris 620. Validasi: `validateState()` baris 678.

| Field | Tipe | Awal | Isi | Diubah oleh |
|---|---|---|---|---|
| `player.money` | bilangan bulat Rupiah | 500.000 (`ECONOMY_CONFIG.startingMoney`) | Kas | Belanja, penjualan, tutup hari, bank, upgrade, promosi, cabang, tantangan |
| `player.popularity` | 0–100 | `BALANCE_CONFIG.startingPopularity` | Popularitas | `PopularitySystem` saat tutup hari, event, tantangan |
| `player.loyalty` | 0–100 | 0 | Peluang pelanggan lama kembali | tutup hari |
| `calendar.day` | ≥1 | 1 | Hari ke- (Hari 1 = Senin 6 Juli 2026) | `startNextDay` |
| `calendar.clockMinutes` | 0 ≤ x < 2880 | 1020 (17.00) | Jam; >1440 = lewat tengah malam | `SalesController` via `setClock` |
| `weather` | `cerah`/`berawan`/`hujan`/`panas` | dari config | Cuaca hari ini | `WeatherSystem` saat ganti hari |
| `phase` | `persiapan`/`berjualan`/`evaluasi` | `persiapan` | Fase hari | startSelling, finishSelling, startNextDay |
| `inventory.ingredients` / `.products` | `Record<id, StockBatch[]>` | kosong | Stok per **batch** `{qty, expiresDay, unitCost}` — dipakai FEFO (paling cepat basi duluan) | `InventorySystem` |
| `unlockedRecipes` | `string[]` | resep `unlock.type = start` | Menu yang terbuka | `RecipeSystem.syncUnlocks` |
| `ledger` | `DayLedger` | hari 1 kosong | Catatan transaksi hari berjalan | semua transaksi |
| `stats` | `LifetimeStats` | nol | Statistik sepanjang permainan + rekor leaderboard | penjualan, tutup hari |
| `settings` | `{musicVolume, sfxVolume, muted}` | 0.6 / 0.8 / false | **Tidak dipakai** (suara memakai kunci terpisah) — [14](14_TECHNICAL_AUDIT.md) L-02 | — |
| `lastReport` | `DayReport \| null` | null | Laporan hari terakhir | `DayCloseSystem` |
| `history` | `HistoryEntry[]` (maks. 60) | [] | Riwayat harian | tutup hari |
| `upgrades` | `string[]` | [] | Upgrade dimiliki | `UpgradeSystem` |
| `prices` | `Record<resep, Rupiah>` | {} | Harga jual kustom | `PricingSystem` |
| `debtDays`, `bankrupt` | angka, boolean | 0, false | Hari kas minus berturut-turut (3 = bangkrut) | tutup hari |
| `tutorial` | angka | 0 | Langkah tutorial | `TutorialSystem` |
| `mapId`, `lastMoveDay` | teks, angka | `main-street`, 0 | Lokasi usaha | `LocationSystem` |
| `event` | `DailyEvent \| null` | null | Event acak hari ini | `EventSystem` |
| `bank` | `BankState` | kosong | Deposito, pinjaman | `BankSystem` |
| `achievements` | `Record<id, hari>` | {} | Pencapaian | `AchievementSystem` |
| `story` | `StoryState` | hari 1 | Kabar, hubungan warga, buku resep, ending | `StorySystem` |
| `online` | `OnlineState` | — | Pesanan online, mode antar, harga online, flag | `OnlineOrderSystem`, `CourierSystem` |
| `branches` | `BranchesState` | — | Cabang | `Branch*System` |
| `challenges` | `ChallengeState` | — | Tantangan kampung & kenalan | `ChallengeEventSystem` |
| `npcSocial` | `{recent(≤60), residents(≤24)}` | kosong | Obrolan warga (tanpa efek ekonomi) | `NpcSocialSystem` |
| `tampered?` | boolean | — | Save pernah diedit di luar game → tidak masuk leaderboard | `SaveSystem.load` |

**Validasi** menolak misalnya: uang bukan bilangan bulat, popularitas di luar 0–100, hari < 1, jam di luar 0–2879 (`MAX_CLOCK_MINUTES = 48×60`, baris 660), cuaca/fase tak dikenal, stok negatif, id resep/bahan yang tidak ada di katalog (PARTIALLY VERIFIED: daftar lengkap pemeriksaan ada di baris 678–736).

## 3. Data statis (JSON) — VERIFIED

| File | Isi | Jumlah | Pembaca/validator | Terjemahan EN |
|---|---|---|---|---|
| `src/data/ingredients.json` | Bahan: id, nama, satuan, kemasan, `packSize`, `basePrice`, `shelfLifeDays`, `chilled`, `icon` | 31 | `parseCatalog()` `src/data/catalog.ts` baris 105 | `src/i18n/en/data/ingredients.json` |
| `src/data/recipes.json` | Resep: id, nama, kategori (`makanan/gorengan/sate/minuman`), `salePrice`, `ingredients{bahan:jumlah}`, `unlock`, `shelfLifeDays`, `tags`, `icon` | 31 | `parseCatalog()` | `…/recipes.json` |
| `src/data/upgrades.json` | Upgrade: kategori, biaya, syarat, efek (level usaha, kepuasan, kursi, varian gerobak…) | 36 | `UpgradeSystem` | ✓ |
| `src/data/locations.json` | 8 lokasi usaha | 8 | `src/data/locations.ts` | ✓ |
| `src/data/maps/*.json` | Tata letak peta isometrik (ubin, objek, lampu, billboard) | 8 | `src/world/MapData.ts`, `maps.ts` | — |
| `events.json` | Event harian acak | — | `src/data/events.ts` | ✓ |
| `customers.json`, `namedCustomers.json` | Jenis pelanggan & warga bernama | — | `customers.ts` | ✓ |
| `advertising.json` | Promosi harian | — | `AdvertisingSystem` | ✓ |
| `branches.json`, `branchStaff.json`, `branchUpgrades.json` | Cabang | — | `branches.ts` | ✓ |
| `onlineOrders.json`, `onlineEvents.json`, `deliveryModes.json` | Pesanan online | — | `online.ts` | ✓ |
| `news.json`, `storyChapters.json` | Cerita kampung, keputusan, ending | — | `story.ts` | ✓ |
| `challengeEvents.json`, `allies.json` | Tantangan & kenalan | — | `challenges.ts` | ✓ |
| `residents/<id>.json` (satu file per warga) | Warga & obrolan miliknya | — | `npc.ts` | ✓ |
| `adSlots.json` | Slot iklan billboard | 3 | `src/ads/billboard/BillboardConfig.ts` | — |
| `customObjects.json` | Objek kustom editor | 0 | `src/world/customObjects.ts` | — |

Angka penyetel di luar JSON ada di `src/config/` — lihat [11_CONFIGURATION.md](11_CONFIGURATION.md).

## 4. Semua kunci penyimpanan browser — VERIFIED

| Kunci LocalStorage | Isi | File |
|---|---|---|
| `juragan-angkringan:save` | **Save utama** (JSON bersegel) | `src/systems/SaveSystem.ts` baris 13 |
| `juragan-angkringan:save:cadangan` | Save lama sebelum diganti save akun | `SaveSystem.importText()` |
| `juragan-angkringan:save:rusak` | Salinan save rusak (karantina) | `SaveSystem.quarantine()` |
| `juragan-angkringan:save:probe` | Uji sementara apakah LocalStorage bisa ditulis | `detectStorage()` |
| `juragan-angkringan:lang` | Bahasa `id`/`en` | `src/i18n/i18n.ts` baris 22 |
| `juragan-angkringan:audio` | Volume musik/efek/suasana, bisu | `src/audio/AudioSettings.ts` |
| `juragan-angkringan:graphics` | Mode hemat daya dll. | `src/config/graphicsSettings.ts` |
| `juragan-angkringan:motion` | Kurangi animasi | `src/config/motionSettings.ts` |
| `juragan-angkringan:ui` | Gulir otomatis dll. | `src/config/uiSettings.ts` |
| `juragan-angkringan:stockboard-collapsed` | Papan stok dilipat | `src/ui/StockBoard.ts` |
| `juragan-angkringan.changelog-seen` | Versi changelog terakhir dilihat (perhatikan: pemisah **titik**, bukan titik dua) | `src/ui/ChangelogPanel.ts` baris 7 |
| `juragan-angkringan:analytics` | Izin analytics `on`/`off` | `src/analytics/analytics.ts` |
| `juragan-angkringan:akun` | Penanda pernah login | `src/cloud/CloudSync.ts` |
| `ja_ad_cache_v1`, `ja_ad_diag_v1`, `ja_ad_probe` | Indeks cache & diagnostik iklan | `src/ads/AdCache.ts`, `AdAnalytics.ts` |
| Cache Storage `ja-ad-creatives-v1` + cache service worker | File iklan & file game offline | `AdCache.ts`, `pwa/sw.js` |
| Firestore (awan) | Salinan save & leaderboard | `src/cloud/firebase.ts`, `firestore.rules` |

## 5. Format file save

```json
{"version":14,"savedAt":"2026-11-30T09:00:00.000Z","seal":"<hash cyrb53>","state":{ …GameState… }}
```

Dibuat oleh `SaveSystem.serialize()`; urutan kunci **sengaja tetap** karena `sealIntact()` membaca segel dengan pola teks pada 200 karakter pertama. Segel = `quickSeal(SALT + teksState)` (`src/systems/saveSeal.ts`), hanya untuk mendeteksi edit manual — **bukan** keamanan sungguhan (komentar file mengakuinya).

## 6. Alur data

```mermaid
flowchart LR
  JSON[(src/data/*.json)] -->|import saat build| CAT[CATALOG / data modules]
  CAT --> SYS[systems/*]
  UI[UI & dunia] -->|GameActions| SYS
  SYS -->|GameStore.update| GS[(GameState di memori)]
  GS -->|state:changed| UI
  GS -->|autosave 1,5 dtk · pagehide · visibility hidden · keluar ke menu| SV[SaveSystem.save → serialize]
  SV --> LS[(LocalStorage save)]
  LS -->|Lanjutkan: SaveSystem.load| MIG[migrateSave v1..13 → 14] --> VAL[validateState] --> GS
  LS <-->|save:completed / import| CLOUD[(Firestore via CloudSync)]
```

| Kapan | Apa yang terjadi |
|---|---|
| **Dibuat** | Main Baru → `GameStore.reset()` → `createInitialState()` → langsung `saveNow()` (`GameContext.startNewGame`) |
| **Diperbarui** | Setiap aksi pemain/simulasi → `GameStore.update(reason, …)` |
| **Disimpan** | Autosave (maks. sekali tiap 1,5 dtk; tidak untuk reason `load`/`title-screen`); `flushSave()` saat tab disembunyikan/ditutup; `leaveToTitle()` saat kembali ke menu |
| **Dibaca** | Menu utama: `SaveSystem.summary()` (hari & uang di tombol Lanjutkan); Lanjutkan: `load()` |
| **Dihapus** | Main Baru menimpa; `clear()`; `quarantine()` memindahkan save rusak |
| **Data tidak valid** | JSON rusak / versi tak dikenal / lebih baru dari game / gagal validasi → `SaveError` dengan pesan → menu menawarkan karantina & mulai baru. Segel tidak cocok → **tetap dimuat** tetapi ditandai `tampered` |
| **Versi lama** | `migrateSave()` menjalankan `MIGRATIONS[n]` berurutan v1 → v14 (`SaveSystem.ts` baris 45–145). Lengkap & berurutan (tidak ada celah) |

## 7. Risiko kehilangan / kerusakan data

| Risiko | Penjelasan | Status |
|---|---|---|
| LocalStorage dihapus pemain/browser | Progres hilang kecuali login akun | Bawaan platform web |
| Mode privat / penyimpanan diblokir | `detectStorage()` beralih ke memori → progres hilang saat tab ditutup; `ctx.persistentStorage = false` | VERIFIED |
| Penyimpanan penuh | `save()` mengembalikan false → toast error **sekali** per sesi | VERIFIED |
| Mengubah bentuk `GameState` tanpa migrasi | Save lama gagal validasi → pemain terpaksa mulai baru | **Risiko tertinggi saat mengembangkan** — lihat [13](13_DEVELOPMENT_GUIDE.md) bagian G |
| Menghapus atau mengganti id resep/bahan/lokasi | Save yang masih menyimpan id itu gagal validasi | VERIFIED — lihat [14](14_TECHNICAL_AUDIT.md) H-01 |
| Dua tab terbuka bersamaan | Keduanya menulis kunci yang sama; yang terakhir menang | POTENTIAL ISSUE (tidak ada penguncian antar-tab) |
| Mengganti `SEAL_SALT` | Semua save lama ditandai `tampered` dan keluar dari leaderboard; aturan Firestore juga harus disesuaikan | VERIFIED (komentar `saveSeal.ts`) |
