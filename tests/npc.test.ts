import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createInitialState, type GameState } from '../src/core/GameState';
import { CUSTOMER_TYPES } from '../src/data/customers';
import { DIALOGUE_CATEGORIES, DIALOGUE_CONDITION_KEYS, DIALOGUES, RESIDENTS, dialogueOwner, residentDef, type DialogueEntry } from '../src/data/npc';
import {
  availableDialogues, canChatState, dialogueFits, fillLines, hasNewTopic, NPC_RECENT_LIMIT, NPC_RESIDENT_LIMIT, pickDialogue, recordTalk, residentFor, sanitizeNpcSocial, type NpcContext,
} from '../src/systems/NpcSocialSystem';
import { migrateSave, SAVE_VERSION } from '../src/systems/SaveSystem';
import { SeededRandom } from '../src/utils/random';
import { RESIDENT_FRAME, RESIDENT_POSES } from '../src/graphics/residentArt';
import { decodePng } from '../tools/assets/png';
import paletteJson from '../src/assets/palette/cozy-night.json';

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
const dlg = (id: string) => DIALOGUES.find((d) => d.id === id) as DialogueEntry;

const SRC = join(__dirname, '..', 'src');
const RES_DIR = join(SRC, 'data', 'residents');
const EN_DIR = join(SRC, 'i18n', 'en', 'data', 'residents');
const residentFiles = readdirSync(RES_DIR).filter((f) => f.endsWith('.json'));
type EnFile = { dialogues: { id: string; lines?: string[]; responses?: { lines?: string[] }[] }[] };
const enFile = (id: string): EnFile => JSON.parse(readFileSync(join(EN_DIR, `${id}.json`), 'utf8')) as EnFile;

/** Minimal obrolan tanpa syarat per warga, supaya warga selalu punya bahan di malam biasa. */
const MIN_FREE_DIALOGUES = 5;

