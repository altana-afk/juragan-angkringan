# 12a — Lampiran: data dependency (otomatis)

> Dihasilkan dari import antar-file di `src/` (audit 2026-11-30). Narasi & diagram ada di [12_DEPENDENCY_MAP.md](12_DEPENDENCY_MAP.md).

## Jumlah import antar-folder

| Dari | Ke | Jumlah import |
|---|---|---|
| `src(root)` | `src/ads` | 1 |
| `src(root)` | `src/analytics` | 1 |
| `src(root)` | `src/audio` | 2 |
| `src(root)` | `src/cloud` | 1 |
| `src(root)` | `src/config` | 3 |
| `src(root)` | `src/core` | 1 |
| `src(root)` | `src/i18n` | 1 |
| `src(root)` | `src/pwa` | 1 |
| `src(root)` | `src/scenes` | 4 |
| `src(root)` | `src/styles` | 1 |
| `src(root)` | `src/ui` | 1 |
| `src/ads` | `src/config` | 1 |
| `src/ads` | `src/data` | 1 |
| `src/ads` | `src/graphics` | 1 |
| `src/ads` | `src/iso` | 2 |
| `src/ads` | `src/systems` | 3 |
| `src/ads` | `src/utils` | 2 |
| `src/ads` | `src/world` | 8 |
| `src/analytics` | `src/config` | 1 |
| `src/analytics` | `src/core` | 1 |
| `src/audio` | `src/assets` | 1 |
| `src/audio` | `src/core` | 2 |
| `src/cloud` | `src/config` | 1 |
| `src/cloud` | `src/core` | 1 |
| `src/cloud` | `src/i18n` | 2 |
| `src/cloud` | `src/systems` | 2 |
| `src/cloud` | `src/ui` | 1 |
| `src/cloud` | `src/utils` | 1 |
| `src/config` | `src/core` | 1 |
| `src/config` | `src/i18n` | 2 |
| `src/core` | `src/cloud` | 1 |
| `src/core` | `src/config` | 3 |
| `src/core` | `src/data` | 5 |
| `src/core` | `src/i18n` | 1 |
| `src/core` | `src/systems` | 5 |
| `src/core` | `src/utils` | 1 |
| `src/data` | `src/core` | 2 |
| `src/data` | `src/i18n` | 28 |
| `src/data` | `src/world` | 1 |
| `src/graphics` | `src/ads` | 2 |
| `src/graphics` | `src/assets` | 1 |
| `src/graphics` | `src/data` | 5 |
| `src/graphics` | `src/iso` | 3 |
| `src/graphics` | `src/utils` | 6 |
| `src/graphics` | `src/world` | 10 |
| `src/pwa` | `src/i18n` | 1 |
| `src/scenes` | `src/analytics` | 1 |
| `src/scenes` | `src/audio` | 1 |
| `src/scenes` | `src/config` | 4 |
| `src/scenes` | `src/core` | 4 |
| `src/scenes` | `src/data` | 1 |
| `src/scenes` | `src/graphics` | 8 |
| `src/scenes` | `src/i18n` | 3 |
| `src/scenes` | `src/iso` | 1 |
| `src/scenes` | `src/systems` | 2 |
| `src/scenes` | `src/ui` | 30 |
| `src/scenes` | `src/utils` | 2 |
| `src/scenes` | `src/world` | 14 |
| `src/systems` | `src/config` | 13 |
| `src/systems` | `src/core` | 35 |
| `src/systems` | `src/data` | 48 |
| `src/systems` | `src/i18n` | 26 |
| `src/systems` | `src/iso` | 5 |
| `src/systems` | `src/utils` | 32 |
| `src/systems` | `src/world` | 7 |
| `src/ui` | `src/audio` | 4 |
| `src/ui` | `src/cloud` | 4 |
| `src/ui` | `src/config` | 13 |
| `src/ui` | `src/core` | 49 |
| `src/ui` | `src/data` | 32 |
| `src/ui` | `src/graphics` | 7 |
| `src/ui` | `src/i18n` | 37 |
| `src/ui` | `src/pwa` | 1 |
| `src/ui` | `src/systems` | 82 |
| `src/ui` | `src/utils` | 27 |
| `src/utils` | `src/config` | 1 |
| `src/utils` | `src/i18n` | 2 |
| `src/world` | `src/ads` | 5 |
| `src/world` | `src/config` | 12 |
| `src/world` | `src/core` | 9 |
| `src/world` | `src/data` | 6 |
| `src/world` | `src/graphics` | 22 |
| `src/world` | `src/i18n` | 3 |
| `src/world` | `src/iso` | 9 |
| `src/world` | `src/scenes` | 1 |
| `src/world` | `src/systems` | 17 |
| `src/world` | `src/ui` | 6 |
| `src/world` | `src/utils` | 8 |

