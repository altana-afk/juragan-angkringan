import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createInitialState, type GameState } from '../src/core/GameState';
import { CUSTOMER_TYPES } from '../src/data/customers';
import { DIALOGUES, PERSONALITIES, RESIDENTS, residentDef, type DialogueEntry } from '../src/data/npc';
import {
  availableDialogues, canChatState, dialogueFits, fillLines, hasNewTopic, NPC_RECENT_LIMIT, NPC_RESIDENT_LIMIT, pickDialogue, recordTalk, residentFor, sanitizeNpcSocial, type NpcContext,
} from '../src/systems/NpcSocialSystem';
import { migrateSave, SAVE_VERSION } from '../src/systems/SaveSystem';
import { SeededRandom } from '../src/utils/random';

const ctx = (over: Partial<NpcContext> = {}): NpcContext => ({
  day: 10, clock: 20 * 60, weather: 'cerah', mapId: 'main-street', eventId: null, weekend: false, monthEnd: false,
  busy: false, pet: false, upgrades: [], branches: false, ...over,
});
const state = (): GameState => {
  const s = createInitialState();
  s.calendar.day = 10;
  return s;
};
const res = (id: string) => residentDef(id)!;
const CONDITION_KEYS = ['weather', 'after', 'before', 'locations', 'event', 'weekend', 'monthEnd', 'busy', 'pet', 'upgrade', 'branches', 'minTalks', 'returning'];

describe('data warga & obrolan', () => {
  it('24 warga, 10 kepribadian (semua terpakai), tampilan sesuai tipe & palet pelanggan', () => {
    expect(RESIDENTS).toHaveLength(24);
    expect(PERSONALITIES).toHaveLength(10);
    const used = new Set(RESIDENTS.map((r) => r.personality));
    for (const p of PERSONALITIES) expect(used.has(p.id), p.id).toBe(true);
    const looks = new Set(CUSTOMER_TYPES.flatMap((t) => t.palettes.map((_, i) => `${t.id}_${i}`)));
    for (const r of RESIDENTS) expect(looks.has(r.look), r.id).toBe(true);
    // Setiap tampilan pelanggan acak punya minimal satu warga.
    for (const l of looks) expect(RESIDENTS.some((r) => r.look === l), l).toBe(true);
    expect(new Set(RESIDENTS.map((r) => r.id)).size).toBe(24);
  });

  it('obrolan: ≥110 entri, id unik, kepribadian & kondisi valid, maks 3 jawaban', () => {
    expect(DIALOGUES.length).toBeGreaterThanOrEqual(110);
    expect(new Set(DIALOGUES.map((d) => d.id)).size).toBe(DIALOGUES.length);
    const pers = new Set(PERSONALITIES.map((p) => p.id));
    for (const d of DIALOGUES) {
      for (const p of d.personality) expect(pers.has(p), `${d.id}:${p}`).toBe(true);
      for (const k of Object.keys(d.conditions ?? {})) expect(CONDITION_KEYS, `${d.id}:${k}`).toContain(k);
      expect((d.responses ?? []).length).toBeLessThanOrEqual(3);
      expect(d.lines.length).toBeGreaterThan(0);
      expect(d.cooldownDays).toBeGreaterThan(0);
      for (const l of [...d.lines, ...(d.responses ?? []).flatMap((r) => [r.text, ...r.lines])]) {
        for (const m of l.match(/\{[a-zA-Z]+\}/g) ?? []) expect(['{lastTopic}', '{place}']).toContain(m);
      }
    }
  });

  it('teori konspirasi fiktif: ada yang percaya, yang membantah, dan bisa dijawab pemain', () => {
    const kon = DIALOGUES.filter((d) => d.category === 'conspiracy');
    expect(kon.length).toBeGreaterThanOrEqual(25);
    expect(kon.some((d) => d.personality.includes('penganut_teori'))).toBe(true);
    expect(kon.filter((d) => d.personality.includes('skeptis')).length).toBeGreaterThanOrEqual(4);
    expect(kon.filter((d) => (d.responses ?? []).length >= 2).length).toBeGreaterThanOrEqual(12);
  });

  it('setiap warga punya banyak bahan obrolan di malam biasa', () => {
    const s = state();
    for (const r of RESIDENTS) expect(availableDialogues(r, ctx(), s.npcSocial).length, r.id).toBeGreaterThanOrEqual(12);
  });

  it('tanpa tanda pisah panjang di teks dasar & Inggris', () => {
    for (const f of ['data/npcDialogue.json', 'data/npcResidents.json', 'i18n/en/data/npcDialogue.json', 'i18n/en/data/npcResidents.json']) {
      expect(readFileSync(join(__dirname, '..', 'src', f), 'utf8')).not.toContain('—');
    }
  });
});

