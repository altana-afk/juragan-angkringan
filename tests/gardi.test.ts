import { describe, expect, it } from 'vitest';
import { createInitialState, type GameState } from '../src/core/GameState';
import { GameContext } from '../src/core/GameContext';
import { CATALOG } from '../src/data/catalog';
import { GARDI_ACTS, GARDI_CLUES, GARDI_FAVORITE_RECIPE, GARDI_NAMES } from '../src/data/gardi';
import { NEWS } from '../src/data/story';
import { addStock, totalQty } from '../src/systems/InventorySystem';
import { MemoryStorage, SAVE_KEY, SAVE_VERSION, migrateSave } from '../src/systems/SaveSystem';
import {
  activeGardiAct,
  completeGardiScene,
  gardiBeats,
  gardiBlocker,
  gardiDisplayName,
  gardiJournal,
  isGardiUnlocked,
  nextGardiScene,
  refreshGardi,
} from '../src/systems/GardiStorySystem';
import { pendingNews, planVisits, talkContent } from '../src/systems/StorySystem';
import { odgjLeaves, planChallengeDay } from '../src/systems/ChallengeEventSystem';
import { TUTORIAL_DONE } from '../src/systems/TutorialSystem';

const OPEN = 17 * 60;

/** Konteks game (aksi asli + autosave ke MemoryStorage) di hari tertentu. */
function game(): { ctx: GameContext; storage: MemoryStorage } {
  const storage = new MemoryStorage();
  const ctx = new GameContext({ storage });
  ctx.startNewGame();
  ctx.store.update('uji', (d) => {
    d.tutorial = TUTORIAL_DONE;
    d.calendar.day = 60;
    d.player.money = 5_000_000;
  });
  return { ctx, storage };
}

/** Selesaikan cerita Dapur Kardi seperti di permainan (status yang sudah ada, tanpa status baru). */
function finishKardi(ctx: GameContext): void {
  ctx.store.update('uji-akhir', (d) => {
    d.story.choice = 'gotong';
    d.story.choiceDay = d.calendar.day - 3;
    d.story.ending = 'gotong_royong';
    d.story.endingSeen = true;
  });
}

/** Mulai berjualan dengan ODGJ yang sudah berdiri di dekat gerobak. */
function odgjVisit(ctx: GameContext, clock = OPEN + 120): void {
  ctx.store.update('uji-hari', (d) => {
    d.phase = 'berjualan';
    d.calendar.clockMinutes = clock;
    for (const id of ['teh_hangat', 'nasi_goreng']) addStock(d.inventory.products, id, 5, d.calendar.day + 1, 1500);
    d.challenges.today = { day: d.calendar.day, cats: [], odgj: { minute: OPEN + 30, status: 'menunggu' }, ormas: null, log: [] };
  });
  ctx.actions.challengeArrive('odgj');
}

/** Hari berikutnya (persiapan), seperti setelah tutup. */
function nextDay(ctx: GameContext): void {
  ctx.store.update('uji-besok', (d) => {
    d.calendar.day += 1;
    d.phase = 'persiapan';
    d.calendar.clockMinutes = OPEN;
    d.challenges.today = null;
  });
}

/** Pelanggan bernama yang membawa kabar mampir & diajak mengobrol (kanal kabar kampung yang sama). */
function hearNews(ctx: GameContext): string[] {
  const heard: string[] = [];
  for (const v of planVisits(ctx.store.get())) {
    ctx.actions.storyArrive(v);
    const content = talkContent(ctx.store.get(), v.who);
    if (content.newsId) heard.push(content.newsId);
    ctx.actions.storyTalk(v.who, content.newsId);
  }
  return heard;
}

