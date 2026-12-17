# Obrolan Warga Acak (NPC Social)

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Pelanggan biasa kadang punya "cerita" (gelembung "…"). Mengetuknya membuka obrolan ringan. Fitur ini murni suasana: tidak memengaruhi uang atau popularitas.

## 2. Cara pemain menggunakannya

Ketuk gelembung "…" di atas rombongan yang sedang antre atau makan.

## 3. Cara kerja di dalam kode (penjelasan teknis)

Setiap warga punya file sendiri di `src/data/residents/<id>.json` berisi profil dan **semua obrolan miliknya** (terjemahan Inggris di `src/i18n/en/data/residents/<id>.json`). Obrolan hanya diucapkan pemiliknya, mirip NPC cerita. `npc.ts` memuat semua file di folder itu otomatis (`import.meta.glob`), jadi menambah warga cukup menambah file. Warga boleh punya gambar sendiri `src/data/residents/<id>.png` (12 frame 32×56, template di `residents/template/`); `src/graphics/residentArt.ts` memuatnya saat loading, dan `CustomerLayer` memakainya untuk pemimpin rombongan yang adalah warga itu. Hanya tampilan; simulasi tidak berubah. Panduan menulis: [`src/data/residents/README.md`](../../src/data/residents/README.md).

`residentFor()` (NpcSocialSystem.ts:34) memetakan tampilan pemimpin rombongan ke salah satu warga. `pickDialogue()` memilih salah satu obrolan milik warga itu yang cocok dengan suasana & tidak sedang cooldown; sapaan `returning` ("ingat obrolan kemarin") didahulukan. `recordTalk()` mencatat lewat `ctx.actions.npcTalk()` (riwayat dibatasi `NPC_RECENT_LIMIT` 60 dan `NPC_RESIDENT_LIMIT` 24 agar save kecil). Maksimal 2 gelembung tampil bersamaan (`SalesController.MAX_RESIDENT_MARKS`).

## 5. Data yang dipakai & dihasilkan

`state.npcSocial` (save v14).

## 6. Hubungan dengan sistem lain

Simulasi penjualan (status rombongan), DialoguePanel.

## 7. UI & aset terkait

`DialoguePanel`, gelembung di `CustomerLayer`.

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Data save rusak dirapikan `sanitizeNpcSocial()`.

## 9. Potensi bug & risiko perubahan

Rendah.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/NpcSocialSystem.ts` | 150 | — | GameActions, SalesController, npc.test |
| `src/data/npc.ts` | 95 | — | NpcSocialSystem, SalesController, npc.test |
| `src/data/residents/*.json` | — | satu file per warga: profil + obrolan | npc.ts |
| `src/i18n/en/data/residents/*.json` | — | terjemahan Inggris per warga | npc.ts |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `residentFor()` | `src/systems/NpcSocialSystem.ts`:34 | Warga untuk rombongan acak, berdasarkan tampilan pemimpin rombongan (tipe + palet) agar wajah & nama selalu cocok. Tampilan dengan dua warga dipilih bergantian secara det |
| `canChatState()` | `src/systems/NpcSocialSystem.ts`:42 | Rombongan bisa diajak bicara saat antre atau sedang makan; tidak saat memesan, berjalan ke kursi, atau pergi. |
| `dialogueFits()` | `src/systems/NpcSocialSystem.ts`:51 | Obrolan ini boleh diucapkan warga ini sekarang? |
| `availableDialogues()` | `src/systems/NpcSocialSystem.ts`:75 | Semua obrolan yang boleh dipilih untuk warga ini sekarang (tanpa yang masih cooldown atau baru saja dibahas). |
| `dialogueWeight()` | `src/systems/NpcSocialSystem.ts`:81 | Bobot: obrolan sesuai suasana & topik favorit lebih sering. |
| `pickDialogue()` | `src/systems/NpcSocialSystem.ts`:90 | — |
| `hasNewTopic()` | `src/systems/NpcSocialSystem.ts`:100 | Warga punya cerita baru (belum diajak bicara hari ini & ada obrolan yang cocok)? Dipakai untuk gelembung "…". |
| `fillLines()` | `src/systems/NpcSocialSystem.ts`:106 | Isi {lastTopic} & {place} di baris obrolan. |
| `recordTalk()` | `src/systems/NpcSocialSystem.ts`:111 | Catat obrolan (dipanggil lewat GameActions). Riwayat dibatasi supaya save tetap kecil. |
| `sanitizeNpcSocial()` | `src/systems/NpcSocialSystem.ts`:129 | Rapikan data obrolan dari save (lama / rusak) tanpa membuang yang valid. |
| `residentDef()` | `src/data/npc.ts`:88 | — |
| `dialogueDef()` | `src/data/npc.ts`:92 | — |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.npcTalk()` | src/systems/GameActions.ts:453 | `obrolan-warga` |

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
