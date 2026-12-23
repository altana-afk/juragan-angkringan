import { quickSeal } from './saveSeal';
import { createEmptyBank, createEmptyLedger, createInitialState, createOnlineState, createChallengeState, createNpcSocialState, createGardiState, sanitizeGardiState, createBranchesState, createStoryState, createPremiumSaveState, sanitizePremiumSave, sanitizeRunId, newRunId, createFoodLabState, validateState, type GameState } from '../core/GameState';
import { migrateTutorialStep } from './TutorialSystem';
import { CATALOG, type Catalog } from '../data/catalog';
import { tr } from '../i18n/i18n';

/**
 * Penyimpanan progres berversi di LocalStorage.
 * Setiap perubahan struktur data menaikkan SAVE_VERSION dan menambah satu fungsi migrasi,
 * sehingga save lama tetap bisa dimuat setelah game diperbarui.
 */

export const SAVE_VERSION = 18;
export const SAVE_KEY = 'juragan-angkringan:save';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface SaveFile {
  version: number;
  savedAt: string;
  state: GameState;
  /** Segel isi `state` (lihat saveSeal.ts). Save lama tidak punya. */
  seal?: string;
}

export interface SaveSummary {
  day: number;
  money: number;
  savedAt: string;
}

export class SaveError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SaveError';
  }
}

type Migration = (state: Record<string, unknown>) => Record<string, unknown>;

