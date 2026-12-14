import { describe, expect, it } from 'vitest';
import { MONTHLY_SEASON, PAID_TRACK, type MpReward } from '../src/config/monthlyPassConfig';
import { SEASON_PLANS } from '../src/config/monthlySeasons';
import { ITEM_IDS, PRODUCTS, THEMES } from '../src/config/premiumConfig';
import { SEASON_THEMES } from '../src/config/seasonThemes';
import { rewardAt, seasonTracks } from '../src/premium/monthly';
import { SERVER_PRODUCTS } from '../server/payments/src/catalog';

/**
 * Pemeriksa file konfigurasi season (monthlySeasons.ts & seasonThemes.ts).
 * Kalau tes ini gagal, pesannya menyebut season, level, dan apa yang perlu diperbaiki.
 */

const BADGE_LEVEL = PAID_TRACK.findIndex((r) => r.kind === 'badge') + 1;

function rewardProblem(r: MpReward): string | null {
  switch (r.kind) {
    case 'cash':
    case 'diamonds':
      return Number.isInteger(r.amount) && r.amount > 0 ? null : `jumlah ${r.kind} harus bilangan bulat > 0 (sekarang ${r.amount})`;
    case 'item':
      if (!ITEM_IDS.includes(r.item)) return `item "${r.item}" tidak dikenal. Pilihan: ${ITEM_IDS.join(', ')}`;
      return Number.isInteger(r.qty) && r.qty > 0 ? null : `qty item harus bilangan bulat > 0 (sekarang ${r.qty})`;
    case 'theme':
      return THEMES.some((t) => t.id === r.themeId) ? null : `tema "${r.themeId}" belum dibuat di src/config/seasonThemes.ts`;
    case 'badge':
      return null;
    default:
      return `jenis hadiah tidak dikenal: ${JSON.stringify(r)}`;
  }
}

describe('konfigurasi hadiah season', () => {
  it('setiap hadiah pengganti valid (level 1–60, jenis & isi benar)', () => {
    const problems: string[] = [];
    for (const [seasonKey, plan] of Object.entries(SEASON_PLANS)) {
      const season = Number(seasonKey);
      if (!Number.isInteger(season) || season < 1) problems.push(`Season "${seasonKey}": nomor season harus 1, 2, 3, ...`);
      if (!plan.title?.id || !plan.title?.en) problems.push(`Season ${seasonKey}: isi title.id (Indonesia) dan title.en (Inggris)`);
      for (const track of ['free', 'paid'] as const) {
        for (const [levelKey, reward] of Object.entries(plan[track] ?? {})) {
          const level = Number(levelKey);
          const where = `Season ${seasonKey} ${track} level ${levelKey}`;
          if (!Number.isInteger(level) || level < 1 || level > MONTHLY_SEASON.maxLevel) problems.push(`${where}: level harus 1–${MONTHLY_SEASON.maxLevel}`);
          if (track === 'paid' && level === BADGE_LEVEL) problems.push(`${where}: level ${BADGE_LEVEL} Paid adalah Lencana Juragan Bulanan, pakai level lain`);
          const p = reward ? rewardProblem(reward) : 'hadiah kosong';
          if (p) problems.push(`${where}: ${p}`);
        }
      }
    }
    expect(problems, problems.join('\n')).toEqual([]);
  });

  it('tema season: id unik & aman, punya nama 2 bahasa, otomatis jadi produk hadiah (game & server)', () => {
    const problems: string[] = [];
    const seen = new Set<string>();
    for (const t of SEASON_THEMES) {
      if (!/^[a-z0-9_]{3,40}$/.test(t.id)) problems.push(`tema "${t.id}": id hanya huruf kecil, angka, garis bawah (3–40 karakter)`);
      if (seen.has(t.id)) problems.push(`tema "${t.id}": id dipakai dua kali`);
      seen.add(t.id);
      if (!t.name.id || !t.name.en || !t.description.id || !t.description.en) problems.push(`tema "${t.id}": isi nama & deskripsi Indonesia dan Inggris`);
      for (const [k, v] of Object.entries(t.css)) if (!/^(#[0-9a-fA-F]{6}|rgba?\([^)]*\))$/.test(v)) problems.push(`tema "${t.id}": warna ${k} = "${v}" tidak valid`);
      if (!PRODUCTS.some((p) => p.id === `theme_${t.id}` && p.rewardOnly)) problems.push(`tema "${t.id}": produk hadiah tidak terbentuk`);
      if (!SERVER_PRODUCTS.some((p) => p.id === `theme_${t.id}` && p.rewardOnly)) problems.push(`tema "${t.id}": server tidak mengenal produknya`);
    }
    expect(problems, problems.join('\n')).toEqual([]);
  });

  it('setiap season punya 60 + 60 hadiah; season tanpa rencana memakai hadiah dasar', () => {
    for (const s of [1, 2, 3, 12]) {
      expect(seasonTracks(s).free).toHaveLength(MONTHLY_SEASON.maxLevel);
      expect(seasonTracks(s).paid).toHaveLength(MONTHLY_SEASON.maxLevel);
      expect(seasonTracks(s).paid[BADGE_LEVEL - 1]!.kind).toBe('badge');
    }
    const unplanned = Math.max(0, ...Object.keys(SEASON_PLANS).map(Number)) + 1;
    expect(seasonTracks(unplanned).paid).toEqual(PAID_TRACK);
  });

  it('Season 1 tetap sama seperti saat rilis (tema di Paid 30 & 60)', () => {
    expect(rewardAt(30, 'paid', 1)).toEqual({ kind: 'theme', themeId: 'senja_kopi' });
    expect(rewardAt(60, 'paid', 1)).toEqual({ kind: 'theme', themeId: 'malam_hujan' });
    expect(rewardAt(61, 'paid', 1)).toBeNull();
  });
});