## Siklus import (circular dependency, import non-type)

1. `src/systems/BranchOnlineSystem.ts` ↔ `src/systems/OnlineOrderSystem.ts`
2. `src/ui/ShopPanel.ts` ↔ `src/ui/KitchenPanel.ts`

## File yang paling banyak diimpor (fan-in)

| File | Diimpor oleh |
|---|---|
| `src/i18n/i18n.ts` | 87 file |
| `src/core/GameState.ts` | 83 file |
| `src/data/catalog.ts` | 56 file |
| `src/utils/random.ts` | 45 file |
| `src/utils/formatting.ts` | 42 file |
| `src/systems/InventorySystem.ts` | 42 file |
| `src/ui/dom.ts` | 38 file |
| `src/world/objectTypes.ts` | 37 file |
| `src/core/GameContext.ts` | 35 file |
| `src/world/MapData.ts` | 34 file |
| `src/ui/UIManager.ts` | 32 file |
| `src/iso/IsoMath.ts` | 29 file |
| `src/systems/SaveSystem.ts` | 24 file |
| `src/config/gameConfig.ts` | 24 file |
| `src/systems/UpgradeSystem.ts` | 24 file |
| `src/systems/rules.ts` | 21 file |
| `src/data/locations.ts` | 18 file |
| `src/data/events.ts` | 17 file |
| `src/ads/billboard/billboardTypes.ts` | 16 file |
| `src/data/story.ts` | 15 file |
| `src/graphics/color.ts` | 15 file |
| `src/systems/LocationSystem.ts` | 15 file |
| `src/systems/EconomySystem.ts` | 15 file |
| `src/world/maps.ts` | 14 file |
| `src/graphics/PixelCanvas.ts` | 14 file |

## File yang paling banyak mengimpor (fan-out)

| File | Mengimpor |
|---|---|
| `src/scenes/AngkringanScene.ts` | 50 file |
| `src/systems/GameActions.ts` | 37 file |
| `src/world/SalesController.ts` | 36 file |
| `src/ui/GuidePanel.ts` | 27 file |
| `src/ui/BranchPanel.ts` | 19 file |
| `src/main.ts` | 17 file |
| `src/ui/DebugPanel.ts` | 17 file |
| `src/world/WorldBuilder.ts` | 17 file |
| `src/systems/BranchSystem.ts` | 16 file |
| `src/systems/SalesSimulation.ts` | 16 file |
| `src/ui/DaySummary.ts` | 16 file |
| `src/ui/OnlineOrderPanel.ts` | 16 file |
| `src/systems/OnlineOrderSystem.ts` | 15 file |
| `src/ui/HUD.ts` | 15 file |
| `src/ui/KitchenPanel.ts` | 15 file |

## Paket eksternal dan pemakainya