describe('memilih warga & obrolan', () => {
  it('warga untuk rombongan: cocok dengan tampilan, tetap untuk hari & rombongan yang sama', () => {
    const a = residentFor('ojol', 1, 5, 12);
    expect(a?.look).toBe('ojol_1');
    expect(residentFor('ojol', 1, 5, 12)?.id).toBe(a?.id);
    expect(residentFor('tidak_ada', 0, 5, 12)).toBeNull();
    const seen = new Set<string>();
    for (let g = 0; g < 40; g++) seen.add(residentFor('ojol', 1, 3, g)!.id);
    expect(seen).toEqual(new Set(['ucok', 'rian']));
  });

  it('hanya bisa diajak bicara saat antre atau makan', () => {
    expect(canChatState('queueing')).toBe(true);
    expect(canChatState('eating')).toBe(true);
    for (const st of ['arriving', 'seating', 'ordering', 'leaving', 'gone']) expect(canChatState(st)).toBe(false);
  });

  it('kepribadian & kondisi disaring', () => {
    const s = state();
    const skeptic = res('nadia');
    const believerOnly = DIALOGUES.find((d) => d.id === 'kon_lampu_jalan') as DialogueEntry;
    expect(dialogueFits(believerOnly, skeptic, ctx(), s.npcSocial)).toBe(false);
    expect(dialogueFits(believerOnly, res('andre'), ctx(), s.npcSocial)).toBe(true);
    const rain = DIALOGUES.find((d) => d.id === 'cuaca_hujan') as DialogueEntry;
    expect(dialogueFits(rain, res('laras'), ctx({ weather: 'cerah' }), s.npcSocial)).toBe(false);
    expect(dialogueFits(rain, res('laras'), ctx({ weather: 'hujan' }), s.npcSocial)).toBe(true);
    const station = DIALOGUES.find((d) => d.id === 'lok_stasiun') as DialogueEntry;
    expect(dialogueFits(station, res('laras'), ctx({ mapId: 'stasiun' }), s.npcSocial)).toBe(true);
    expect(dialogueFits(station, res('laras'), ctx(), s.npcSocial)).toBe(false);
    const late = DIALOGUES.find((d) => d.id === 'acara_larut') as DialogueEntry;
    expect(dialogueFits(late, res('fajar'), ctx({ clock: 25 * 60 }), s.npcSocial)).toBe(true);
    expect(dialogueFits(late, res('fajar'), ctx({ clock: 20 * 60 }), s.npcSocial)).toBe(false);
  });

  it('cooldown: obrolan yang baru muncul tidak muncul lagi sebelum waktunya', () => {
    const s = state();
    const entry = pickDialogue(res('laras'), ctx(), s.npcSocial, new SeededRandom(1))!;
    recordTalk(s, 'laras', entry.id);
    for (const r of RESIDENTS) expect(availableDialogues(r, ctx(), s.npcSocial).map((d) => d.id)).not.toContain(entry.id);
    expect(availableDialogues(res('dimas'), ctx({ day: 10 + entry.cooldownDays }), s.npcSocial).length).toBeGreaterThan(0);
  });

  it('warga yang kembali mengingat topik terakhir; hari yang sama tidak ada gelembung lagi', () => {
    const s = state();
    recordTalk(s, 'andre', 'kon_sinyal');
    expect(hasNewTopic(res('andre'), ctx(), s.npcSocial)).toBe(false);
    s.calendar.day = 12;
    const next = ctx({ day: 12 });
    expect(hasNewTopic(res('andre'), next, s.npcSocial)).toBe(true);
    const list = availableDialogues(res('andre'), next, s.npcSocial);
    expect(list.some((d) => d.category === 'returning')).toBe(true);
    expect(list.map((d) => d.id)).not.toContain('kon_sinyal');
    // Sapaan "kembali" selalu dipilih lebih dulu.
    for (let i = 0; i < 20; i++) expect(pickDialogue(res('andre'), next, s.npcSocial, new SeededRandom(i))?.category).toBe('returning');
    recordTalk(s, 'andre', 'ingat_teori');
    expect(s.npcSocial.residents.andre).toEqual({ lastTopic: 'kon_sinyal', talks: 2, lastDay: 12 });
    // Warga baru tidak pernah mendapat obrolan "kembali".
    expect(availableDialogues(res('kevin'), next, s.npcSocial).some((d) => d.category === 'returning')).toBe(false);
  });

  it('placeholder diisi', () => {
    expect(fillLines(['Soal {lastTopic} di {place}.'], { lastTopic: 'lampu jalan', place: 'Pinggir Pasar' })).toEqual(['Soal lampu jalan di Pinggir Pasar.']);
  });

  it('riwayat dibatasi (save tetap kecil)', () => {
    const s = state();
    for (let i = 0; i < 100; i++) {
      s.calendar.day = 10 + i;
      recordTalk(s, RESIDENTS[i % RESIDENTS.length]!.id, DIALOGUES[i % DIALOGUES.length]!.id);
      recordTalk(s, `orang-${i}`, 'daily_lelah');
    }
    expect(s.npcSocial.recent.length).toBe(NPC_RECENT_LIMIT);
    expect(Object.keys(s.npcSocial.residents).length).toBe(NPC_RESIDENT_LIMIT);
  });

  it('obrolan tidak mengubah uang, stok, popularitas, atau hal lain di luar riwayat obrolan', () => {
    const s = state();
    const before = JSON.parse(JSON.stringify({ ...s, npcSocial: null }));
    recordTalk(s, 'joko', 'hum_tahu');
    expect(JSON.parse(JSON.stringify({ ...s, npcSocial: null }))).toEqual(before);
  });
});

