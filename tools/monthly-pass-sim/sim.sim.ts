/**
 * SIMULASI EKONOMI MONTHLY PASS (0.27.0, Fase 6).
 *
 * Menjalankan bot pemain (tests/helpers/bot.ts) dengan data & rumus game asli, mengumpulkan pendapatan, laba bersih,
 * dan kepuasan per hari game, lalu menghitung poin Monthly Pass (src/premium/monthly.ts) dan level yang dicapai
 * dalam satu season 30 hari untuk berbagai pola bermain.
 *
 * Jalankan: npx vitest run -c tools/monthly-pass-sim/vitest.config.ts   (±2–5 menit)
 * Hasil dipakai untuk angka di src/config/monthlyPassConfig.ts (lihat docs/premium/MONTHLY-PASS.md §4).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { runBot, type BotDay } from '../../tests/helpers/bot';
import { levelFor, pointsFor } from '../../src/premium/monthly';
import { MONTHLY_POINTS, MONTHLY_SEASON } from '../../src/config/monthlyPassConfig';

it('simulasi Monthly Pass', () => {
  const DAYS = Number(process.env.SIM_DAYS ?? 150);
  const q = (xs: number[], p: number): number => {
    const s = [...xs].sort((a, b) => a - b);
    return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0;
  };
  const rp = (n: number): string => `Rp${Math.round(n / 1000)}rb`;

  interface Profile {
    name: string;
    log: BotDay[];
  }

  // Data bot disimpan ke file supaya rumus poin bisa disetel ulang tanpa menjalankan bot lagi (hapus file untuk mengulang).
  const DATA = 'tools/monthly-pass-sim/bot-data.json';
  const profiles: Profile[] = existsSync(DATA)
    ? (JSON.parse(readFileSync(DATA, 'utf8')) as Profile[])
    : [
        { name: 'gratis', log: runBot(DAYS).log },
        { name: 'booster sementara', log: runBot(DAYS, { premium: { boosters: ['income', 'customers', 'storage'] } }).log },
        { name: 'semua premium', log: runBot(DAYS, { premium: { pass: true, perms: ['income', 'customers', 'storage'], boosters: ['income', 'customers', 'storage'] } }).log },
      ];
  if (!existsSync(DATA)) writeFileSync(DATA, JSON.stringify(profiles));
  const lines: string[] = [];
  const log = (t: string): void => void lines.push(t);

  log(`\n=== Data ekonomi bot (${DAYS} hari game, lokasi awal) ===`);
  const stages: [string, number, number][] = [
    ['baru (hari 1–20)', 1, 20],
    ['menengah (hari 21–60)', 21, 60],
    ['late (hari 61+)', 61, 100_000],
  ];
  for (const p of profiles) {
    log(`\n-- ${p.name} (bertahan ${p.log.length} hari) --`);
    for (const [label, a, b] of stages) {
      const rows = p.log.filter((r) => r.day >= a && r.day <= b);
      if (!rows.length) continue;
      const pts = rows.map((r) => pointsFor({ revenue: r.revenue, netProfit: r.net, satisfaction: r.satisfaction }).total);
      log(
        `${label.padEnd(24)} pendapatan med ${rp(q(rows.map((r) => r.revenue), 0.5))} (p90 ${rp(q(rows.map((r) => r.revenue), 0.9))}) · laba med ${rp(q(rows.map((r) => r.net), 0.5))} · rugi ${rows.filter((r) => r.net < 0).length}/${rows.length} hari · kepuasan med ${q(rows.map((r) => r.satisfaction), 0.5).toFixed(0)} · poin/hari med ${q(pts, 0.5)} (p10 ${q(pts, 0.1)}, p90 ${q(pts, 0.9)})`,
      );
    }
  }

  /** Pola bermain dalam 30 hari nyata: hari aktif & hari game per hari aktif. */
  const patterns: [string, number, number][] = [
    ['jarang (10 hari, 2 hari game)', 10, 2],
    ['santai (15 hari, 3 hari game)', 15, 3],
    ['rutin (22 hari, 5 hari game)', 22, 5],
    ['konsisten (28 hari, 8 hari game)', 28, 8],
    ['hardcore (30 hari, 30 hari game → dibatasi)', 30, 30],
  ];

  log(`\n=== Level akhir season (${MONTHLY_SEASON.days} hari, maks ${MONTHLY_POINTS.settlementsPerRealDay} hari game berpoin per hari WIB) ===`);
  for (const p of profiles) {
    for (const [label, a] of [['mulai dari hari 1', 1], ['mulai dari hari 40', 40], ['mulai dari hari 100', 100]] as const) {
      const rows = p.log.filter((r) => r.day >= a);
      const out: string[] = [];
      for (const [name, activeDays, perDay] of patterns) {
        let idx = 0;
        let points = 0;
        for (let d = 0; d < activeDays; d++) {
          for (let g = 0; g < perDay; g++) {
            const r = rows[idx % Math.max(1, rows.length)];
            idx++;
            if (!r || g >= MONTHLY_POINTS.settlementsPerRealDay) continue;
            points += pointsFor({ revenue: r.revenue, netProfit: r.net, satisfaction: r.satisfaction }).total;
          }
        }
        out.push(`${name}: Lv ${levelFor(points).level}`);
      }
      log(`${p.name.padEnd(14)} ${label.padEnd(18)} ${out.join(' · ')}`);
    }
  }

  writeFileSync('tools/monthly-pass-sim/hasil.md', '```\n' + lines.join('\n') + '\n```\n');
}, 1_800_000);
