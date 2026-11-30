import gardiRawBase from './gardiStory.json';
import gardiRawEn from '../i18n/en/data/gardiStory.json';
import { localizeData } from '../i18n/i18n';

// Teks data dalam bahasa aktif (tumpangan terjemahan Inggris di src/i18n/en/data/).
const raw = localizeData(gardiRawBase, gardiRawEn);

/**
 * Data side story "Angkringan Terakhir: Gardi Widjaya" (0.25.0).
 *
 * Lima babak tentang NPC ODGJ (id internal tetap `odgj`). Babak dimainkan sebagai dialog setelah minigame
 * ODGJ berhasil; babak 2–5 butuh satu petunjuk dari kabar kampung (`clues`, dibawa pelanggan bernama lewat
 * sistem kabar yang sama dengan cerita Dapur Kardi). Logika ada di `systems/GardiStorySystem.ts`.
 */

export const GARDI_ACT_COUNT = 5;

/** Satu bagian naskah: kalimat Gardi (narasi dalam kurung) atau kalimat pemain (tombol jawaban). */
export type GardiScriptPart = { readonly speaker: 'gardi'; readonly lines: readonly string[] } | { readonly speaker: 'player'; readonly text: string };

export interface GardiActDef {
  readonly id: number;
  readonly title: string;
  /** Petunjuk (id kabar) yang harus sudah didengar sebelum babak ini bisa berjalan. */
  readonly clue: string | null;
  /** Arahan halus di catatan saat babak ini belum bisa berjalan. */
  readonly condition: string;
  /** Ringkasan di catatan setelah babak selesai. */
  readonly summary: string;
  readonly script: readonly GardiScriptPart[];
  /** Kalimat pembuka pengganti bila dialog terjadi sebelum menit tertentu (mis. "sebentar lagi jam sepuluh"). */
  readonly early: { readonly beforeMinute: number; readonly lines: readonly string[] } | null;
}

export interface GardiClueDef {
  readonly id: string;
  /** Babak yang dibuka petunjuk ini (petunjuk datang setelah babak sebelumnya selesai). */
  readonly forAct: number;
  readonly speaker: string;
  readonly icon: string;
  readonly title: string;
  readonly lines: readonly string[];
  readonly summary: string;
  /** Isi petunjuk di catatan (foto, catatan resep, dst.). */
  readonly description: string;
}

function fail(msg: string): never {
  throw new Error(`Data cerita Gardi tidak valid: ${msg}`);
}

const nameOf = (id: string): string => raw.names.find((n) => n.id === id)?.name ?? fail(`nama ${id}`);

export const GARDI_NAMES = {
  unknown: nameOf('unknown'),
  known: nameOf('known'),
  full: nameOf('full'),
  wife: nameOf('wife'),
} as const;

export const GARDI_TITLE: string = raw.title;
export const GARDI_FULL_TITLE = `${raw.title}: ${GARDI_NAMES.full}`;
export const GARDI_DESCRIPTION: string = raw.description;
export const GARDI_EPILOGUE: string = raw.epilogue[0]?.text ?? '';
/** Makanan kesukaan Laras: resep yang benar-benar ada di game. */
export const GARDI_FAVORITE_RECIPE: string = raw.favoriteRecipe;
/** Babak tempat nama asli Gardi terungkap. */
export const GARDI_REVEAL_ACT: number = raw.revealAct;

function parseClues(): GardiClueDef[] {
  const ids = new Set<string>();
  return raw.clues.map((c) => {
    if (ids.has(c.id)) fail(`petunjuk ganda ${c.id}`);
    ids.add(c.id);
    if (!Number.isInteger(c.forAct) || c.forAct < 2 || c.forAct > GARDI_ACT_COUNT) fail(`${c.id}: forAct harus 2–${GARDI_ACT_COUNT}`);
    if (!c.lines.length || !c.summary || !c.description || !c.title) fail(`${c.id}: teks kosong`);
    return { ...c };
  });
}

export const GARDI_CLUES: readonly GardiClueDef[] = parseClues();

function parseActs(): GardiActDef[] {
  const acts = raw.acts.map((a, i) => {
    if (a.id !== i + 1) fail(`babak harus berurutan 1–${GARDI_ACT_COUNT} (ditemukan ${a.id})`);
    const script = a.script.map((p) => {
      const part = p as { speaker: string; lines?: string[]; text?: string };
      if (part.speaker === 'gardi' && part.lines?.length) return { speaker: 'gardi' as const, lines: part.lines };
      if (part.speaker === 'player' && part.text) return { speaker: 'player' as const, text: part.text };
      return fail(`babak ${a.id}: bagian naskah tidak valid`);
    });
    if (script[0]?.speaker !== 'gardi') fail(`babak ${a.id}: naskah harus dibuka oleh Gardi`);
    if (script.at(-1)?.speaker !== 'gardi') fail(`babak ${a.id}: naskah harus ditutup oleh Gardi`);
    const clue = a.clue ?? null;
    if (a.id === 1 && clue) fail('babak 1 tidak butuh petunjuk');
    if (a.id > 1 && !GARDI_CLUES.some((c) => c.id === clue && c.forAct === a.id)) fail(`babak ${a.id}: petunjuk ${String(clue)} tidak ada`);
    const early = (a as { early?: { beforeMinute: number; lines: string[] } }).early;
    return { id: a.id, title: a.title, clue, condition: a.condition, summary: a.summary, script, early: early ? { beforeMinute: early.beforeMinute, lines: early.lines } : null };
  });
  if (acts.length !== GARDI_ACT_COUNT) fail(`harus ada ${GARDI_ACT_COUNT} babak`);
  return acts;
}

export const GARDI_ACTS: readonly GardiActDef[] = parseActs();

export function gardiActById(id: number): GardiActDef {
  return GARDI_ACTS.find((a) => a.id === id) ?? fail(`babak ${id}`);
}

export function gardiClueById(id: string): GardiClueDef | undefined {
  return GARDI_CLUES.find((c) => c.id === id);
}
