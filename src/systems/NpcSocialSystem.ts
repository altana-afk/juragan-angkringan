import { createNpcSocialState, type GameState, type NpcSocialState } from '../core/GameState';
import { GUEST_RESIDENT_IDS } from '../config/luckyExclusives';
import { RESIDENTS, dialogueDef, type DialogueEntry, type ResidentDef } from '../data/npc';
import { hashString, type SeededRandom } from '../utils/random';

/**
 * Obrolan warga (Milestone 5). Murni & tanpa efek ekonomi:
 * memilih warga untuk rombongan, memilih salah satu obrolan miliknya yang cocok dengan suasana,
 * dan mencatat riwayat (cooldown & ingatan).
 */

export const NPC_RECENT_LIMIT = 60;
export const NPC_RESIDENT_LIMIT = 24;

export { createNpcSocialState };

/** Keadaan sekitar yang dipakai untuk menyaring obrolan. */
export interface NpcContext {
  readonly day: number;
  readonly clock: number;
  readonly weather: string;
  readonly mapId: string;
  readonly eventId: string | null;
  readonly weekend: boolean;
  readonly monthEnd: boolean;
  readonly busy: boolean;
  readonly pet: boolean;
  readonly upgrades: readonly string[];
  readonly branches: boolean;
}

/**
 * Warga untuk rombongan acak, berdasarkan tampilan pemimpin rombongan (tipe + palet) agar wajah & nama selalu cocok.
 * Tampilan dengan dua warga dipilih bergantian secara deterministik dari hari & id rombongan.
 * Warga tamu (hadiah khas Lucky Box) hanya ikut dipilih bila id-nya ada di `guests` (sudah dimiliki).
 */
export function residentFor(typeId: string, paletteIndex: number, day: number, groupId: number, guests: readonly string[] = []): ResidentDef | null {
  const look = `${typeId}_${paletteIndex}`;
  const list = RESIDENTS.filter((r) => r.look === look && (!GUEST_RESIDENT_IDS.includes(r.id) || guests.includes(r.id)));
  if (list.length === 0) return null;
  return list[hashString(`${day}-${groupId}-${look}`) % list.length] ?? null;
}

/** Rombongan bisa diajak bicara saat antre atau sedang makan; tidak saat memesan, berjalan ke kursi, atau pergi. */
export function canChatState(groupState: string): boolean {
  return groupState === 'queueing' || groupState === 'eating';
}

function onCooldown(social: NpcSocialState, entry: DialogueEntry, day: number): boolean {
  return social.recent.some((r) => r.id === entry.id && day - r.day < entry.cooldownDays);
}

/** Obrolan milik warga ini cocok dengan keadaan sekarang? */
export function dialogueFits(entry: DialogueEntry, resident: ResidentDef, ctx: NpcContext, social: NpcSocialState): boolean {
  const memory = social.residents[resident.id];
  const c = entry.conditions ?? {};
  if (c.returning !== undefined) {
    const returning = !!memory && memory.talks > 0 && memory.lastDay < ctx.day && !!dialogueDef(memory.lastTopic);
    if (c.returning !== returning) return false;
  }
  if (c.weather && !c.weather.includes(ctx.weather)) return false;
  if (c.after !== undefined && ctx.clock < c.after) return false;
  if (c.before !== undefined && ctx.clock >= c.before) return false;
  if (c.locations && !c.locations.includes(ctx.mapId)) return false;
  if (c.event && (!ctx.eventId || !c.event.includes(ctx.eventId))) return false;
  if (c.weekend !== undefined && c.weekend !== ctx.weekend) return false;
  if (c.monthEnd !== undefined && c.monthEnd !== ctx.monthEnd) return false;
  if (c.busy !== undefined && c.busy !== ctx.busy) return false;
  if (c.pet !== undefined && c.pet !== ctx.pet) return false;
  if (c.upgrade && !ctx.upgrades.includes(c.upgrade)) return false;
  if (c.branches !== undefined && c.branches !== ctx.branches) return false;
  if (c.minTalks !== undefined && (memory?.talks ?? 0) < c.minTalks) return false;
  return true;
}

/** Obrolan milik warga ini yang boleh dipilih sekarang (tanpa yang masih cooldown atau baru saja dibahas). */
export function availableDialogues(resident: ResidentDef, ctx: NpcContext, social: NpcSocialState): DialogueEntry[] {
  const last = social.residents[resident.id]?.lastTopic;
  return resident.dialogues.filter((d) => d.id !== last && !onCooldown(social, d, ctx.day) && dialogueFits(d, resident, ctx, social));
}

