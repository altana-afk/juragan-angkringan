# Waktu, Siklus Hari, Kalender & Cuaca

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Satu hari permainan punya tiga fase: **Persiapan** (belanja & masak, jam diam di 17.00), **Berjualan** (jam berjalan 17.00–02.00), dan **Evaluasi** (laporan). Hari 1 = Senin, 6 Juli 2026. Cuaca (cerah, berawan, hujan, panas) ditentukan per hari dan memengaruhi pelanggan serta tampilan (hujan, langit lebih gelap).

## 2. Cara pemain menggunakannya

Jam & fase terlihat di HUD tengah atas, cuaca di kanan atas. Kartu "Hari N" muncul di awal hari.

## 3. Cara kerja di dalam kode (penjelasan teknis)

- Fase: `GamePhase = 'persiapan' | 'berjualan' | 'evaluasi'` (src/core/GameState.ts:12). Berpindah lewat `startSelling` → `finishSelling` → `startNextDay` di GameActions.
- Jam disimpan sebagai menit sejak 00.00 (`calendar.clockMinutes`; 02.00 dini hari = 26×60). Batas valid `MAX_CLOCK_MINUTES`.
- `weatherForDay(day, kemarin)` (WeatherSystem.ts:35) deterministik per hari (Hari 1 selalu cerah, hujan cenderung beruntun).
- `LightingSystem` (src/world/LightingSystem.ts) mengatur suasana sore–malam dari `getAmbientAt()` (timeOfDay.ts) setiap `state:changed`; `WeatherFx` menggambar partikel hujan dan meredupkan cahaya.

## 5. Data yang dipakai & dihasilkan

`calendar {day, clockMinutes}`, `weather`, `phase`. Konfigurasi `GAME_CONFIG.calendarStart` dan `dayCycle`.

## 6. Hubungan dengan sistem lain

Permintaan (jam & cuaca), Audio (suasana hujan/malam), Pesanan online (cuaca memperlambat kurir).

## 7. UI & aset terkait

HUD (`.hud-clock`), `DayCard`, efek cahaya & hujan di kanvas Phaser.

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Jam di luar rentang ditolak `validateState`.

## 9. Potensi bug & risiko perubahan

Mengubah jam buka/tutup di `GAME_CONFIG.dayCycle` memengaruhi kurva permintaan, tantangan (ODGJ pergi jam 22.00), dan pesanan online (`LAST_ORDER_BEFORE_CLOSE`).

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/utils/calendar.ts` | 75 | — | AngkringanScene, EventSystem, LocationSystem, DayCard, EventInfo, HUD, HistoryPanel, SalesController, calendar.test |
| `src/systems/WeatherSystem.ts` | 41 | — | DemandSystem, GameActions, DayCard, DaySummary, GuidePanel, HUD, progression.test, v11.test |
| `src/world/timeOfDay.ts` | 50 | — | LightingSystem, worldMath.test |
| `src/world/LightingSystem.ts` | 271 | — | AngkringanScene, MainMenuScene, WorldBuilder |
| `src/world/WeatherFx.ts` | 83 | — | AngkringanScene |
| `src/ui/DayCard.ts` | 35 | — | AngkringanScene |
| `src/config/gameConfig.ts` | 67 | Konfigurasi umum game: identitas, tampilan, kalender, kamera. Semua angka yang memengaruhi gameplay ada di file config, bukan di UI/scene. | analytics, CloudSync, GameState, main, AngkringanScene, LoadingScene, MainMenuScene, ChallengeEventSystem, DemandSystem, GameActions (+13) |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `getCalendarDate()` | `src/utils/calendar.ts`:44 | Mengubah nomor hari permainan (mulai 1) menjadi tanggal kalender. |
| `formatDateShort()` | `src/utils/calendar.ts`:65 | "Sen, 6 Jul" (Inggris: "Mon, Jul 6") |
| `formatDateLong()` | `src/utils/calendar.ts`:71 | "Senin, 6 Juli 2026" (Inggris: "Monday, July 6, 2026") |
| `weatherForDay()` | `src/systems/WeatherSystem.ts`:35 | Cuaca hari tertentu (deterministik per hari; Hari 1 selalu cerah). Hujan cenderung beruntun. |
| `getAmbientAt()` | `src/world/timeOfDay.ts`:30 | Interpolasi suasana untuk jam tertentu; di luar rentang memakai keyframe terdekat. |
| `LightingSystem.constructor()` | `src/world/LightingSystem.ts`:68 | — |
| `LightingSystem.setTimeOfDay()` | `src/world/LightingSystem.ts`:155 | Atur suasana berdasarkan jam permainan (menit sejak 00.00). |
| `LightingSystem.setWeatherDim()` | `src/world/LightingSystem.ts`:182 | Redupkan suasana karena cuaca (1 = cerah, 0,7 = hujan). |
| `LightingSystem.getAmbient()` | `src/world/LightingSystem.ts`:188 | — |
| `LightingSystem.update()` | `src/world/LightingSystem.ts`:192 | — |
| `LightingSystem.destroy()` | `src/world/LightingSystem.ts`:257 | — |
| `WeatherFx.constructor()` | `src/world/WeatherFx.ts`:25 | — |
| `WeatherFx.set()` | `src/world/WeatherFx.ts`:33 | — |
| `WeatherFx.update()` | `src/world/WeatherFx.ts`:40 | — |
| `WeatherFx.destroy()` | `src/world/WeatherFx.ts`:79 | — |
| `showDayCard()` | `src/ui/DayCard.ts`:11 | Kartu judul singkat di awal hari: "Hari 6 · Sabtu, 11 Juli · Hujan". |
| `isDebugMode()` | `src/config/gameConfig.ts`:63 | Mode debug aktif jika URL berisi ?debug |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.startNextDay()` | src/systems/GameActions.ts:230 | `hari-baru` |

### Event di file fitur

- on `Phaser.Scale.Events.RESIZE` — `src/world/LightingSystem.ts`:107
- off `Phaser.Scale.Events.RESIZE` — `src/world/LightingSystem.ts`:258
- addEventListener `animationend` — `src/ui/DayCard.ts`:32

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
