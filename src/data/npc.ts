import residentsRawBase from './npcResidents.json';
import residentsRawEn from '../i18n/en/data/npcResidents.json';
import dialogueRawBase from './npcDialogue.json';
import dialogueRawEn from '../i18n/en/data/npcDialogue.json';
import { localizeData } from '../i18n/i18n';

/**
 * Warga kampung yang bisa diajak bicara (Milestone 5) & database obrolan mereka.
 * Teks Indonesia di `src/data/npc*.json`, terjemahan Inggris per `id` di `src/i18n/en/data/`.
 * Obrolan tidak pernah memengaruhi ekonomi; hanya cerita & suasana.
 */

export type PersonalityId = 'ramah' | 'pendiam' | 'penggosip' | 'pengeluh' | 'humoris' | 'filsuf' | 'penganut_teori' | 'skeptis' | 'sok_tahu' | 'perantau';
export type DialogueCategory = 'daily' | 'angkringan' | 'gossip' | 'humor' | 'conspiracy' | 'weather' | 'event' | 'location' | 'returning';

export interface ResidentDef {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  /** Tampilan pelanggan `<tipe>_<indeks palet>`; warga muncul sebagai pelanggan dengan tampilan ini. */
  readonly look: string;
  readonly personality: PersonalityId;
  /** Kategori obrolan favorit (lebih sering muncul). */
  readonly topics: readonly DialogueCategory[];
}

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
  /** Hanya untuk warga yang kembali setelah obrolan di hari sebelumnya. */
  readonly returning?: boolean;
}

export interface DialogueResponse {
  readonly id: string;
  /** Jawaban pemain (tombol). */
  readonly text: string;
  /** Balasan warga. */
  readonly lines: readonly string[];
}

export interface DialogueEntry {
  readonly id: string;
  readonly category: DialogueCategory;
  /** Kepribadian yang boleh mengucapkan ini (kosong = semua). */
  readonly personality: readonly PersonalityId[];
  /** Topik singkat, dipakai warga saat mengingat obrolan ("{lastTopic}"). */
  readonly label: string;
  /** Hari sebelum obrolan ini boleh muncul lagi (siapa pun warganya). */
  readonly cooldownDays: number;
  readonly conditions?: DialogueConditions;
  readonly lines: readonly string[];
  readonly responses?: readonly DialogueResponse[];
}

const residentsRaw = localizeData(residentsRawBase, residentsRawEn) as unknown as {
  personalities: { id: PersonalityId; label: string }[];
  residents: ResidentDef[];
};
const dialogueRaw = localizeData(dialogueRawBase, dialogueRawEn) as unknown as { dialogues: DialogueEntry[] };

export const PERSONALITIES: readonly { readonly id: PersonalityId; readonly label: string }[] = residentsRaw.personalities;
export const RESIDENTS: readonly ResidentDef[] = residentsRaw.residents;
export const DIALOGUES: readonly DialogueEntry[] = dialogueRaw.dialogues;

const residentById = new Map(RESIDENTS.map((r) => [r.id, r]));
const dialogueById = new Map(DIALOGUES.map((d) => [d.id, d]));

export function residentDef(id: string): ResidentDef | undefined {
  return residentById.get(id);
}

export function dialogueDef(id: string): DialogueEntry | undefined {
  return dialogueById.get(id);
}
