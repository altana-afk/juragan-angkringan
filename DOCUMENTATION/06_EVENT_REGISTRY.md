# 06 — Event System (registry otomatis)

> Bagian ini dibuat otomatis dari pemindaian semua pemanggilan `emit/on/once/off/addEventListener` (audit 2026-11-30). Penjelasan konsep, diagram, dan analisis kebocoran ada di [06_EVENT_SYSTEM.md](06_EVENT_SYSTEM.md).

## A. Event bus game (`GameEvents`, didefinisikan di `src/core/GameEvents.ts`)

### `state:changed`

- **Definisi:** `src/core/GameEvents.ts` baris 20
- **Payload:** `StateChange`
- **Dipancarkan (2):** `src/core/GameStore.ts`:39, `src/core/GameStore.ts`:47
- **Didengarkan (21):** `src/analytics/analytics.ts`:84, `src/audio/SoundDirector.ts`:32, `src/core/GameContext.ts`:48, `src/scenes/AngkringanScene.ts`:116, `src/scenes/AngkringanScene.ts`:179, `src/ui/ActionBar.ts`:34, `src/ui/BankPanel.ts`:74, `src/ui/BranchPanel.ts`:684, `src/ui/HUD.ts`:135, `src/ui/KitchenPanel.ts`:93, `src/ui/OnlineOrderPanel.ts`:327, `src/ui/OnlineOrderPanel.ts`:395, `src/ui/PromoPanel.ts`:51, `src/ui/ShopPanel.ts`:193, `src/ui/StockBoard.ts`:70, `src/ui/StoragePanel.ts`:74, `src/ui/StoryPanel.ts`:264, `src/ui/TutorialCoach.ts`:70, `src/ui/UpgradePanel.ts`:42, `src/world/SalesController.ts`:94, `tests/gameStore.test.ts`:14

### `notify`

- **Definisi:** `src/core/GameEvents.ts` baris 21
- **Payload:** `{ message: string`
- **Dipancarkan (1):** `src/core/GameContext.ts`:67
- **Didengarkan (2):** `src/audio/SoundDirector.ts`:36, `src/ui/UIManager.ts`:61

### `camera:zoom-in`

- **Definisi:** `src/core/GameEvents.ts` baris 23
- **Payload:** `void`
- **Dipancarkan (1):** `src/ui/CameraControls.ts`:19
- **Didengarkan (1):** `src/world/CameraController.ts`:79

### `camera:zoom-out`

- **Definisi:** `src/core/GameEvents.ts` baris 25
- **Payload:** `void`
- **Dipancarkan (1):** `src/ui/CameraControls.ts`:25
- **Didengarkan (1):** `src/world/CameraController.ts`:80

### `camera:focus-home`

- **Definisi:** `src/core/GameEvents.ts` baris 26
- **Payload:** `void`
- **Dipancarkan (1):** `src/ui/CameraControls.ts`:31
- **Didengarkan (1):** `src/world/CameraController.ts`:81

### `camera:zoom-changed`

- **Definisi:** `src/core/GameEvents.ts` baris 27
- **Payload:** `{ zoom: number`
- **Dipancarkan (1):** `src/world/CameraController.ts`:300
- **Didengarkan (1):** `src/ui/CameraControls.ts`:35

### `save:completed`

- **Definisi:** `src/core/GameEvents.ts` baris 28
- **Payload:** `{ savedAt: string }`
- **Dipancarkan (1):** `src/core/GameContext.ts`:122
- **Didengarkan (1):** `src/cloud/CloudSync.ts`:75

### `ui:open-pause-menu`

- **Definisi:** `src/core/GameEvents.ts` baris 30
- **Payload:** `void`
- **Dipancarkan (2):** `src/ui/HUD.ts`:122, `src/ui/PauseMenu.ts`:37
- **Didengarkan (2):** `src/scenes/AngkringanScene.ts`:117, `src/ui/PauseMenu.ts`:25

### `sales:start-request`

- **Definisi:** `src/core/GameEvents.ts` baris 32
- **Payload:** `void`
- **Dipancarkan (2):** `src/ui/ActionBar.ts`:85, `src/ui/ActionBar.ts`:139
- **Didengarkan (1):** `src/world/SalesController.ts`:107

### `sales:set-speed`

