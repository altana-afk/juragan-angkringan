import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { REAL_DAY_MS } from '../src/config/premiumConfig';
import { setLanguageForTest } from '../src/i18n/i18n';
import {
  OFFER_ARTS,
  OFFER_LIMITS,
  contentLabel,
  grantOfferContents,
  offerIdOf,
  offerOnSale,
  offerProductId,
  offerRemaining,
  parseContents,
  validateContents,
  validateOfferInput,
  type OfferContent,
} from '../src/premium/offers';
import { createProfile } from '../src/premium/profile';

/** Isi StarterPack (docs/premium/HANDOVER-TOKO-DINAMIS.md). */
const STARTER: OfferContent[] = [
  { kind: 'diamonds', amount: 100 },
  { kind: 'cash', amount: 500_000 },
  { kind: 'booster', booster: 'income', days: 1 },
  { kind: 'booster', booster: 'customers', days: 1 },
];

const FORM = {
  id: 'starter_pack',
  name: { id: 'StarterPack', en: 'StarterPack' },
  description: { id: 'Paket awal.', en: 'Starter bundle.' },
  priceKind: 'idr',
  price: 15_000,
  contents: STARTER,
  limitPerAccount: 1,
  startsAt: null,
  endsAt: null,
  badge: { id: 'Hemat 70%', en: 'Save 70%' },
  art: 'gift',
  sort: 1,
};

describe('Toko Dinamis: validasi isi paket', () => {
  it('isi yang valid (semua jenis) diterima', () => {
    const all: OfferContent[] = [...STARTER, { kind: 'item', item: 'lucky_box', qty: 2 }, { kind: 'theme', themeId: 'neon_street' }, { kind: 'booster', booster: 'storage', days: 30 }];
    expect(validateContents(all)).toEqual([]);
    expect(parseContents(all)).toEqual(all);
  });

  it('field tambahan dibuang saat dibersihkan', () => {
    expect(parseContents([{ kind: 'diamonds', amount: 5, bonus: 999 }])).toEqual([{ kind: 'diamonds', amount: 5 }]);
  });

  it.each([
    ['bukan daftar', { kind: 'diamonds', amount: 1 }],
    ['kosong', []],
    ['terlalu banyak', Array.from({ length: OFFER_LIMITS.maxContents + 1 }, () => ({ kind: 'diamonds', amount: 1 }))],
    ['jenis tidak dikenal', [{ kind: 'mobil', amount: 1 }]],
    ['diamond 0', [{ kind: 'diamonds', amount: 0 }]],
    ['diamond pecahan', [{ kind: 'diamonds', amount: 1.5 }]],
    ['diamond terlalu banyak', [{ kind: 'diamonds', amount: OFFER_LIMITS.maxDiamonds + 1 }]],
    ['diamond berupa teks', [{ kind: 'diamonds', amount: '100' }]],
    ['kas negatif', [{ kind: 'cash', amount: -5 }]],
    ['kas terlalu besar', [{ kind: 'cash', amount: OFFER_LIMITS.maxCash + 1 }]],
    ['booster tidak dikenal', [{ kind: 'booster', booster: 'speed', days: 1 }]],
    ['booster 0 hari', [{ kind: 'booster', booster: 'income', days: 0 }]],
    ['booster 31 hari', [{ kind: 'booster', booster: 'income', days: 31 }]],
    ['item tidak dikenal', [{ kind: 'item', item: 'emas', qty: 1 }]],
    ['item qty 0', [{ kind: 'item', item: 'lucky_box', qty: 0 }]],
    ['item qty 101', [{ kind: 'item', item: 'lucky_box', qty: 101 }]],
    ['tema tidak ada', [{ kind: 'theme', themeId: 'tema_baru' }]],
    ['tema gratis', [{ kind: 'theme', themeId: 'classic_night' }]],
    ['tema dobel', [{ kind: 'theme', themeId: 'neon_street' }, { kind: 'theme', themeId: 'neon_street' }]],
    ['isi null', [null]],
  ])('ditolak: %s', (_name, x) => {
    const problems = validateContents(x);
    expect(problems.length).toBeGreaterThan(0);
    for (const p of problems) expect(typeof p).toBe('string');
    expect(parseContents(x)).toBeNull();
  });

  it('pesan masalah menyebut nomor isinya', () => {
    expect(validateContents([{ kind: 'diamonds', amount: 1 }, { kind: 'cash', amount: 0 }])[0]).toMatch(/Isi ke-2/);
  });
});