/** MIGRATIONS[n] mengubah data versi n menjadi versi n + 1. */
const MIGRATIONS: Record<number, Migration> = {
  // v1 (Stage 1): hanya pemain, kalender, cuaca, fase → tambahkan inventaris, resep, buku harian, statistik, pengaturan.
  1: (s) => {
    const base = createInitialState();
    const calendar = (s.calendar ?? base.calendar) as GameState['calendar'];
    return {
      ...base,
      ...s,
      inventory: base.inventory,
      unlockedRecipes: base.unlockedRecipes,
      ledger: createEmptyLedger(calendar.day),
      stats: base.stats,
      settings: base.settings,
    };
  },
  // v2 (Stage 2) → v3 (Stage 3): buku harian & statistik penjualan.
  2: (s) => {
    const ledger = (s.ledger ?? {}) as Partial<GameState['ledger']>;
    const stats = (s.stats ?? {}) as Partial<GameState['stats']>;
    const calendar = (s.calendar ?? { day: 1 }) as GameState['calendar'];
    return {
      ...s,
      // Fase "berjualan" lama tidak bisa dilanjutkan tanpa simulasi; kembali ke persiapan.
      phase: s.phase === 'berjualan' ? 'persiapan' : s.phase,
      ledger: { ...createEmptyLedger(calendar.day), ...ledger },
      stats: { totalPurchases: 0, totalPortionsPrepared: 0, totalRevenue: 0, totalCustomers: 0, totalPortionsSold: 0, ...stats },
    };
  },
  // v3 (Stage 3) → v4 (Stage 4): loyalitas, iklan & biaya di buku harian, laporan & riwayat.
  3: (s) => {
    const player = (s.player ?? {}) as Partial<GameState['player']>;
    const ledger = (s.ledger ?? {}) as Partial<GameState['ledger']>;
    const calendar = (s.calendar ?? { day: 1 }) as GameState['calendar'];
    return {
      ...s,
      // Laporan Stage 3 tidak lengkap: hari yang sudah tutup kembali ke persiapan hari berikutnya saat lanjut.
      player: { loyalty: 0, ...player },
      ledger: { ...createEmptyLedger(calendar.day), ...ledger },
      lastReport: null,
      history: [],
    };
  },
  // v4 (Stage 4) → v5 (Stage 5): upgrade, harga jual, status utang/bangkrut.
  4: (s) => {
    const ledger = (s.ledger ?? {}) as Partial<GameState['ledger']>;
    const report = s.lastReport as Partial<GameState['lastReport']> | null;
    return {
      ...s,
      upgrades: [],
      prices: {},
      debtDays: 0,
      bankrupt: false,
      ledger: { ...ledger, upgradeCost: 0 },
      lastReport: report ? { upgradeCost: 0, weather: s.weather ?? 'cerah', debtDays: 0, ...report } : null,
    };
  },
  // v5 (Stage 5) → v6 (Stage 6): tutorial. Pemain lama dianggap sudah paham → tutorial selesai.
  5: (s) => ({ ...s, tutorial: 99 }),
  // v7 → v8: pindah lokasi saat persiapan.
  7: (s) => {
    const ledger = (s.ledger ?? {}) as Record<string, unknown>;
    const report = s.lastReport as Record<string, unknown> | null;
    return {
      ...s,
      lastMoveDay: 0,
      ledger: { moveCost: 0, ...ledger },
      lastReport: report ? { moveCost: 0, mapId: s.mapId ?? 'main-street', ...report } : null,
    };
  },
  // v9 → v10 (0.13.0): pesanan online. Pemain lama belum memilih cara mengantar.
  9: (s) => ({ ...s, online: createOnlineState() }),
  // v10 → v11 (0.13.3): sakelar pesanan online & harga khusus online.
  10: (s) => ({ ...s, online: { ...(s.online as object), enabled: true, prices: {} } }),
  // v11 → v12 (0.14.0): cabang angkringan.
  11: (s) => ({ ...s, branches: createBranchesState() }),
  // v12 → v13 (0.18.0): tantangan kampung (kucing liar, ODGJ, ormas) & kenalan nakes/polisi.
  12: (s) => ({ ...s, challenges: createChallengeState() }),
  // v13 → v14 (0.22.0): obrolan warga acak (riwayat & ingatan, tanpa efek ekonomi).
  13: (s) => ({ ...s, npcSocial: createNpcSocialState() }),
  // v14 → v15 (0.25.0): side story Gardi. Progres cerita Dapur Kardi tidak disentuh; jika sudah selesai,
  // cerita Gardi terbuka sendiri lewat refreshGardi saat aksi pertama setelah dimuat.
  14: (s) => ({ ...s, gardi: createGardiState() }),
  // v15 → v16 (0.26.0): bagian premium (Pass, bonus stok harian, booster) + tutorial interaktif baru.
  // Saldo diamond & kepemilikan tidak ada di save (profil perangkat), jadi save lama tidak kehilangan apa pun.
  // Tutorial lama (5 langkah) yang belum selesai dipetakan ke tahap yang sesuai di tutorial baru.
  15: (s) => {
    const calendar = (s.calendar ?? { day: 1 }) as GameState['calendar'];
    return { ...s, premium: createPremiumSaveState(), tutorial: migrateTutorialStep(typeof s.tutorial === 'number' ? s.tutorial : 99, calendar.day) };
  },
  // v16 → v17 (0.27.0): ID permainan (runId) untuk penutupan hari Monthly Pass. Tidak ada data yang dihapus.
  16: (s) => ({ ...s, runId: newRunId() }),
  // v17 → v18: resep racikan Food Lab. Hanya menambah bagian kosong.
  17: (s) => ({ ...s, foodLab: createFoodLabState() }),
  // v8 → v9 (0.12.0): cerita kampung. Save lama memulai cerita dari hari saat ini (tanpa banjir kabar lama).
  8: (s) => {
    const calendar = (s.calendar ?? { day: 1 }) as GameState['calendar'];
    return { ...s, story: createStoryState(calendar.day) };
  },
  // v6 → v7: lokasi, event harian, bank, pencapaian.
  6: (s) => {
    const ledger = (s.ledger ?? {}) as Record<string, unknown>;
    const stats = (s.stats ?? {}) as Record<string, unknown>;
    const report = s.lastReport as Record<string, unknown> | null;
    return {
      ...s,
      mapId: 'main-street',
      event: null,
      bank: createEmptyBank(),
      achievements: {},
      ledger: { ...ledger, bankIncome: 0, loanCost: 0 },
      stats: { bulkDelivered: 0, perfectDays: 0, ...stats },
      lastReport: report
        ? { bankIncome: 0, loanCost: 0, bankMatured: 0, loanAutoPaid: 0, depositsUsed: 0, reviewDelta: 0, event: null, ...report }
        : null,
    };
  },
};