- **Definisi:** `src/core/GameEvents.ts` baris 33
- **Payload:** `{ speed: SimSpeed }`
- **Dipancarkan (1):** `src/ui/ActionBar.ts`:99
- **Didengarkan (1):** `src/world/SalesController.ts`:93

### `sales:speed-changed`

- **Definisi:** `src/core/GameEvents.ts` baris 34
- **Payload:** `{ speed: SimSpeed }`
- **Dipancarkan (1):** `src/world/SalesController.ts`:173
- **Didengarkan (1):** `src/ui/ActionBar.ts`:41

### `sales:status`

- **Definisi:** `src/core/GameEvents.ts` baris 35
- **Payload:** `{ seatsTaken: number`
- **Dipancarkan (1):** `src/world/SalesController.ts`:222
- **Didengarkan (1):** `src/ui/HUD.ts`:107

### `sales:ended`

- **Definisi:** `src/core/GameEvents.ts` baris 36
- **Payload:** `void`
- **Dipancarkan (1):** `src/world/SalesController.ts`:727
- **Didengarkan (1):** `src/scenes/AngkringanScene.ts`:168

### `ui:open-panel`

- **Definisi:** `src/core/GameEvents.ts` baris 37
- **Payload:** `{ panel: PanelId`
- **Dipancarkan (24):** `src/scenes/AngkringanScene.ts`:319, `src/ui/ActionBar.ts`:63, `src/ui/ActionBar.ts`:130, `src/ui/ActionBar.ts`:131, `src/ui/ActionBar.ts`:132, `src/ui/ActionBar.ts`:133, `src/ui/ActionBar.ts`:134, `src/ui/ActionBar.ts`:135, `src/ui/ActionBar.ts`:136, `src/ui/ActionBar.ts`:137, `src/ui/ActionBar.ts`:138, `src/ui/BusinessSheet.ts`:90, `src/ui/DaySummary.ts`:39, `src/ui/HUD.ts`:61, `src/ui/HUD.ts`:77, `src/ui/HUD.ts`:82, `src/ui/HUD.ts`:116, `src/ui/OnlineOrderPanel.ts`:404, `src/ui/PauseMenu.ts`:61, `src/ui/PauseMenu.ts`:67, `src/ui/PauseMenu.ts`:74, `src/ui/ShopPanel.ts`:152, `src/ui/StockBoard.ts`:61, `src/world/SalesController.ts`:135
- **Didengarkan (2):** `src/analytics/analytics.ts`:108, `src/scenes/AngkringanScene.ts`:123

### `story:hint`

- **Definisi:** `src/core/GameEvents.ts` baris 39
- **Payload:** `{ show: boolean`
- **Dipancarkan (7):** `src/scenes/AngkringanScene.ts`:159, `src/ui/ActionBar.ts`:71, `src/ui/ActionBar.ts`:77, `src/ui/BranchPanel.ts`:668, `src/world/SalesController.ts`:239, `src/world/SalesController.ts`:358, `src/world/SalesController.ts`:409
- **Didengarkan (1):** `src/ui/TutorialCoach.ts`:61

### `story:notice`

- **Definisi:** `src/core/GameEvents.ts` baris 41
- **Payload:** `import('../systems/GameActions').StoryNotice`
- **Dipancarkan (1):** `src/core/GameContext.ts`:46
- **Didengarkan (1):** `src/scenes/AngkringanScene.ts`:122

### `world:rebuild`

- **Definisi:** `src/core/GameEvents.ts` baris 44
- **Payload:** `{ reopen?: PanelId`
- **Dipancarkan (2):** `src/ui/LocationPanel.ts`:93, `src/ui/UpgradePanel.ts`:76
- **Didengarkan (1):** `src/scenes/AngkringanScene.ts`:169

### `achievement:unlocked`

- **Definisi:** `src/core/GameEvents.ts` baris 46
- **Payload:** `{ id: string }`
- **Dipancarkan (1):** `src/core/GameContext.ts`:59
- **Didengarkan (2):** `src/analytics/analytics.ts`:107, `src/audio/SoundDirector.ts`:35

### `settings:graphics-changed`

- **Definisi:** `src/core/GameEvents.ts` baris 48
- **Payload:** `{ lowPower: boolean }`
- **Dipancarkan (2):** `src/scenes/MainMenuScene.ts`:47, `src/ui/PauseMenu.ts`:88
- **Didengarkan (1):** `src/main.ts`:75

### `ui:panel-closed`

