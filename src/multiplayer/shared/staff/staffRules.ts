/**
 * Pegawai Multiplayer (M14) — aturan bersama server & client.
 *
 * Angka disetujui Altana 6 Des 2026 (docs/multiplayer/BALANCE-M11.md §3):
 * - tiga spesialisasi: Asisten Angkringan, Asisten Promosi, Asisten Produksi; maks. 1 pegawai per spesialisasi per pemain;
 * - tingkat Pemula / Terampil / Ahli dengan efek & gaji per hari game di STAFF_CONFIG;
 * - biaya rekrut = 10× gaji harian;
 * - gaji dipotong setiap hari game (juga saat offline). Tidak terbayar → mogok (tidak bekerja);
 *   tertunggak 3 hari game berturut-turut → keluar.
 * Kandidat dihitung dari (ID room, pemain, spesialisasi, hari game): server & client sama persis, tanpa tulis database.
 * Kandidat berganti setiap hari game (±15 menit nyata). Peluang tingkat 60/30/10 dengan jaminan minimal satu Pemula.
 *
 * Pekerjaan nyata tiap spesialisasi dibuat di M15 (angkringan), M16 (promosi), M17 (produksi); efeknya sudah
 * didefinisikan di sini agar angka satu sumber.
 */
import { hashString, rng } from '../stall/stallRules';

export type StaffSpec = 'stall' | 'promo' | 'production';
export type StaffTier = 'pemula' | 'terampil' | 'ahli';
export type StaffStatus = 'active' | 'paused' | 'strike';

export const STAFF_SPECS: readonly StaffSpec[] = ['stall', 'promo', 'production'];
export const STAFF_TIERS: readonly StaffTier[] = ['pemula', 'terampil', 'ahli'];

export interface TierDef {
  wage: number;
  /** Asisten Angkringan: menit game per pekerjaan masak & jumlah menu yang ditangani sekaligus. */
  cookMinutes?: number;
  parallelMenus?: number;
  /** Asisten Promosi: tambahan peluang kedatangan (dibatasi sisa kursi). */
  arrivalBonus?: number;
  /** Asisten Produksi: memeriksa gudang tiap N jam game. */
  checkHours?: number;
}

export const STAFF_CONFIG = {
  hireCostMultiplier: 10,
  /** Hari game tertunggak berturut-turut sebelum pegawai keluar. */
  quitAfterUnpaidDays: 3,
  candidatesPerSpec: 3,
  /** Peluang tingkat kandidat. */
  tierOdds: { pemula: 0.6, terampil: 0.3, ahli: 0.1 } as Record<StaffTier, number>,
  /** Batas hari gaji yang dihitung sekali proses (keamanan CPU; sisanya diproses pada akses berikutnya). */
  maxCatchUpDays: 400,
  /** Riwayat yang dikirim ke client. */
  logLimit: 40,
  specs: {
    stall: {
      pemula: { wage: 5_000, cookMinutes: 60, parallelMenus: 1 },
      terampil: { wage: 9_000, cookMinutes: 40, parallelMenus: 2 },
      ahli: { wage: 15_000, cookMinutes: 20, parallelMenus: 3 },
    },
    promo: {
      pemula: { wage: 6_000, arrivalBonus: 0.15 },
      terampil: { wage: 12_000, arrivalBonus: 0.25 },
      ahli: { wage: 20_000, arrivalBonus: 0.35 },
    },
    production: {
      pemula: { wage: 5_000, checkHours: 4 },
      terampil: { wage: 9_000, checkHours: 2 },
      ahli: { wage: 15_000, checkHours: 1 },
    },
  } as Record<StaffSpec, Record<StaffTier, TierDef>>,
} as const;

/** Nama kandidat (fiktif). */
export const STAFF_NAMES: readonly string[] = [
  'Dimas', 'Rina', 'Ujang', 'Tika', 'Bagus', 'Wulan', 'Anto', 'Sari', 'Yoga', 'Lestari', 'Fajar', 'Nining', 'Rizky', 'Ayu', 'Hendra', 'Mega',
  'Joko', 'Putri', 'Arif', 'Desi', 'Bayu', 'Indah', 'Eko', 'Fitri', 'Galih', 'Ratna', 'Imam', 'Siska', 'Teguh', 'Wati', 'Dodi', 'Nurul',
];