export function migrateSave(raw: unknown): GameState {
  if (typeof raw !== 'object' || raw === null) throw new SaveError(tr('Data simpanan rusak.'));
  const file = raw as Partial<SaveFile>;
  let version = file.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) throw new SaveError(tr('Versi data simpanan tidak dikenal.'));
  if (version > SAVE_VERSION) throw new SaveError(tr('Data simpanan berasal dari versi game yang lebih baru.'));
  let state = file.state as unknown as Record<string, unknown>;
  if (typeof state !== 'object' || state === null) throw new SaveError(tr('Data simpanan tidak berisi state permainan.'));
  while (version < SAVE_VERSION) {
    const migrate = MIGRATIONS[version];
    if (!migrate) throw new SaveError(tr('Tidak ada migrasi dari versi {version}.', { version }));
    state = migrate(state);
    version++;
  }
  // Cerita Gardi (v15+) dirapikan setiap kali dimuat, supaya data setengah jadi tidak membuat save gagal dimuat.
  state.gardi = sanitizeGardiState(state.gardi);
  // Bagian premium (v16+) juga dirapikan setiap dimuat. Status Pass selalu ditimpa dari profil oleh PremiumService.
  state.premium = sanitizePremiumSave(state.premium);
  state.runId = sanitizeRunId(state.runId);
  return state as unknown as GameState;
}

/** Segel cocok dengan isi state? Save lama tanpa segel dianggap utuh. */
export function sealIntact(text: string): boolean {
  const m = /"seal":"([^"]*)","state":/.exec(text.slice(0, 200));
  if (!m) return !/"seal":/.test(text.slice(0, 200));
  const at = text.indexOf('"state":') + 8;
  return quickSeal(text.slice(at, text.length - 1)) === m[1];
}

export class SaveSystem {
  constructor(
    private readonly storage: StorageLike,
    private readonly catalog: Catalog = CATALOG,
  ) {}

  serialize(state: Readonly<GameState>, now = new Date()): string {
    const stateText = JSON.stringify(state);
    return `{"version":${SAVE_VERSION},"savedAt":${JSON.stringify(now.toISOString())},"seal":${JSON.stringify(quickSeal(stateText))},"state":${stateText}}`;
  }

  /** Simpan state. Mengembalikan false jika penyimpanan browser menolak (penuh / diblokir). */
  save(state: Readonly<GameState>): boolean {
    try {
      this.storage.setItem(SAVE_KEY, this.serialize(state));
      return true;
    } catch {
      return false;
    }
  }

  hasSave(): boolean {
    try {
      return this.storage.getItem(SAVE_KEY) !== null;
    } catch {
      return false;
    }
  }