- **Definisi:** `src/core/GameEvents.ts` baris 49
- **Payload:** `{ panel: 'shop' | 'kitchen' }`
- **Dipancarkan (2):** `src/ui/KitchenPanel.ts`:90, `src/ui/ShopPanel.ts`:190
- **Didengarkan (0):** _tidak ada listener_

### `ui:pause-menu-closed`

- **Definisi:** `src/core/GameEvents.ts` baris 50
- **Payload:** `void`
- **Dipancarkan (1):** `src/ui/PauseMenu.ts`:100
- **Didengarkan (1):** `src/scenes/AngkringanScene.ts`:118

### `game:return-to-menu`

- **Definisi:** `src/core/GameEvents.ts` baris 51
- **Payload:** `void`
- **Dipancarkan (3):** `src/cloud/CloudSync.ts`:343, `src/ui/Bankrupt.ts`:27, `src/ui/PauseMenu.ts`:116
- **Didengarkan (2):** `src/cloud/CloudSync.ts`:76, `src/scenes/AngkringanScene.ts`:121

### `cloud:save-replaced`

- **Definisi:** `src/core/GameEvents.ts` baris 54
- **Payload:** `void`
- **Dipancarkan (1):** `src/cloud/CloudSync.ts`:318
- **Didengarkan (1):** `src/scenes/MainMenuScene.ts`:56

### `system:toggle-fullscreen`

- **Definisi:** `src/core/GameEvents.ts` baris 55
- **Payload:** `void`
- **Dipancarkan (2):** `src/scenes/MainMenuScene.ts`:44, `src/ui/PauseMenu.ts`:94
- **Didengarkan (1):** `src/main.ts`:78

### `system:fullscreen-changed`

- **Definisi:** `src/core/GameEvents.ts` baris 57
- **Payload:** `{ active: boolean }`
- **Dipancarkan (1):** `src/main.ts`:85
- **Didengarkan (1):** `src/ui/PauseMenu.ts`:26

## B. Event DOM (browser)