describe('save v14', () => {
  it('save v13 mendapat riwayat obrolan kosong; v14 tersimpan utuh', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(14);
    const raw = createInitialState() as unknown as Record<string, unknown>;
    delete raw.npcSocial;
    const loaded = migrateSave({ version: 13, savedAt: new Date().toISOString(), state: raw });
    expect(loaded.npcSocial).toEqual({ recent: [], residents: {} });
    recordTalk(loaded, 'dewi', 'gos_arisan');
    const again = migrateSave({ version: 14, savedAt: new Date().toISOString(), state: JSON.parse(JSON.stringify(loaded)) });
    expect(again.npcSocial.residents.dewi?.lastTopic).toBe('gos_arisan');
  });

  it('data obrolan rusak dirapikan', () => {
    const clean = sanitizeNpcSocial({ recent: [{ id: 'a', day: 1 }, { id: 3 }, null], residents: { x: { lastTopic: 'a', talks: 1, lastDay: 2 }, y: { talks: 'banyak' } } });
    expect(clean).toEqual({ recent: [{ id: 'a', day: 1 }], residents: { x: { lastTopic: 'a', talks: 1, lastDay: 2 } } });
    expect(sanitizeNpcSocial(undefined)).toEqual({ recent: [], residents: {} });
  });
});