  /** Muat & migrasi save. Null jika belum ada; SaveError jika rusak. */
  load(): GameState | null {
    let text: string | null;
    try {
      text = this.storage.getItem(SAVE_KEY);
    } catch {
      return null;
    }
    if (text === null) return null;
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new SaveError(tr('Data simpanan rusak (bukan JSON yang valid).'));
    }
    const state = migrateSave(raw);
    try {
      validateState(state, this.catalog);
    } catch (error) {
      throw new SaveError(tr('Data simpanan tidak valid: {message}', { message: (error as Error).message }));
    }
    // Isi diubah di luar game → tandai permanen (tidak boleh masuk leaderboard), permainan tetap jalan.
    if (!sealIntact(text)) state.tampered = true;
    return state;
  }

  summary(): SaveSummary | null {
    try {
      const text = this.storage.getItem(SAVE_KEY);
      if (!text) return null;
      const file = JSON.parse(text) as Partial<SaveFile>;
      const state = file.state;
      if (!state?.calendar || !state.player) return null;
      return { day: state.calendar.day, money: state.player.money, savedAt: file.savedAt ?? '' };
    } catch {
      return null;
    }
  }

  /** Teks save mentah (untuk sinkron akun). */
  exportText(): string | null {
    try {
      return this.storage.getItem(SAVE_KEY);
    } catch {
      return null;
    }
  }

  /** Ringkasan dari teks save mana pun (mis. save di akun). */
  static summarize(text: string): SaveSummary | null {
    try {
      const file = JSON.parse(text) as Partial<SaveFile>;
      const state = file.state;
      if (!state?.calendar || !state.player) return null;
      return { day: state.calendar.day, money: state.player.money, savedAt: file.savedAt ?? '' };
    } catch {
      return null;
    }
  }

  /**
   * Ganti save di perangkat dengan teks lain secara aman:
   * 1. teks baru divalidasi penuh (migrasi + validasi) SEBELUM apa pun diubah;
   * 2. save lama disalin ke `…:cadangan`;
   * 3. save baru ditulis lalu dibaca ulang & dimuat untuk memastikan benar-benar bisa dipakai;
   * 4. jika langkah 3 gagal, save lama dikembalikan dan galat dilempar (progres lama tidak hilang).
   */
  importText(text: string): void {
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new SaveError(tr('Data akun rusak (bukan JSON yang valid).'));
    }
    const state = migrateSave(raw);
    validateState(state, this.catalog);
    const old = this.exportText();
    if (old !== null) this.storage.setItem(`${SAVE_KEY}:cadangan`, old);
    try {
      this.storage.setItem(SAVE_KEY, text);
      if (this.storage.getItem(SAVE_KEY) !== text) throw new SaveError(tr('Penyimpanan perangkat menolak data akun.'));
      this.load();
    } catch (error) {
      try {
        if (old !== null) this.storage.setItem(SAVE_KEY, old);
        else this.storage.removeItem(SAVE_KEY);
      } catch {
        /* cadangan tetap ada di …:cadangan */
      }
      throw error instanceof SaveError ? error : new SaveError(tr('Data akun tidak bisa dimuat: {message}', { message: (error as Error).message }));
    }
  }

  /** Teks cadangan terakhir (save sebelum ditimpa), atau null. */
  backupText(): string | null {
    try {
      return this.storage.getItem(`${SAVE_KEY}:cadangan`);
    } catch {
      return null;
    }
  }

  /** Simpan salinan data rusak lalu hapus, agar pemain bisa mulai lagi tanpa kehilangan bukti. */
  quarantine(): void {
    try {
      const text = this.storage.getItem(SAVE_KEY);
      if (text !== null) this.storage.setItem(`${SAVE_KEY}:rusak`, text);
      this.storage.removeItem(SAVE_KEY);
    } catch {
      /* abaikan */
    }
  }

  clear(): void {
    try {
      this.storage.removeItem(SAVE_KEY);
    } catch {
      /* abaikan */
    }
  }
}

/** Penyimpanan di memori (cadangan jika LocalStorage tidak tersedia, juga untuk test). */
export class MemoryStorage implements StorageLike {
  private readonly data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}

/** LocalStorage jika bisa dipakai; jika tidak (mode privat / iframe terbatas), memori sementara. */
export function detectStorage(): { storage: StorageLike; persistent: boolean } {
  try {
    const ls = globalThis.localStorage;
    const probe = `${SAVE_KEY}:probe`;
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return { storage: ls, persistent: true };
  } catch {
    return { storage: new MemoryStorage(), persistent: false };
  }
}