describe('data cerita Gardi', () => {
  it('lima babak berurutan, babak 2–5 punya petunjuk dari pelanggan bernama, resep kesukaan Laras ada di game', () => {
    expect(GARDI_ACTS.map((a) => a.id)).toEqual([1, 2, 3, 4, 5]);
    expect(GARDI_ACTS[0]!.clue).toBeNull();
    for (const act of GARDI_ACTS.slice(1)) expect(GARDI_CLUES.find((c) => c.id === act.clue)?.forAct).toBe(act.id);
    for (const c of GARDI_CLUES) expect(['surti', 'bayu', 'gito']).toContain(c.speaker);
    expect(CATALOG.hasRecipe(GARDI_FAVORITE_RECIPE)).toBe(true);
    expect(GARDI_NAMES.full).toBe('Gardi Widjaya');
    expect(GARDI_NAMES.wife).toBe('Laras Primudya');
    // Petunjuk masuk kanal kabar kampung, bukan kabar penting cerita utama.
    for (const c of GARDI_CLUES) expect(NEWS.find((n) => n.id === c.id)).toMatchObject({ gardiAct: c.forAct, important: false });
  });

  it('naskah menjadi urutan kalimat Gardi → jawaban pemain, persis seperti rancangan', () => {
    const act1 = gardiBeats(GARDI_ACTS[0]!, OPEN + 60);
    expect(act1).toEqual([
      { lines: ['... enak...', 'enak sekali.... ', 'Dulu...', '... dia juga suka makanan seperti ini...'], reply: 'Dia? Maksud anda siapa?' },
      { lines: ['Laras...', 'Terima kasih ya...', '... saya pamit dulu'], reply: null },
    ]);
    const act3 = gardiBeats(GARDI_ACTS[2]!, OPEN + 60);
    expect(act3.at(-1)!.lines.at(-1)).toBe('Namaku... Gardi Widjaya...');
    // Babak 5: dua jawaban pemain; pembuka mengikuti jam.
    const late = gardiBeats(GARDI_ACTS[4]!, 21 * 60 + 50);
    expect(late.map((b) => b.reply)).toEqual(['Menemui Laras?', 'Hati-hati di jalan, Pak Gardi.', null]);
    expect(late[0]!.lines[0]).toBe('Sudah jam sepuluh...');
    expect(gardiBeats(GARDI_ACTS[4]!, OPEN + 60)[0]!.lines[0]).toBe('Sebentar lagi jam sepuluh...');
  });
});

describe('unlock cerita Gardi', () => {
  it('1–2: sebelum Dapur Kardi selesai cerita terkunci, ODGJ & minigame tetap normal tanpa dialog', () => {
    const { ctx } = game();
    expect(isGardiUnlocked(ctx.store.get())).toBe(false);
    odgjVisit(ctx);
    const before = ctx.store.get();
    const res = ctx.actions.odgjCalm(['teh_hangat'], true);
    expect(res.ok).toBe(true);
    const s = ctx.store.get();
    expect(s.challenges.today?.odgj?.status).toBe('selesai');
    expect(totalQty(s.inventory.products.teh_hangat)).toBe(totalQty(before.inventory.products.teh_hangat) - 1);
    expect(nextGardiScene(s)).toBeNull();
    expect(gardiBlocker(s)).toBe('locked');
    expect(s.gardi.unlockedDay).toBe(0);
    expect(pendingNews(s).some((n) => n.gardiAct !== null)).toBe(false);
    expect(gardiJournal(s).visible).toBe(false);
  });

  it('3–5: setelah Dapur Kardi selesai cerita terbuka sendiri; dialog babak 1 tersedia setelah minigame', () => {
    const { ctx } = game();
    finishKardi(ctx);
    odgjVisit(ctx);
    const s0 = ctx.store.get();
    expect(isGardiUnlocked(s0)).toBe(true);
    // Belum diputar sebelum minigame berhasil (ODGJ masih menunggu ditangani).
    expect(s0.challenges.today?.odgj?.status).toBe('datang');
    const money = s0.player.money;
    const pop = s0.player.popularity;
    expect(ctx.actions.odgjNeighbors(true).ok).toBe(true);
    const s = ctx.store.get();
    expect(s.gardi.unlockedDay).toBe(60);
    expect(nextGardiScene(s)?.id).toBe(1);
    expect(gardiDisplayName(s, 1)).toBe(GARDI_NAMES.unknown);
    // Reward & hasil minigame tidak berubah karena cerita.
    expect(s.player.money).toBe(money);
    expect(s.player.popularity).toBe(pop);
    expect(s.challenges.today?.log.at(-1)?.result).toBe('warga');
  });

  it('cerita Dapur Kardi yang sebenarnya (refreshStory) membuka cerita Gardi lewat aksi biasa', () => {
    const { ctx } = game();
    ctx.store.update('uji', (d) => {
      d.story.news.keputusan = { status: 'dibaca', receivedDay: 50 };
      d.phase = 'persiapan';
    });
    expect(ctx.actions.chooseEnding('jual').ok).toBe(true);
    expect(ctx.store.get().story.ending).toBeNull();
    for (let i = 0; i < 3; i++) nextDay(ctx);
    ctx.actions.readNews('keputusan'); // aksi apa pun → refreshStory & refreshGardi
    const s = ctx.store.get();
    expect(s.story.ending).toBe('kota');
    expect(s.gardi.unlockedDay).toBe(s.calendar.day);
  });
});