| Event | Lokasi (file:baris, target) |
|---|---|
| `activate` | `pwa/sw.js`:39 (self) |
| `admin:session-ended` | `server/ads/dashboard/src/main.ts`:206 (window) |
| `animationend` | `src/ui/DayCard.ts`:32 (card.firstElementChild)<br>`src/ui/HUD.ts`:213 (node) |
| `appinstalled` | `src/pwa/pwa.ts`:82 (window) |
| `beforeinstallprompt` | `src/pwa/pwa.ts`:77 (window) |
| `beforeunload` | `tools/map-editor/src/main.ts`:528 (window) |
| `blur` | `server/ads/dashboard/src/chart.ts`:144 (plot) |
| `cancel` | `server/ads/dashboard/src/ui.ts`:153 (dlg)<br>`tools/map-editor/src/studio.ts`:598 (dialog) |
| `change` | `src/ui/AudioSettingsPanel.ts`:46 (input)<br>`src/ui/AudioSettingsPanel.ts`:89 (input)<br>`src/ui/AudioSettingsPanel.ts`:96 (mute)<br>`src/ui/AudioSettingsPanel.ts`:108 (input)<br>`src/ui/AudioSettingsPanel.ts`:127 (input)<br>`src/ui/AudioSettingsPanel.ts`:133 (auto)<br>`src/ui/BankPanel.ts`:40 (input)<br>`src/ui/DebugPanel.ts`:78 (input)<br>`src/ui/DebugPanel.ts`:89 (s)<br>`src/ui/DebugPanel.ts`:222 (box)<br>`src/ui/HistoryPanel.ts`:206 (lepas mq)<br>`src/ui/HistoryPanel.ts`:208 (mq)<br>`src/ui/itemIcon.ts`:55 (input)<br>`server/ads/dashboard/src/main.ts`:61 (sel)<br>`server/ads/dashboard/src/pages/billboards.ts`:65 (s)<br>`server/ads/dashboard/src/pages/billboards.ts`:118 (modeSel)<br>`server/ads/dashboard/src/ui.ts`:120 (input)<br>`tools/map-editor/src/main.ts`:205 (picker)<br>`tools/map-editor/src/main.ts`:253 (snapSelect)<br>`tools/map-editor/src/main.ts`:419 (r)<br>`tools/map-editor/src/studio.ts`:761 (providerSelect) |
| `click` | `src/audio/SoundDirector.ts`:40 (uiRoot)<br>`src/scenes/AngkringanScene.ts`:348 (toggle)<br>`src/ui/BranchPanel.ts`:450 (sendBtn)<br>`src/ui/ChallengePanel.ts`:120 (b)<br>`src/ui/ChallengePanel.ts`:155 (skip)<br>`src/ui/ChallengePanel.ts`:168 (later)<br>`src/ui/ChallengePanel.ts`:282 (tapBtn)<br>`src/ui/ChallengePanel.ts`:362 (b)<br>`src/ui/ChallengePanel.ts`:471 (hand)<br>`src/ui/ChallengePanel.ts`:546 (root)<br>`src/ui/DialoguePanel.ts`:104 (b)<br>`src/ui/DialoguePanel.ts`:209 (root)<br>`src/ui/FavoriteQuiz.ts`:76 (root)<br>`src/ui/KitchenPanel.ts`:51 (this.cookAllBtn)<br>`src/ui/KitchenPanel.ts`:52 (this.clearBtn)<br>`src/ui/ShopPanel.ts`:112 (this.buyBtn)<br>`src/ui/ShopPanel.ts`:122 (this.clearBtn)<br>`src/ui/UIManager.ts`:137 (closeBtn)<br>`src/ui/dom.ts`:20 (node)<br>`src/ui/itemIcon.ts`:53 (minus)<br>`src/ui/itemIcon.ts`:54 (plus)<br>`server/ads/dashboard/src/main.ts`:162 (drawer)<br>`server/ads/dashboard/src/pages/billboards.ts`:135 (rename)<br>`server/ads/dashboard/src/pages/providers.ts`:73 (test)<br>`server/ads/dashboard/src/pages/providers.ts`:88 (activate)<br>`server/ads/dashboard/src/pages/providers.ts`:182 (clear)<br>`tools/map-editor/src/main.ts`:116 (t)<br>`tools/map-editor/src/main.ts`:225 (btnUndo)<br>`tools/map-editor/src/main.ts`:226 (btnRedo)<br>`tools/map-editor/src/main.ts`:227 ($('btn-zoom-in'))<br>`tools/map-editor/src/main.ts`:228 ($('btn-zoom-out'))<br>`tools/map-editor/src/main.ts`:229 ($('btn-fit'))<br>`tools/map-editor/src/main.ts`:230 ($('btn-save'))<br>`tools/map-editor/src/main.ts`:231 ($('btn-download'))<br>`tools/map-editor/src/main.ts`:232 ($('btn-new'))<br>`tools/map-editor/src/main.ts`:241 (b)<br>`tools/map-editor/src/main.ts`:244 (b)<br>`tools/map-editor/src/main.ts`:484 (b)<br>`tools/map-editor/src/studio.ts`:213 (b) |
| `contextmenu` | `tools/map-editor/src/input.ts`:300 (canvas)<br>`tools/map-editor/src/studio.ts`:461 (canvas) |
| `controllerchange` | `src/pwa/pwa.ts`:105 (navigator.serviceWorker) |
| `dblclick` | `tools/map-editor/src/input.ts`:301 (canvas) |
| `error` | `src/main.ts`:114 (window) |
| `fetch` | `pwa/sw.js`:53 (self) |
| `focus` | `src/ui/itemIcon.ts`:56 (input) |
| `input` | `src/ui/AudioSettingsPanel.ts`:84 (input)<br>`src/ui/ProductSearch.ts`:45 (this.input)<br>`src/ui/ShopPanel.ts`:113 (this.searchInput)<br>`server/ads/dashboard/src/pages/billboards.ts`:64 (q)<br>`tools/map-editor/src/main.ts`:410 (newName)<br>`tools/map-editor/src/main.ts`:413 (newId)<br>`tools/map-editor/src/panels.ts`:194 (search)<br>`tools/map-editor/src/panels.ts`:706 (search)<br>`tools/map-editor/src/studio.ts`:185 (labelInput)<br>`tools/map-editor/src/studio.ts`:190 (idInput)<br>`tools/map-editor/src/studio.ts`:719 (colorInput) |
| `install` | `pwa/sw.js`:19 (self) |
| `keydown` | `src/audio/SoundDirector.ts`:30 (window)<br>`src/scenes/AngkringanScene.ts`:342 (window)<br>`src/scenes/AngkringanScene.ts`:432 (lepas window)<br>`src/ui/ActionBar.ts`:46 (window)<br>`src/ui/ActionBar.ts`:147 (lepas window)<br>`src/ui/BusinessSheet.ts`:102 (window)<br>`src/ui/BusinessSheet.ts`:113 (lepas window)<br>`src/ui/ChallengePanel.ts`:95 (lepas window)<br>`src/ui/ChallengePanel.ts`:547 (window)<br>`src/ui/DebugPanel.ts`:79 (input)<br>`src/ui/DialoguePanel.ts`:162 (lepas window)<br>`src/ui/DialoguePanel.ts`:214 (window)<br>`src/ui/FavoriteQuiz.ts`:28 (lepas window)<br>`src/ui/FavoriteQuiz.ts`:77 (window)<br>`src/ui/HistoryPanel.ts`:187 (root)<br>`src/ui/PauseMenu.ts`:30 (window)<br>`src/ui/PauseMenu.ts`:126 (lepas window)<br>`src/ui/ProductSearch.ts`:46 (this.input)<br>`src/ui/ShopPanel.ts`:114 (this.searchInput)<br>`src/ui/ShopPanel.ts`:201 (document)<br>`src/ui/ShopPanel.ts`:202 (lepas document)<br>`src/ui/UIManager.ts`:62 (window)<br>`src/ui/UIManager.ts`:179 (lepas window)<br>`src/world/CameraController.ts`:72 (window)<br>`src/world/CameraController.ts`:312 (lepas window)<br>`src/world/SalesController.ts`:109 (window)<br>`src/world/SalesController.ts`:780 (lepas window)<br>`server/ads/dashboard/src/chart.ts`:136 (plot)<br>`server/ads/dashboard/src/pages/billboards.ts`:144 (form)<br>`tools/map-editor/src/input.ts`:326 (window)<br>`tools/map-editor/src/main.ts`:117 (t)<br>`tools/map-editor/src/studio.ts`:571 (dialog) |
| `keyup` | `tools/map-editor/src/input.ts`:386 (window) |
| `load` | `src/pwa/pwa.ts`:91 (window) |
| `message` | `pwa/sw.js`:49 (self) |
| `online` | `src/ads/adRuntime.ts`:45 (window) |
| `orientationchange` | `src/main.ts`:105 (window) |
| `pagehide` | `src/main.ts`:108 (window) |
| `pointercancel` | `tools/map-editor/src/input.ts`:291 (canvas)<br>`tools/map-editor/src/studio.ts`:556 (canvas) |
| `pointerdown` | `src/audio/SoundDirector.ts`:29 (window)<br>`src/ui/ChallengePanel.ts`:277 (tapBtn)<br>`src/ui/ChallengePanel.ts`:466 (hand)<br>`src/ui/UIManager.ts`:151 (backdrop)<br>`src/world/CameraController.ts`:74 (this.scene.game.canvas)<br>`src/world/CameraController.ts`:313 (lepas this.scene.game.canvas)<br>`server/ads/dashboard/src/chart.ts`:132 (plot)<br>`tools/map-editor/src/input.ts`:114 (canvas)<br>`tools/map-editor/src/studio.ts`:462 (canvas) |
| `pointerleave` | `server/ads/dashboard/src/chart.ts`:133 (plot)<br>`tools/map-editor/src/input.ts`:292 (canvas)<br>`tools/map-editor/src/studio.ts`:557 (canvas) |
| `pointermove` | `server/ads/dashboard/src/chart.ts`:131 (plot)<br>`tools/map-editor/src/input.ts`:207 (canvas)<br>`tools/map-editor/src/studio.ts`:522 (canvas) |
| `pointerup` | `tools/map-editor/src/input.ts`:290 (canvas)<br>`tools/map-editor/src/studio.ts`:555 (canvas) |
| `resize` | `src/ui/BusinessSheet.ts`:103 (window)<br>`src/ui/BusinessSheet.ts`:114 (lepas window) |
| `statechange` | `src/pwa/pwa.ts`:136 (worker) |
| `submit` | `src/ui/AccountPanel.ts`:49 (form)<br>`src/ui/AccountPanel.ts`:140 (form)<br>`server/ads/dashboard/src/main.ts`:88 (form)<br>`server/ads/dashboard/src/pages/analytics.ts`:39 (form)<br>`server/ads/dashboard/src/pages/billboards.ts`:150 (form)<br>`server/ads/dashboard/src/pages/placement.ts`:93 (form)<br>`server/ads/dashboard/src/pages/providers.ts`:120 (cfg)<br>`server/ads/dashboard/src/pages/providers.ts`:165 (cred)<br>`server/ads/dashboard/src/pages/settings.ts`:86 (el)<br>`tools/map-editor/src/main.ts`:433 ($&lt;HTMLFormElement>('form-new'))<br>`tools/map-editor/src/main.ts`:472 ($&lt;HTMLFormElement>('form-resize')) |
| `unhandledrejection` | `src/main.ts`:118 (window) |
| `updatefound` | `src/pwa/pwa.ts`:156 (registration) |
| `visibilitychange` | `src/cloud/CloudSync.ts`:77 (document)<br>`src/main.ts`:109 (document)<br>`src/pwa/pwa.ts`:161 (document) |
| `wheel` | `tools/map-editor/src/input.ts`:305 (canvas)<br>`tools/map-editor/src/studio.ts`:561 (wrap) |

