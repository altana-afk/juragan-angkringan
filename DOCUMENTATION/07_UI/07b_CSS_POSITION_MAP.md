# 07b — Lampiran: Peta posisi CSS (otomatis)

> Setiap aturan di `src/styles/main.css` yang mengatur posisi/ukuran/tata letak (audit 2026-11-30). Kolom "Media" menunjukkan aturan khusus layar tertentu (mis. `@media (max-width: 640px)` = ponsel). Kolom "Dibuat oleh" = file TypeScript yang memakai nama class itu. Penjelasan di [07_UI/README.md](README.md).

| Baris | Selector | Media | Deklarasi tata letak | Dibuat oleh |
|---|---|---|---|---|
| 45 | `html, body` | — | margin: 0; height: 100% | — |
| 61 | `#app` | — | position: fixed; inset: 0 | `index.html` |
| 68 | `#game-root` | — | position: absolute; inset: 0 | `index.html` |
| 73 | `#game-root canvas` | — | display: block | `index.html` |
| 82 | `#ui-root` | — | position: absolute; inset: 0; z-index: 10 | `index.html` |
| 89 | `.ui-layer` | — | position: absolute; inset: 0 | `src/ui/UIManager.ts` |
| 95 | `.layer-modal` | — | z-index: 30 | `src/ui/UIManager.ts` |
| 99 | `.layer-toast` | — | z-index: 40 | `src/ui/UIManager.ts` |
| 110 | `.px-icon` | — | width: 18px; height: 18px | `src/ui/ActionBar.ts`, `src/ui/BusinessSheet.ts`, `src/ui/HUD.ts`, `src/ui/icons.ts` |
| 117 | `.visually-hidden` | — | position: absolute !important; width: 1px; height: 1px | `src/ui/MainMenuUI.ts` |
| 139 | `.btn` | — | display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 0 18px | `src/audio/SoundDirector.ts`, `src/ui/AccountPanel.ts`, `src/ui/BankPanel.ts`, `src/ui/BranchPanel.ts` |
| 161 | `.btn:active:not(:disabled)` | — | transform: translateY(3px) | `src/audio/SoundDirector.ts`, `src/ui/AccountPanel.ts`, `src/ui/BankPanel.ts`, `src/ui/BranchPanel.ts` |
| 191 | `.btn-lg` | — | padding: 0 28px | `src/ui/MainMenuUI.ts` |
| 199 | `.hud` | — | position: absolute; top: calc(var(--safe-top) + 10px); left: calc(var(--safe-left) + 10px); right: calc(var(--safe-right) + 10px); display: grid; grid-template-columns: 1fr auto 1fr; align-items: start; gap: var(--hud-gap) | `src/ui/HUD.ts` |
| 212 | `.hud-group` | — | display: flex; gap: var(--hud-gap); align-items: center; min-width: 0 | `src/ui/HUD.ts` |
| 219 | `.hud-right` | — | justify-content: flex-end | `src/ui/HUD.ts` |
| 223 | `.hud-pill` | — | display: flex; align-items: center; gap: 8px; height: var(--pill-h); padding: 0 12px; min-width: 0 | `src/ui/HUD.ts` |
| 237 | `.hud-pill .px-icon` | — | width: 22px; height: 22px | `src/ui/HUD.ts` |
| 242 | `.hud-stack` | — | display: flex; flex-direction: column; justify-content: center; min-width: 0 | `src/ui/HUD.ts` |
| 276 | `.hud-clock` | — | padding: 0 16px | `src/ui/HUD.ts` |
| 288 | `.hud-pop-stack` | — | width: 118px | `src/ui/HUD.ts` |
| 292 | `.hud-pop-row` | — | display: flex; justify-content: space-between; align-items: baseline; gap: 6px | `src/ui/HUD.ts` |
| 303 | `.hud-bar` | — | height: 6px | `src/ui/HUD.ts` |
| 312 | `.hud-bar-fill` | — | display: block; height: 100%; width: 0 | `src/ui/HUD.ts` |
| 329 | `.hud-btn` | — | width: var(--pill-h); height: var(--pill-h); display: grid | `src/ui/HUD.ts` |
| 349 | `.hud-btn:active` | — | transform: translateY(2px) | `src/ui/HUD.ts` |
| 362 | `0%` | `@keyframes bump-up` | transform: scale(1) | — |
| 363 | `30%` | `@keyframes bump-up` | transform: scale(1.08) | — |
| 364 | `100%` | `@keyframes bump-up` | transform: scale(1) | — |
| 368 | `0%` | `@keyframes bump-down` | transform: scale(1) | — |
| 369 | `30%` | `@keyframes bump-down` | transform: scale(0.96) | — |
| 370 | `100%` | `@keyframes bump-down` | transform: scale(1) | — |
| 374 | `from` | `@keyframes hud-in` | transform: translateY(-10px) | — |
| 375 | `to` | `@keyframes hud-in` | transform: none | — |
| 380 | `.cam-controls` | — | position: absolute; right: calc(var(--safe-right) + 12px); bottom: calc(var(--safe-bottom) + 16px); display: flex; flex-direction: column; gap: 8px | `src/ui/CameraControls.ts` |
| 391 | `.cam-btn` | — | width: 46px; height: 46px; display: grid | `src/ui/CameraControls.ts` |
| 406 | `.cam-btn .px-icon` | — | width: 18px; height: 18px | `src/ui/CameraControls.ts` |
| 415 | `.cam-btn:active:not(:disabled)` | — | transform: scale(0.92) | `src/ui/CameraControls.ts` |
| 426 | `.modal-backdrop` | — | position: absolute; inset: 0; display: grid; padding: calc(var(--safe-top) + 16px) calc(var(--safe-right) + 16px) calc(var(--safe-bottom) + 16px) calc(var(--safe-left) + 16px) | `src/ui/UIManager.ts` |
| 445 | `.modal` | — | width: min(420px, 100%); max-height: 100%; padding: 20px 20px 18px; transform: translateY(10px) scale(0.98) | `src/core/GameState.ts`, `src/i18n/en/strings.ts`, `src/systems/BranchSupplySystem.ts`, `src/systems/InventorySystem.ts` |
| 455 | `.modal-backdrop.is-visible .modal` | — | transform: none | `src/ui/UIManager.ts` |
| 459 | `.modal-title` | — | margin: 0 0 10px | `src/ui/UIManager.ts` |
| 466 | `.modal-subtitle` | — | margin: 14px 0 6px | `src/ui/MainMenuUI.ts` |
| 472 | `.modal-body` | — | margin: 0 0 10px | `src/scenes/AngkringanScene.ts`, `src/ui/MainMenuUI.ts`, `src/ui/PauseMenu.ts`, `src/ui/StoryPanel.ts` |
| 478 | `.about-list` | — | margin: 0 0 12px | `src/ui/BranchPanel.ts`, `src/ui/ChangelogPanel.ts`, `src/ui/GuidePanel.ts`, `src/ui/MainMenuUI.ts` |
| 486 | `.modal-actions` | — | display: flex; flex-direction: column; gap: 10px | `src/ui/UIManager.ts` |
| 495 | `.layer-toast` | — | display: flex; flex-direction: column; align-items: center; gap: 8px | `src/ui/UIManager.ts` |
| 503 | `.toast` | — | max-width: min(460px, calc(100vw - 32px)); padding: 10px 16px; transform: translateY(-8px) | `src/ui/UIManager.ts` |
| 517 | `.toast.is-visible` | — | transform: none | `src/ui/UIManager.ts` |
| 522 | `.toast.is-leaving` | — | transform: translateY(-6px) | `src/ui/UIManager.ts` |
| 533 | `.main-menu` | — | position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; padding: calc(var(--safe-top) + 24px) 24px calc(var(--safe-bottom) + 24px) calc(var(--safe-left) + 6vw) | `src/ui/MainMenuUI.ts` |
| 556 | `.main-menu-panel` | — | width: min(400px, 100%); padding: 26px 26px 22px | `src/ui/MainMenuUI.ts` |
| 563 | `.menu-title-canvas` | — | display: block; width: 100%; max-width: 340px; height: auto; margin: 0 auto | `src/ui/MainMenuUI.ts` |
| 573 | `.menu-subtitle` | — | margin: 6px 0 0 | `src/ui/MainMenuUI.ts` |
| 580 | `.menu-tagline` | — | margin: 14px 0 20px | `src/ui/MainMenuUI.ts` |
| 588 | `.menu-actions` | — | display: flex; flex-direction: column; gap: 10px | `src/ui/MainMenuUI.ts` |
| 594 | `.menu-actions .px-icon` | — | width: 16px; height: 16px | `src/ui/MainMenuUI.ts` |
| 599 | `.menu-footer` | — | position: absolute; right: calc(var(--safe-right) + 16px); bottom: calc(var(--safe-bottom) + 12px); margin: 0 | `src/ui/MainMenuUI.ts` |
| 610 | `from` | `@keyframes menu-in` | transform: translateY(18px) scale(0.97) | — |
| 611 | `to` | `@keyframes menu-in` | transform: none | — |
| 616 | `.debug-panel` | — | position: absolute; left: calc(var(--safe-left) + 10px); bottom: calc(var(--safe-bottom) + 10px); margin: 0; padding: 8px 10px | `src/scenes/AngkringanScene.ts` |
| 632 | `.hud-pop-stack` | `@media (max-width: 900px)` | width: 112px | `src/ui/HUD.ts` |
| 638 | `.hud-weather .hud-value` | `@media (max-width: 900px)` | display: none | `src/ui/HUD.ts` |
| 651 | `.hud` | `@media (max-width: 640px)` | top: calc(var(--safe-top) + 8px); left: calc(var(--safe-left) + 8px); right: calc(var(--safe-right) + 8px); grid-template-columns: 1fr auto | `src/ui/HUD.ts` |
| 662 | `.hud-clock` | `@media (max-width: 640px)` | padding: 0 10px | `src/ui/HUD.ts` |
| 663 | `.hud-right` | `@media (max-width: 640px)` | justify-content: space-between | `src/ui/HUD.ts` |
| 665 | `.hud-day .px-icon, .hud-clock .px-icon` | `@media (max-width: 640px)` | display: none | `src/ui/HUD.ts` |
| 670 | `.hud-pill` | `@media (max-width: 640px)` | padding: 0 9px; gap: 6px | `src/ui/HUD.ts` |
| 675 | `.hud-pill .px-icon` | `@media (max-width: 640px)` | width: 18px; height: 18px | `src/ui/HUD.ts` |
| 687 | `.hud-pop-stack` | `@media (max-width: 640px)` | width: auto | `src/ui/HUD.ts` |
| 696 | `.cam-controls` | `@media (max-width: 640px)` | right: calc(var(--safe-right) + 10px); bottom: calc(var(--safe-bottom) + 14px) | `src/ui/CameraControls.ts` |
| 701 | `.cam-btn` | `@media (max-width: 640px)` | width: 50px; height: 50px | `src/ui/CameraControls.ts` |
| 706 | `.main-menu` | `@media (max-width: 640px)` | align-items: center; justify-content: flex-end; padding: calc(var(--safe-top) + 16px) 16px calc(var(--safe-bottom) + 34px) | `src/ui/MainMenuUI.ts` |
| 713 | `.main-menu-panel` | `@media (max-width: 640px)` | padding: 20px 18px 18px | `src/ui/MainMenuUI.ts` |
| 717 | `.menu-tagline` | `@media (max-width: 640px)` | margin: 10px 0 16px | `src/ui/MainMenuUI.ts` |
| 722 | `.menu-footer` | `@media (max-width: 640px)` | left: 0; right: 0; bottom: calc(var(--safe-bottom) + 10px) | `src/ui/MainMenuUI.ts` |
| 729 | `.modal` | `@media (max-width: 640px)` | padding: 18px 16px 16px | `src/core/GameState.ts`, `src/i18n/en/strings.ts`, `src/systems/BranchSupplySystem.ts`, `src/systems/InventorySystem.ts` |
| 741 | `.main-menu` | `@media (max-height: 480px) and (orientation: landscape)` | justify-content: center | `src/ui/MainMenuUI.ts` |
| 745 | `.main-menu-panel` | `@media (max-height: 480px) and (orientation: landscape)` | padding: 14px 18px | `src/ui/MainMenuUI.ts` |
| 749 | `.menu-tagline` | `@media (max-height: 480px) and (orientation: landscape)` | display: none | `src/ui/MainMenuUI.ts` |
| 753 | `.menu-actions` | `@media (max-height: 480px) and (orientation: landscape)` | flex-direction: row; justify-content: center | `src/ui/MainMenuUI.ts` |
| 759 | `.cam-controls` | `@media (max-height: 480px) and (orientation: landscape)` | flex-direction: row | `src/ui/CameraControls.ts` |
| 769 | `.action-bar` | — | position: absolute; left: 50%; bottom: calc(var(--safe-bottom) + 14px); transform: translateX(-50%); display: flex; gap: 10px; padding: 8px | `src/ui/ActionBar.ts` |
| 785 | `.action-btn` | — | display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; min-width: 92px; padding: 6px 14px | `src/ui/ActionBar.ts` |
| 806 | `.action-btn:active:not(:disabled)` | — | transform: translateY(3px) | `src/ui/ActionBar.ts` |
| 809 | `.action-icon` | — | width: 26px; height: 26px | `src/ui/ActionBar.ts` |
| 812 | `from` | `@keyframes bar-in` | transform: translate(-50%, 16px) | — |
| 813 | `to` | `@keyframes bar-in` | transform: translate(-50%, 0) | — |
| 817 | `.modal` | — | display: flex; flex-direction: column | `src/core/GameState.ts`, `src/i18n/en/strings.ts`, `src/systems/BranchSupplySystem.ts`, `src/systems/InventorySystem.ts` |
| 822 | `.modal-header` | — | display: flex; align-items: center; gap: 10px | `src/ui/UIManager.ts` |
| 829 | `.modal-header .modal-title` | — | margin: 0 | `src/ui/UIManager.ts` |
| 841 | `.modal-close` | — | width: 38px; height: 38px | `src/ui/UIManager.ts` |
| 856 | `.modal.sheet` | — | width: min(760px, 100%); height: min(88vh, 860px); max-height: 100%; padding: 16px 16px 14px | `src/core/GameState.ts`, `src/i18n/en/strings.ts`, `src/systems/BranchSupplySystem.ts`, `src/systems/InventorySystem.ts` |
| 864 | `.sheet .modal-content` | — | margin: 6px -6px 0; padding: 0 6px 8px | `src/ui/AccountPanel.ts`, `src/ui/AchievementsPanel.ts`, `src/ui/BankPanel.ts`, `src/ui/Bankrupt.ts` |
| 879 | `.panel-note` | — | margin: 4px 0 10px | `src/ui/AudioSettingsPanel.ts`, `src/ui/BankPanel.ts`, `src/ui/Bankrupt.ts`, `src/ui/BranchPanel.ts` |
| 886 | `.panel-warning` | — | margin: 0 | `src/ui/BankPanel.ts`, `src/ui/Bankrupt.ts`, `src/ui/BranchPanel.ts`, `src/ui/DaySummary.ts` |
| 893 | `.panel-warning:empty` | — | display: none | `src/ui/BankPanel.ts`, `src/ui/Bankrupt.ts`, `src/ui/BranchPanel.ts`, `src/ui/DaySummary.ts` |
| 895 | `.panel-footer` | — | display: flex; flex-direction: column; gap: 8px | `src/ui/KitchenPanel.ts`, `src/ui/PromoPanel.ts`, `src/ui/ShopPanel.ts`, `src/ui/UpgradePanel.ts` |
| 903 | `.panel-sums` | — | display: flex; gap: 16px; justify-content: space-between | `src/ui/ShopPanel.ts` |
| 909 | `.sum` | — | display: flex; flex-direction: column; gap: 2px | `src/cloud/CloudSync.ts`, `src/i18n/en/strings.ts`, `src/scenes/AngkringanScene.ts`, `src/systems/GameActions.ts` |
| 924 | `.panel-buttons` | — | display: flex; gap: 10px; justify-content: flex-end | `src/ui/BankPanel.ts`, `src/ui/KitchenPanel.ts`, `src/ui/ShopPanel.ts` |
| 931 | `.panel-buttons .btn-primary` | — | min-width: 160px | `src/ui/BankPanel.ts`, `src/ui/KitchenPanel.ts`, `src/ui/ShopPanel.ts` |
| 933 | `.btn-sm` | — | padding: 0 12px | `src/ui/AccountPanel.ts`, `src/ui/BankPanel.ts`, `src/ui/BranchPanel.ts`, `src/ui/DaySummary.ts` |
| 939 | `.btn-sub` | — | display: block | `src/ui/MainMenuUI.ts` |
| 945 | `.btn-lg:has(.btn-sub)` | — | flex-direction: column; gap: 4px | `src/ui/MainMenuUI.ts` |
| 950 | `.link-btn` | — | padding: 4px 6px | `src/ui/AccountPanel.ts`, `src/ui/BranchPanel.ts`, `src/ui/KitchenPanel.ts`, `src/ui/MainMenuUI.ts` |
| 962 | `.icon-btn` | — | width: 32px; height: 32px | `src/ui/KitchenPanel.ts` |
| 974 | `.item-icon` | — | width: 36px; height: 36px | `src/ui/itemIcon.ts` |
| 981 | `.chip-icon` | — | width: 18px; height: 18px | `src/ui/DaySummary.ts`, `src/ui/KitchenPanel.ts` |
| 1000 | `.item-list` | — | display: flex; flex-direction: column; gap: 8px | `src/ui/PromoPanel.ts`, `src/ui/ShopPanel.ts`, `src/ui/StoragePanel.ts`, `src/ui/UpgradePanel.ts` |
| 1006 | `.item-row` | — | display: flex; align-items: center; gap: 12px; padding: 10px 12px | `src/ui/BankPanel.ts`, `src/ui/ShopPanel.ts`, `src/ui/StoragePanel.ts`, `src/ui/UpgradePanel.ts` |
| 1022 | `.item-info` | — | min-width: 0 | `src/ui/BankPanel.ts`, `src/ui/PromoPanel.ts`, `src/ui/ShopPanel.ts`, `src/ui/StoragePanel.ts` |
| 1027 | `.item-stock` | — | display: block | `src/ui/ShopPanel.ts` |
| 1035 | `.item-side` | — | display: grid; grid-template-columns: auto; gap: 4px | `src/ui/ShopPanel.ts` |
| 1056 | `.stepper` | — | display: inline-flex; align-items: center | `src/ui/BranchPanel.ts`, `src/ui/KitchenPanel.ts`, `src/ui/StoragePanel.ts`, `src/ui/itemIcon.ts` |
| 1065 | `.step-btn` | — | width: 38px; height: 36px | `src/ui/KitchenPanel.ts`, `src/ui/OnlineOrderPanel.ts`, `src/ui/itemIcon.ts` |
| 1080 | `.step-input` | — | width: 46px; height: 36px | `src/ui/itemIcon.ts` |
| 1093 | `.step-input::-webkit-outer-spin-button, .step-input::-webkit-inner-spin-button` | — | margin: 0 | `src/ui/itemIcon.ts` |
| 1098 | `.section-title` | — | margin: 14px 0 8px | `src/ui/BranchPanel.ts`, `src/ui/DaySummary.ts`, `src/ui/DebugPanel.ts`, `src/ui/EventInfo.ts` |
| 1108 | `.recipe-grid` | — | display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 8px | `src/ui/BranchPanel.ts`, `src/ui/KitchenPanel.ts`, `src/ui/OnlineOrderPanel.ts` |
| 1114 | `.recipe-card` | — | display: flex; align-items: center; gap: 10px; padding: 10px | `src/ui/BranchPanel.ts`, `src/ui/OnlineOrderPanel.ts` |
| 1129 | `.recipe-info` | — | min-width: 0 | `src/ui/BranchPanel.ts`, `src/ui/KitchenPanel.ts`, `src/ui/OnlineOrderPanel.ts` |
| 1136 | `.plan-list` | — | display: flex; flex-direction: column; gap: 8px | `src/ui/KitchenPanel.ts` |
| 1142 | `.plan-row` | — | display: flex; flex-direction: column; gap: 8px; padding: 10px 12px | `src/ui/KitchenPanel.ts` |
| 1152 | `.plan-head` | — | display: flex; align-items: center; gap: 10px | `src/ui/KitchenPanel.ts` |
| 1160 | `.plan-controls` | — | display: flex; align-items: center; gap: 10px | `src/ui/KitchenPanel.ts` |
| 1168 | `.req-chips` | — | display: flex; gap: 6px | `src/ui/KitchenPanel.ts` |
| 1174 | `.req-chip, .stock-chip` | — | display: inline-flex; align-items: center; gap: 5px; padding: 4px 8px | — |
| 1192 | `.product-stock` | — | display: flex; gap: 8px | `src/ui/BranchPanel.ts`, `src/ui/DaySummary.ts`, `src/ui/KitchenPanel.ts` |
| 1198 | `.stock-chip` | — | padding: 6px 10px | `src/ui/BranchPanel.ts`, `src/ui/DaySummary.ts`, `src/ui/KitchenPanel.ts` |
| 1207 | `.menu-save-info` | — | display: flex; flex-direction: column; align-items: center; gap: 4px; margin: 8px 0 0 | `src/ui/MainMenuUI.ts` |
| 1217 | `.menu-save-info:empty` | — | display: none | `src/ui/MainMenuUI.ts` |
| 1224 | `.action-bar` | `@media (max-width: 640px)` | left: calc(var(--safe-left) + 8px); right: calc(var(--safe-right) + 72px); transform: none; bottom: calc(var(--safe-bottom) + 10px); padding: 6px; gap: 6px | `src/ui/ActionBar.ts` |
| 1234 | `.action-btn` | `@media (max-width: 640px)` | min-width: 0; padding: 6px 8px | `src/ui/ActionBar.ts` |
| 1241 | `.modal-backdrop:has(.sheet)` | `@media (max-width: 640px)` | padding: calc(var(--safe-top) + 8px) 0 0; align-items: end | `src/ui/UIManager.ts` |
| 1246 | `.modal.sheet` | `@media (max-width: 640px)` | width: 100%; height: calc(100% - 4px); padding: 14px 12px calc(var(--safe-bottom) + 12px) | `src/core/GameState.ts`, `src/i18n/en/strings.ts`, `src/systems/BranchSupplySystem.ts`, `src/systems/InventorySystem.ts` |
| 1254 | `.item-row` | `@media (max-width: 640px)` | gap: 8px 10px | `src/ui/BankPanel.ts`, `src/ui/ShopPanel.ts`, `src/ui/StoragePanel.ts`, `src/ui/UpgradePanel.ts` |
| 1259 | `.item-side` | `@media (max-width: 640px)` | width: 100%; grid-template-columns: auto 1fr auto; align-items: center | `src/ui/ShopPanel.ts` |
| 1269 | `.recipe-grid` | `@media (max-width: 640px)` | grid-template-columns: 1fr | `src/ui/BranchPanel.ts`, `src/ui/KitchenPanel.ts`, `src/ui/OnlineOrderPanel.ts` |
| 1272 | `.panel-buttons .btn-primary` | `@media (max-width: 640px)` | min-width: 0 | `src/ui/BankPanel.ts`, `src/ui/KitchenPanel.ts`, `src/ui/ShopPanel.ts` |
| 1276 | `.action-btn` | `@media (max-height: 480px) and (orientation: landscape)` | flex-direction: row | `src/ui/ActionBar.ts` |
| 1277 | `.action-icon` | `@media (max-height: 480px) and (orientation: landscape)` | width: 20px; height: 20px | `src/ui/ActionBar.ts` |
| 1278 | `.modal.sheet` | `@media (max-height: 480px) and (orientation: landscape)` | height: 100% | `src/core/GameState.ts`, `src/i18n/en/strings.ts`, `src/systems/BranchSupplySystem.ts`, `src/systems/InventorySystem.ts` |
| 1288 | `.speed-wrap` | — | display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px | `src/ui/ActionBar.ts` |
| 1296 | `.speed-group` | — | display: flex | `src/ui/ActionBar.ts` |
| 1304 | `.speed-btn` | — | min-width: 48px; height: 42px | — |
| 1326 | `.action-bar[hidden]` | — | display: none | `src/ui/ActionBar.ts` |
| 1327 | `.label-short` | — | display: none | `src/ui/ActionBar.ts` |
| 1329 | `.sheet-report` | — | height: auto !important; max-height: min(88vh, 860px) !important | `src/ui/DaySummary.ts`, `src/ui/HistoryPanel.ts` |
| 1332 | `.report-grid` | — | display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 6px 16px | `src/ui/DaySummary.ts`, `src/ui/StatsPanel.ts` |
| 1338 | `.report-row` | — | display: flex; justify-content: space-between; gap: 10px; padding: 7px 0 | `src/ui/DaySummary.ts`, `src/ui/HistoryPanel.ts`, `src/ui/StatsPanel.ts` |
| 1352 | `.speed-btn` | `@media (max-width: 640px)` | min-width: 0; padding: 0 8px | — |
| 1354 | `.speed-group` | `@media (max-width: 640px)` | width: 100% | `src/ui/ActionBar.ts` |
| 1360 | `.report-hero` | — | display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 14px | `src/ui/DaySummary.ts` |
| 1379 | `.stat-chart` | — | display: flex; align-items: flex-end; gap: 6px; height: 170px; padding: 8px 4px 0 | `src/ui/StatsPanel.ts` |
| 1387 | `.stat-col` | — | min-width: 34px; display: flex; flex-direction: column; align-items: center; gap: 3px; height: 100% | `src/ui/StatsPanel.ts` |
| 1388 | `.stat-bars` | — | width: 100%; display: flex; align-items: flex-end; justify-content: center; gap: 3px | `src/ui/StatsPanel.ts` |
| 1389 | `.stat-bars i` | — | display: block; width: 40% | `src/ui/StatsPanel.ts` |
| 1394 | `.stat-legend` | — | display: flex; gap: 14px | `src/ui/StatsPanel.ts` |
| 1395 | `.stat-legend span::before` | — | display: inline-block; width: 10px; height: 10px | `src/ui/StatsPanel.ts` |
| 1400 | `.action-btn` | `@media (max-width: 640px)` | padding: 6px 4px; gap: 3px | `src/ui/ActionBar.ts` |
| 1402 | `.label-full:has(+ .label-short)` | `@media (max-width: 640px)` | display: none | `src/ui/ActionBar.ts` |
| 1403 | `.label-short` | `@media (max-width: 640px)` | display: inline !important | `src/ui/ActionBar.ts` |
| 1404 | `.action-icon` | `@media (max-width: 640px)` | width: 22px; height: 22px | `src/ui/ActionBar.ts` |
| 1417 | `.price-control` | — | display: flex; align-items: center; gap: 4px 6px | `src/ui/KitchenPanel.ts`, `src/ui/OnlineOrderPanel.ts` |
| 1424 | `.price-control .step-btn` | — | width: 28px; height: 28px | `src/ui/KitchenPanel.ts`, `src/ui/OnlineOrderPanel.ts` |
| 1435 | `.price-value` | — | min-width: 64px | `src/ui/KitchenPanel.ts` |
| 1436 | `.price-verdict` | — | padding: 1px 6px; width: 100% | `src/ui/KitchenPanel.ts`, `src/ui/OnlineOrderPanel.ts` |
| 1440 | `.tab-row` | — | display: flex; gap: 6px; padding: 4px 0 10px | `src/ui/DebugPanel.ts`, `src/ui/GuidePanel.ts`, `src/ui/StoryPanel.ts`, `src/ui/UpgradePanel.ts` |
| 1447 | `.tab-btn` | — | padding: 6px 12px | `src/ui/DebugPanel.ts` |
| 1463 | `.action-bar .action-btn` | `@media (max-width: 640px)` | min-width: 0 | `src/ui/ActionBar.ts` |
| 1467 | `.audio-settings` | — | display: grid; gap: 14px; min-width: min(360px, 80vw) | `src/ui/AudioSettingsPanel.ts` |
| 1468 | `.slider-row` | — | display: grid; grid-template-columns: 1fr; gap: 4px | `src/ui/AudioSettingsPanel.ts` |
| 1470 | `.slider-row` | — | grid-template-columns: 1fr 48px | `src/ui/AudioSettingsPanel.ts` |
| 1472 | `.volume-slider` | — | width: 100%; height: 28px | `src/ui/AudioSettingsPanel.ts` |
| 1474 | `.check-row` | — | display: flex; align-items: center; gap: 8px | `src/ui/AudioSettingsPanel.ts` |
| 1475 | `.check-row input` | — | width: 20px; height: 20px | `src/ui/AudioSettingsPanel.ts` |
| 1478 | `.hud-money` | — | position: relative | `src/ui/HUD.ts` |
| 1479 | `.money-delta` | — | position: absolute; left: 50%; top: 100%; transform: translate(-50%, 4px); padding: 2px 8px | `src/ui/HUD.ts` |
| 1496 | `0%` | `@keyframes money-delta` | transform: translate(-50%, -2px) | — |
| 1497 | `15%` | `@keyframes money-delta` | transform: translate(-50%, 4px) | — |
| 1499 | `100%` | `@keyframes money-delta` | transform: translate(-50%, 16px) | — |
| 1501 | `.day-card` | — | position: absolute; inset: 0; display: grid; z-index: 5 | `src/ui/DayCard.ts` |
| 1509 | `.day-card-inner` | — | padding: 18px 36px | `src/ui/DayCard.ts` |
| 1521 | `0%` | `@keyframes day-card` | transform: translateY(12px) scale(0.96) | — |
| 1522 | `15%` | `@keyframes day-card` | transform: none | — |
| 1523 | `80%` | `@keyframes day-card` | transform: none | — |
| 1524 | `100%` | `@keyframes day-card` | transform: translateY(-8px) | — |
| 1531 | `.tutorial-coach` | — | position: absolute; left: 50%; bottom: calc(var(--safe-bottom) + 112px); transform: translate(-50%, 10px); width: min(440px, calc(100vw - 24px)); padding: 12px 14px 10px | `src/ui/TutorialCoach.ts` |
| 1547 | `.tutorial-coach.is-visible` | — | transform: translate(-50%, 0) | `src/ui/TutorialCoach.ts` |
| 1548 | `.coach-head` | — | display: flex; gap: 8px; align-items: center | `src/ui/TutorialCoach.ts` |
| 1549 | `.coach-counter` | — | padding: 1px 7px | `src/ui/TutorialCoach.ts` |
| 1551 | `.coach-text` | — | margin: 6px 0 4px | `src/ui/TutorialCoach.ts` |
| 1553 | `.action-btn.is-hint` | — | position: relative | `src/ui/ActionBar.ts` |
| 1559 | `.tutorial-coach` | `@media (max-width: 640px)` | bottom: calc(var(--safe-bottom) + 96px); left: calc(var(--safe-left) + 8px); right: calc(var(--safe-right) + 8px); width: auto; transform: translateY(10px) | `src/ui/TutorialCoach.ts` |
| 1560 | `.tutorial-coach.is-visible` | `@media (max-width: 640px)` | transform: none | `src/ui/TutorialCoach.ts` |
| 1563 | `.settings-heading` | — | margin: 4px 0 -4px | `src/ui/AudioSettingsPanel.ts`, `src/ui/BankPanel.ts` |
| 1564 | `.quality-row` | — | display: grid; gap: 8px | `src/ui/AudioSettingsPanel.ts` |
| 1570 | `.stock-board` | — | position: absolute; left: calc(var(--safe-left) + 10px); top: calc(var(--safe-top) + 70px); width: 230px; max-height: calc(100% - 200px); display: flex; flex-direction: column; padding: 0; z-index: 15 | `src/ui/StockBoard.ts` |
| 1587 | `.stock-board[hidden]` | — | display: none | `src/ui/StockBoard.ts` |
| 1588 | `.board-toggle` | — | display: flex; align-items: center; gap: 8px; width: 100%; padding: 9px 12px | `src/ui/StockBoard.ts` |
| 1602 | `.board-caret::after` | — | display: inline-block | `src/ui/StockBoard.ts` |
| 1603 | `.stock-board.is-collapsed .board-caret::after` | — | transform: rotate(-90deg) | `src/ui/StockBoard.ts` |
| 1604 | `.board-body` | — | padding: 6px 10px 4px | `src/ui/StockBoard.ts` |
| 1605 | `.stock-board.is-collapsed .board-body, .stock-board.is-collapsed .board-storage` | — | display: none | `src/ui/StockBoard.ts` |
| 1607 | `.board-heading` | — | margin: 6px 0 2px | `src/ui/StockBoard.ts` |
| 1608 | `.board-row` | — | display: flex; align-items: center; gap: 6px; padding: 3px 0 | — |
| 1609 | `.board-icon` | — | width: 20px; height: 20px | `src/ui/StockBoard.ts` |
| 1610 | `.board-name` | — | min-width: 0 | `src/ui/StockBoard.ts` |
| 1616 | `.board-tag` | — | padding: 1px 5px | `src/ui/StockBoard.ts` |
| 1617 | `.board-empty` | — | margin: 6px 0 | `src/ui/StockBoard.ts` |
| 1618 | `.board-storage` | — | display: flex; justify-content: space-between; margin: 4px 8px 8px; padding: 6px 10px | `src/ui/StockBoard.ts` |
| 1633 | `.stock-board` | `@media (min-width: 1200px)` | z-index: 35 | `src/ui/StockBoard.ts` |
| 1637 | `.stock-board` | `@media (max-width: 640px)` | top: calc(var(--safe-top) + 100px); width: min(220px, 60vw); max-height: 45vh | `src/ui/StockBoard.ts` |
| 1642 | `.capacity` | — | display: grid; gap: 6px | `src/systems/EconomySystem.ts`, `src/ui/StoragePanel.ts` |
| 1643 | `.capacity-row` | — | display: flex; justify-content: space-between; gap: 10px | `src/ui/StoragePanel.ts` |
| 1644 | `.cap-bar` | — | height: 10px | `src/ui/AchievementsPanel.ts`, `src/ui/StoragePanel.ts` |
| 1645 | `.cap-fill` | — | display: block; height: 100% | `src/ui/AchievementsPanel.ts`, `src/ui/StoragePanel.ts` |
| 1648 | `.storage-actions` | — | display: flex; align-items: center; gap: 8px; justify-content: flex-end | `src/ui/StoragePanel.ts` |
| 1649 | `.shop-topline` | — | display: flex; align-items: center; justify-content: space-between; gap: 10px | `src/ui/ShopPanel.ts` |
| 1650 | `.shop-topline .panel-note` | — | margin: 0 | `src/ui/ShopPanel.ts` |
| 1655 | `.hud-center` | — | display: flex; flex-direction: column; align-items: center; gap: 5px | `src/ui/HUD.ts` |
| 1656 | `.hud-event` | — | max-width: 260px; padding: 3px 10px | `src/ui/HUD.ts` |
| 1673 | `.hud-event[hidden]` | — | display: none | `src/ui/HUD.ts` |
| 1676 | `.hud-center` | `@media (max-width: 640px)` | align-items: flex-end | `src/ui/HUD.ts` |
| 1677 | `.hud-center .hud-clock` | `@media (max-width: 640px)` | padding: 0 10px | `src/ui/HUD.ts` |
| 1678 | `.hud-center .hud-clock .px-icon` | `@media (max-width: 640px)` | display: none | `src/ui/HUD.ts` |
| 1679 | `.hud-event` | `@media (max-width: 640px)` | max-width: 150px | `src/ui/HUD.ts` |
| 1681 | `.bank-summary` | — | display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px | `src/ui/BankPanel.ts` |
| 1682 | `.bank-stat` | — | display: grid; gap: 2px; padding: 8px 10px | `src/ui/BankPanel.ts` |
| 1685 | `.bank-section` | — | display: grid; gap: 8px | `src/ui/BankPanel.ts` |
| 1686 | `.amount-row` | — | display: flex; align-items: center; gap: 6px | `src/ui/BankPanel.ts` |
| 1687 | `.amount-input` | — | width: 140px; padding: 7px 9px | `src/ui/BankPanel.ts` |
| 1688 | `.chip-btn` | — | padding: 5px 9px | `src/ui/BankPanel.ts` |
| 1689 | `.term-row` | — | display: flex; gap: 8px | `src/ui/BankPanel.ts` |
| 1690 | `.term-option` | — | display: flex; align-items: center; gap: 6px; padding: 6px 10px | `src/ui/BankPanel.ts` |
| 1694 | `.bank-summary` | `@media (max-width: 640px)` | grid-template-columns: 1fr 1fr | `src/ui/BankPanel.ts` |
| 1695 | `.achievement-grid` | — | display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 8px | `src/ui/AchievementsPanel.ts` |
| 1696 | `.achievement` | — | display: flex; gap: 10px; padding: 10px | — |
| 1699 | `.ach-info` | — | display: grid; gap: 3px; min-width: 0 | `src/ui/AchievementsPanel.ts` |
| 1700 | `.ach-bar` | — | height: 6px | `src/ui/AchievementsPanel.ts` |
| 1701 | `.location-grid` | — | display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px | `src/ui/LocationPanel.ts` |
| 1702 | `.location-card` | — | display: grid; gap: 6px; padding: 12px | — |
| 1704 | `.location-card h3` | — | margin: 0 | — |
| 1705 | `.location-card ul` | — | margin: 0 | — |
| 1707 | `.board-bulk` | — | margin: 6px 10px 0; padding: 6px 8px | `src/ui/StockBoard.ts` |
| 1710 | `.board-bulk[hidden]` | — | display: none | `src/ui/StockBoard.ts` |
| 1712 | `.hud-event` | `@media (max-width: 640px)` | position: absolute; right: 0; top: 100%; max-width: 60vw | `src/ui/HUD.ts` |
| 1716 | `.action-bar` | `@media (max-width: 640px)` | left: calc(var(--safe-left) + 6px); right: calc(var(--safe-right) + 6px); gap: 4px; padding: 5px | `src/ui/ActionBar.ts` |
| 1717 | `.action-bar .action-btn` | `@media (max-width: 640px)` | padding: 6px 2px | `src/ui/ActionBar.ts` |
| 1718 | `.action-bar .action-btn span` | `@media (max-width: 640px)` | max-width: 100% | `src/ui/ActionBar.ts` |
| 1719 | `.cam-controls` | `@media (max-width: 640px)` | bottom: calc(var(--safe-bottom) + 86px) | `src/ui/CameraControls.ts` |
| 1720 | `.cam-btn` | `@media (max-width: 640px)` | width: 44px; height: 44px | `src/ui/CameraControls.ts` |
| 1721 | `.tutorial-coach` | `@media (max-width: 640px)` | bottom: calc(var(--safe-bottom) + 84px); right: calc(var(--safe-right) + 62px) | `src/ui/TutorialCoach.ts` |
| 1727 | `.action-bar` | `@media (max-width: 380px)` | gap: 3px; padding: 4px | `src/ui/ActionBar.ts` |
| 1728 | `.action-bar .action-btn` | `@media (max-width: 380px)` | padding: 6px 1px | `src/ui/ActionBar.ts` |
| 1731 | `.hud-chips` | — | display: flex; gap: 6px; justify-content: center | `src/ui/HUD.ts` |
| 1736 | `.location-today` | — | display: flex; flex-direction: column; gap: 2px; padding: 6px 8px | `src/ui/LocationPanel.ts` |
| 1738 | `.hud-event` | `@media (max-width: 640px)` | position: static | `src/ui/HUD.ts` |
| 1739 | `.hud-chips` | `@media (max-width: 640px)` | position: absolute; right: 0; top: 100%; flex-direction: column; align-items: flex-end; gap: 4px | `src/ui/HUD.ts` |
| 1740 | `.hud-chips .hud-event` | `@media (max-width: 640px)` | max-width: 55vw | `src/ui/HUD.ts` |
| 1744 | `.recipe-group-title` | — | margin: 6px 0 0 | `src/ui/BranchPanel.ts`, `src/ui/OnlineOrderPanel.ts` |
| 1757 | `.guide-tabs` | — | position: sticky; top: 0; z-index: 2; margin: 0 -6px 4px; padding: 4px 6px 10px | `src/ui/GuidePanel.ts`, `src/ui/StoryPanel.ts` |
| 1766 | `.guide-content` | — | display: flex; flex-direction: column; gap: 8px | `src/ui/GuidePanel.ts`, `src/ui/StoryPanel.ts` |
| 1767 | `.guide-content > .section-title` | — | margin: 10px 0 0 | `src/ui/GuidePanel.ts`, `src/ui/StoryPanel.ts` |
| 1768 | `.guide-text` | — | margin: 0 | `src/ui/AccountPanel.ts`, `src/ui/BranchPanel.ts`, `src/ui/GuidePanel.ts`, `src/ui/OnlineOrderPanel.ts` |
| 1769 | `.guide-content > .panel-note` | — | margin: 0 | `src/ui/GuidePanel.ts`, `src/ui/StoryPanel.ts` |
| 1770 | `.guide-content > .about-list` | — | margin: 0 | `src/ui/GuidePanel.ts`, `src/ui/StoryPanel.ts` |
| 1771 | `.guide-card` | — | display: flex; align-items: flex-start; gap: 10px; padding: 10px 12px | `src/ui/BranchPanel.ts`, `src/ui/OnlineOrderPanel.ts`, `src/ui/StoryPanel.ts` |
| 1781 | `.guide-icon` | — | width: 28px | `src/ui/GuidePanel.ts`, `src/ui/OnlineOrderPanel.ts`, `src/ui/StoryPanel.ts` |
| 1783 | `.guide-card-body` | — | min-width: 0; display: flex; flex-direction: column; gap: 3px | `src/ui/BranchPanel.ts`, `src/ui/GuidePanel.ts`, `src/ui/OnlineOrderPanel.ts`, `src/ui/StoryPanel.ts` |
| 1784 | `.guide-card-head` | — | display: flex; align-items: center; gap: 6px 8px | `src/ui/BranchPanel.ts`, `src/ui/GuidePanel.ts`, `src/ui/OnlineOrderPanel.ts`, `src/ui/StoryPanel.ts` |
| 1787 | `.guide-badge` | — | padding: 1px 8px | `src/ui/BranchPanel.ts`, `src/ui/ChangelogPanel.ts`, `src/ui/GuidePanel.ts`, `src/ui/OnlineOrderPanel.ts` |
| 1799 | `.guide-table` | — | width: 100% | `src/ui/GuidePanel.ts` |
| 1800 | `.guide-table th, .guide-table td` | — | padding: 6px 8px | `src/ui/GuidePanel.ts` |
| 1803 | `.btn-guide` | — | display: inline-flex; align-items: center; justify-content: center; gap: 6px | `src/ui/MainMenuUI.ts` |
| 1808 | `.guide-where` | `@media (max-width: 640px)` | display: none | `src/ui/GuidePanel.ts`, `src/ui/StoryPanel.ts` |
| 1815 | `.changelog-btn` | — | position: absolute; top: calc(var(--safe-top) + 14px); right: calc(var(--safe-right, 0px) + 14px); width: 48px; height: 48px; display: grid | `src/ui/MainMenuUI.ts` |
| 1834 | `.changelog-dot` | — | position: absolute; top: 7px; right: 7px; width: 10px; height: 10px; display: none | `src/ui/MainMenuUI.ts` |
| 1845 | `.changelog-btn.has-new .changelog-dot` | — | display: block | `src/ui/MainMenuUI.ts` |
| 1846 | `.changelog-list` | — | display: flex; flex-direction: column; gap: 10px | `src/ui/ChangelogPanel.ts` |
| 1847 | `.changelog-entry` | — | padding: 10px 12px | — |
| 1849 | `.changelog-head` | — | display: flex; align-items: center; gap: 6px 10px | `src/ui/ChangelogPanel.ts` |
| 1851 | `.changelog-version` | — | padding: 3px 7px | `src/ui/ChangelogPanel.ts` |
| 1852 | `.changelog-entry .about-list` | — | margin: 0 | — |
| 1853 | `.sheet-changelog` | — | max-width: 640px | `src/ui/ChangelogPanel.ts` |
| 1856 | `.dialogue-panel` | — | position: absolute; left: 50%; bottom: calc(var(--safe-bottom) + 100px); transform: translate(-50%, 16px); width: min(720px, calc(100vw - 24px)); display: flex; gap: 14px; padding: 12px 14px; z-index: 30 | — |
| 1875 | `.dialogue-panel.is-visible` | — | transform: translate(-50%, 0) | — |
| 1877 | `.dialogue-panel` | — | max-height: min(260px, 45vh) | — |
| 1879 | `.dialogue-portrait` | — | width: 78px; height: 96px; display: grid | `src/ui/DialoguePanel.ts` |
| 1889 | `.dialogue-portrait img` | — | width: 52px; height: 84px | `src/ui/DialoguePanel.ts` |
| 1890 | `.dialogue-body` | — | min-width: 0; display: flex; flex-direction: column; gap: 6px | `src/ui/DialoguePanel.ts` |
| 1891 | `.dialogue-head` | — | display: flex; align-items: center; gap: 4px 12px | `src/ui/DialoguePanel.ts` |
| 1894 | `.dialogue-text` | — | margin: 0 | `src/ui/DialoguePanel.ts` |
| 1896 | `from` | `@keyframes dialogue-in` | transform: translateY(3px) | — |
| 1896 | `to` | `@keyframes dialogue-in` | transform: none | — |
| 1897 | `.dialogue-foot` | — | display: flex; align-items: center; justify-content: flex-end; gap: 10px | `src/ui/DialoguePanel.ts` |
| 1899 | `.dialogue-next` | — | padding: 6px 16px | `src/ui/DialoguePanel.ts` |
| 1900 | `.dialogue-next[hidden]` | — | display: none | `src/ui/DialoguePanel.ts` |
| 1902 | `.dialogue-said` | — | margin: 0 | `src/ui/DialoguePanel.ts` |
| 1903 | `.dialogue-said[hidden]` | — | display: none | `src/ui/DialoguePanel.ts` |
| 1904 | `.dialogue-choices` | — | display: flex; gap: 8px | `src/ui/DialoguePanel.ts` |
| 1905 | `.dialogue-choices[hidden]` | — | display: none | `src/ui/DialoguePanel.ts` |
| 1906 | `.dialogue-choice` | — | padding: 6px 12px; display: inline-flex; align-items: center; gap: 8px | `src/ui/DialoguePanel.ts` |
| 1918 | `.dialogue-choice-key` | — | width: 18px; height: 18px; display: grid | `src/ui/DialoguePanel.ts` |
| 1933 | `.dialogue-choices` | `@media (hover: none), (max-width: 640px)` | flex-direction: column; gap: 6px | `src/ui/DialoguePanel.ts` |
| 1934 | `.dialogue-choice` | `@media (hover: none), (max-width: 640px)` | width: 100% | `src/ui/DialoguePanel.ts` |
| 1935 | `.dialogue-choice-key` | `@media (hover: none), (max-width: 640px)` | display: none | `src/ui/DialoguePanel.ts` |
| 1938 | `.dialogue-panel` | `@media (max-width: 640px), (max-height: 480px)` | bottom: calc(var(--safe-bottom) + 84px); padding: 10px; gap: 10px; max-height: 34vh | — |
| 1939 | `.dialogue-portrait` | `@media (max-width: 640px), (max-height: 480px)` | width: 56px; height: 72px | `src/ui/DialoguePanel.ts` |
| 1940 | `.dialogue-portrait img` | `@media (max-width: 640px), (max-height: 480px)` | width: 39px; height: 63px | `src/ui/DialoguePanel.ts` |
| 1944 | `.dialogue-panel` | `@media (max-height: 420px)` | bottom: calc(var(--safe-bottom) + 70px) | — |
| 1951 | `.hud-story` | — | position: relative; width: auto; padding: 0 12px; display: flex; align-items: center; gap: 6px | `src/ui/HUD.ts` |
| 1963 | `.hud-badge` | — | position: absolute; top: -6px; right: -6px; min-width: 20px; height: 20px; padding: 0 5px; display: grid | `src/ui/HUD.ts` |
| 1978 | `.hud-badge[hidden]` | — | display: none | `src/ui/HUD.ts` |
| 1980 | `0%, 80%, 100%` | `@keyframes story-wiggle` | transform: none | — |
| 1980 | `85%` | `@keyframes story-wiggle` | transform: rotate(-12deg) | — |
| 1980 | `90%` | `@keyframes story-wiggle` | transform: rotate(10deg) | — |
| 1980 | `95%` | `@keyframes story-wiggle` | transform: rotate(-6deg) | — |
| 1982 | `.hud-story` | `@media (max-width: 1100px)` | width: var(--pill-h); padding: 0; justify-content: center | `src/ui/HUD.ts` |
| 1983 | `.hud-story-label` | `@media (max-width: 1100px)` | display: none | — |
| 1990 | `.tab-count` | — | min-width: 18px; padding: 1px 6px | `src/ui/StoryPanel.ts` |
| 2000 | `.story-avatar` | — | width: 32px; height: 52px | `src/ui/StoryPanel.ts` |
| 2018 | `.story-reminder` | — | display: flex; align-items: center; gap: 8px 10px; margin: 0 0 12px; padding: 10px 12px | — |
| 2030 | `.story-reminder p` | — | min-width: 180px; margin: 0 | — |
| 2034 | `.tutorial-coach.is-story` | `@media (max-height: 520px)` | left: auto; right: calc(var(--safe-right) + 10px); top: calc(var(--safe-top) + 64px); bottom: auto; width: min(300px, 45vw); padding: 8px 10px 6px; transform: none | `src/ui/TutorialCoach.ts` |
| 2047 | `.action-btn` | — | position: relative | `src/ui/ActionBar.ts` |
| 2048 | `.action-dot` | — | position: absolute; top: 5px; right: 7px; width: 10px; height: 10px; display: none | `src/ui/ActionBar.ts`, `src/ui/BusinessSheet.ts` |
| 2059 | `.action-btn.has-dot > .action-dot, .business-item.has-dot > .action-dot` | — | display: block | `src/ui/ActionBar.ts` |
| 2061 | `.action-badge` | — | position: absolute; top: -7px; right: -7px; min-width: 22px; height: 22px; padding: 0 6px; display: grid | `src/ui/ActionBar.ts` |
| 2076 | `.action-badge[hidden]` | — | display: none | `src/ui/ActionBar.ts` |
| 2080 | `.action-usaha[aria-expanded='true']` | — | transform: translateY(2px) | `src/ui/ActionBar.ts` |
| 2082 | `.hud-seats[hidden]` | — | display: none | `src/ui/HUD.ts` |
| 2084 | `.hud-story` | — | width: var(--pill-h); padding: 0; justify-content: center | `src/ui/HUD.ts` |
| 2087 | `.action-bar` | `@media (max-width: 640px)` | gap: 8px; padding: 6px; width: calc(100vw - 16px - var(--safe-left) - var(--safe-right)); max-width: 460px; justify-content: stretch | `src/ui/ActionBar.ts` |
| 2088 | `.action-bar .action-btn` | `@media (max-width: 640px)` | min-width: 0; padding: 6px 2px | `src/ui/ActionBar.ts` |
| 2090 | `.action-bar .speed-group` | `@media (max-width: 640px)` | width: 100% | `src/ui/ActionBar.ts` |
| 2091 | `.action-bar .speed-btn` | `@media (max-width: 640px)` | min-width: 44px | `src/ui/ActionBar.ts` |
| 2094 | `.action-bar` | `@media (max-width: 380px)` | gap: 8px; padding: 5px | `src/ui/ActionBar.ts` |
| 2095 | `.action-bar .action-btn` | `@media (max-width: 380px)` | padding: 6px 1px | `src/ui/ActionBar.ts` |
| 2099 | `.business-sheet` | — | position: fixed; inset: 0; z-index: 40 | `src/ui/BusinessSheet.ts` |
| 2100 | `.business-sheet[hidden]` | — | display: none | `src/ui/BusinessSheet.ts` |
| 2101 | `.business-scrim` | — | position: absolute; inset: 0 | `src/ui/BusinessSheet.ts` |
| 2103 | `.business-panel` | — | position: absolute; left: 0; right: 0; bottom: 0; padding: 8px 14px calc(var(--safe-bottom) + 16px); transform: translateY(100%) | `src/ui/BusinessSheet.ts` |
| 2116 | `.business-sheet.is-open .business-panel` | — | transform: none | `src/ui/BusinessSheet.ts` |
| 2117 | `.business-handle` | — | width: 44px; height: 5px; margin: 2px auto 8px | `src/ui/BusinessSheet.ts` |
| 2118 | `.business-title` | — | margin: 0 0 10px | `src/ui/BusinessSheet.ts` |
| 2119 | `.business-grid` | — | display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px | `src/ui/BusinessSheet.ts` |
| 2120 | `.business-item` | — | position: relative; display: flex; align-items: center; gap: 10px; padding: 8px 10px | — |
| 2137 | `.business-icon` | — | width: 26px; height: 26px | `src/ui/BusinessSheet.ts` |
| 2138 | `.business-text` | — | display: flex; flex-direction: column; gap: 2px; min-width: 0 | `src/ui/BusinessSheet.ts` |
| 2142 | `.business-grid` | `@media (max-height: 480px) and (orientation: landscape)` | grid-template-columns: repeat(3, minmax(0, 1fr)) | `src/ui/BusinessSheet.ts` |
| 2148 | `.business-panel` | `@media (min-width: 900px) and (min-height: 520px)` | left: var(--anchor-x, 50%); right: auto; bottom: var(--anchor-bottom, 100px); width: 380px; padding: 10px 12px 12px; transform: translate(-50%, 8px) | `src/ui/BusinessSheet.ts` |
| 2160 | `.business-sheet.is-open .business-panel` | `@media (min-width: 900px) and (min-height: 520px)` | transform: translate(-50%, 0) | `src/ui/BusinessSheet.ts` |
| 2161 | `.business-handle` | `@media (min-width: 900px) and (min-height: 520px)` | display: none | `src/ui/BusinessSheet.ts` |
| 2168 | `.online-body` | — | display: flex; flex-direction: column; gap: 10px | `src/ui/OnlineOrderPanel.ts` |
| 2169 | `.online-stats` | — | display: flex; gap: 6px | `src/ui/OnlineOrderPanel.ts` |
| 2170 | `.online-stat` | — | padding: 4px 10px | `src/ui/OnlineOrderPanel.ts` |
| 2171 | `.online-head .panel-note` | — | margin: 6px 0 0 | `src/ui/OnlineOrderPanel.ts` |
| 2173 | `.online-card` | — | display: flex; flex-direction: column; gap: 4px; padding: 10px 12px | `src/ui/OnlineOrderPanel.ts` |
| 2176 | `.online-card-head` | — | display: flex; align-items: center; justify-content: space-between; gap: 6px | `src/ui/OnlineOrderPanel.ts` |
| 2178 | `.online-note` | — | display: flex; gap: 8px; align-items: flex-start | `src/ui/OnlineOrderPanel.ts` |
| 2179 | `.online-note input` | — | width: 20px; height: 20px; margin: 0 | `src/ui/OnlineOrderPanel.ts` |
| 2180 | `.online-actions` | — | display: flex; gap: 8px; justify-content: flex-end | `src/ui/OnlineOrderPanel.ts` |
| 2181 | `.online-actions .btn` | — | min-width: 96px | `src/ui/OnlineOrderPanel.ts` |
| 2183 | `.online-dispatch` | — | display: flex; align-items: center; gap: 8px 12px; padding: 8px 10px | `src/ui/OnlineOrderPanel.ts` |
| 2184 | `.online-dispatch span` | — | min-width: 180px | `src/ui/OnlineOrderPanel.ts` |
| 2185 | `.online-history` | — | margin: 0; display: flex; flex-direction: column; gap: 3px | `src/ui/OnlineOrderPanel.ts` |
| 2190 | `.menu-head` | — | position: sticky; top: -1px; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 0 | `src/ui/BranchPanel.ts`, `src/ui/KitchenPanel.ts`, `src/ui/OnlineOrderPanel.ts` |
| 2191 | `.menu-head .section-title` | — | margin: 0 | `src/ui/BranchPanel.ts`, `src/ui/KitchenPanel.ts`, `src/ui/OnlineOrderPanel.ts` |
| 2192 | `.menu-filter` | — | display: flex; gap: 4px; padding: 3px | `src/ui/BranchPanel.ts`, `src/ui/KitchenPanel.ts`, `src/ui/OnlineOrderPanel.ts` |
| 2193 | `.filter-btn` | — | min-width: 72px; padding: 0 12px | — |
| 2197 | `.filter-btn` | `@media (max-width: 380px)` | min-width: 0; padding: 0 9px | — |
| 2200 | `.delivery-head` | — | display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 10px | `src/ui/OnlineOrderPanel.ts` |
| 2201 | `.delivery-head` | `@media (max-width: 640px)` | grid-template-columns: 1fr | `src/ui/OnlineOrderPanel.ts` |
| 2202 | `.delivery-rating, .delivery-toggle` | — | display: flex; align-items: center; gap: 12px; padding: 10px 12px | `src/ui/OnlineOrderPanel.ts` |
| 2204 | `.delivery-rating-body` | — | display: flex; flex-direction: column; gap: 3px; min-width: 0 | `src/ui/OnlineOrderPanel.ts` |
| 2205 | `.rating-stars` | — | display: flex; gap: 2px | `src/ui/OnlineOrderPanel.ts` |
| 2206 | `.rating-star` | — | position: relative | `src/ui/OnlineOrderPanel.ts` |
| 2207 | `.rating-star-fill` | — | position: absolute; inset: 0 auto 0 0 | `src/ui/OnlineOrderPanel.ts` |
| 2210 | `.delivery-toggle` | — | justify-content: space-between | `src/ui/OnlineOrderPanel.ts` |
| 2211 | `.delivery-toggle-text` | — | display: flex; flex-direction: column; gap: 3px | `src/ui/OnlineOrderPanel.ts` |
| 2213 | `.online-switch` | — | position: relative; width: 60px; height: 34px | — |
| 2214 | `.online-switch::before` | — | position: absolute; inset: -6px -2px | — |
| 2216 | `.online-switch-knob` | — | position: absolute; top: 3px; left: 3px; width: 24px; height: 24px | `src/ui/OnlineOrderPanel.ts` |
| 2217 | `.online-switch.is-on .online-switch-knob` | — | transform: translateX(26px) | — |
| 2222 | `.branch-body` | — | display: flex; flex-direction: column; gap: 10px | `src/ui/BranchPanel.ts` |
| 2223 | `.branch-slots` | — | display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px | `src/ui/BranchPanel.ts` |
| 2224 | `.branch-card` | — | position: relative; display: flex; flex-direction: column; gap: 6px; padding: 12px | `src/ui/BranchPanel.ts` |
| 2227 | `.branch-card.has-dot::after` | — | position: absolute; top: -5px; right: -5px; width: 12px; height: 12px | `src/ui/BranchPanel.ts` |
| 2229 | `.branch-card-head, .branch-detail-title` | — | display: flex; align-items: center; justify-content: space-between; gap: 6px | `src/ui/BranchPanel.ts` |
| 2231 | `.branch-small` | — | margin: 0 | `src/ui/BranchPanel.ts` |
| 2232 | `.branch-reqs` | — | margin: 0; padding: 0; display: flex; flex-direction: column; gap: 3px | `src/ui/BranchPanel.ts` |
| 2235 | `.branch-status` | — | padding: 3px 9px | `src/ui/BranchPanel.ts` |
| 2241 | `.branch-detail-head` | — | display: flex; flex-direction: column; gap: 8px; padding: 10px 12px | `src/ui/BranchPanel.ts` |
| 2243 | `.branch-actions` | — | display: flex; gap: 8px | `src/ui/BranchPanel.ts` |
| 2245 | `.branch-section` | — | display: flex; flex-direction: column; gap: 8px | `src/ui/BranchPanel.ts` |
| 2246 | `.branch-plans` | — | display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 8px | `src/ui/BranchPanel.ts` |
| 2247 | `.branch-plan` | — | display: flex; flex-direction: column; gap: 4px; padding: 10px | `src/ui/BranchPanel.ts` |
| 2250 | `.branch-staff` | — | display: flex; flex-direction: column; gap: 4px; padding: 10px | `src/ui/BranchPanel.ts` |
| 2251 | `.branch-ship-ctrl` | — | display: flex; align-items: center; gap: 8px | `src/ui/BranchPanel.ts` |
| 2252 | `.branch-ship-ctrl .step-btn` | — | min-width: 44px | `src/ui/BranchPanel.ts` |
| 2253 | `.branch-ship-foot` | — | position: sticky; bottom: 0; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 0 | `src/ui/BranchPanel.ts` |
| 2255 | `.branch-upgrade` | — | display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 8px 10px | — |
| 2258 | `.branch-upgrade-info` | — | display: flex; flex-direction: column; gap: 2px; min-width: 0 | `src/ui/BranchPanel.ts` |
| 2260 | `.branch-locations` | — | display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 8px | `src/ui/BranchPanel.ts` |
| 2263 | `.branch-table` | — | display: flex; flex-direction: column | `src/ui/BranchPanel.ts`, `src/ui/HistoryPanel.ts` |
| 2264 | `.branch-tr` | — | display: grid; grid-template-columns: minmax(0, 2fr) repeat(4, minmax(0, 1fr)); gap: 6px; padding: 7px 10px | `src/ui/BranchPanel.ts`, `src/ui/HistoryPanel.ts` |
| 2269 | `.branch-slots, .branch-locations, .branch-plans` | `@media (max-width: 640px)` | grid-template-columns: 1fr | `src/ui/BranchPanel.ts` |
| 2270 | `.branch-upgrade` | `@media (max-width: 640px)` | grid-template-columns: auto minmax(0, 1fr) | — |
| 2275 | `.branch-th` | `@media (max-width: 480px)` | display: none | `src/ui/BranchPanel.ts`, `src/ui/HistoryPanel.ts` |
| 2276 | `.branch-tr` | `@media (max-width: 480px)` | grid-template-columns: repeat(2, minmax(0, 1fr)) | `src/ui/BranchPanel.ts`, `src/ui/HistoryPanel.ts` |
| 2281 | `.branch-location .guide-line` | — | margin: 0 | — |
| 2287 | `.branch-section .recipe-card .branch-ship-ctrl` | `@media (max-width: 480px)` | width: 100%; justify-content: flex-end | `src/ui/BranchPanel.ts` |
| 2289 | `.branch-section .recipe-grid` | — | grid-template-columns: repeat(auto-fill, minmax(min(100%, 420px), 1fr)) | `src/ui/BranchPanel.ts` |
| 2292 | `.stats-body` | — | display: flex; flex-direction: column; gap: 10px | `src/ui/StatsPanel.ts` |
| 2293 | `.stats-tabs` | — | position: sticky; top: -1px; z-index: 2; display: flex; gap: 4px; padding: 3px | `src/ui/StatsPanel.ts` |
| 2297 | `.history` | — | display: flex; flex-direction: column; gap: 10px | `src/i18n/en/changelog.ts`, `src/i18n/en/strings.ts`, `src/ui/HistoryPanel.ts`, `src/ui/StatsPanel.ts` |
| 2298 | `.history-seg` | — | display: flex; gap: 3px; padding: 3px | `src/ui/HistoryPanel.ts` |
| 2301 | `.history-tiles` | — | display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px | `src/ui/HistoryPanel.ts` |
| 2302 | `.history-tile` | — | display: flex; flex-direction: column; gap: 2px; padding: 9px 10px; min-width: 0 | `src/ui/HistoryPanel.ts` |
| 2310 | `.history-chart` | — | display: flex; align-items: flex-end; gap: 4px; height: 96px; padding: 8px 6px 0 | — |
| 2311 | `.history-chart.is-dense` | — | gap: 1px | — |
| 2312 | `.history-bar` | — | position: relative; min-width: 0; height: 100%; padding: 0 | — |
| 2313 | `.history-bar::after` | — | position: absolute; left: 0; right: 0; bottom: 0; height: var(--h) | — |
| 2316 | `.history-axis` | — | display: flex; justify-content: space-between | `src/ui/HistoryPanel.ts` |
| 2318 | `.history-list` | — | display: flex; flex-direction: column; gap: 6px | `src/ui/HistoryPanel.ts` |
| 2319 | `.history-row` | — | display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 10px 8px 12px | — |
| 2321 | `.history-row-main` | — | min-width: 0; display: flex; flex-direction: column; gap: 2px | `src/ui/HistoryPanel.ts` |
| 2324 | `.history-row-money` | — | display: flex; flex-direction: column; align-items: flex-end; gap: 2px | `src/ui/HistoryPanel.ts` |
| 2327 | `.history-note` | — | margin: 4px 0 0 | `src/ui/HistoryPanel.ts` |
| 2328 | `.history-day` | — | display: flex; flex-direction: column; gap: 8px | `src/ui/HistoryPanel.ts` |
| 2329 | `.history-day-head` | — | display: flex; flex-direction: column; gap: 2px; padding: 10px 12px | `src/ui/HistoryPanel.ts` |
| 2332 | `.history-acc > summary` | — | display: flex; align-items: center; padding: 0 12px | `src/ui/HistoryPanel.ts` |
| 2333 | `.history-acc > summary::-webkit-details-marker` | — | display: none | `src/ui/HistoryPanel.ts` |
| 2335 | `.history-acc[open] > summary::after` | — | transform: rotate(180deg) | `src/ui/HistoryPanel.ts` |
| 2336 | `.history-acc > .report-grid` | — | padding: 0 12px 10px | `src/ui/HistoryPanel.ts` |
| 2339 | `.history-row-sub` | `@media (max-width: 380px)` | max-width: 150px | `src/ui/HistoryPanel.ts` |
| 2345 | `.history-acc > .report-grid` | — | grid-template-columns: 1fr | `src/ui/HistoryPanel.ts` |
| 2348 | `.sheet-stats:has(.history.is-wide)` | — | width: min(1040px, 100%) | `src/ui/StatsPanel.ts` |
| 2349 | `.history.is-wide` | — | display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(300px, 1fr); gap: 16px; align-items: start | `src/i18n/en/changelog.ts`, `src/i18n/en/strings.ts`, `src/ui/HistoryPanel.ts`, `src/ui/StatsPanel.ts` |
| 2350 | `.history-main` | — | display: flex; flex-direction: column; gap: 10px; min-width: 0 | `src/ui/HistoryPanel.ts` |
| 2351 | `.history-side` | — | position: sticky; top: 52px; max-height: calc(100vh - 220px); padding: 12px | `src/ui/HistoryPanel.ts` |
| 2352 | `.history-side-title` | — | margin: 0 0 4px | `src/ui/HistoryPanel.ts` |
| 2353 | `.history.is-wide .history-chart` | — | height: 120px | `src/i18n/en/changelog.ts`, `src/i18n/en/strings.ts`, `src/ui/HistoryPanel.ts`, `src/ui/StatsPanel.ts` |
| 2355 | `.history.is-wide .history-row-chev` | — | display: none | `src/i18n/en/changelog.ts`, `src/i18n/en/strings.ts`, `src/ui/HistoryPanel.ts`, `src/ui/StatsPanel.ts` |
| 2363 | `.history-facts` | — | display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px | `src/ui/HistoryPanel.ts` |
| 2364 | `.history-fact` | — | display: flex; flex-direction: column; gap: 1px; min-width: 0 | `src/ui/HistoryPanel.ts` |
| 2367 | `.history-acc > summary` | — | gap: 10px | `src/ui/HistoryPanel.ts` |
| 2369 | `.history-acc-meta` | — | min-width: 0 | `src/ui/HistoryPanel.ts` |
| 2371 | `.history-acc-body` | — | display: flex; flex-direction: column; gap: 8px; padding: 0 12px 12px | `src/ui/HistoryPanel.ts` |
| 2372 | `.history-acc-body > .report-row` | — | margin: 0 | `src/ui/HistoryPanel.ts` |
| 2374 | `.history-chipset` | — | display: flex; flex-direction: column; gap: 5px | `src/ui/HistoryPanel.ts` |
| 2376 | `.history-chips` | — | display: flex; gap: 5px | `src/ui/HistoryPanel.ts` |
| 2377 | `.history-chip` | — | display: inline-flex; align-items: baseline; gap: 6px; padding: 4px 9px | `src/ui/HistoryPanel.ts` |
| 2381 | `.history-small` | — | margin: 0 | `src/ui/HistoryPanel.ts` |
| 2382 | `.history-branch` | — | display: flex; flex-direction: column; gap: 3px; padding: 8px 10px | `src/ui/HistoryPanel.ts` |
| 2383 | `.history-branch-head` | — | display: flex; justify-content: space-between; gap: 8px | `src/ui/HistoryPanel.ts` |
| 2384 | `.history-branch` | — | gap: 6px | `src/ui/HistoryPanel.ts` |
| 2385 | `.history-branch-money` | — | display: flex; gap: 2px 12px | `src/ui/HistoryPanel.ts` |
| 2387 | `.history-branch-table .branch-tr` | — | padding: 6px 8px | `src/ui/HistoryPanel.ts` |
| 2389 | `.history-side .history-branch-table .branch-th` | — | display: none | `src/ui/HistoryPanel.ts` |
| 2390 | `.history-side .history-branch-table .branch-tr` | — | grid-template-columns: repeat(4, minmax(0, 1fr)) | `src/ui/HistoryPanel.ts` |
| 2393 | `.history-side .history-branch-table .branch-tr span[data-label]::before` | — | display: block | `src/ui/HistoryPanel.ts` |
| 2396 | `.shop-filters` | — | position: sticky; top: -1px; z-index: 2; display: flex; flex-direction: column; gap: 6px; padding: 6px 0 | `src/ui/ShopPanel.ts` |
| 2397 | `.shop-tabs` | — | display: flex; gap: 4px; padding: 3px | `src/ui/LeaderboardPanel.ts`, `src/ui/ShopPanel.ts` |
| 2398 | `.shop-tabs::-webkit-scrollbar` | — | display: none | `src/ui/LeaderboardPanel.ts`, `src/ui/ShopPanel.ts` |
| 2399 | `.shop-tab` | — | padding: 0 14px | — |
| 2402 | `.shop-chips` | — | display: flex; gap: 6px | `src/ui/ShopPanel.ts` |
| 2403 | `.shop-chips::-webkit-scrollbar` | — | display: none | `src/ui/ShopPanel.ts` |
| 2404 | `.shop-chip` | — | padding: 0 12px | — |
| 2407 | `.shop-empty` | — | margin: 4px 0 | `src/ui/ShopPanel.ts` |
| 2408 | `.item-row[hidden]` | — | display: none | `src/ui/BankPanel.ts`, `src/ui/ShopPanel.ts`, `src/ui/StoragePanel.ts`, `src/ui/UpgradePanel.ts` |
| 2411 | `.source-picker` | — | display: flex; flex-direction: column; gap: 8px; padding: 10px | `src/ui/OnlineOrderPanel.ts` |
| 2412 | `.source-head` | — | display: flex; align-items: center; justify-content: space-between; gap: 8px | `src/ui/OnlineOrderPanel.ts` |
| 2415 | `.source-list` | — | display: flex; flex-direction: column; gap: 6px | `src/ui/OnlineOrderPanel.ts` |
| 2416 | `.source-opt` | — | display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 6px 12px | — |
| 2423 | `.source-note` | — | margin: 0 | `src/ui/OnlineOrderPanel.ts` |
| 2425 | `.source-table` | — | display: none | `src/ui/OnlineOrderPanel.ts` |
| 2427 | `.source-cols` | `@media (min-width: 900px) and (min-height: 520px)` | display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); gap: 12px; align-items: start | `src/ui/OnlineOrderPanel.ts` |
| 2428 | `.source-table` | `@media (min-width: 900px) and (min-height: 520px)` | display: flex; flex-direction: column | `src/ui/OnlineOrderPanel.ts` |
| 2429 | `.source-tr` | `@media (min-width: 900px) and (min-height: 520px)` | display: grid; grid-template-columns: minmax(0, 1.4fr) repeat(var(--cols, 2), minmax(0, 1fr)); gap: 6px; padding: 6px 10px | `src/ui/OnlineOrderPanel.ts` |
| 2434 | `.sheet-online:has(.source-picker)` | `@media (min-width: 900px) and (min-height: 520px)` | width: min(860px, 100%) | `src/ui/OnlineOrderPanel.ts` |
| 2437 | `.account-btn` | — | right: calc(var(--safe-right, 0px) + 72px) | `src/ui/MainMenuUI.ts` |
| 2438 | `.account-dot` | — | position: absolute; top: 6px; right: 6px; width: 10px; height: 10px; display: none | `src/ui/MainMenuUI.ts` |
| 2439 | `.account-btn.is-signed-in .account-dot` | — | display: block | `src/ui/MainMenuUI.ts` |
| 2440 | `.account` | — | display: flex; flex-direction: column; gap: 12px; max-width: 420px; margin: 0 auto; width: 100% | `src/i18n/en/changelog.ts`, `src/i18n/en/strings.ts`, `src/ui/AccountPanel.ts` |
| 2441 | `.account-google` | — | display: flex; align-items: center; justify-content: center; gap: 10px | `src/ui/AccountPanel.ts` |
| 2443 | `.account-g` | — | display: grid; width: 22px; height: 22px | `src/ui/AccountPanel.ts` |
| 2444 | `.account-or` | — | display: flex; align-items: center; gap: 10px | `src/ui/AccountPanel.ts` |
| 2445 | `.account-or::before, .account-or::after` | — | height: 1px | `src/ui/AccountPanel.ts` |
| 2446 | `.account-switch` | — | display: flex; gap: 4px; padding: 3px | `src/ui/AccountPanel.ts` |
| 2447 | `.account-form` | — | display: flex; flex-direction: column; gap: 8px | `src/ui/AccountPanel.ts` |
| 2448 | `.account-input` | — | padding: 0 12px | `src/ui/AccountPanel.ts` |
| 2452 | `.account-msg` | — | margin: 0 | — |
| 2454 | `.account-card` | — | display: flex; align-items: center; gap: 12px; padding: 12px | `src/ui/AccountPanel.ts` |
| 2455 | `.account-avatar` | — | display: grid; width: 44px; height: 44px | `src/ui/AccountPanel.ts` |
| 2456 | `.account-who` | — | display: flex; flex-direction: column; gap: 2px; min-width: 0 | `src/ui/AccountPanel.ts` |
| 2458 | `.account-actions` | — | display: flex; gap: 8px | `src/ui/AccountPanel.ts` |
| 2462 | `.account-name` | — | display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 12px | `src/ui/AccountPanel.ts` |
| 2464 | `.account-name-edit` | — | padding: 12px | — |
| 2468 | `.lb` | — | display: flex; flex-direction: column; gap: 10px | `src/ui/LeaderboardPanel.ts` |
| 2470 | `.lb-desc` | — | margin: 0 | `src/ui/LeaderboardPanel.ts` |
| 2471 | `.lb-list` | — | display: flex; flex-direction: column; gap: 4px | `src/ui/LeaderboardPanel.ts` |
| 2472 | `.lb-row` | — | display: grid; grid-template-columns: 36px minmax(0, 1fr) auto; align-items: center; gap: 10px; padding: 6px 12px | — |
| 2481 | `.lb-state` | — | margin: 16px 0 | `src/ui/LeaderboardPanel.ts` |
| 2482 | `.lb-foot` | — | position: sticky; bottom: 0; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 12px | `src/ui/LeaderboardPanel.ts` |
| 2483 | `.lb-foot:empty` | — | display: none | `src/ui/LeaderboardPanel.ts` |
| 2489 | `.shop-search` | — | position: relative; display: flex; align-items: center | `src/ui/ProductSearch.ts`, `src/ui/ShopPanel.ts` |
| 2491 | `.shop-search-icon` | — | width: 36px | `src/ui/ProductSearch.ts`, `src/ui/ShopPanel.ts` |
| 2492 | `.shop-search-input` | — | min-width: 0; height: 44px; padding: 0 4px 0 0 | `src/ui/ProductSearch.ts`, `src/ui/ShopPanel.ts` |
| 2494 | `.shop-search-input::-webkit-search-cancel-button` | — | display: none | `src/ui/ProductSearch.ts`, `src/ui/ShopPanel.ts` |
| 2495 | `.shop-search-clear` | — | width: 44px; height: 44px | `src/ui/ProductSearch.ts`, `src/ui/ShopPanel.ts` |
| 2497 | `.shop-search-clear[hidden]` | — | display: none | `src/ui/ProductSearch.ts`, `src/ui/ShopPanel.ts` |
| 2498 | `.shop-search-kbd` | — | display: none | `src/ui/ShopPanel.ts` |
| 2502 | `.shop-filters` | `@media (min-width: 900px) and (min-height: 520px)` | display: grid; grid-template-columns: minmax(220px, 300px) minmax(0, 1fr); align-items: center | `src/ui/ShopPanel.ts` |
| 2507 | `.shop-search-kbd` | `@media (min-width: 900px) and (min-height: 520px)` | display: inline-grid; width: 22px; height: 22px | `src/ui/ShopPanel.ts` |
| 2508 | `.shop-search:focus-within .shop-search-kbd, .shop-search-clear:not([hidden]) + .shop-searc` | `@media (min-width: 900px) and (min-height: 520px)` | display: none | `src/ui/ProductSearch.ts`, `src/ui/ShopPanel.ts` |
| 2513 | `.challenge-panel` | — | position: absolute; left: 50%; bottom: calc(var(--safe-bottom) + 84px); transform: translate(-50%, 16px); width: min(460px, calc(100vw - 20px)); max-height: calc(100% - 180px); padding: 12px 14px 14px; z-index: 31 | `src/ui/ChallengePanel.ts`, `src/ui/FavoriteQuiz.ts` |
| 2532 | `.challenge-panel.is-visible` | — | transform: translate(-50%, 0) | `src/ui/ChallengePanel.ts`, `src/ui/FavoriteQuiz.ts` |
| 2534 | `.challenge-panel` | `@media (min-width: 900px) and (min-height: 560px)` | top: 50%; bottom: auto; transform: translate(-50%, calc(-50% + 16px)) | `src/ui/ChallengePanel.ts`, `src/ui/FavoriteQuiz.ts` |
| 2535 | `.challenge-panel.is-visible` | `@media (min-width: 900px) and (min-height: 560px)` | transform: translate(-50%, -50%) | `src/ui/ChallengePanel.ts`, `src/ui/FavoriteQuiz.ts` |
| 2537 | `.challenge-title` | — | margin: 0 0 8px | `src/ui/ChallengePanel.ts`, `src/ui/FavoriteQuiz.ts` |
| 2538 | `.challenge-body` | — | display: flex; flex-direction: column; gap: 10px | `src/ui/ChallengePanel.ts`, `src/ui/FavoriteQuiz.ts` |
| 2539 | `.challenge-text` | — | margin: 0 | `src/ui/ChallengePanel.ts`, `src/ui/FavoriteQuiz.ts` |
| 2540 | `.challenge-note` | — | margin: 0 | `src/ui/ChallengePanel.ts`, `src/ui/FavoriteQuiz.ts` |
| 2541 | `.challenge-actions` | — | display: grid; grid-template-columns: 1fr 1fr; gap: 8px | `src/ui/ChallengePanel.ts`, `src/ui/FavoriteQuiz.ts` |
| 2542 | `.challenge-actions:has(> :only-child)` | — | grid-template-columns: 1fr | `src/ui/ChallengePanel.ts`, `src/ui/FavoriteQuiz.ts` |
| 2543 | `.challenge-btn` | — | display: inline-flex; align-items: center; justify-content: center; gap: 6px | `src/ui/ChallengePanel.ts`, `src/ui/FavoriteQuiz.ts` |
| 2544 | `.challenge-key` | — | display: none; min-width: 18px; padding: 0 4px | `src/ui/ChallengePanel.ts`, `src/ui/FavoriteQuiz.ts` |
| 2553 | `.challenge-key` | `@media (hover: hover) and (pointer: fine)` | display: inline-block | `src/ui/ChallengePanel.ts`, `src/ui/FavoriteQuiz.ts` |
| 2554 | `.challenge-links` | — | display: flex; justify-content: space-between; gap: 8px | `src/ui/ChallengePanel.ts` |
| 2555 | `.challenge-skip` | — | padding: 0 4px | `src/ui/ChallengePanel.ts` |
| 2566 | `.challenge-hint` | — | display: flex; align-items: center; gap: 10px; padding: 8px 10px | — |
| 2577 | `.challenge-row` | — | display: flex; align-items: center; gap: 8px | `src/ui/ChallengePanel.ts` |
| 2578 | `.challenge-label` | — | width: 56px | `src/ui/ChallengePanel.ts` |
| 2579 | `.challenge-meter` | — | height: 14px | `src/ui/ChallengePanel.ts` |
| 2580 | `.challenge-meter-fill` | — | height: 100%; width: 0 | `src/ui/ChallengePanel.ts` |
| 2582 | `.challenge-time` | — | height: 4px | `src/ui/ChallengePanel.ts` |
| 2583 | `.challenge-time-fill` | — | height: 100%; width: 100% | `src/ui/ChallengePanel.ts` |
| 2584 | `.challenge-cards` | — | display: grid; grid-template-columns: 1fr 1fr; gap: 8px | `src/ui/FavoriteQuiz.ts` |
| 2585 | `.challenge-cards .challenge-btn` | — | justify-content: flex-start; padding: 6px 10px | `src/ui/FavoriteQuiz.ts` |
| 2589 | `.challenge-drum` | — | flex-direction: column | `src/ui/ChallengePanel.ts` |
| 2592 | `from` | `@keyframes challenge-thump` | transform: scale(0.95) | — |
| 2592 | `to` | `@keyframes challenge-thump` | transform: none | — |
| 2593 | `.challenge-timing-wrap` | — | display: flex; flex-direction: column; gap: 10px | — |
| 2594 | `.challenge-timing` | — | position: relative; height: 28px | — |
| 2595 | `.challenge-zone` | — | position: absolute; top: 0; bottom: 0 | — |
| 2596 | `.challenge-needle` | — | position: absolute; top: -2px; bottom: -2px; width: 4px | — |
| 2597 | `.challenge-dots` | — | display: flex; justify-content: center; gap: 8px | — |
| 2598 | `.challenge-dot` | — | width: 28px; height: 28px; display: grid | — |
| 2610 | `.challenge-cue` | — | display: flex; align-items: center; justify-content: center; gap: 10px | — |
| 2622 | `.challenge-result` | — | margin: 0 | `src/ui/ChallengePanel.ts`, `src/ui/FavoriteQuiz.ts` |
| 2626 | `.challenge-actions` | `@media (max-width: 480px)` | grid-template-columns: 1fr | `src/ui/ChallengePanel.ts`, `src/ui/FavoriteQuiz.ts` |
| 2629 | `.challenge-cards` | `@media (max-width: 330px)` | grid-template-columns: 1fr | `src/ui/FavoriteQuiz.ts` |
| 2632 | `.challenge-panel` | `@media (max-height: 480px)` | bottom: calc(var(--safe-bottom) + 64px); max-height: calc(100% - 90px); padding: 10px | `src/ui/ChallengePanel.ts`, `src/ui/FavoriteQuiz.ts` |
| 2639 | `.report-list` | — | margin: 0; display: flex; flex-direction: column; gap: 4px | `src/ui/DaySummary.ts` |
| 2642 | `.debug-tools` | — | position: absolute; left: calc(var(--safe-left) + 8px); top: 46%; display: flex; flex-direction: column; gap: 4px; max-width: 200px; z-index: 30 | `src/scenes/AngkringanScene.ts` |
| 2653 | `.debug-tools-list` | — | display: flex; flex-direction: column; gap: 4px | — |
| 2654 | `.debug-tools-list[hidden]` | — | display: none | — |
| 2655 | `.debug-tools-toggle, .debug-tools-btn` | — | padding: 4px 10px | `src/scenes/AngkringanScene.ts` |
| 2669 | `.debug-modal` | — | width: min(720px, calc(100vw - 16px)); max-height: calc(100dvh - 24px) | `src/ui/DebugPanel.ts` |
| 2670 | `.debug-wrap` | — | display: flex; flex-direction: column; gap: 8px | `src/ui/DebugPanel.ts` |
| 2671 | `.debug-tabs` | — | display: flex; gap: 6px | `src/ui/DebugPanel.ts` |
| 2673 | `.debug-body` | — | display: flex; flex-direction: column; gap: 12px; max-height: calc(100dvh - 190px) | `src/ui/DebugPanel.ts` |
| 2674 | `.debug-section` | — | display: flex; flex-direction: column; gap: 8px | `src/ui/DebugPanel.ts` |
| 2675 | `.debug-section .section-title` | — | margin: 0 | `src/ui/DebugPanel.ts` |
| 2676 | `.debug-actions` | — | display: flex; gap: 6px | `src/ui/DebugPanel.ts` |
| 2677 | `.debug-btn` | — | padding: 4px 10px | `src/ui/DebugPanel.ts` |
| 2678 | `.debug-row` | — | display: flex; align-items: center; gap: 8px | `src/ui/DebugPanel.ts` |
| 2680 | `.debug-controls` | — | display: flex; align-items: center; gap: 6px | `src/ui/DebugPanel.ts` |
| 2681 | `.debug-input, .debug-select` | — | padding: 4px 8px | `src/ui/DebugPanel.ts` |
| 2690 | `.debug-input` | — | width: 80px | `src/ui/DebugPanel.ts` |
| 2691 | `.debug-select` | — | max-width: 100% | `src/ui/DebugPanel.ts` |
| 2692 | `.debug-note` | — | margin: 0 | `src/ui/DebugPanel.ts` |
| 2693 | `.debug-grid` | — | display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 6px | `src/ui/DebugPanel.ts` |
| 2694 | `.debug-item` | — | min-width: 0; display: flex; align-items: center; gap: 6px; padding: 4px 6px | `src/ui/DebugPanel.ts` |
| 2696 | `.debug-item-name` | — | min-width: 0 | `src/ui/DebugPanel.ts` |
| 2697 | `.debug-item .debug-btn` | — | min-width: 0; width: 38px; padding: 0 | `src/ui/DebugPanel.ts` |
| 2698 | `.debug-item .debug-input` | — | width: 56px | `src/ui/DebugPanel.ts` |
| 2699 | `.debug-checks` | — | display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 4px 10px | `src/ui/DebugPanel.ts` |
| 2700 | `.debug-check` | — | display: flex; align-items: center; gap: 8px | `src/ui/DebugPanel.ts` |
| 2701 | `.debug-check input` | — | width: 18px; height: 18px | `src/ui/DebugPanel.ts` |
| 2704 | `.debug-grid` | `@media (max-width: 480px)` | grid-template-columns: 1fr | `src/ui/DebugPanel.ts` |
| 2708 | `.rhythm-lane` | — | position: relative; height: 46px | `src/ui/ChallengePanel.ts` |
| 2709 | `.rhythm-target` | — | position: absolute; left: 18%; top: 50%; width: 34px; height: 34px; margin: -17px 0 0 -17px | `src/ui/ChallengePanel.ts` |
| 2716 | `from` | `@keyframes rhythm-pulse` | transform: scale(1.25) | — |
| 2716 | `to` | `@keyframes rhythm-pulse` | transform: none | — |
| 2717 | `.rhythm-note` | — | position: absolute; top: 50%; width: 18px; height: 18px; margin: -9px 0 0 -9px | `src/ui/ChallengePanel.ts` |
| 2727 | `.phone-list` | — | display: grid; grid-template-columns: 1fr 1fr; gap: 6px | `src/ui/ChallengePanel.ts` |
| 2728 | `.phone-contact` | — | display: flex; align-items: center; gap: 6px; padding: 4px 8px | `src/ui/ChallengePanel.ts` |
| 2729 | `.phone-name` | — | min-width: 0 | `src/ui/ChallengePanel.ts` |
| 2731 | `.phone-dot` | — | width: 10px; height: 10px | `src/ui/ChallengePanel.ts` |
| 2740 | `.gather-say` | — | margin: 0; padding: 6px 10px | `src/ui/ChallengePanel.ts` |
| 2741 | `.gather-field` | — | display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px | `src/ui/ChallengePanel.ts` |
| 2742 | `.gather-person` | — | position: relative; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 26px 2px 4px | `src/ui/ChallengePanel.ts` |
| 2744 | `.gather-name` | — | max-width: 100% | `src/ui/ChallengePanel.ts` |
| 2745 | `.gather-hand` | — | position: absolute; top: 2px; left: 50%; transform: translateX(-50%) scale(0.4); width: 44px; height: 44px | `src/ui/ChallengePanel.ts` |
| 2751 | `.gather-person.is-up .gather-hand` | — | transform: translateX(-50%) | `src/ui/ChallengePanel.ts` |
| 2755 | `25%` | `@keyframes gather-shake` | transform: translateX(-3px) | — |
| 2755 | `75%` | `@keyframes gather-shake` | transform: translateX(3px) | — |
| 2756 | `.gather-back` | — | display: flex; gap: 4px | `src/ui/ChallengePanel.ts` |
| 2757 | `.gather-chip` | — | padding: 2px 8px | `src/ui/ChallengePanel.ts` |
| 2758 | `.favorite-cards` | — | grid-template-columns: 1fr | `src/ui/FavoriteQuiz.ts` |
| 2759 | `.gather-field` | `@media (max-width: 330px)` | grid-template-columns: repeat(2, 1fr) | `src/ui/ChallengePanel.ts` |
| 2759 | `.phone-list` | `@media (max-width: 330px)` | grid-template-columns: 1fr | `src/ui/ChallengePanel.ts` |
| 2763 | `.challenge-row > .challenge-label` | — | width: auto; min-width: 56px | `src/ui/ChallengePanel.ts` |
| 2766 | `.dialogue-hearts` | — | display: flex; gap: 3px; align-items: center | `src/ui/DialoguePanel.ts` |
| 2767 | `.dialogue-heart` | — | width: 18px; height: 16px; display: block | `src/ui/DialoguePanel.ts` |
| 2771 | `.dialogue-tag` | — | padding: 2px 8px | — |
| 2775 | `.dialogue-take` | — | display: flex; align-items: baseline; gap: 4px 10px; padding: 6px 10px | `src/world/SalesController.ts` |
| 2779 | `.dialogue-take[hidden]` | — | display: none | `src/world/SalesController.ts` |
| 2781 | `.dialogue-heart` | `@media (max-width: 640px), (max-height: 480px)` | width: 15px; height: 13px | `src/ui/DialoguePanel.ts` |
| 2785 | `.is-search-hidden` | — | display: none !important | `src/ui/ProductSearch.ts` |
| 2786 | `.search-empty` | — | margin: 8px 0 | `src/ui/ProductSearch.ts` |
| 2787 | `.menu-head .product-search` | — | max-width: 320px | `src/ui/BranchPanel.ts`, `src/ui/KitchenPanel.ts`, `src/ui/OnlineOrderPanel.ts` |
| 2788 | `.product-search.is-compact` | — | margin: 4px 0 2px | — |
| 2789 | `.product-search.is-compact .shop-search-icon` | — | width: 26px | — |
| 2790 | `.product-search.is-compact .shop-search-input` | — | height: 30px | — |
| 2791 | `.product-search.is-compact .shop-search-clear` | — | width: 30px; height: 30px | — |
| 2792 | `.stock-board.is-collapsed .product-search` | — | display: none | `src/ui/StockBoard.ts` |
| 2794 | `.menu-head .product-search` | `@media (max-width: 640px)` | max-width: none | `src/ui/BranchPanel.ts`, `src/ui/KitchenPanel.ts`, `src/ui/OnlineOrderPanel.ts` |
| 2802 | `.modal.sheet` | `@media (min-width: 900px) and (min-height: 520px) and (hover: hover) and (pointer: fine)` | width: min(940px, 100%); padding: 18px 20px 16px | `src/core/GameState.ts`, `src/i18n/en/strings.ts`, `src/systems/BranchSupplySystem.ts`, `src/systems/InventorySystem.ts` |
| 2806 | `.shop-filters` | `@media (min-width: 900px) and (min-height: 520px) and (hover: hover) and (pointer: fine)` | grid-template-columns: minmax(240px, 320px) minmax(0, 1fr) | `src/ui/ShopPanel.ts` |
| 2808 | `.shop-tab` | `@media (min-width: 900px) and (min-height: 520px) and (hover: hover) and (pointer: fine)` | padding: 0 14px | — |
| 2809 | `.shop-chips` | `@media (min-width: 900px) and (min-height: 520px) and (hover: hover) and (pointer: fine)` | justify-content: flex-end | `src/ui/ShopPanel.ts` |
| 2810 | `.shop-chip` | `@media (min-width: 900px) and (min-height: 520px) and (hover: hover) and (pointer: fine)` | padding: 0 11px | — |
| 2812 | `.shop-search-input` | `@media (min-width: 900px) and (min-height: 520px) and (hover: hover) and (pointer: fine)` | height: 34px | `src/ui/ProductSearch.ts`, `src/ui/ShopPanel.ts` |
| 2813 | `.shop-search-clear` | `@media (min-width: 900px) and (min-height: 520px) and (hover: hover) and (pointer: fine)` | width: 34px; height: 34px | `src/ui/ProductSearch.ts`, `src/ui/ShopPanel.ts` |
| 2815 | `.filter-btn` | `@media (min-width: 900px) and (min-height: 520px) and (hover: hover) and (pointer: fine)` | min-width: 64px | — |
| 2821 | `.recipe-grid` | `@media (min-width: 900px) and (min-height: 520px) and (hover: hover) and (pointer: fine)` | grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)) | `src/ui/BranchPanel.ts`, `src/ui/KitchenPanel.ts`, `src/ui/OnlineOrderPanel.ts` |
| 2822 | `.sheet-upgrade .item-list, .sheet-promo .item-list` | `@media (min-width: 900px) and (min-height: 520px) and (hover: hover) and (pointer: fine)` | display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px | `src/ui/UpgradePanel.ts` |
| 2824 | `.sheet-upgrade .item-row, .sheet-promo .item-row` | `@media (min-width: 900px) and (min-height: 520px) and (hover: hover) and (pointer: fine)` | margin: 0; height: 100% | `src/ui/UpgradePanel.ts` |
| 2829 | `.step-btn` | `@media (min-width: 900px) and (min-height: 520px) and (hover: hover) and (pointer: fine)` | width: 30px; height: 30px | `src/ui/KitchenPanel.ts`, `src/ui/OnlineOrderPanel.ts`, `src/ui/itemIcon.ts` |
| 2832 | `.modal.sheet` | `@media (min-width: 1400px) and (hover: hover) and (pointer: fine)` | width: min(1040px, 100%) | `src/core/GameState.ts`, `src/i18n/en/strings.ts`, `src/systems/BranchSupplySystem.ts`, `src/systems/InventorySystem.ts` |
