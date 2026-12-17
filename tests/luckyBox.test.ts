import { describe, expect, it } from 'vitest';
import { EXCLUSIVE_DUPLICATE_DIAMONDS, GUEST_RESIDENT_IDS, LUCKY_EXCLUSIVES } from '../src/config/luckyExclusives';
import { LUCKY_BOX_TABLE, type LuckyBoxId } from '../src/config/premiumConfig';
import { createInitialState } from '../src/core/GameState';
import { CATALOG } from '../src/data/catalog';
import { residentDef } from '../src/data/npc';
import { luckyOdds, luckyTier, rollLuckyBox } from '../src/premium/lucky';
import { parseOp, runOp, type WalletState } from '../src/premium/ops';
import { createProfile, nextWibMidnight, sanitizeProfile } from '../src/premium/profile';
import { unlockExclusiveRecipes } from '../src/premium/PremiumService';
import { residentFor } from '../src/systems/NpcSocialSystem';
import { refreshUnlocks } from '../src/systems/RecipeSystem';

const wallet = (): WalletState => {
  const p = createProfile();
  return { wallet: p.wallet, items: p.items, boosters: p.boosters, daily: p.daily, flags: p.flags };
};
const ALL = LUCKY_EXCLUSIVES.map((e) => e.id);
const BOXES: LuckyBoxId[] = ['lucky_box', 'lucky_box_special', 'lucky_box_premium'];
const NOW = Date.UTC(2026, 11, 17, 5, 0, 0);

describe('hadiah khas Lucky Box', () => {
  it('data: id unik, rujukan ke varian/resep/warga yang ada', () => {
    expect(new Set(ALL).size).toBe(ALL.length);
    for (const e of LUCKY_EXCLUSIVES) {
      if (e.kind === 'recipe') expect(CATALOG.recipe(e.ref).unlock.type, e.id).toBe('lucky');
      if (e.kind === 'guest') expect(residentDef(e.ref), e.id).toBeDefined();
    }
    // Resep hadiah khas tidak terbuka dengan sendirinya walau semua syarat permainan terpenuhi.
    const s = createInitialState(CATALOG);
    s.player.popularity = 100;
    s.player.money = 1e9;
    refreshUnlocks(s, CATALOG);
    for (const e of LUCKY_EXCLUSIVES.filter((x) => x.kind === 'recipe')) expect(s.unlockedRecipes).not.toContain(e.ref);
  });

  it('setiap kotak bisa memberi hadiah khas; peluang yang ditampilkan berjumlah 100%', () => {
    for (const box of BOXES) {
      expect(LUCKY_BOX_TABLE[box].some((p) => p.kind === 'exclusive'), box).toBe(true);
      expect(luckyOdds(box).reduce((s, o) => s + o.pct, 0)).toBeCloseTo(100, 6);
    }
  });

  it('undian hadiah khas hanya memilih yang belum dimiliki; koleksi lengkap = diamond pengganti', () => {
    const owned = ALL.slice(0, -1);
    let hits = 0;
    for (let seed = 1; seed < 3000; seed++) {
      const r = rollLuckyBox('lucky_box_premium', seed, owned);
      if (r.kind === 'exclusive') {
        expect(r.id).toBe(ALL[ALL.length - 1]);
        hits++;
      }
      const full = rollLuckyBox('lucky_box_premium', seed, ALL);
      expect(full.kind).not.toBe('exclusive');
      if (full.kind === 'diamonds' && full.fromExclusive) expect(full.amount).toBe(EXCLUSIVE_DUPLICATE_DIAMONDS[full.fromExclusive]);
    }
    expect(hits).toBeGreaterThan(0);
  });

  it('hasil tetap untuk benih yang sama', () => {
    for (let seed = 1; seed < 50; seed++) expect(rollLuckyBox('lucky_box', seed, [])).toEqual(rollLuckyBox('lucky_box', seed, []));
  });

  it('membuka kotak memasukkan hadiah khas ke koleksi dompet, tidak pernah dobel', () => {
    const w = wallet();
    w.items.lucky_box_premium = 400;
    for (let i = 0; i < 400; i++) runOp(w, { type: 'use_item', item: 'lucky_box_premium' }, { now: NOW, ownsPass: false });
    expect(new Set(w.flags.collection).size).toBe(w.flags.collection.length);
    expect(w.flags.collection.length).toBe(ALL.length);
  });

  it('tingkat kejutan animasi', () => {
    expect(luckyTier({ kind: 'cash', amount: 60_000 })).toBe('biasa');
    expect(luckyTier({ kind: 'cash', amount: 1_000_000 })).toBe('besar');
    expect(luckyTier({ kind: 'exclusive', id: 'cart_keraton' })).toBe('sangat_langka');
    expect(luckyTier({ kind: 'exclusive', id: 'cart_lurik' })).toBe('langka');
  });
});

describe('Lucky Box gratis harian', () => {
  it('sekali per hari WIB, tanpa diamond; reset 00.00 WIB', () => {
    const w = wallet();
    const out = runOp(w, { type: 'lucky_free' }, { now: NOW, ownsPass: false });
    expect(out.spent).toBe(0);
    expect(out.prize).toBeDefined();
    expect(() => runOp(w, { type: 'lucky_free' }, { now: NOW + 60_000, ownsPass: false })).toThrow();
    const tomorrow = nextWibMidnight(NOW) + 1000;
    expect(() => runOp(w, { type: 'lucky_free' }, { now: tomorrow, ownsPass: false })).not.toThrow();
  });

  it('operasi dikenali server (parseOp) dan flags lama dirapikan', () => {
    expect(parseOp({ type: 'lucky_free' })).toEqual({ type: 'lucky_free' });
    const p = sanitizeProfile({ flags: { tutorialRewarded: true, luckySeed: 9, collection: ['cart_lurik', 'palsu', 'cart_lurik'] } });
    expect(p.flags.collection).toEqual(['cart_lurik']);
    expect(p.flags.luckyFreeDay).toBe(0);
    expect(p.entitlements.cosmetics).toEqual({ cart: null, canopy: null });
    // Kosmetik yang dipakai harus jenis yang cocok.
    expect(sanitizeProfile({ entitlements: { cosmetics: { cart: 'canopy_batik', canopy: 'canopy_batik' } } }).entitlements.cosmetics).toEqual({ cart: null, canopy: 'canopy_batik' });
  });
});

describe('efek hadiah khas di permainan', () => {
  it('resep dari koleksi terbuka di save', () => {
    const s = createInitialState(CATALOG);
    expect(unlockExclusiveRecipes(s, ['recipe_wedang_uwuh', 'cart_lurik'])).toBe(true);
    expect(s.unlockedRecipes).toContain('wedang_uwuh');
    expect(unlockExclusiveRecipes(s, ['recipe_wedang_uwuh'])).toBe(false);
  });

  it('warga tamu hanya muncul bila dimiliki', () => {
    for (const id of GUEST_RESIDENT_IDS) {
      const r = residentDef(id)!;
      const [type, pal] = [r.look.slice(0, r.look.lastIndexOf('_')), Number(r.look.slice(r.look.lastIndexOf('_') + 1))];
      const without = new Set<string>();
      const withGuest = new Set<string>();
      for (let g = 0; g < 60; g++) {
        without.add(residentFor(type, pal, 4, g)!.id);
        withGuest.add(residentFor(type, pal, 4, g, [id])!.id);
      }
      expect(without.has(id)).toBe(false);
      expect(withGuest.has(id)).toBe(true);
    }
  });
});