describe('alur lima babak', () => {
  it('6–8: babak tidak diulang, babak berikutnya menunggu petunjuk, petunjuk tersimpan; seluruh cerita bisa selesai', () => {
    const { ctx, storage } = game();
    finishKardi(ctx);
    for (let act = 1; act <= 5; act++) {
      if (act > 1) {
        // Petunjuk baru datang lewat kabar warga, paling cepat sehari setelah babak sebelumnya.
        expect(gardiBlocker(ctx.store.get())).toBe('clue');
        // 7: tanpa petunjuk, ODGJ tetap datang & minigame normal, tapi babak berikutnya belum berjalan.
        odgjVisit(ctx);
        ctx.actions.odgjCalm([], true);
        expect(nextGardiScene(ctx.store.get())).toBeNull();
        expect(ctx.actions.gardiSceneDone(act).ok).toBe(false);
        nextDay(ctx);
        const heard = hearNews(ctx);
        const clue = GARDI_ACTS[act - 1]!.clue!;
        expect(heard).toContain(clue);
        // 8: petunjuk tersimpan di save.
        expect(ctx.store.get().gardi.clues[clue]).toBe(ctx.store.get().calendar.day);
        ctx.saveNow();
        const saved = JSON.parse(storage.getItem(SAVE_KEY)!).state as GameState;
        expect(saved.gardi.clues[clue]).toBeDefined();
      }
      odgjVisit(ctx, act === 5 ? 21 * 60 + 40 : OPEN + 90);
      ctx.actions.odgjCalm(['teh_hangat'], true);
      expect(nextGardiScene(ctx.store.get())?.id).toBe(act);
      expect(ctx.actions.gardiSceneDone(act).ok).toBe(true);
      const s = ctx.store.get();
      expect(s.gardi.act).toBe(act);
      expect(s.gardi.actDays[act]).toBe(s.calendar.day);
      // 6: tidak diulang (hari yang sama, maupun dicatat dua kali).
      expect(nextGardiScene(s)).toBeNull();
      expect(ctx.actions.gardiSceneDone(act).ok).toBe(false);
      expect(ctx.store.get().gardi.act).toBe(act);
      if (act === 3) expect(gardiDisplayName(ctx.store.get())).toBe(GARDI_NAMES.known);
      nextDay(ctx);
    }
    const s = ctx.store.get();
    expect(s.gardi.done).toBe(true);
    expect(activeGardiAct(s)).toBeNull();
    const journal = gardiJournal(s);
    expect(journal.visible).toBe(true);
    expect(journal.acts.every((a) => a.done)).toBe(true);
    expect(journal.clues.map((c) => c.clue.id).sort()).toEqual(GARDI_CLUES.map((c) => c.id).sort());
    // Tidak ada kabar petunjuk lagi setelah selesai.
    expect(pendingNews(s).filter((n) => n.gardiAct !== null)).toEqual([]);
  });

  it('11–12: setelah selesai ODGJ tetap datang, minigame tetap ada, tetap pergi jam 22.00 tanpa dialog cerita', () => {
    const { ctx } = game();
    finishKardi(ctx);
    ctx.store.update('uji-selesai', (d) => {
      d.gardi = { unlockedDay: 50, act: 5, actDays: { 1: 50, 2: 52, 3: 54, 4: 56, 5: 58 }, clues: {}, lastSceneDay: 58, done: true };
    });
    // Jadwal kunjungan tidak diubah oleh cerita: rencana sama persis dengan cerita belum terbuka.
    const plain = createInitialState();
    plain.tutorial = TUTORIAL_DONE;
    plain.calendar.day = 60;
    plain.player.popularity = ctx.store.get().player.popularity;
    expect(planChallengeDay(ctx.store.get())).toEqual(planChallengeDay(plain));
    odgjVisit(ctx);
    // Dibiarkan sampai jam 22.00: pergi sendiri seperti biasa.
    ctx.store.update('uji-jam', (d) => {
      d.calendar.clockMinutes = 22 * 60;
      expect(odgjLeaves(d)?.result).toBe('pergi');
    });
    expect(nextGardiScene(ctx.store.get())).toBeNull();
    nextDay(ctx);
    odgjVisit(ctx);
    expect(ctx.actions.odgjCalm(['teh_hangat'], true).ok).toBe(true);
    expect(nextGardiScene(ctx.store.get())).toBeNull();
  });

  it('jam 22.00 tanpa minigame: ODGJ pergi seperti biasa dan babak tidak berjalan', () => {
    const { ctx } = game();
    finishKardi(ctx);
    odgjVisit(ctx);
    ctx.store.update('uji-jam', (d) => {
      d.calendar.clockMinutes = 22 * 60;
      odgjLeaves(d);
    });
    // Babak 1 masih menunggu kunjungan berikutnya (tidak dianggap selesai).
    expect(ctx.store.get().gardi.act).toBe(0);
    expect(activeGardiAct(ctx.store.get())?.id).toBe(1);
  });

  it('dialog yang tidak ditutup sampai akhir (game ditutup / Esc) diputar lagi di kunjungan berikutnya', () => {
    const { ctx, storage } = game();
    finishKardi(ctx);
    odgjVisit(ctx);
    ctx.actions.odgjCalm([], true);
    expect(nextGardiScene(ctx.store.get())?.id).toBe(1);
    // Game ditutup di tengah dialog: belum ada gardiSceneDone. Muat ulang dari save.
    ctx.saveNow();
    const again = new GameContext({ storage });
    expect(again.continueGame().ok).toBe(true);
    expect(again.store.get().gardi.act).toBe(0);
    // Hari ini ODGJ sudah selesai ditangani; besok dia datang lagi dan babak 1 tetap menunggu.
    nextDay(again);
    odgjVisit(again);
    again.actions.odgjNeighbors(true);
    expect(nextGardiScene(again.store.get())?.id).toBe(1);
  });

  it('tidak ada dua dialog cerita dalam satu hari walau petunjuk sudah lengkap', () => {
    const s = createInitialState();
    s.story.ending = 'warisan';
    s.story.choice = 'warisan';
    s.calendar.day = 30;
    for (const c of GARDI_CLUES) s.story.news[c.id] = { status: 'dibaca', receivedDay: 20 };
    refreshGardi(s);
    expect(completeGardiScene(s, 1).id).toBe(1);
    expect(nextGardiScene(s)).toBeNull();
    expect(() => completeGardiScene(s, 2)).toThrow();
    s.calendar.day++;
    expect(nextGardiScene(s)?.id).toBe(2);
  });

  it('petunjuk yang tidak dibaca 5 hari tetap terhitung (diringkas dari warga), cerita tidak terkunci', () => {
    const { ctx } = game();
    finishKardi(ctx);
    odgjVisit(ctx);
    ctx.actions.odgjCalm([], true);
    ctx.actions.gardiSceneDone(1);
    nextDay(ctx);
    // Pembicara mampir (kabar masuk log) tapi tidak diajak bicara.
    for (const v of planVisits(ctx.store.get())) ctx.actions.storyArrive(v);
    expect(ctx.store.get().story.news.gardi_warung?.status).toBe('belum_dibaca');
    expect(gardiBlocker(ctx.store.get())).toBe('clue');
    for (let i = 0; i < 5; i++) nextDay(ctx);
    ctx.actions.storyTalk('gito', null); // aksi apa pun → ringkasan 5 hari & refreshGardi
    expect(ctx.store.get().story.news.gardi_warung?.status).toBe('diringkas');
    expect(ctx.store.get().gardi.clues.gardi_warung).toBe(ctx.store.get().calendar.day);
    expect(gardiBlocker(ctx.store.get())).toBeNull();
  });
});

