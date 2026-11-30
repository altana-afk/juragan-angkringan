import type { GameState, GardiStoryState } from '../core/GameState';
import { GARDI_ACT_COUNT, GARDI_ACTS, GARDI_CLUES, GARDI_NAMES, GARDI_REVEAL_ACT, gardiActById, type GardiActDef, type GardiClueDef } from '../data/gardi';
import { isHeard } from './StorySystem';
import { GameRuleError } from './rules';
import { tr } from '../i18n/i18n';

/**
 * Side story "Angkringan Terakhir: Gardi Widjaya" (0.25.0), tanpa Phaser sehingga bisa diuji di Node.
 *
 * - Prasyarat mutlak: cerita Dapur Kardi selesai (`story.ending` terisi). Statusnya tidak diduplikasi.
 * - NPC ODGJ (id internal `odgj`) tetap datang, menjalankan minigame, dan pergi jam 22.00 seperti biasa.
 *   Jadwal, minigame, dan hadiahnya tidak diubah oleh cerita ini.
 * - Setelah minigame ODGJ berhasil, `nextGardiScene` memberi tahu babak yang boleh diputar (maks. satu per hari).
 * - Babak 2–5 butuh petunjuk dari kabar kampung (kanal yang sama dengan cerita Dapur Kardi).
 * - Babak tercatat selesai hanya lewat `completeGardiScene`, dipanggil setelah dialog ditutup sampai akhir.
 */

export function isGardiUnlocked(state: Readonly<GameState>): boolean {
  return state.story.ending !== null;
}

export function gardiState(state: Readonly<GameState>): GardiStoryState {
  return state.gardi;
}

export function isGardiDone(state: Readonly<GameState>): boolean {
  return state.gardi.done;
}

/** Petunjuk sudah ditemukan = kabarnya sudah didengar (dibaca atau diringkas dari warga). */
export function isClueFound(state: Readonly<GameState>, clueId: string): boolean {
  return state.gardi.clues[clueId] !== undefined || isHeard(state, clueId);
}

/** Babak aktif (berikutnya yang akan diputar), atau null jika belum terbuka / sudah selesai. */
export function activeGardiAct(state: Readonly<GameState>): GardiActDef | null {
  if (!isGardiUnlocked(state) || state.gardi.done) return null;
  return gardiActById(state.gardi.act + 1);
}

export type GardiBlocker = 'locked' | 'done' | 'clue' | 'same-day' | null;

/** Alasan babak aktif belum bisa diputar hari ini (null = siap). */
export function gardiBlocker(state: Readonly<GameState>): GardiBlocker {
  if (!isGardiUnlocked(state)) return 'locked';
  const g = state.gardi;
  if (g.done) return 'done';
  const day = state.calendar.day;
  // Satu dialog cerita per hari (ODGJ paling banyak datang sekali sehari), dan babak berikutnya baru
  // berjalan di hari lain setelah babak sebelumnya selesai.
  if (g.lastSceneDay === day || (g.act > 0 && (g.actDays[g.act] ?? 0) >= day)) return 'same-day';
  const act = gardiActById(g.act + 1);
  if (act.clue && !isClueFound(state, act.clue)) return 'clue';
  return null;
}

/** Babak yang diputar setelah minigame ODGJ selesai hari ini, atau null (lanjut perilaku normal). */
export function nextGardiScene(state: Readonly<GameState>): GardiActDef | null {
  return gardiBlocker(state) === null ? activeGardiAct(state) : null;
}

/** Nama yang dipakai di panel dialog & catatan: belum dikenal sampai babak pengungkapan selesai. */
export function gardiDisplayName(state: Readonly<GameState>, forAct?: number): string {
  const known = (forAct !== undefined ? forAct > GARDI_REVEAL_ACT : state.gardi.act >= GARDI_REVEAL_ACT);
  return known ? GARDI_NAMES.known : GARDI_NAMES.unknown;
}