## C. Event Phaser & event lain (`this.events`, `scale`, `input`, `cameras`, `time`)

| File:baris | Jenis | Target | Nama |
|---|---|---|---|
| `src/main.ts`:86 | on | `game.scale` | `Phaser.Scale.Events.ENTER_FULLSCREEN` |
| `src/main.ts`:87 | on | `game.scale` | `Phaser.Scale.Events.LEAVE_FULLSCREEN` |
| `src/main.ts`:88 | on | `game.scale` | `Phaser.Scale.Events.FULLSCREEN_FAILED` |
| `src/main.ts`:89 | on | `game.scale` | `Phaser.Scale.Events.FULLSCREEN_UNSUPPORTED` |
| `src/scenes/AngkringanScene.ts`:194 | on | `this.input` | `Phaser.Input.Events.POINTER_MOVE` |
| `src/scenes/AngkringanScene.ts`:195 | on | `this.input` | `Phaser.Input.Events.GAME_OUT` |
| `src/scenes/AngkringanScene.ts`:202 | once | `this.events` | `Phaser.Scenes.Events.SHUTDOWN` |
| `src/scenes/AngkringanScene.ts`:231 | once | `this.events` | `Phaser.Scenes.Events.SHUTDOWN` |
| `src/scenes/AngkringanScene.ts`:282 | once | `this.cameras.main` | `Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE` |
| `src/scenes/AngkringanScene.ts`:331 | once | `this.cameras.main` | `Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE` |
| `src/scenes/AngkringanScene.ts`:433 | off | `this.input` | `Phaser.Input.Events.POINTER_MOVE` |
| `src/scenes/AngkringanScene.ts`:434 | off | `this.input` | `Phaser.Input.Events.GAME_OUT` |
| `src/scenes/LoadingScene.ts`:43 | on | `this.scale` | `Phaser.Scale.Events.RESIZE` |
| `src/scenes/LoadingScene.ts`:44 | once | `this.events` | `Phaser.Scenes.Events.SHUTDOWN` |
| `src/scenes/LoadingScene.ts`:44 | off | `this.scale` | `Phaser.Scale.Events.RESIZE` |
| `src/scenes/MainMenuScene.ts`:68 | once | `this.events` | `Phaser.Scenes.Events.SHUTDOWN` |
| `src/scenes/MainMenuScene.ts`:118 | once | `this.cameras.main` | `Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE` |
| `src/world/CameraController.ts`:50 | on | `scene.scale` | `Phaser.Scale.Events.RESIZE` |
| `src/world/CameraController.ts`:52 | once | `scene.events` | `Phaser.Scenes.Events.SHUTDOWN` |
| `src/world/CameraController.ts`:62 | on | `input` | `Phaser.Input.Events.POINTER_DOWN` |
| `src/world/CameraController.ts`:63 | on | `input` | `Phaser.Input.Events.POINTER_MOVE` |
| `src/world/CameraController.ts`:64 | on | `input` | `Phaser.Input.Events.POINTER_UP` |
| `src/world/CameraController.ts`:65 | on | `input` | `Phaser.Input.Events.POINTER_UP_OUTSIDE` |
| `src/world/CameraController.ts`:66 | on | `input` | `Phaser.Input.Events.POINTER_WHEEL` |
| `src/world/CameraController.ts`:305 | off | `this.scene.scale` | `Phaser.Scale.Events.RESIZE` |
| `src/world/CameraController.ts`:307 | off | `input` | `Phaser.Input.Events.POINTER_DOWN` |
| `src/world/CameraController.ts`:308 | off | `input` | `Phaser.Input.Events.POINTER_MOVE` |
| `src/world/CameraController.ts`:309 | off | `input` | `Phaser.Input.Events.POINTER_UP` |
| `src/world/CameraController.ts`:310 | off | `input` | `Phaser.Input.Events.POINTER_UP_OUTSIDE` |
| `src/world/CameraController.ts`:311 | off | `input` | `Phaser.Input.Events.POINTER_WHEEL` |
| `src/world/ChallengeLayer.ts`:216 | on | `bubble` | `Phaser.Input.Events.GAMEOBJECT_POINTER_UP` |
| `src/world/ChallengeLayer.ts`:227 | on | `actor.sprite` | `Phaser.Input.Events.GAMEOBJECT_POINTER_UP` |
| `src/world/CustomerLayer.ts`:182 | on | `bubble` | `Phaser.Input.Events.GAMEOBJECT_POINTER_UP` |
| `src/world/LightingSystem.ts`:107 | on | `scene.scale` | `Phaser.Scale.Events.RESIZE` |
| `src/world/LightingSystem.ts`:258 | off | `this.scene.scale` | `Phaser.Scale.Events.RESIZE` |
| `tools/map-editor/src/actions.ts`:303 | emit | `state` | `selection` |
| `tools/map-editor/src/billboardPanel.ts`:88 | emit | `state` | `tool` |
| `tools/map-editor/src/input.ts`:244 | emit | `state` | `selection` |
| `tools/map-editor/src/input.ts`:282 | emit | `state` | `selection` |
| `tools/map-editor/src/main.ts`:144 | emit | `state` | `tool` |
| `tools/map-editor/src/main.ts`:150 | emit | `state` | `tool` |
| `tools/map-editor/src/main.ts`:255 | emit | `state` | `tool` |
| `tools/map-editor/src/main.ts`:306 | emit | `state` | `tool` |
| `tools/map-editor/src/main.ts`:498 | emit | `state` | `tool` |
| `tools/map-editor/src/panels.ts`:105 | emit | `state` | `tool` |
| `tools/map-editor/src/panels.ts`:116 | emit | `state` | `tool` |
| `tools/map-editor/src/panels.ts`:135 | emit | `state` | `tool` |
| `tools/map-editor/src/panels.ts`:171 | emit | `state` | `tool` |
| `tools/map-editor/src/panels.ts`:209 | emit | `state` | `tool` |
| `tools/map-editor/src/panels.ts`:248 | emit | `state` | `tool` |
| `tools/map-editor/src/panels.ts`:458 | emit | `state` | `tool` |
| `tools/map-editor/src/panels.ts`:511 | emit | `state` | `tool` |
| `tools/map-editor/src/state.ts`:159 | emit | `this` | `terrain` |
| `tools/map-editor/src/state.ts`:171 | emit | `this` | `load` |
| `tools/map-editor/src/state.ts`:187 | emit | `this` | `selection` |
| `tools/map-editor/src/state.ts`:193 | emit | `this` | `tool` |
| `tools/map-editor/src/viewport.ts`:120 | emit | `this.state` | `view` |
| `tests/eventBus.test.ts`:13 | on | `bus` | `ping` |
| `tests/eventBus.test.ts`:14 | emit | `bus` | `ping` |
| `tests/eventBus.test.ts`:16 | emit | `bus` | `ping` |
| `tests/eventBus.test.ts`:24 | once | `bus` | `done` |
| `tests/eventBus.test.ts`:25 | emit | `bus` | `done` |
| `tests/eventBus.test.ts`:26 | emit | `bus` | `done` |
| `tests/eventBus.test.ts`:34 | on | `bus` | `ping` |
| `tests/eventBus.test.ts`:37 | on | `bus` | `ping` |
| `tests/eventBus.test.ts`:38 | emit | `bus` | `ping` |
| `tests/eventBus.test.ts`:47 | on | `bus` | `done` |
| `tests/eventBus.test.ts`:51 | on | `bus` | `done` |
| `tests/eventBus.test.ts`:52 | emit | `bus` | `done` |
| `tests/eventBus.test.ts`:53 | emit | `bus` | `done` |
