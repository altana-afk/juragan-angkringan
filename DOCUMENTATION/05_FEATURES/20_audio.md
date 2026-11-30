# Audio: Musik, Efek Suara & Suasana

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Hampir semua suara dibuat oleh kode (Web Audio) — tidak ada file musik. Musik bernuansa gamelan malam, efek suara (klik, koin, lonceng), hujan, dan jangkrik (satu-satunya file audio: `jangkrik.mp3`).

## 2. Cara pemain menggunakannya

Pengaturan → atur volume musik/efek/suasana atau bisukan.

## 3. Cara kerja di dalam kode (penjelasan teknis)

`AudioSystem` (class, dibuat sekali di main.ts dan disimpan di registry Phaser `audio`). Konteks audio baru dibuat setelah gestur pertama (`unlock()`, aturan autoplay browser). `SoundDirector.attachSoundDirector()` mendengarkan event game & klik UI lalu memilih efek lewat `soundsForChange()` (murni, teruji). `music.ts` membangun pola 32 ketukan pelog/slendro. Pengaturan disimpan terpisah di LocalStorage `juragan-angkringan:audio`.

## 5. Data yang dipakai & dihasilkan

`AudioSettings` (musicVolume, sfxVolume, ambience, muted…).

## 6. Hubungan dengan sistem lain

Mendengarkan `state:changed`, `achievement:unlocked`, `notify`, dll. AngkringanScene mengatur suasana malam/hujan.

## 7. UI & aset terkait

`AudioSettingsPanel` (juga pengaturan grafis, animasi, bahasa).

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Bila `jangkrik.mp3` gagal dimuat, game jalan tanpa jangkrik (catch kosong di AudioSystem.ts:59).

## 9. Potensi bug & risiko perubahan

Rendah.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/audio/AudioSystem.ts` | 310 | — | SoundDirector, main, sceneKeys, AudioSettingsPanel, ChallengePanel, PauseMenu |
| `src/audio/SoundDirector.ts` | 45 | — | main, polish.test |
| `src/audio/music.ts` | 51 | Musik latar prosedural bernuansa gamelan/keroncong malam: tangga nada pelog-ish, pola bonang + gong + bas petik. Data murni (diuji). | AudioSystem, polish.test |
| `src/audio/AudioSettings.ts` | 44 | Pengaturan audio disimpan terpisah dari save permainan (berlaku juga di menu utama). | AudioSystem, AudioSettingsPanel, polish.test |
| `src/ui/AudioSettingsPanel.ts` | 178 | — | MainMenuScene, PauseMenu |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `AudioSystem.unlock()` | `src/audio/AudioSystem.ts`:34 | Panggil dari gestur pengguna pertama. |
| `AudioSystem.update()` | `src/audio/AudioSystem.ts`:69 | — |
| `AudioSystem.play()` | `src/audio/AudioSystem.ts`:86 | ---------- efek suara ---------- |
| `AudioSystem.hum()` | `src/audio/AudioSystem.ts`:127 | Senandung lembut satu nada (minigame Ikuti iramanya). Tidak berbunyi jika suara dimatikan. |
| `AudioSystem.tick()` | `src/audio/AudioSystem.ts`:136 | Ketukan pemain: klik kayu pendek. |
| `AudioSystem.setMusic()` | `src/audio/AudioSystem.ts`:180 | ---------- musik ---------- |
| `AudioSystem.setAmbience()` | `src/audio/AudioSystem.ts`:224 | ---------- suasana ---------- |
| `soundsForChange()` | `src/audio/SoundDirector.ts`:6 | Pilih efek suara dari perubahan state (murni, mudah diuji). |
| `attachSoundDirector()` | `src/audio/SoundDirector.ts`:24 | Menghubungkan event permainan & UI ke AudioSystem. |
| `scaleFreq()` | `src/audio/music.ts`:21 | — |
| `buildLoop()` | `src/audio/music.ts`:29 | Pola satu putaran (32 ketukan) — deterministik dari seed bagian. |
| `parseAudioSettings()` | `src/audio/AudioSettings.ts`:14 | — |
| `loadAudioSettings()` | `src/audio/AudioSettings.ts`:29 | — |
| `saveAudioSettings()` | `src/audio/AudioSettings.ts`:37 | — |
| `openAudioSettings()` | `src/ui/AudioSettingsPanel.ts`:76 | Panel Pengaturan: bahasa, volume musik/efek/suasana, kualitas grafis, tampilan. Tersimpan otomatis. `beforeReload` dipanggil sebelum game dimuat ulang karena ganti bahasa |

### Event di file fitur

- addEventListener `pointerdown` — `src/audio/SoundDirector.ts`:29
- addEventListener `keydown` — `src/audio/SoundDirector.ts`:30
- on `state:changed` — `src/audio/SoundDirector.ts`:32
- on `achievement:unlocked` — `src/audio/SoundDirector.ts`:35
- on `notify` — `src/audio/SoundDirector.ts`:36
- addEventListener `click` — `src/audio/SoundDirector.ts`:40
- addEventListener `change` — `src/ui/AudioSettingsPanel.ts`:46
- addEventListener `input` — `src/ui/AudioSettingsPanel.ts`:84
- addEventListener `change` — `src/ui/AudioSettingsPanel.ts`:89
- addEventListener `change` — `src/ui/AudioSettingsPanel.ts`:96
- addEventListener `change` — `src/ui/AudioSettingsPanel.ts`:108
- addEventListener `change` — `src/ui/AudioSettingsPanel.ts`:127
- addEventListener `change` — `src/ui/AudioSettingsPanel.ts`:133

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