/**
 * Dipanggil di setiap aksi (bersama refreshStory): catat hari cerita terbuka dan petunjuk yang sudah didengar.
 * Idempoten, jadi memuat ulang save berkali-kali tidak menggandakan apa pun.
 */
export function refreshGardi(draft: GameState): { unlocked: boolean; clues: string[] } {
  const g = draft.gardi;
  let unlocked = false;
  if (isGardiUnlocked(draft) && g.unlockedDay === 0) {
    g.unlockedDay = draft.calendar.day;
    unlocked = true;
  }
  const clues: string[] = [];
  for (const c of GARDI_CLUES) {
    if (g.clues[c.id] === undefined && isHeard(draft, c.id)) {
      g.clues[c.id] = draft.calendar.day;
      clues.push(c.id);
    }
  }
  return { unlocked, clues };
}

/** Dialog babak `act` sudah ditampilkan sampai akhir: catat selesai. Tidak bisa dicatat dua kali. */
export function completeGardiScene(draft: GameState, act: number): GardiActDef {
  const next = nextGardiScene(draft);
  if (!next || next.id !== act) throw new GameRuleError('gardi-scene', tr('Babak cerita ini belum bisa diselesaikan.'));
  const g = draft.gardi;
  g.act = act;
  g.actDays[act] = draft.calendar.day;
  g.lastSceneDay = draft.calendar.day;
  g.done = act >= GARDI_ACT_COUNT;
  return next;
}

// ---------- naskah → urutan panel dialog ----------

/** Satu panel dialog: kalimat Gardi, lalu (opsional) satu jawaban pemain sebagai tombol. */
export interface GardiBeat {
  readonly lines: readonly string[];
  readonly reply: string | null;
}

/**
 * Ubah naskah babak menjadi urutan "kalimat Gardi → jawaban pemain". Pembuka diganti versi `early`
 * bila dialog terjadi sebelum menit tertentu (mis. "Sebentar lagi jam sepuluh..." di babak 5).
 */
export function gardiBeats(act: GardiActDef, clockMinutes: number): GardiBeat[] {
  const beats: GardiBeat[] = [];
  let lines: string[] = [];
  act.script.forEach((part, i) => {
    if (part.speaker === 'gardi') {
      const text = i === 0 && act.early && clockMinutes < act.early.beforeMinute ? act.early.lines : part.lines;
      lines.push(...text);
      return;
    }
    beats.push({ lines, reply: part.text });
    lines = [];
  });
  if (lines.length) beats.push({ lines, reply: null });
  return beats;
}

// ---------- catatan (tab di Kabar Kampung) ----------

export interface GardiJournalAct {
  readonly act: GardiActDef;
  readonly done: boolean;
  readonly day: number | null;
}

export interface GardiJournal {
  readonly visible: boolean;
  readonly acts: readonly GardiJournalAct[];
  readonly clues: readonly { clue: GardiClueDef; day: number }[];
  /** Arahan halus untuk babak aktif (null jika selesai). */
  readonly hint: string | null;
  readonly done: boolean;
}

/**
 * Isi catatan cerita Gardi. Tab baru tampil setelah babak 1 selesai, supaya tidak ada petunjuk sebelum
 * pemain bertemu ceritanya sendiri.
 */
export function gardiJournal(state: Readonly<GameState>): GardiJournal {
  const g = state.gardi;
  const visible = isGardiUnlocked(state) && g.act >= 1;
  const acts = GARDI_ACTS.map((act) => ({ act, done: act.id <= g.act, day: g.actDays[act.id] ?? null }));
  const clues = GARDI_CLUES.filter((c) => isClueFound(state, c.id)).map((clue) => ({ clue, day: g.clues[clue.id] ?? state.calendar.day }));
  const active = activeGardiAct(state);
  return { visible, acts, clues, hint: active ? active.condition : null, done: g.done };
}