describe('data warga (satu file per warga)', () => {
  it('nama file = id, tampilan sesuai tipe & palet pelanggan', () => {
    expect(RESIDENTS.length).toBeGreaterThan(0);
    expect(residentFiles.map((f) => f.slice(0, -5)).sort()).toEqual(RESIDENTS.map((r) => r.id).sort());
    expect(new Set(RESIDENTS.map((r) => r.id)).size).toBe(RESIDENTS.length);
    const looks = new Set(CUSTOMER_TYPES.flatMap((t) => t.palettes.map((_, i) => `${t.id}_${i}`)));
    for (const r of RESIDENTS) expect(looks.has(r.look), r.id).toBe(true);
    // Setiap tampilan pelanggan acak punya minimal satu warga.
    for (const l of looks) expect(RESIDENTS.some((r) => r.look === l), l).toBe(true);
  });

  it('profil lengkap: nama, peran, jenis kelamin, kepribadian & catatan', () => {
    for (const r of RESIDENTS) {
      expect(r.name.trim(), r.id).not.toBe('');
      expect(r.role.trim(), r.id).not.toBe('');
      expect(['m', 'f'], r.id).toContain(r.gender);
      expect(r.personality.length, r.id).toBeGreaterThan(0);
      expect(r.about.trim(), r.id).not.toBe('');
      // Sapaan di nama harus cocok dengan jenis kelamin.
      if (/^(Pak|Mas|Bang|Mbah) /.test(r.name)) expect(r.gender, r.id).toBe('m');
      if (/^(Bu|Mbak) /.test(r.name)) expect(r.gender, r.id).toBe('f');
    }
    // Satu tampilan (wajah) dipakai warga berjenis kelamin sama saja.
    const byLook = new Map<string, Set<string>>();
    for (const r of RESIDENTS) byLook.set(r.look, (byLook.get(r.look) ?? new Set()).add(r.gender));
    for (const [look, g] of byLook) expect(g.size, look).toBe(1);
  });

  it('obrolan: id unik di semua warga, kategori & syarat valid, maks 3 jawaban', () => {
    expect(new Set(DIALOGUES.map((d) => d.id)).size).toBe(DIALOGUES.length);
    for (const d of DIALOGUES) {
      expect(DIALOGUE_CATEGORIES, d.id).toContain(d.category);
      for (const k of Object.keys(d.conditions ?? {})) expect(DIALOGUE_CONDITION_KEYS, `${d.id}:${k}`).toContain(k);
      // Sapaan "ingat" selalu bersyarat warga kembali, dan sebaliknya.
      expect(d.category === 'returning', d.id).toBe(d.conditions?.returning === true);
      expect((d.responses ?? []).length).toBeLessThanOrEqual(3);
      expect(d.lines.length, d.id).toBeGreaterThan(0);
      expect(d.label.trim(), d.id).not.toBe('');
      expect(d.cooldownDays, d.id).toBeGreaterThan(0);
      for (const l of [...d.lines, ...(d.responses ?? []).flatMap((r) => [r.text, ...r.lines])]) {
        for (const m of l.match(/\{[a-zA-Z]+\}/g) ?? []) expect(['{lastTopic}', '{place}']).toContain(m);
      }
    }
  });

  it(`setiap warga punya minimal ${MIN_FREE_DIALOGUES} obrolan bebas & satu sapaan "ingat"`, () => {
    for (const r of RESIDENTS) {
      expect(r.dialogues.filter((d) => !d.conditions).length, r.id).toBeGreaterThanOrEqual(MIN_FREE_DIALOGUES);
      expect(r.dialogues.filter((d) => d.category === 'returning').length, r.id).toBeGreaterThanOrEqual(1);
      expect(availableDialogues(r, ctx(), state().npcSocial).length, r.id).toBeGreaterThanOrEqual(MIN_FREE_DIALOGUES);
    }
  });

  it('obrolan hanya dimiliki satu warga', () => {
    for (const r of RESIDENTS) for (const d of r.dialogues) expect(dialogueOwner(d.id)).toBe(r.id);
  });

  it('kalimat & sapaan cocok dengan jenis kelamin pemiliknya (Indonesia & Inggris)', () => {
    for (const r of RESIDENTS) {
      const en = new Map(enFile(r.id).dialogues.map((d) => [d.id, d]));
      for (const d of r.dialogues) {
        const e = en.get(d.id);
        const npcText = [...d.lines, ...(d.responses ?? []).flatMap((x) => x.lines), ...(e?.lines ?? []), ...(e?.responses ?? []).flatMap((x) => x.lines ?? [])].join('\n');
        if (/\bistri saya\b|\bmy wife\b/i.test(npcText)) expect(r.gender, `${d.id}: istri`).toBe('m');
        if (/\bsuami saya\b|\bmy husband\b/i.test(npcText)) expect(r.gender, `${d.id}: suami`).toBe('f');
        // Jawaban pemain yang menyapa warga langsung: "…, Bu." atau "Pak, …".
        for (const resp of d.responses ?? []) {
          const m = resp.text.match(/,\s*(Bu|Pak|Mbak|Mas|Bang|Mbah)[.!?]|^(Bu|Pak|Mbak|Mas|Bang|Mbah),/);
          if (!m) continue;
          const need = ['Bu', 'Mbak'].includes((m[1] ?? m[2])!) ? 'f' : 'm';
          expect(r.gender, `${d.id}: "${resp.text}" ke ${r.id}`).toBe(need);
        }
      }
    }
  });

  it('tanpa tanda pisah panjang di teks dasar & Inggris', () => {
    for (const f of residentFiles) {
      expect(readFileSync(join(RES_DIR, f), 'utf8'), f).not.toContain('—');
      expect(readFileSync(join(EN_DIR, f), 'utf8'), f).not.toContain('—');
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

  it('warga hanya mengucapkan obrolan miliknya sendiri', () => {
    const s = state();
    for (const r of RESIDENTS) {
      const own = new Set(r.dialogues.map((d) => d.id));
      for (const d of availableDialogues(r, ctx(), s.npcSocial)) expect(own.has(d.id), `${r.id}:${d.id}`).toBe(true);
    }
    // Teori lampu jalan milik Mas Andre tidak pernah keluar dari mulut Nadia.
    expect(availableDialogues(res('nadia'), ctx(), s.npcSocial).map((d) => d.id)).not.toContain('kon_lampu_jalan');
    expect(availableDialogues(res('andre'), ctx(), s.npcSocial).map((d) => d.id)).toContain('kon_lampu_jalan');
  });

  it('syarat suasana disaring', () => {
    const s = state();
    const rain = dlg('cuaca_hujan');
    expect(dialogueFits(rain, res('ucok'), ctx({ weather: 'cerah' }), s.npcSocial)).toBe(false);
    expect(dialogueFits(rain, res('ucok'), ctx({ weather: 'hujan' }), s.npcSocial)).toBe(true);
    const station = dlg('lok_stasiun');
    expect(dialogueFits(station, res('ucok'), ctx({ mapId: 'stasiun' }), s.npcSocial)).toBe(true);
    expect(dialogueFits(station, res('ucok'), ctx(), s.npcSocial)).toBe(false);
    const late = dlg('acara_larut');
    expect(dialogueFits(late, res('yohan'), ctx({ clock: 25 * 60 }), s.npcSocial)).toBe(true);
    expect(dialogueFits(late, res('yohan'), ctx({ clock: 20 * 60 }), s.npcSocial)).toBe(false);
  });

  it('cooldown: obrolan yang baru muncul tidak muncul lagi sebelum waktunya', () => {
    const s = state();
    const entry = pickDialogue(res('laras'), ctx(), s.npcSocial, new SeededRandom(1))!;
    expect(dialogueOwner(entry.id)).toBe('laras');
    recordTalk(s, 'laras', entry.id);
    s.npcSocial.residents.laras!.lastTopic = 'lain';
    expect(availableDialogues(res('laras'), ctx({ day: 11 }), s.npcSocial).map((d) => d.id)).not.toContain(entry.id);
    expect(availableDialogues(res('laras'), ctx({ day: 10 + entry.cooldownDays }), s.npcSocial).map((d) => d.id)).toContain(entry.id);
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
    // Sapaan "kembali" selalu dipilih lebih dulu, dan itu sapaan milik Andre sendiri.
    for (let i = 0; i < 20; i++) expect(pickDialogue(res('andre'), next, s.npcSocial, new SeededRandom(i))?.id).toBe('ingat_teori');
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
    recordTalk(s, 'bimo', 'hum_tahu');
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
    recordTalk(loaded, 'sari', 'gos_arisan');
    const again = migrateSave({ version: 14, savedAt: new Date().toISOString(), state: JSON.parse(JSON.stringify(loaded)) });
    expect(again.npcSocial.residents.sari?.lastTopic).toBe('gos_arisan');
  });

  it('data obrolan rusak dirapikan', () => {
    const clean = sanitizeNpcSocial({ recent: [{ id: 'a', day: 1 }, { id: 3 }, null], residents: { x: { lastTopic: 'a', talks: 1, lastDay: 2 }, y: { talks: 'banyak' } } });
    expect(clean).toEqual({ recent: [{ id: 'a', day: 1 }], residents: { x: { lastTopic: 'a', talks: 1, lastDay: 2 } } });
    expect(sanitizeNpcSocial(undefined)).toEqual({ recent: [], residents: {} });
  });
});

describe('gambar warga (src/data/residents/<id>.png)', () => {
  const dir = join(__dirname, '..', 'src', 'data', 'residents');
  const W = RESIDENT_FRAME.width * RESIDENT_POSES.length;
  const H = RESIDENT_FRAME.height;
  const palette = paletteJson as { shadowAlpha: number; colors: { name: string; hex: string }[] };
  const colors = new Set(palette.colors.map((c) => c.hex.toLowerCase()));
  const ink = palette.colors.find((c) => c.name === 'ink')?.hex.toLowerCase();
  const hex = (r: number, g: number, b: number): string => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  const sheets = [
    ...readdirSync(dir).filter((f) => f.endsWith('.png')),
    ...readdirSync(join(dir, 'template')).filter((f) => f.startsWith('template-')).map((f) => `template/${f}`),
  ];

  it('setiap gambar punya file warga dengan id yang sama', () => {
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.png'))) expect(residentDef(f.replace(/\.png$/, '')), f).toBeDefined();
  });

  it.each(sheets)('%s: 12 frame 32×56 dalam satu baris, hanya warna palet', (f) => {
    const img = decodePng(readFileSync(join(dir, f)));
    expect([img.width, img.height]).toEqual([W, H]);
    const bad = new Set<string>();
    for (let i = 0; i < W * H; i++) {
      const [r, g, b, a] = [img.data[i * 4], img.data[i * 4 + 1], img.data[i * 4 + 2], img.data[i * 4 + 3]] as number[];
      if (a === 0) continue;
      const c = hex(r as number, g as number, b as number);
      if ((a === 255 && colors.has(c)) || (a === palette.shadowAlpha && c === ink)) continue;
      bad.add(`${c}/${a}`);
    }
    expect([...bad].slice(0, 10)).toEqual([]);
  });
});
