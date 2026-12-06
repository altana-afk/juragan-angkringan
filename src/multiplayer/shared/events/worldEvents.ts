/**
 * Event dunia Multiplayer (M9) — aturan bersama server & client.
 *
 * Jadwal event DITENTUKAN dari ID room + hari game (deterministik). Server dan client menghitung jadwal yang sama
 * tanpa menyimpan atau mengirim apa pun, dan perhitungan malas (penjualan/produksi yang dikejar belakangan) otomatis
 * memakai event yang berlaku PADA JAM ITU — bukan event yang berlaku saat pemain membuka game.
 *
 * Jenis event (angka di EVENT_DEFS):
 * - festival      : pelanggan di satu lokasi ×1,35 (1 hari)
 * - hujan         : pelanggan di semua lokasi ×0,75 (1 hari)
 * - kelangkaan    : harga beli & jual NPC satu barang ×1,5 (2 hari) — bahan mahal, produsen untung
 * - panen         : pasokan melimpah — harga beli & jual NPC satu barang ×0,7 (2 hari)
 * - pesanan       : pesanan besar NPC — harga jual ke NPC satu barang ×1,4 (1 hari)
 * - listrik       : biaya operasional produksi ×1,5 (1 hari)
 */
import { GOODS, sellPrice, type GoodDef } from '../production/productionRules';
import { ingredientUnitCost, MP_LOCATIONS } from '../stall/stallRules';
import { MS_PER_GAME_DAY, MS_PER_GAME_HOUR } from '../worldClock';

export type WorldEventKind = 'festival' | 'hujan' | 'kelangkaan' | 'panen' | 'pesanan' | 'listrik';

export interface WorldEvent {
  /** ID stabil: `<hari>-<jenis>` (otomatis) atau `adm_…` (dipicu admin). */
  id: string;
  /** true = dipicu admin. */
  admin?: boolean;
  kind: WorldEventKind;
  startMs: number;
  endMs: number;
  /** festival: ID lokasi. */
  location?: string;
  /** kelangkaan/panen/pesanan: ID barang. */
  item?: string;
}

export const EVENT_CONFIG = {
  /** Hari pertama selalu tenang (pemain baru sedang belajar). */
  firstEventDay: 2,
  /** Peluang ada event baru yang dimulai pada suatu hari. */
  dailyChance: 0.6,
  /** Event dimulai pukul 06.00 hari itu. */
  startHour: 6,
  /** Pengumuman: event besok sudah terlihat. */
  lookAheadDays: 1,
} as const;

export const EVENT_DEFS: Record<WorldEventKind, { weight: number; days: number; demand?: number; buy?: number; sell?: number; opCost?: number }> = {
  festival: { weight: 3, days: 1, demand: 1.35 },
  hujan: { weight: 2, days: 1, demand: 0.75 },
  kelangkaan: { weight: 2, days: 2, buy: 1.5, sell: 1.5 },
  panen: { weight: 2, days: 2, buy: 0.7, sell: 0.7 },
  pesanan: { weight: 2, days: 1, sell: 1.4 },
  listrik: { weight: 1, days: 1, opCost: 1.5 },
};

