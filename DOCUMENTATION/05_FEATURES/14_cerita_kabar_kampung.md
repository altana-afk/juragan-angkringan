# Cerita "Kabar Kampung & Buku Dapur Kardi"

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Ada 4 pelanggan bernama yang membawa kabar kampung. Mengobrol dan melayani mereka menaikkan hubungan (hati). Kabar penting membuka bab "Buku Dapur Kardi", lalu sekitar hari ke-43 pemain membuat keputusan yang menentukan salah satu akhir cerita.

## 2. Cara pemain menggunakannya

Ketuk gelembung di atas pelanggan bernama untuk mengobrol. Baca kabar di panel **Kabar Kampung** (ikon koran HUD kanan atas, ada badge jumlah belum dibaca).

## 3. Cara kerja di dalam kode (penjelasan teknis)

`planVisits()` (StorySystem.ts:187) menjadwalkan kunjungan pelanggan bernama per hari (deterministik). `namedArrived` memasukkan kabar ke log; `applyTalk` (+1 poin sekali sehari), `applyNamedService` (+1 puas, +1 menu favorit). `refreshStory()` (baris 382) dipanggil di setiap `GameActions.run`: membuka bab, meringkas kabar lewat 5 hari, menentukan akhir. Notifikasi ke UI lewat callback `onStory` → event `story:notice` → `AngkringanScene.onStoryNotice()`.

## 4. Alur dari awal sampai akhir

```mermaid
flowchart TD
  A[Awal hari] --> B[planVisits: jadwal pelanggan bernama<br/>deterministik]
  B --> C[Berjualan: pelanggan bernama datang<br/>actions.storyArrive → kabar masuk log]
  C --> D[Pemain ketuk gelembung → obrolan<br/>applyTalk +1 poin sekali sehari]
  C --> E[Dilayani → applyNamedService<br/>+1 puas, +1 menu favorit]
  F[Setiap GameActions.run] --> G[refreshStory]
  G --> G1[buka bab Buku Dapur Kardi → resep terbuka]
  G --> G2[ringkas kabar > 5 hari]
  G --> G3[tentukan ending]
  G --> H[callback onStory → story:notice → AngkringanScene.onStoryNotice]
  H --> I[Badge HUD / panel Kabar Kampung]
```

## 5. Data yang dipakai & dihasilkan

`state.story` (`StoryState`: news, relations, flags, chapter seen, choice, ending). Data: `namedCustomers.json` (4), `news.json` (18 kabar, keputusan, 5 akhir), `storyChapters.json` (7 bab).

## 6. Hubungan dengan sistem lain

Penjualan (pelanggan bernama), Tantangan (kenalan nakes/polisi memakai hati yang sama), Belanja (flag pasar).

## 7. UI & aset terkait

`StoryPanel` (tab kabar/buku), `DialoguePanel` (obrolan, potret), gelembung di `CustomerLayer`.

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Kabar tak dibaca 5 hari diringkas otomatis (`summarizeStale`).

## 9. Potensi bug & risiko perubahan