export const tierDef = (spec: StaffSpec, tier: StaffTier): TierDef => STAFF_CONFIG.specs[spec][tier];
export const wageOf = (spec: StaffSpec, tier: StaffTier): number => tierDef(spec, tier).wage;
export const hireCostOf = (spec: StaffSpec, tier: StaffTier): number => wageOf(spec, tier) * STAFF_CONFIG.hireCostMultiplier;

export interface Candidate {
  /** Kunci unik kandidat: spesialisasi:hari:urutan. */
  key: string;
  spec: StaffSpec;
  slot: number;
  day: number;
  name: string;
  tier: StaffTier;
  wage: number;
  hireCost: number;
}

function pickTier(r: number): StaffTier {
  const o = STAFF_CONFIG.tierOdds;
  if (r < o.pemula) return 'pemula';
  if (r < o.pemula + o.terampil) return 'terampil';
  return 'ahli';
}

/**
 * Kandidat seorang pemain untuk satu spesialisasi pada hari game tertentu. Deterministik (room, pemain, spesialisasi,
 * hari) → server memvalidasi rekrutmen tanpa menyimpan daftar kandidat. Selalu ada minimal satu Pemula
 * (pemain baru tetap punya pilihan murah), urutan dari tingkat terendah.
 */
export function candidatesFor(roomSeed: string, uid: string, spec: StaffSpec, day: number): Candidate[] {
  const r = rng(hashString(`staff:${roomSeed}:${uid}:${spec}:${day}`));
  const tiers = Array.from({ length: STAFF_CONFIG.candidatesPerSpec }, () => pickTier(r()));
  if (!tiers.includes('pemula')) tiers[0] = 'pemula';
  tiers.sort((a, b) => STAFF_TIERS.indexOf(a) - STAFF_TIERS.indexOf(b));
  const used = new Set<number>();
  return tiers.map((tier, slot) => {
    let n = Math.floor(r() * STAFF_NAMES.length);
    while (used.has(n)) n = (n + 1) % STAFF_NAMES.length;
    used.add(n);
    return { key: `${spec}:${day}:${slot}`, spec, slot, day, name: STAFF_NAMES[n]!, tier, wage: wageOf(spec, tier), hireCost: hireCostOf(spec, tier) };
  });
}

/** Hasil membayar gaji satu hari: dibayar, atau tertunggak (mogok), atau keluar setelah batas tunggakan. */
export function wageDayOutcome(balance: number, wage: number, unpaidDays: number): { paid: boolean; unpaidDays: number; quit: boolean } {
  if (balance >= wage) return { paid: true, unpaidDays: 0, quit: false };
  const next = unpaidDays + 1;
  return { paid: false, unpaidDays: next, quit: next >= STAFF_CONFIG.quitAfterUnpaidDays };
}

export const isStaffSpec = (v: unknown): v is StaffSpec => typeof v === 'string' && (STAFF_SPECS as readonly string[]).includes(v);

// ---------------------------------------------------------------- M15: Asisten Angkringan

/** Aturan masak otomatis satu menu: aktif, masak bila stok ≤ `trigger`, masak sebanyak `qty` porsi. */
export interface StallRule {
  on: boolean;
  trigger: number;
  qty: number;
}

export interface StallStaffSettings {
  rules: Record<string, StallRule>;
  /** false (bawaan, disetujui 6 Des) = hanya bahan dari gudang. true = kekurangan bahan boleh dibeli dari pasar NPC. */
  allowBuy: boolean;
  /** Batas belanja bahan + lisensi per hari game saat `allowBuy` (Rp). */
  dailyBudget: number;
}