describe('Toko Dinamis: formulir admin', () => {
  it('StarterPack valid', () => {
    const r = validateOfferInput(FORM);
    expect(r.problems).toEqual([]);
    expect(r.value).toMatchObject({ id: 'starter_pack', priceKind: 'idr', price: 15_000, limitPerAccount: 1, art: 'gift' });
  });

  it('angka dari formulir (teks) dibaca; kosong = tanpa batas / tanpa jadwal', () => {
    const r = validateOfferInput({ ...FORM, price: '15000', limitPerAccount: '', startsAt: '', endsAt: '', sort: '', badge: { id: '', en: '' }, art: '' });
    expect(r.problems).toEqual([]);
    expect(r.value).toMatchObject({ price: 15_000, limitPerAccount: null, startsAt: null, endsAt: null, sort: 0, badge: null, art: null });
  });

  it.each([
    ['id salah', { id: 'Starter Pack!' }],
    ['nama kosong', { name: { id: '', en: 'x' } }],
    ['deskripsi terlalu panjang', { description: { id: 'x'.repeat(OFFER_LIMITS.maxDescription + 1), en: '' } }],
    ['jenis harga', { priceKind: 'dollar' }],
    ['harga Rupiah terlalu kecil', { price: 500 }],
    ['harga diamond 0', { priceKind: 'diamonds', price: 0 }],
    ['batas 0', { limitPerAccount: 0 }],
    ['jadwal terbalik', { startsAt: 2_000, endsAt: 1_000 }],
    ['ikon', { art: 'roket' }],
    ['isi salah', { contents: [{ kind: 'diamonds', amount: -1 }] }],
  ])('ditolak: %s', (_name, patch) => {
    const r = validateOfferInput({ ...FORM, ...patch });
    expect(r.value).toBeNull();
    expect(r.problems.length).toBeGreaterThan(0);
  });

  it('ikon penawaran unik dan semuanya ada di art.ts', () => {
    const artType = /export type PremiumArt = ([^;]+);/.exec(readFileSync('src/ui/premium/art.ts', 'utf8'))![1]!;
    expect(new Set(OFFER_ARTS).size).toBe(OFFER_ARTS.length);
    for (const a of OFFER_ARTS) expect(artType).toContain(`'${a}'`);
  });
});

describe('Toko Dinamis: aturan bantu', () => {
  it('productId pesanan penawaran', () => {
    expect(offerProductId('starter_pack')).toBe('offer:starter_pack');
    expect(offerIdOf('offer:starter_pack')).toBe('starter_pack');
    expect(offerIdOf('offer:../x')).toBeNull();
    expect(offerIdOf('diamond_small')).toBeNull();
  });

  it('masa tayang', () => {
    const o = { active: true, startsAt: 100, endsAt: 200 };
    expect(offerOnSale(o, 99)).toBe(false);
    expect(offerOnSale(o, 100)).toBe(true);
    expect(offerOnSale(o, 199)).toBe(true);
    expect(offerOnSale(o, 200)).toBe(false);
    expect(offerOnSale({ ...o, active: false }, 150)).toBe(false);
    expect(offerOnSale({ active: true, startsAt: null, endsAt: null }, 1)).toBe(true);
  });

  it('sisa batas', () => {
    expect(offerRemaining({ limitPerAccount: 1 }, 0)).toBe(1);
    expect(offerRemaining({ limitPerAccount: 1 }, 3)).toBe(0);
    expect(offerRemaining({ limitPerAccount: null }, 3)).toBeNull();
  });
});

describe('Toko Dinamis: pemberian isi', () => {
  const now = 1_800_000_000_000;

  it('diamond, item, booster masuk dompet; kas & tema dikembalikan', () => {
    const w = createProfile();
    const got = grantOfferContents(w, [...STARTER, { kind: 'item', item: 'lucky_box', qty: 2 }, { kind: 'theme', themeId: 'neon_street' }], now, 'P-1');
    expect(w.wallet.diamonds).toBe(100);
    expect(w.wallet.ledger.at(-1)).toMatchObject({ source: 'offer', ref: 'P-1', amount: 100 });
    expect(w.items.lucky_box).toBe(2);
    expect(w.boosters.until.income).toBe(now + REAL_DAY_MS);
    expect(w.boosters.until.customers).toBe(now + REAL_DAY_MS);
    expect(got).toEqual({ cash: 500_000, themes: ['neon_street'], boosters: [{ kind: 'income', until: now + REAL_DAY_MS }, { kind: 'customers', until: now + REAL_DAY_MS }] });
  });

  it('booster yang sudah aktif hampir 30 hari tetap ditambah (paket sudah dibayar)', () => {
    const w = createProfile();
    w.boosters.until.income = now + 29 * REAL_DAY_MS;
    const got = grantOfferContents(w, [{ kind: 'booster', booster: 'income', days: 7 }], now, 'P-2');
    expect(got.boosters[0]!.until).toBe(now + 36 * REAL_DAY_MS);
    expect(w.boosters.log.at(-1)).toMatchObject({ kind: 'income', days: 7, source: 'shop' });
  });
});

describe('Toko Dinamis: label', () => {
  afterEach(() => setLanguageForTest('id'));

  it('Indonesia & Inggris', () => {
    expect(contentLabel({ kind: 'diamonds', amount: 100 })).toBe('100 diamond');
    expect(contentLabel({ kind: 'booster', booster: 'income', days: 1 })).toBe('Booster Income Pass 1 hari');
    expect(contentLabel({ kind: 'cash', amount: 500_000 })).toMatch(/^Uang kas Rp/);
    setLanguageForTest('en');
    expect(contentLabel({ kind: 'booster', booster: 'income', days: 1 })).toBe('Booster Income Pass 1 day');
    expect(contentLabel({ kind: 'booster', booster: 'income', days: 7 })).toBe('Booster Income Pass 7 days');
  });
});
