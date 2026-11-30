# Pencapaian (Achievement) & Tutorial

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Pencapaian memberi hadiah uang saat target tercapai (mis. laba berturut-turut). Tutorial 5 langkah memandu pemain baru: Belanja bahan → Masak dulu → Buka angkringan → Layani pelanggan → Kembangkan usaha.

## 2. Cara pemain menggunakannya

Kartu tutorial muncul di bawah layar (bisa dilewati). Daftar pencapaian ada di panel Pencapaian.

## 3. Cara kerja di dalam kode (penjelasan teknis)

- Pencapaian diperiksa otomatis di `GameContext` (src/core/GameContext.ts:52): setiap `state:changed` (kecuali reason `pencapaian`, hanya saat sesi bermain, tidak saat bangkrut) memanggil `hasNewAchievement()`; bila ada, `unlockAchievements()` dijalankan dalam `store.update('pencapaian')` via `queueMicrotask`, lalu toast + event `achievement:unlocked`.
- Tutorial: `advanceTutorial()` (TutorialSystem.ts:53) melompati langkah yang sudah terpenuhi; `TutorialCoach` memanggil `ctx.actions.updateTutorial()`.

## 5. Data yang dipakai & dihasilkan

`state.achievements: Record<id, hari>`, `state.tutorial` (angka langkah; `TUTORIAL_DONE` = selesai).

## 6. Hubungan dengan sistem lain

Membaca statistik & riwayat; tutorial menunda tantangan.

## 7. UI & aset terkait

`AchievementsPanel`, `TutorialCoach` (`.tutorial-coach`, di atas ActionBar).

## 8. Kondisi normal, kondisi gagal, dan pengecualian

—

## 9. Potensi bug & risiko perubahan

Pemeriksaan pencapaian berjalan pada **setiap** perubahan state (termasuk tiap menit jam) — cepat karena `hasNewAchievement` hanya membaca, tetapi menambah pencapaian yang mahal dihitung bisa memperlambat.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/AchievementSystem.ts` | 68 | — | GameContext, AchievementsPanel, DebugPanel, GuidePanel, StatsPanel, v08.test |
| `src/systems/TutorialSystem.ts` | 58 | — | ChallengeEventSystem, GameActions, DebugPanel, TutorialCoach, challenges.test, bot, polish.test |
| `src/ui/AchievementsPanel.ts` | 42 | — | AngkringanScene, PauseMenu, StatsPanel |
| `src/ui/TutorialCoach.ts` | 134 | — | AngkringanScene |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `profitStreak()` | `src/systems/AchievementSystem.ts`:20 | Hari berturut-turut terakhir dengan laba bersih positif. |
| `unlockAchievements()` | `src/systems/AchievementSystem.ts`:52 | Periksa pencapaian baru, catat harinya, dan berikan hadiah uang. Mengembalikan pencapaian yang baru didapat. |
| `hasNewAchievement()` | `src/systems/AchievementSystem.ts`:65 | Cek tanpa mengubah state (untuk menghindari update berulang). |
| `advanceTutorial()` | `src/systems/TutorialSystem.ts`:53 | Langkah tutorial setelah memeriksa state (melompati langkah yang sudah terpenuhi). |
| `showAchievements()` | `src/ui/AchievementsPanel.ts`:9 | Daftar pencapaian: yang sudah didapat (hari & hadiah) dan progres yang belum. |
| `TutorialCoach.constructor()` | `src/ui/TutorialCoach.ts`:40 | — |
| `TutorialCoach.destroy()` | `src/ui/TutorialCoach.ts`:127 | — |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.updateTutorial()` | src/systems/GameActions.ts:482 | `tutorial` |

### Event di file fitur

- on `story:hint` — `src/ui/TutorialCoach.ts`:61
- on `state:changed` — `src/ui/TutorialCoach.ts`:70

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