export const STALL_STAFF_LIMITS = {
  maxRules: 60,
  maxTrigger: 200,
  maxQty: 100,
  maxBudget: 10_000_000,
  /** Nilai awal kotak anggaran saat pemain menyalakan "boleh beli" (pemain bisa mengubahnya). */
  defaultBudget: 20_000,
  defaultTrigger: 5,
  defaultQty: 10,
} as const;

export const defaultStallSettings = (): StallStaffSettings => ({ rules: {}, allowBuy: false, dailyBudget: STALL_STAFF_LIMITS.defaultBudget });

const clampInt = (v: unknown, min: number, max: number, fallback: number): number => (Number.isInteger(v) ? Math.max(min, Math.min(max, v as number)) : fallback);

/** Bersihkan pengaturan dari klien/database: hanya bentuk & batas yang sah yang disimpan. */
export function parseStallSettings(raw: unknown): StallStaffSettings {
  const out = defaultStallSettings();
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as { rules?: unknown; allowBuy?: unknown; dailyBudget?: unknown };
  out.allowBuy = r.allowBuy === true;
  out.dailyBudget = clampInt(r.dailyBudget, 0, STALL_STAFF_LIMITS.maxBudget, STALL_STAFF_LIMITS.defaultBudget);
  if (r.rules && typeof r.rules === 'object') {
    for (const [id, v] of Object.entries(r.rules as Record<string, unknown>).slice(0, STALL_STAFF_LIMITS.maxRules)) {
      if (!/^[A-Za-z0-9_-]{2,64}$/.test(id) || !v || typeof v !== 'object') continue;
      const x = v as { on?: unknown; trigger?: unknown; qty?: unknown };
      out.rules[id] = {
        on: x.on === true,
        trigger: clampInt(x.trigger, 0, STALL_STAFF_LIMITS.maxTrigger, STALL_STAFF_LIMITS.defaultTrigger),
        qty: clampInt(x.qty, 1, STALL_STAFF_LIMITS.maxQty, STALL_STAFF_LIMITS.defaultQty),
      };
    }
  }
  return out;
}

/**
 * Pekerjaan masak per jam game: tiap "tangan" (menu sekaligus) bisa menyelesaikan 60 ÷ menit-masak pekerjaan.
 * Pemula 1 · Terampil 2 · Ahli 9. Satu pekerjaan = satu menu dimasak sekali (maks. porsi sekali masak dari upgrade).
 */
export function cookJobsPerHour(tier: StaffTier): number {
  const d = tierDef('stall', tier);
  return (d.parallelMenus ?? 1) * Math.max(1, Math.floor(60 / (d.cookMinutes ?? 60)));
}

/** Alasan asisten tidak memasak (dicatat sekali per menu per hari game). */
export type CookFail = 'bahan' | 'anggaran' | 'saldo' | 'terkunci' | 'resep';

// ---------------------------------------------------------------- M17: Asisten Produksi

/**
 * Pengaturan Asisten Produksi: tiga aktivitas dengan sakelar masing-masing (semua mati sampai pemain menyalakan).
 * A. Manajemen gudang — batas atas per barang; bila melebihi: jual kelebihan (hanya barang yang diizinkan) dan/atau jeda
 *    bangunan yang hasilnya sudah melebihi batas (dilanjutkan sendiri saat stok turun); peringatan saat gudang hampir penuh.
 * B. Jual barang hampir basi — batch dengan sisa umur ≤ N jam game dijual ke pasar NPC, kecuali stok yang dicadangkan.
 * C. Beli bahan input — saat bahan bangunan yang dikelola kurang: beli sampai target, dalam batas anggaran & jumlah per hari
 *    game dan batas harga (mis. tidak membeli saat kelangkaan).
 */
export interface ProductionStaffSettings {
  warehouse: { on: boolean; pauseOverCap: boolean; warnPct: number; caps: Record<string, { cap: number; sellExcess: boolean }> };
  sellExpiring: { on: boolean; hours: number };
  buyInputs: {
    on: boolean;
    /** ID bangunan yang dikelola; kosong = semua bangunan produksi milik pemain. */
    buildings: string[];
    items: Record<string, { on: boolean; min: number; target: number }>;
    dailyBudget: number;
    maxQtyPerDay: number;
    /** Tidak membeli bila harga NPC saat itu > persen ini dari harga normal. */
    maxPricePct: number;
  };
}

