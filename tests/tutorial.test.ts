import { describe, expect, it } from 'vitest';
import { createInitialState, type GameState } from '../src/core/GameState';
import { GameContext } from '../src/core/GameContext';
import { CATALOG } from '../src/data/catalog';
import { addStock } from '../src/systems/InventorySystem';
import { MemoryStorage, migrateSave } from '../src/systems/SaveSystem';
import {
  advanceTutorial,
  migrateTutorialStep,
  planShortages,
  STAGES,
  stepAt,
  stepIndex,
  stepStatus,
  TUTORIAL_DONE,
  TUTORIAL_STEPS,
  type TutorialProbe,
} from '../src/systems/TutorialSystem';

function probe(state: GameState, opts: { open?: string[]; plan?: [string, number][] } = {}): TutorialProbe {
  const open = new Set(opts.open ?? []);
  return { state, catalog: CATALOG, plan: new Map(opts.plan ?? []), visible: (sel) => open.has(sel) };
}

const id = (i: number): string => stepAt(i)?.id ?? 'DONE';

describe('struktur tutorial', () => {
  it('setiap langkah punya id unik, tahap, judul, instruksi, dan event pemicu', () => {
    const ids = TUTORIAL_STEPS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of TUTORIAL_STEPS) {
      expect(STAGES.some((x) => x.id === s.stage)).toBe(true);
      expect(s.title.length).toBeGreaterThan(0);
      expect(s.instruction(probe(createInitialState())).length).toBeGreaterThan(0);
      expect(s.trigger.length).toBeGreaterThan(0);
    }
    // Delapan tahap materi + penutup, urut.
    const stages = [...new Set(TUTORIAL_STEPS.map((s) => s.stage))];
    expect(stages).toEqual(STAGES.map((s) => s.id));
  });

  it('status langkah: selesai / aktif / terkunci', () => {
    expect(stepStatus(3, 1)).toBe('selesai');
    expect(stepStatus(3, 3)).toBe('aktif');
    expect(stepStatus(3, 4)).toBe('terkunci');
    expect(stepStatus(TUTORIAL_DONE, 10)).toBe('selesai');
  });
});

