# 05 — Dokumentasi Fitur & Gameplay

> Audit 2026-11-30 · versi 0.24.0. Setiap fitur punya satu file. Fitur diidentifikasi dari source code (folder `src/systems`, `src/world`, `src/ui`, `src/ads`, `src/cloud`, `src/audio`, `tools/`).

## Fitur yang ditemukan

| # | Fitur | Dokumen | Inti kode |
|---|---|---|---|
| 1 | Belanja Bahan & Ekonomi Harga | [01_belanja_dan_ekonomi.md](01_belanja_dan_ekonomi.md) | `src/systems/EconomySystem.ts`, `src/systems/EventSystem.ts`, `src/config/economyConfig.ts` |
| 2 | Inventaris, Kedaluwarsa & Gudang | [02_inventaris_dan_gudang.md](02_inventaris_dan_gudang.md) | `src/systems/InventorySystem.ts`, `src/systems/StorageSystem.ts`, `src/ui/StoragePanel.ts` |
| 3 | Resep, Menu Terbuka & Memasak (Persiapan Dapur) | [03_resep_dan_memasak.md](03_resep_dan_memasak.md) | `src/systems/RecipeSystem.ts`, `src/systems/CookingSystem.ts`, `src/ui/KitchenPanel.ts` |
| 4 | Harga Jual (di tempat & online) | [04_harga_jual.md](04_harga_jual.md) | `src/systems/PricingSystem.ts` |
| 5 | Pelanggan, Simulasi Berjualan & AI Pelanggan | [05_pelanggan_dan_penjualan.md](05_pelanggan_dan_penjualan.md) | `src/systems/DemandSystem.ts`, `src/systems/SalesSystem.ts`, `src/systems/SalesSimulation.ts` |
| 6 | Tutup Hari, Laporan Keuangan, Popularitas & Bangkrut | [06_tutup_hari_laporan_popularitas.md](06_tutup_hari_laporan_popularitas.md) | `src/systems/DayCloseSystem.ts`, `src/systems/PopularitySystem.ts`, `src/config/balanceConfig.ts` |
| 7 | Waktu, Siklus Hari, Kalender & Cuaca | [07_waktu_hari_cuaca.md](07_waktu_hari_cuaca.md) | `src/utils/calendar.ts`, `src/systems/WeatherSystem.ts`, `src/world/timeOfDay.ts` |
| 8 | Lokasi Usaha (Pindah Gerobak) & Event Harian | [08_lokasi_dan_event_harian.md](08_lokasi_dan_event_harian.md) | `src/systems/LocationSystem.ts`, `src/systems/EventSystem.ts`, `src/data/locations.ts` |
| 9 | Promosi (Iklan Harian dalam Game) | [09_promosi_iklan_harian.md](09_promosi_iklan_harian.md) | `src/systems/AdvertisingSystem.ts`, `src/ui/PromoPanel.ts` |
| 10 | Upgrade Usaha | [10_upgrade.md](10_upgrade.md) | `src/systems/UpgradeSystem.ts`, `src/ui/UpgradePanel.ts` |
| 11 | Bank: Deposito & Pinjaman | [11_bank.md](11_bank.md) | `src/systems/BankSystem.ts`, `src/ui/BankPanel.ts` |
| 12 | Pesanan Online & Kurir | [12_pesanan_online_kurir.md](12_pesanan_online_kurir.md) | `src/systems/OnlineOrderSystem.ts`, `src/systems/CourierSystem.ts`, `src/systems/OnlineEventSystem.ts` |
| 13 | Cabang Angkringan | [13_cabang.md](13_cabang.md) | `src/systems/BranchSystem.ts`, `src/systems/BranchStaffSystem.ts`, `src/systems/BranchSupplySystem.ts` |
| 14 | Cerita "Kabar Kampung & Buku Dapur Kardi" | [14_cerita_kabar_kampung.md](14_cerita_kabar_kampung.md) | `src/systems/StorySystem.ts`, `src/data/story.ts`, `src/ui/StoryPanel.ts` |
| 15 | Tantangan Kampung (kucing liar, ODGJ, ormas) & Minigame | [15_tantangan_kampung_minigame.md](15_tantangan_kampung_minigame.md) | `src/systems/ChallengeEventSystem.ts`, `src/systems/MinigameSystem.ts`, `src/data/challenges.ts` |
| 16 | Obrolan Warga Acak (NPC Social) | [16_obrolan_warga.md](16_obrolan_warga.md) | `src/systems/NpcSocialSystem.ts`, `src/data/npc.ts` |
| 17 | Pencapaian (Achievement) & Tutorial | [17_pencapaian_dan_tutorial.md](17_pencapaian_dan_tutorial.md) | `src/systems/AchievementSystem.ts`, `src/systems/TutorialSystem.ts`, `src/ui/AchievementsPanel.ts` |
| 18 | Simpan & Muat (Save/Load, Autosave, Migrasi) | [18_save_dan_load.md](18_save_dan_load.md) | `src/systems/SaveSystem.ts`, `src/systems/saveSeal.ts`, `src/core/GameContext.ts` |
| 19 | Akun, Simpan di Awan & Leaderboard (Firebase) | [19_akun_awan_leaderboard.md](19_akun_awan_leaderboard.md) | `src/cloud/CloudSync.ts`, `src/cloud/firebase.ts`, `src/cloud/config.ts` |
| 20 | Audio: Musik, Efek Suara & Suasana | [20_audio.md](20_audio.md) | `src/audio/AudioSystem.ts`, `src/audio/SoundDirector.ts`, `src/audio/music.ts` |
| 21 | Pengaturan: Grafis, Animasi, Tampilan & Bahasa (i18n) | [21_pengaturan_bahasa_grafis.md](21_pengaturan_bahasa_grafis.md) | `src/config/graphicsSettings.ts`, `src/config/motionSettings.ts`, `src/config/uiSettings.ts` |
| 22 | Dunia Isometrik, Peta, Kamera, Cahaya & Kehidupan (penjual, kucing) | [22_dunia_kamera_cahaya_kehidupan.md](22_dunia_kamera_cahaya_kehidupan.md) | `src/world/WorldBuilder.ts`, `src/world/MapData.ts`, `src/world/maps.ts` |
| 23 | Billboard Iklan di Dunia Game (sistem iklan sungguhan — dalam pengembangan) | [23_billboard_iklan.md](23_billboard_iklan.md) | `src/ads/billboard/BillboardRenderer.ts`, `src/ads/billboard/BillboardManager.ts`, `src/ads/billboard/BillboardConfig.ts` |
| 24 | PWA (Offline & Install), Analytics, dan Mode Debug | [24_pwa_analytics_debug.md](24_pwa_analytics_debug.md) | `src/pwa/pwa.ts`, `pwa/sw.js`, `src/analytics/analytics.ts` |
| 25 | Editor Peta & Studio Objek (alat pengembang) | [25_editor_peta.md](25_editor_peta.md) | `tools/map-editor/server.ts`, `tools/map-editor/src/main.ts`, `tools/map-editor/src/model.ts` |

## Fitur dari daftar contoh yang TIDAK ditemukan

| Kategori | Status | Catatan |
|---|---|---|
| Character System (karakter pemain yang bisa diatur) | NOT FOUND | Penjual hanya tokoh visual yang digerakkan otomatis (`src/systems/life/VendorBrain.ts`); tidak ada statistik/kustomisasi karakter. |
| Quest System | NOT FOUND | Fungsi serupa dipenuhi Tutorial (5 langkah), Pencapaian, dan bab cerita "Buku Dapur Kardi". |
| Building System (membangun bebas) | NOT FOUND | Bangunan ditata di editor peta; pemain hanya membeli Upgrade yang memunculkan objek tertentu. |
| Item System terpisah | NOT FOUND | "Item" = bahan mentah (`ingredients.json`) dan produk matang (`recipes.json`) di katalog. |