| Paket | Dipakai oleh |
|---|---|
| `firebase` | `src/cloud/firebase.ts` |
| `node:crypto` | `server/ads/security.ts`, `tools/assets/pack.ts`, `tests/assets.test.ts`, `tests/e2e/admin_server.ts`, `vite.config.ts` |
| `node:fs` | `server/ads/app.ts`, `server/ads/providers/MockAdProvider.ts`, `server/ads/store.ts`, `tools/map-editor/server.ts`, `tools/assets/pack.ts`, `scripts/pack-itch.mjs`, `tests/adminDashboard.test.ts`, `tests/ads.test.ts`, `tests/adsServer.test.ts`, `tests/art.test.ts`, `tests/assets.test.ts`, `tests/billboards.test.ts`, `tests/e2e/admin_server.ts`, `tests/i18n.test.ts`, `tests/life.test.ts`, `tests/mapEditor.test.ts`, `tests/motion.test.ts`, `tests/npc.test.ts`, `vite.config.ts` |
| `node:http` | `server/ads/app.ts`, `tools/map-editor/server.ts` |
| `node:net` | `tests/adsServer.test.ts`, `tests/e2e/admin_server.ts` |
| `node:os` | `tests/adsServer.test.ts`, `tests/e2e/admin_server.ts` |
| `node:path` | `server/ads/app.ts`, `server/ads/main.ts`, `server/ads/providers/MockAdProvider.ts`, `server/ads/store.ts`, `tools/map-editor/server.ts`, `tools/assets/pack.ts`, `scripts/pack-itch.mjs`, `tests/adminDashboard.test.ts`, `tests/ads.test.ts`, `tests/adsServer.test.ts`, `tests/art.test.ts`, `tests/assets.test.ts`, `tests/billboards.test.ts`, `tests/e2e/admin_server.ts`, `tests/i18n.test.ts`, `tests/life.test.ts`, `tests/motion.test.ts`, `tests/npc.test.ts`, `vite.config.ts` |
| `node:zlib` | `tools/assets/png.ts`, `scripts/pack-itch.mjs` |
| `phaser` | `src/ads/billboard/BillboardRenderer.ts`, `src/graphics/TextureFactory.ts`, `src/graphics/assets/AtlasLoader.ts`, `src/graphics/customArt.ts`, `src/main.ts`, `src/scenes/AngkringanScene.ts`, `src/scenes/BootScene.ts`, `src/scenes/LoadingScene.ts`, `src/scenes/MainMenuScene.ts`, `src/scenes/sceneKeys.ts`, `src/world/CameraController.ts`, `src/world/ChallengeLayer.ts`, `src/world/CharacterAnimator.ts`, `src/world/CustomerLayer.ts`, `src/world/LifeLayer.ts`, `src/world/LightingSystem.ts`, `src/world/RiderLayer.ts`, `src/world/SalesController.ts`, `src/world/WeatherFx.ts`, `src/world/WorldBuilder.ts`, `src/world/popIn.ts` |
| `vite` | `tools/map-editor/server.ts`, `vite.config.ts`, `vite.editor.config.ts` |
| `vitest` | `tests/adminDashboard.test.ts`, `tests/ads.test.ts`, `tests/adsServer.test.ts`, `tests/art.test.ts`, `tests/assets.test.ts`, `tests/billboards.test.ts`, `tests/branchLocation.test.ts`, `tests/branchOnline.test.ts`, `tests/branches.test.ts`, `tests/calendar.test.ts`, `tests/catalog.test.ts`, `tests/challenges.test.ts`, `tests/cooking.test.ts`, `tests/customObjects.test.ts`, `tests/dayClose.test.ts`, `tests/economy.test.ts`, `tests/eventBus.test.ts`, `tests/facing.test.ts`, `tests/formatting.test.ts`, `tests/gameStore.test.ts`, `tests/history.test.ts`, `tests/i18n.test.ts`, `tests/isoMath.test.ts`, `tests/life.test.ts`, `tests/mapData.test.ts`, `tests/mapEditor.test.ts`, `tests/motion.test.ts`, `tests/npc.test.ts`, `tests/onlineEvents.test.ts`, `tests/onlineOrders.test.ts`, `tests/onlinePrices.test.ts`, `tests/pixelCanvas.test.ts`, `tests/polish.test.ts`, `tests/popularity.test.ts`, `tests/progression.test.ts`, `tests/random.test.ts`, `tests/riderRoad.test.ts`, `tests/sales.test.ts`, `tests/save.test.ts`, `tests/saveSystem.extra.test.ts`, `tests/seating.test.ts`, `tests/stability.test.ts`, `tests/stockAndParty.test.ts`, `tests/story.test.ts`, `tests/v08.test.ts`, `tests/v09.test.ts`, `tests/v10.test.ts`, `tests/v11.test.ts`, `tests/worldMath.test.ts`, `vitest.config.ts` |