export const PRODUCTION_STAFF_LIMITS = {
  maxItems: 60,
  maxBuildings: 10,
  maxQty: 5_000,
  maxBudget: 10_000_000,
  /** Nilai awal kotak isian (pemain bisa mengubahnya). */
  defaultHours: 12,
  defaultWarnPct: 90,
  defaultBudget: 50_000,
  defaultMaxQtyPerDay: 200,
  defaultMaxPricePct: 120,
  /** Hari game yang dikejar sekali proses untuk penjualan hampir basi. */
  maxCatchUpChecks: 24 * 7,
} as const;

export const defaultProductionSettings = (): ProductionStaffSettings => ({
  warehouse: { on: false, pauseOverCap: false, warnPct: PRODUCTION_STAFF_LIMITS.defaultWarnPct, caps: {} },
  sellExpiring: { on: false, hours: PRODUCTION_STAFF_LIMITS.defaultHours },
  buyInputs: {
    on: false,
    buildings: [],
    items: {},
    dailyBudget: PRODUCTION_STAFF_LIMITS.defaultBudget,
    maxQtyPerDay: PRODUCTION_STAFF_LIMITS.defaultMaxQtyPerDay,
    maxPricePct: PRODUCTION_STAFF_LIMITS.defaultMaxPricePct,
  },
});

const idOk = (id: string) => /^[A-Za-z0-9_-]{2,64}$/.test(id);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function parseProductionSettings(raw: unknown): ProductionStaffSettings {
  const out = defaultProductionSettings();
  const r = obj(raw);
  const L = PRODUCTION_STAFF_LIMITS;
  const w = obj(r.warehouse);
  out.warehouse.on = w.on === true;
  out.warehouse.pauseOverCap = w.pauseOverCap === true;
  out.warehouse.warnPct = clampInt(w.warnPct, 50, 100, L.defaultWarnPct);
  for (const [id, v] of Object.entries(obj(w.caps)).slice(0, L.maxItems)) {
    if (!idOk(id)) continue;
    const x = obj(v);
    out.warehouse.caps[id] = { cap: clampInt(x.cap, 0, L.maxQty, 0), sellExcess: x.sellExcess === true };
  }
  const s = obj(r.sellExpiring);
  out.sellExpiring.on = s.on === true;
  out.sellExpiring.hours = clampInt(s.hours, 1, 24 * 30, L.defaultHours);
  const b = obj(r.buyInputs);
  out.buyInputs.on = b.on === true;
  out.buyInputs.buildings = Array.isArray(b.buildings) ? (b.buildings.filter((x) => typeof x === 'string' && idOk(x)) as string[]).slice(0, L.maxBuildings) : [];
  for (const [id, v] of Object.entries(obj(b.items)).slice(0, L.maxItems)) {
    if (!idOk(id)) continue;
    const x = obj(v);
    const min = clampInt(x.min, 0, L.maxQty, 0);
    // Bawaan diizinkan: bahan hanya dilarang bila pemain mematikannya secara tegas (on: false).
    out.buyInputs.items[id] = { on: x.on !== false, min, target: Math.max(min, clampInt(x.target, 0, L.maxQty, min)) };
  }
  out.buyInputs.dailyBudget = clampInt(b.dailyBudget, 0, L.maxBudget, L.defaultBudget);
  out.buyInputs.maxQtyPerDay = clampInt(b.maxQtyPerDay, 0, L.maxQty, L.defaultMaxQtyPerDay);
  out.buyInputs.maxPricePct = clampInt(b.maxPricePct, 50, 500, L.defaultMaxPricePct);
  return out;
}

/** Interval pemeriksaan Asisten Produksi (ms game): Pemula 4 jam · Terampil 2 · Ahli 1. */
export function productionCheckMs(tier: StaffTier): number {
  return (tierDef('production', tier).checkHours ?? 4) * 60 * 60_000;
}