/** Bobot: obrolan yang hanya cocok dengan suasana tertentu (cuaca, event, lokasi, dst.) lebih sering muncul saat suasananya pas. */
export function dialogueWeight(entry: DialogueEntry): number {
  const c = entry.conditions ?? {};
  if (c.weather || c.event || c.locations || c.upgrade || c.after !== undefined || c.monthEnd || c.branches) return 2.5;
  return 1;
}

export function pickDialogue(resident: ResidentDef, ctx: NpcContext, social: NpcSocialState, rng: SeededRandom): DialogueEntry | null {
  const all = availableDialogues(resident, ctx, social);
  // Warga yang kembali selalu menyapa dengan mengingat obrolan sebelumnya lebih dulu.
  const returning = all.filter((d) => d.category === 'returning');
  const list = returning.length ? returning : all;
  if (list.length === 0) return null;
  return rng.weightedPick(list.map((item) => ({ item, weight: dialogueWeight(item) })));
}

/** Warga punya cerita baru (belum diajak bicara hari ini & ada obrolan yang cocok)? Dipakai untuk gelembung "…". */
export function hasNewTopic(resident: ResidentDef, ctx: NpcContext, social: NpcSocialState): boolean {
  if (social.residents[resident.id]?.lastDay === ctx.day) return false;
  return availableDialogues(resident, ctx, social).length > 0;
}

/** Isi {lastTopic} & {place} di baris obrolan. */
export function fillLines(lines: readonly string[], vars: { readonly lastTopic?: string; readonly place?: string }): string[] {
  return lines.map((l) => l.replace(/\{lastTopic\}/g, vars.lastTopic ?? '').replace(/\{place\}/g, vars.place ?? ''));
}

/** Catat obrolan (dipanggil lewat GameActions). Riwayat dibatasi supaya save tetap kecil. */
export function recordTalk(draft: GameState, residentId: string, dialogueId: string): void {
  const day = draft.calendar.day;
  const social = draft.npcSocial;
  social.recent.push({ id: dialogueId, day });
  if (social.recent.length > NPC_RECENT_LIMIT) social.recent.splice(0, social.recent.length - NPC_RECENT_LIMIT);
  const prev = social.residents[residentId];
  // Obrolan "mengingat" tidak menggantikan topik yang diingat.
  const entry = dialogueDef(dialogueId);
  const lastTopic = entry?.category === 'returning' && prev ? prev.lastTopic : dialogueId;
  social.residents[residentId] = { lastTopic, talks: (prev?.talks ?? 0) + 1, lastDay: day };
  const ids = Object.keys(social.residents);
  if (ids.length > NPC_RESIDENT_LIMIT) {
    ids.sort((a, b) => (social.residents[a]?.lastDay ?? 0) - (social.residents[b]?.lastDay ?? 0));
    for (const id of ids.slice(0, ids.length - NPC_RESIDENT_LIMIT)) delete social.residents[id];
  }
}

/** Rapikan data obrolan dari save (lama / rusak) tanpa membuang yang valid. */
export function sanitizeNpcSocial(raw: unknown): NpcSocialState {
  const out = createNpcSocialState();
  if (typeof raw !== 'object' || raw === null) return out;
  const r = raw as { recent?: unknown; residents?: unknown };
  if (Array.isArray(r.recent)) {
    for (const e of r.recent.slice(-NPC_RECENT_LIMIT)) {
      if (e && typeof e === 'object' && typeof (e as { id?: unknown }).id === 'string' && Number.isFinite((e as { day?: unknown }).day)) {
        out.recent.push({ id: (e as { id: string }).id, day: (e as { day: number }).day });
      }
    }
  }
  if (r.residents && typeof r.residents === 'object') {
    for (const [id, v] of Object.entries(r.residents as Record<string, unknown>).slice(0, NPC_RESIDENT_LIMIT)) {
      const m = v as { lastTopic?: unknown; talks?: unknown; lastDay?: unknown } | null;
      if (m && typeof m.lastTopic === 'string' && Number.isFinite(m.talks) && Number.isFinite(m.lastDay)) {
        out.residents[id] = { lastTopic: m.lastTopic, talks: m.talks as number, lastDay: m.lastDay as number };
      }
    }
  }
  return out;
}