/** Lokasi angkringan yang bisa kebagian festival (urutan tetap → jadwal stabil). */
export const FESTIVAL_LOCATIONS: readonly string[] = MP_LOCATIONS.map((l) => l.id);

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rng(seed: number): () => number {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const KINDS = Object.keys(EVENT_DEFS) as WorldEventKind[];
/** Barang yang bisa terkena kelangkaan/panen/pesanan: semua barang pasar NPC. */
export const TRADE_GOODS: readonly string[] = GOODS.map((g) => g.id);

/** Event yang DIMULAI pada hari game `day` (1-based), atau null. */
export function eventStartingOn(seed: string, day: number, locations: readonly string[] = FESTIVAL_LOCATIONS): WorldEvent | null {
  if (day < EVENT_CONFIG.firstEventDay) return null;
  const r = rng(hash(`${seed}:${day}`));
  if (r() >= EVENT_CONFIG.dailyChance) return null;
  const total = KINDS.reduce((a, k) => a + EVENT_DEFS[k].weight, 0);
  let pick = r() * total;
  let kind: WorldEventKind = KINDS[0]!;
  for (const k of KINDS) {
    pick -= EVENT_DEFS[k].weight;
    if (pick < 0) {
      kind = k;
      break;
    }
  }
  const startMs = (day - 1) * MS_PER_GAME_DAY + EVENT_CONFIG.startHour * MS_PER_GAME_HOUR;
  const ev: WorldEvent = { id: `${day}-${kind}`, kind, startMs, endMs: startMs + EVENT_DEFS[kind].days * MS_PER_GAME_DAY };
  if (kind === 'festival') ev.location = locations[Math.floor(r() * locations.length)] ?? locations[0];
  if (kind === 'kelangkaan' || kind === 'panen' || kind === 'pesanan') ev.item = TRADE_GOODS[Math.floor(r() * TRADE_GOODS.length)];
  return ev;
}

const MAX_DAYS = Math.max(...KINDS.map((k) => EVENT_DEFS[k].days));

/**
 * Sumber event satu room: jadwal otomatis (dari `seed` = ID room, bisa dimatikan admin) + event yang dipicu admin
 * (disimpan server di tabel `admin_events` & dikirim ke client lewat pesan `events`). Boleh juga hanya string seed.
 */
export interface EventSource {
  seed: string;
  auto: boolean;
  custom: readonly WorldEvent[];
}
export type EventSrc = string | EventSource;
const norm = (src: EventSrc): EventSource => (typeof src === 'string' ? { seed: src, auto: true, custom: [] } : src);

/** Semua event yang aktif pada waktu game `gameMs`. */
export function activeEvents(src: EventSrc, gameMs: number): WorldEvent[] {
  const s = norm(src);
  const out: WorldEvent[] = [];
  if (s.auto) {
    const day = Math.floor(gameMs / MS_PER_GAME_DAY) + 1;
    for (let d = day - MAX_DAYS; d <= day; d++) {
      const ev = eventStartingOn(s.seed, d);
      if (ev && ev.startMs <= gameMs && gameMs < ev.endMs) out.push(ev);
    }
  }
  for (const ev of s.custom) if (ev.startMs <= gameMs && gameMs < ev.endMs) out.push(ev);
  return out;
}

/** Event aktif + yang akan dimulai dalam `lookAheadDays` hari ke depan (untuk pengumuman). */
export function visibleEvents(src: EventSrc, gameMs: number): { active: WorldEvent[]; upcoming: WorldEvent[] } {
  const s = norm(src);
  const day = Math.floor(gameMs / MS_PER_GAME_DAY) + 1;
  const upcoming: WorldEvent[] = [];
  if (s.auto) {
    for (let d = day; d <= day + EVENT_CONFIG.lookAheadDays; d++) {
      const ev = eventStartingOn(s.seed, d);
      if (ev && ev.startMs > gameMs) upcoming.push(ev);
    }
  }
  for (const ev of s.custom) if (ev.startMs > gameMs) upcoming.push(ev);
  upcoming.sort((a, b) => a.startMs - b.startMs);
  return { active: activeEvents(s, gameMs), upcoming };
}

/** Batas event yang dipicu admin. */
export const ADMIN_EVENT_LIMITS = { maxDays: 7, maxDelayDays: 7, maxActive: 10 } as const;

/** Validasi event buatan admin (dipakai server). Mengembalikan pesan salah atau null. */
export function adminEventProblem(e: { kind: unknown; days: unknown; delayHours: unknown; item?: unknown; location?: unknown }): string | null {
  if (typeof e.kind !== 'string' || !(e.kind in EVENT_DEFS)) return 'bad_kind';
  if (!Number.isInteger(e.days) || (e.days as number) < 1 || (e.days as number) > ADMIN_EVENT_LIMITS.maxDays) return 'bad_days';
  if (!Number.isInteger(e.delayHours) || (e.delayHours as number) < 0 || (e.delayHours as number) > ADMIN_EVENT_LIMITS.maxDelayDays * 24) return 'bad_delay';
  if (e.kind === 'festival' && !(typeof e.location === 'string' && FESTIVAL_LOCATIONS.includes(e.location))) return 'bad_location';
  if ((e.kind === 'kelangkaan' || e.kind === 'panen' || e.kind === 'pesanan') && !(typeof e.item === 'string' && TRADE_GOODS.includes(e.item))) return 'bad_item';
  return null;
}

/** Pengali jumlah pelanggan angkringan di `location`. */
export function demandFactor(seed: EventSrc, gameMs: number, location: string): number {
  let f = 1;
  for (const e of activeEvents(seed, gameMs)) {
    const d = EVENT_DEFS[e.kind].demand;
    if (d && (e.kind !== 'festival' || e.location === location)) f *= d;
  }
  return f;
}

/** Pengali harga beli bahan dari NPC (pasar NPC & bahan masak). */
export function buyFactor(seed: EventSrc, gameMs: number, item: string): number {
  let f = 1;
  for (const e of activeEvents(seed, gameMs)) if (e.item === item && EVENT_DEFS[e.kind].buy) f *= EVENT_DEFS[e.kind].buy!;
  return f;
}

/** Pengali harga jual barang ke NPC. */
export function sellFactor(seed: EventSrc, gameMs: number, item: string): number {
  let f = 1;
  for (const e of activeEvents(seed, gameMs)) if (e.item === item && EVENT_DEFS[e.kind].sell) f *= EVENT_DEFS[e.kind].sell!;
  return f;
}

/** Pengali biaya operasional produksi. */
export function opCostFactor(seed: EventSrc, gameMs: number): number {
  let f = 1;
  for (const e of activeEvents(seed, gameMs)) if (EVENT_DEFS[e.kind].opCost) f *= EVENT_DEFS[e.kind].opCost!;
  return f;
}

/** Harga beli satuan dari pasar NPC saat ini (dengan event). */
export function npcBuyUnit(good: GoodDef, seed: EventSrc, gameMs: number): number {
  return Math.ceil(good.unitPrice * buyFactor(seed, gameMs, good.id));
}
/** Harga jual satuan ke pasar NPC saat ini (dengan event). */
export function npcSellUnit(good: GoodDef, seed: EventSrc, gameMs: number): number {
  return Math.max(1, Math.floor(sellPrice(good) * sellFactor(seed, gameMs, good.id)));
}

/**
 * Modal bahan per porsi bila SEMUA bahan dibeli dari pasar NPC saat ini (dengan event). Sama dengan yang dipotong
 * server saat memasak tanpa stok gudang; bahan dari gudang sendiri membuat biaya sebenarnya lebih murah.
 */
export function eventUnitCost(ingredients: Readonly<Record<string, number>>, seed: EventSrc, gameMs: number): number {
  let sum = 0;
  for (const [id, qty] of Object.entries(ingredients)) sum += ingredientUnitCost(id) * buyFactor(seed, gameMs, id) * qty;
  return Math.ceil(sum);
}