Teks cerita punya pasangan Inggris di `src/i18n/en/data/`; ubah keduanya.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/StorySystem.ts` | 402 | — | AngkringanScene, ChallengeEventSystem, GameActions, SalesSimulation, DaySummary, DebugPanel, HUD, StoryPanel, SalesController, challenges.test (+1) |
| `src/data/story.ts` | 163 | — | GameState, challenges, customers, AngkringanScene, GameActions, SalesSimulation, StorySystem, DebugPanel, DialoguePanel, StoryPanel (+4) |
| `src/ui/StoryPanel.ts` | 283 | — | AngkringanScene, HUD |
| `src/ui/DialoguePanel.ts` | 247 | — | AngkringanScene, StoryPanel, SalesController |
| `src/data/namedCustomers.json` | — | data/aset (lihat 09/08) | — |
| `src/data/news.json` | — | data/aset (lihat 09/08) | — |
| `src/data/storyChapters.json` | — | data/aset (lihat 09/08) | — |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `storyHearts()` | `src/systems/StorySystem.ts`:41 | — |
| `namedHearts()` | `src/systems/StorySystem.ts`:46 | Hati pelanggan bernama (tokoh cerita atau kenalan nakes/polisi) untuk ditampilkan, 0–5. |
| `storyDay()` | `src/systems/StorySystem.ts`:58 | Hari cerita (1 = hari cerita dimulai). |
| `newsRecord()` | `src/systems/StorySystem.ts`:62 | — |
| `isHeard()` | `src/systems/StorySystem.ts`:67 | Sudah didengar = dibaca atau diringkas. |
| `relationOf()` | `src/systems/StorySystem.ts`:72 | — |
| `stageForPoints()` | `src/systems/StorySystem.ts`:80 | — |
| `addPoints()` | `src/systems/StorySystem.ts`:89 | Tambah/kurangi poin. Tahap tidak pernah turun karena poin. Mengembalikan tahap baru jika naik. |
| `currentAct()` | `src/systems/StorySystem.ts`:101 | Babak 1–4 dari kabar penting yang sudah didengar & keputusan. |
| `pendingNews()` | `src/systems/StorySystem.ts`:118 | Kabar yang siap disampaikan hari ini (belum pernah diterima, hari & syarat terpenuhi). |
| `receiveNews()` | `src/systems/StorySystem.ts`:131 | Kabar diterima (masuk log sebagai belum dibaca). |
| `readNews()` | `src/systems/StorySystem.ts`:137 | Tandai kabar dibaca. Mengembalikan true jika kabar ini membuka keputusan. |
| `unreadNews()` | `src/systems/StorySystem.ts`:145 | — |
| `unreadImportant()` | `src/systems/StorySystem.ts`:149 | — |
| `newsLog()` | `src/systems/StorySystem.ts`:154 | Kabar yang sudah diterima, terbaru dulu (belum dibaca paling atas). |
| `summarizeStale()` | `src/systems/StorySystem.ts`:161 | Kabar yang lewat 5 hari tanpa dibaca menjadi ringkasan. Mengembalikan id yang diringkas. |
| `planVisits()` | `src/systems/StorySystem.ts`:187 | Jadwal kunjungan pelanggan bernama hari ini (deterministik per hari). Pembicara kabar yang siap pasti mampir; yang lain mampir sesuai peluang. Maksimal satu kabar per pem |
| `namedArrived()` | `src/systems/StorySystem.ts`:202 | Pelanggan bernama tiba: kabar yang dibawa masuk log. |
| `canTalkToday()` | `src/systems/StorySystem.ts`:209 | — |
| `talkContent()` | `src/systems/StorySystem.ts`:221 | Isi obrolan saat gelembung diketuk: kabar belum dibaca dari pembicara ini, atau obrolan ringan. |
| `applyTalk()` | `src/systems/StorySystem.ts`:236 | Selesai mengobrol: kabar dibaca, +1 poin (sekali sehari per pelanggan). |
| `applyNamedService()` | `src/systems/StorySystem.ts`:254 | Pelanggan bernama dilayani: puas (+1) dan menu favorit tersedia (+1). |
| `applyNamedWalkAway()` | `src/systems/StorySystem.ts`:265 | Pelanggan bernama pergi tanpa dilayani. |
| `chapterMet()` | `src/systems/StorySystem.ts`:274 | Syarat tiap bab (selain bab 1 yang terbuka sejak awal). |
| `isChapterOpen()` | `src/systems/StorySystem.ts`:298 | — |
| `unseenChapters()` | `src/systems/StorySystem.ts`:302 | — |
| `decisionAvailable()` | `src/systems/StorySystem.ts`:308 | ---------- keputusan & akhir ---------- |
| `choiceBlocker()` | `src/systems/StorySystem.ts`:312 | — |
| `applyChoice()` | `src/systems/StorySystem.ts`:331 | Terapkan keputusan hari ke-43. |
| `endingFor()` | `src/systems/StorySystem.ts`:365 | Akhir yang dicapai dari keputusan, bab buku, dan hubungan. |
| `refreshStory()` | `src/systems/StorySystem.ts`:382 | Dipanggil setelah setiap aksi: bab terbuka, ringkasan 5 hari, dan akhir cerita. |
| `markChapterSeen()` | `src/systems/StorySystem.ts`:399 | — |
| `namedById()` | `src/data/story.ts`:114 | — |
| `newsById()` | `src/data/story.ts`:142 | — |
| `endingById()` | `src/data/story.ts`:158 | — |
| `choiceById()` | `src/data/story.ts`:159 | — |
| `storyBadgeCount()` | `src/ui/StoryPanel.ts`:34 | Jumlah untuk lencana HUD: kabar belum dibaca + bab baru + keputusan menunggu. |
| `openStoryPanel()` | `src/ui/StoryPanel.ts`:42 | — |
| `isDialogueOpen()` | `src/ui/DialoguePanel.ts`:42 | — |
| `portraitUrl()` | `src/ui/DialoguePanel.ts`:46 | — |
| `openDialogue()` | `src/ui/DialoguePanel.ts`:50 | — |
| `heartRow()` | `src/ui/DialoguePanel.ts`:227 | Deretan hati: merah = terisi, hitam bergaris tepi = belum. |
| `closeDialogue()` | `src/ui/DialoguePanel.ts`:244 | Tutup paksa (mis. saat scene dihancurkan). |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.run()` | src/systems/GameActions.ts:91 | — |
| `ctx.actions.serveCustomer()` | src/systems/GameActions.ts:173 | `jual` |
| `ctx.actions.customerWalkedAway()` | src/systems/GameActions.ts:188 | `pelanggan-pergi` |
| `ctx.actions.storyArrive()` | src/systems/GameActions.ts:349 | `cerita-tiba` |
| `ctx.actions.storyTalk()` | src/systems/GameActions.ts:446 | `cerita-obrol` |
| `ctx.actions.readNews()` | src/systems/GameActions.ts:458 | `cerita-baca` |
| `ctx.actions.chooseEnding()` | src/systems/GameActions.ts:462 | `cerita-keputusan` |
| `ctx.actions.markChapterSeen()` | src/systems/GameActions.ts:469 | `cerita-bab` |

### Event di file fitur

- on `state:changed` — `src/ui/StoryPanel.ts`:264
- addEventListener `click` — `src/ui/DialoguePanel.ts`:104
- removeEventListener `keydown` — `src/ui/DialoguePanel.ts`:162
- addEventListener `click` — `src/ui/DialoguePanel.ts`:209
- addEventListener `keydown` — `src/ui/DialoguePanel.ts`:214

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