describe('alur hari pertama (pemain harus benar-benar melakukan aksinya)', () => {
  it('menu → belanja → masak → jualan → laporan → usaha → bank → online → cabang → selesai', () => {
    const s = createInitialState();
    let step = 0;
    // Tahap 1: dapur belum dibuka → tetap.
    expect(id(advanceTutorial(step, probe(s)))).toBe('menu.open');
    step = advanceTutorial(step, probe(s, { open: ['.sheet-kitchen'] }));
    expect(id(step)).toBe('menu.pick');
    // Belum memilih menu → tetap.
    expect(advanceTutorial(step, probe(s, { open: ['.sheet-kitchen'] }))).toBe(step);
    const plan: [string, number][] = [['es_teh', 5]];
    step = advanceTutorial(step, probe(s, { plan }));
    expect(id(step)).toBe('menu.read');
    // Langkah penjelasan menunggu tombol Lanjut.
    expect(advanceTutorial(step, probe(s, { plan }))).toBe(step);
    step = advanceTutorial(step, probe(s, { plan }), true);
    expect(id(step)).toBe('shop.open');
    // Tahap 2: buka toko, beli, ada indikator bahan kurang.
    step = advanceTutorial(step, probe(s, { plan, open: ['.sheet-shop'] }));
    expect(id(step)).toBe('shop.buy');
    expect(planShortages(probe(s, { plan })).length).toBeGreaterThan(0);
    for (const ing of ['teh', 'gula', 'air_minum', 'es_batu']) addStock(s.inventory.ingredients, ing, 5, null, 500);
    s.stats.totalPurchases = 10_000;
    expect(planShortages(probe(s, { plan }))).toEqual([]);
    step = advanceTutorial(step, probe(s, { plan }));
    expect(id(step)).toBe('cook.do');
    // Porsi gratis (mis. bonus Pass) belum dihitung memasak.
    addStock(s.inventory.products, 'es_teh', 5, 3, 0);
    expect(id(advanceTutorial(step, probe(s, { plan })))).toBe('cook.do');
    s.ledger.prepared.es_teh = 5;
    step = advanceTutorial(step, probe(s, { plan }));
    expect(id(step)).toBe('sell.start');
    // Tahap 3.
    s.phase = 'berjualan';
    step = advanceTutorial(step, probe(s));
    expect(id(step)).toBe('sell.watch');
    step = advanceTutorial(step, probe(s), true);
    step = advanceTutorial(step, probe(s), true);
    step = advanceTutorial(step, probe(s), true);
    expect(id(step)).toBe('sell.finish');
    s.phase = 'evaluasi';
    step = advanceTutorial(step, probe(s));
    // Tahap 4: lima penjelasan laporan.
    for (const want of ['report.revenue', 'report.costs', 'report.profit', 'report.customers', 'report.factors']) {
      expect(id(step)).toBe(want);
      step = advanceTutorial(step, probe(s), true);
    }
    expect(id(step)).toBe('report.next');
    s.phase = 'persiapan';
    s.calendar.day = 2;
    step = advanceTutorial(step, probe(s));
    // Tahap 5–8.
    expect(id(step)).toBe('biz.open');
    step = advanceTutorial(step, probe(s, { open: ['.business-sheet.is-open'] }));
    expect(id(step)).toBe('biz.upgrade');
    step = advanceTutorial(step, probe(s, { open: ['.sheet-upgrade'] }));
    step = advanceTutorial(step, probe(s), true);
    step = advanceTutorial(step, probe(s, { open: ['.sheet-promo'] }));
    step = advanceTutorial(step, probe(s), true);
    expect(id(step)).toBe('bank.open');
    step = advanceTutorial(step, probe(s, { open: ['.sheet-bank'] }));
    step = advanceTutorial(step, probe(s), true);
    step = advanceTutorial(step, probe(s), true);
    expect(id(step)).toBe('online.open');
    step = advanceTutorial(step, probe(s, { open: ['.sheet-online'] }));
    step = advanceTutorial(step, probe(s), true);
    expect(id(step)).toBe('branch.open');
    step = advanceTutorial(step, probe(s, { open: ['.sheet-branch'] }));
    step = advanceTutorial(step, probe(s), true);
    expect(id(step)).toBe('finish');
    expect(advanceTutorial(step, probe(s), true)).toBe(TUTORIAL_DONE);
  });

  it('langkah yang konteksnya sudah lewat dilompati (mis. sudah buka angkringan)', () => {
    const s = createInitialState();
    s.phase = 'berjualan';
    expect(id(advanceTutorial(0, probe(s)))).toBe('sell.watch');
  });

  it('langkah usaha menunggu fase persiapan tanpa mengunci pemain', () => {
    const s = createInitialState();
    s.calendar.day = 2;
    s.phase = 'berjualan';
    const at = stepIndex('biz.upgrade');
    expect(advanceTutorial(at, probe(s, { open: ['.sheet-upgrade'] }))).toBe(at);
    expect(stepAt(at)!.wait!(probe(s))).toMatch(/persiapan/);
  });
});

describe('penyimpanan progres', () => {
  it('langkah tutorial tersimpan dan berlanjut setelah game dimuat ulang', () => {
    const storage = new MemoryStorage();
    const ctx = new GameContext({ storage });
    ctx.startNewGame();
    ctx.actions.setTutorialStep(stepIndex('shop.buy'));
    ctx.saveNow();
    const again = new GameContext({ storage });
    expect(again.continueGame().ok).toBe(true);
    expect(id(again.store.get().tutorial)).toBe('shop.buy');
  });

  it('lewati & ulangi dari menu bantuan', () => {
    const ctx = new GameContext({ storage: new MemoryStorage() });
    ctx.startNewGame();
    ctx.actions.updateTutorial(true);
    expect(ctx.store.get().tutorial).toBe(TUTORIAL_DONE);
    ctx.actions.restartTutorial();
    expect(ctx.store.get().tutorial).toBe(0);
  });

  it('save lama: v5 dianggap lewat tutorial; tutorial lama yang belum selesai dipetakan', () => {
    const st = createInitialState() as unknown as Record<string, unknown>;
    delete st.tutorial;
    expect(migrateSave({ version: 5, savedAt: '', state: st }).tutorial).toBe(TUTORIAL_DONE);
    expect(migrateTutorialStep(2, 1)).toBe(0);
    expect(id(migrateTutorialStep(4, 3))).toBe('biz.open');
    expect(migrateTutorialStep(99, 3)).toBe(TUTORIAL_DONE);
  });
});
