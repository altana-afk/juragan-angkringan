import { localizeData } from '../i18n/i18n';

/**
 * Warga kampung yang bisa diajak bicara (Milestone 5).
 *
 * Setiap warga punya file sendiri di `src/data/residents/<id>.json`: profil + semua obrolannya.
 * Obrolan hanya diucapkan oleh pemiliknya, jadi tidak ada lagi kalimat yang "salah mulut".
 * Terjemahan Inggris ada di `src/i18n/en/data/residents/<id>.json` (dicocokkan per `id`).
 * Menambah warga = menambah satu file; tidak perlu mengubah kode. Panduan: `src/data/residents/README.md`.
 * Obrolan tidak pernah memengaruhi ekonomi; hanya cerita & suasana.
 */

export type Gender = 'm' | 'f';

export const DIALOGUE_CATEGORIES = ['daily', 'angkringan', 'gossip', 'humor', 'conspiracy', 'weather', 'event', 'location', 'returning'] as const;
export type DialogueCategory = (typeof DIALOGUE_CATEGORIES)[number];

export interface DialogueConditions {
  readonly weather?: readonly string[];
  /** Menit jam permainan paling awal (jam lewat tengah malam = 1440+). */
  readonly after?: number;
  readonly before?: number;
  /** Id lokasi/peta. */
  readonly locations?: readonly string[];
  /** Id event harian. */
  readonly event?: readonly string[];
  readonly weekend?: boolean;
  /** Tanggal 25 ke atas (akhir bulan). */
  readonly monthEnd?: boolean;
  /** Angkringan sedang ramai (true) / sepi (false). */
  readonly busy?: boolean;
  /** Punya Si Belang (true) / belum (false). */
  readonly pet?: boolean;
  /** Upgrade tertentu dimiliki. */
  readonly upgrade?: string;
  /** Punya cabang yang buka. */
  readonly branches?: boolean;
  /** Warga ini sudah pernah diajak bicara minimal n kali. */
  readonly minTalks?: number;
  /** Hanya saat warga kembali setelah obrolan di hari sebelumnya (sapaan "ingat"). */
  readonly returning?: boolean;
}

export const DIALOGUE_CONDITION_KEYS: readonly (keyof DialogueConditions)[] = [
  'weather', 'after', 'before', 'locations', 'event', 'weekend', 'monthEnd', 'busy', 'pet', 'upgrade', 'branches', 'minTalks', 'returning',
];

export interface DialogueResponse {
  readonly id: string;
  /** Jawaban pemain (tombol). */
  readonly text: string;
  /** Balasan warga. */
  readonly lines: readonly string[];
}

export interface DialogueEntry {
  /** Unik di seluruh warga (dipakai di save). Untuk obrolan baru: `<idWarga>_<topik>`. */
  readonly id: string;
  readonly category: DialogueCategory;
  /** Topik singkat, dipakai warga saat mengingat obrolan ("{lastTopic}"). */
  readonly label: string;
  /** Hari sebelum obrolan ini boleh muncul lagi. */
  readonly cooldownDays: number;
  readonly conditions?: DialogueConditions;
  readonly lines: readonly string[];
  readonly responses?: readonly DialogueResponse[];
}

export interface ResidentDef {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly gender: Gender;
  /** Tampilan pelanggan `<tipe>_<indeks palet>`; warga muncul sebagai pelanggan dengan tampilan ini. */
  readonly look: string;
  /** Catatan kepribadian untuk penulis (tidak tampil di game). */
  readonly personality: readonly string[];
  /** Catatan latar belakang untuk penulis (tidak tampil di game). */
  readonly about: string;
  /** Semua obrolan milik warga ini. */
  readonly dialogues: readonly DialogueEntry[];
}

const BASE_FILES = import.meta.glob<ResidentDef>('./residents/*.json', { eager: true, import: 'default' });
const EN_FILES = import.meta.glob<unknown>('../i18n/en/data/residents/*.json', { eager: true, import: 'default' });

const fileName = (p: string): string => p.slice(p.lastIndexOf('/') + 1);
const enByFile = new Map(Object.entries(EN_FILES).map(([p, v]) => [fileName(p), v]));

/** Urut nama file supaya urutan tetap sama di semua mesin. */
export const RESIDENTS: readonly ResidentDef[] = Object.keys(BASE_FILES)
  .sort((a, b) => fileName(a).localeCompare(fileName(b)))
  .map((p) => localizeData(BASE_FILES[p] as ResidentDef, enByFile.get(fileName(p))));

/** Semua obrolan dari semua warga (untuk mencari obrolan dari id di save). */
export const DIALOGUES: readonly DialogueEntry[] = RESIDENTS.flatMap((r) => r.dialogues);

const residentById = new Map(RESIDENTS.map((r) => [r.id, r]));
const dialogueById = new Map(DIALOGUES.map((d) => [d.id, d]));
const ownerByDialogue = new Map(RESIDENTS.flatMap((r) => r.dialogues.map((d) => [d.id, r.id] as const)));

export function residentDef(id: string): ResidentDef | undefined {
  return residentById.get(id);
}

export function dialogueDef(id: string): DialogueEntry | undefined {
  return dialogueById.get(id);
}

/** Id warga pemilik obrolan ini. */
export function dialogueOwner(id: string): string | undefined {
  return ownerByDialogue.get(id);
}