describe('save & kompatibilitas', () => {
  it('9–10: save v14 (sebelum update) tetap bisa dimuat; Dapur Kardi selesai → Gardi terbuka, belum → terkunci', () => {
    const make = (ended: boolean): Record<string, unknown> => {
      const raw = createInitialState() as unknown as Record<string, unknown>;
      delete raw.gardi;
      const story = raw.story as GameState['story'];
      (raw.calendar as { day: number }).day = 70;
      if (ended) Object.assign(story, { choice: 'gotong', choiceDay: 60, ending: 'gotong_royong', endingSeen: true });
      return raw;
    };
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(15);
    const done = migrateSave({ version: 14, savedAt: '', state: make(true) });
    expect(done.gardi).toEqual({ unlockedDay: 0, act: 0, actDays: {}, clues: {}, lastSceneDay: 0, done: false });
    expect(done.story.ending).toBe('gotong_royong'); // progres lama tidak direset
    expect(isGardiUnlocked(done)).toBe(true);
    const open = migrateSave({ version: 14, savedAt: '', state: make(false) });
    expect(isGardiUnlocked(open)).toBe(false);
    // Save lama yang lebih tua (v8, sebelum cerita) juga tetap jalan sampai v15.
    const ancient = createInitialState() as unknown as Record<string, unknown>;
    delete ancient.story;
    delete ancient.gardi;
    expect(migrateSave({ version: 8, savedAt: '', state: ancient }).gardi.act).toBe(0);
  });

  it('memuat save berkali-kali tidak menggandakan progres, dan data Gardi yang rusak dirapikan', () => {
    const { ctx, storage } = game();
    finishKardi(ctx);
    odgjVisit(ctx);
    ctx.actions.odgjCalm([], true);
    ctx.actions.gardiSceneDone(1);
    ctx.saveNow();
    const text = storage.getItem(SAVE_KEY)!;
    for (let i = 0; i < 3; i++) {
      const c = new GameContext({ storage });
      expect(c.continueGame().ok).toBe(true);
      c.actions.storyTalk('gito', null);
      expect(c.store.get().gardi).toEqual(ctx.store.get().gardi);
      c.saveNow();
    }
    // Data setengah jadi / rusak: babak harus berurutan, nilai aneh dibuang, save tetap bisa dimuat.
    const broken = JSON.parse(text);
    broken.state.gardi = { act: 9, actDays: { 1: 60, 3: 61 }, clues: { gardi_warung: 'kemarin' }, done: 'ya' };
    const fixed = migrateSave(broken);
    expect(fixed.gardi).toEqual({ unlockedDay: 0, act: 1, actDays: { 1: 60 }, clues: {}, lastSceneDay: 0, done: false });
    storage.setItem(SAVE_KEY, JSON.stringify(broken));
    expect(new GameContext({ storage }).continueGame().ok).toBe(true);
  });
});
