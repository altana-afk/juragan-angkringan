import { describe, expect, it } from 'vitest';
import { MONTHLY_SEASON, PAID_TRACK, type MpReward } from '../src/config/monthlyPassConfig';
import { SEASON_PLANS } from '../src/config/monthlySeasons';
import { ITEM_IDS, PRODUCTS, THEMES } from '../src/config/premiumConfig';
import { SEASON_PARTICLES, SEASON_SHEETS, SEASON_THEMES } from '../src/config/seasonThemes';
import { existsSync, readFileSync } from 'node:fs';
import { STUDIO_PARTICLES, STUDIO_SHEETS } from '../tools/season-studio/constants';
import { pngSize } from '../tools/season-studio/server';
import { plansFile, themesFile } from '../tools/season-studio/serialize';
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

  it('gambar tema ada di public/, lembar sprite berukuran sama dengan aslinya, efek dunia dalam batas', () => {
    const problems: string[] = [];
    const exists = (path: string, what: string, id: string): boolean => {
      if (!/^season\/[a-z0-9_]+\/[a-z0-9_-]+\.(png|jpg|webp)$/.test(path)) {
        problems.push(`tema "${id}": ${what} "${path}" harus berbentuk season/<id>/nama.png`);
        return false;
      }
      if (!existsSync(`public/${path}`)) {
        problems.push(`tema "${id}": ${what} public/${path} tidak ada`);
        return false;
      }
      return true;
    };
    for (const t of SEASON_THEMES as readonly import('../src/config/seasonThemes').SeasonThemeInput[]) {
      if (t.panelImage) exists(t.panelImage, 'tekstur panel', t.id);
      const w = t.world;
      if (!w) continue;
      if (w.backdrop) exists(w.backdrop, 'latar', t.id);
      for (const [sheet, path] of Object.entries(w.sprites ?? {})) {
        if (!SEASON_SHEETS.includes(sheet as never)) problems.push(`tema "${t.id}": lembar "${sheet}" tidak dikenal`);
        else if (path && exists(path, `lembar ${sheet}`, t.id)) {
          const want = pngSize(readFileSync(`src/assets/atlas/${sheet}.png`));
          const got = pngSize(readFileSync(`public/${path}`));
          if (!got || got.width !== want!.width || got.height !== want!.height) problems.push(`tema "${t.id}": lembar ${sheet} harus ${want!.width}×${want!.height} px`);
        }
      }
      if (w.particles && !SEASON_PARTICLES.includes(w.particles)) problems.push(`tema "${t.id}": partikel "${w.particles}" tidak dikenal`);
      if (w.flicker !== undefined && (w.flicker < 0 || w.flicker > 1)) problems.push(`tema "${t.id}": flicker harus 0..1`);
      if (w.overlay && (w.overlay.alpha < 0 || w.overlay.alpha > 0.6)) problems.push(`tema "${t.id}": overlay.alpha harus 0..0.6`);
    }
    expect(problems, problems.join('\n')).toEqual([]);
  });

  it('Studio: daftar partikel & lembar sama dengan game; file yang ditulis Studio tetap utuh', () => {
    expect([...STUDIO_PARTICLES]).toEqual([...SEASON_PARTICLES]);
    expect([...STUDIO_SHEETS]).toEqual([...SEASON_SHEETS]);
    const themesSrc = readFileSync('src/config/seasonThemes.ts', 'utf8');
    const out = themesFile(themesSrc, [{ id: 'x_y', name: { id: "Ka'b", en: 'B' }, css: { '--c-bg': '#000000' }, lightTint: 0xff00aa, world: { grade: { hue: -10 } } }]);
    expect(out).toContain("name: { id: 'Ka\\'b', en: 'B' }");
    expect(out).toContain('lightTint: 0xff00aa');
    expect(out).toContain("'--c-bg': '#000000'");
    expect(out.split('export const SEASON_THEMES')[0]).toBe(themesSrc.split('export const SEASON_THEMES')[0]);
    expect(out).toContain('] as const satisfies readonly SeasonThemeInput[];');
    const plansSrc = readFileSync('src/config/monthlySeasons.ts', 'utf8');
    const p = plansFile(plansSrc, { 3: { title: { id: 'C', en: 'C' } }, 1: { title: { id: 'A', en: 'A' }, paid: { 30: { kind: 'diamonds', amount: 5 } } } });
    expect(p.indexOf('  1: ')).toBeLessThan(p.indexOf('  3: '));
    expect(p.trimEnd().endsWith('};')).toBe(true);
  });

  it('efek dunia: pelanggan hantu & kedip lampu mengikuti tema aktif', async () => {
    const { customerSkin, setWorldSkin, skinFlicker } = await import('../src/world/seasonSkin');
    const { flickerFactor } = await import('../src/world/flicker');
    setWorldSkin({ customers: { style: 'ghost', tint: '#aabbcc', alpha: 0.5 }, flicker: 0.8 });
    expect(customerSkin()).toEqual({ ghost: true, tint: 0xaabbcc, alpha: 0.5 });
    expect(skinFlicker()).toBe(0.8);
    const dims = [0, 500, 1000, 1500].map((t) => flickerFactor({ flicker: 0, seed: 3 }, t));
    expect(Math.min(...dims)).toBeLessThan(0.9);
    setWorldSkin(null);
    expect(customerSkin().ghost).toBe(false);
    expect(flickerFactor({ flicker: 0, seed: 3 }, 500)).toBe(1);
  });
});
