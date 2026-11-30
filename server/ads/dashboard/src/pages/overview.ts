/** Halaman Ringkasan: status provider, billboard aktif, angka utama, dan grafik permintaan harian. */
import { api } from '../api';
import { lineChart } from '../chart';
import { h } from '../dom';
import { fmtDay, fmtInt, fmtMoney, fmtPct, lastDays } from '../format';
import { locale, t } from '../i18n';
import { stateLabel } from '../labels';
import type { Overview, Provider } from '../types';
import { badge, emptyView, pageHeader, segmented, statTile, withLoading, type AppCtx } from '../ui';

let days = 30;

/** Isi setiap hari dalam rentang (backend hanya mengirim hari yang punya data). */
function fillDays(o: Overview): { labels: string[]; requests: number[]; filled: number[] } {
  const byDay = new Map(o.daily.map((d) => [d.day, d]));
  const labels: string[] = [];
  const requests: number[] = [];
  const filled: number[] = [];
  for (let ms = Date.parse(`${o.range.from}T00:00:00Z`); ms <= Date.parse(`${o.range.to}T00:00:00Z`); ms += 86400_000) {
    const day = new Date(ms).toISOString().slice(0, 10);
    const d = byDay.get(day);
    labels.push(fmtDay(day, locale()));
    requests.push(d?.requests ?? 0);
    filled.push(d?.filled ?? 0);
  }
  return { labels, requests, filled };
}

export function renderOverview(root: HTMLElement, ctx: AppCtx): void {
  const body = h('div', { class: 'page-body' });
  const range = segmented(
    t('Rentang waktu'),
    [7, 30, 90].map((d) => ({ value: d, label: t('{n} hari', { n: d }) })),
    days,
    (v) => {
      days = v;
      renderOverview(root, ctx);
    },
  );
  root.replaceChildren(pageHeader(t('Ringkasan'), t('Keadaan sistem iklan billboard dalam {n} hari terakhir.', { n: days }), range), body);

  const loc = locale();
  void withLoading(
    body,
    () => {
      const r = lastDays(days, Date.now());
      return Promise.all([api<Overview>('GET', `/api/admin/overview?from=${r.from}&to=${r.to}`), api<{ providers: Provider[] }>('GET', '/api/admin/providers')]);
    },
    ([o, { providers }]) => {
      const currency = providers.find((x) => x.active)?.config.currency ?? 'USD';
      const m = o.totals;
      const revenueNote = o.demo ? t('Provider demo tidak menghasilkan pendapatan.') : m.estimatedRevenue === null ? t('Isi eCPM dari laporan resmi provider untuk melihat estimasi.') : t('Perkiraan, bukan laporan resmi provider.');
      const tiles = h(
        'div',
        { class: 'stats' },
        statTile(t('Billboard aktif'), `${fmtInt(o.billboards.active, loc)} / ${fmtInt(o.billboards.total, loc)}`, null, o.billboards.inactive ? t('{n} nonaktif', { n: o.billboards.inactive }) : t('Semua aktif')),
        statTile(t('Permintaan iklan'), fmtInt(m.requests, loc), 'server'),
        statTile(t('Fill rate'), fmtPct(m.fillRate, loc), 'server', t('Permintaan yang mendapat materi iklan.')),
        statTile(t('Terlihat pemain'), fmtInt(m.visible, loc), 'game', t('Bukan impresi berbayar.')),
        statTile(t('Impresi valid'), fmtInt(m.validImpressions, loc), 'provider', o.demo ? t('Provider demo tidak pernah mengonfirmasi impresi.') : undefined),
        statTile(t('Estimasi pendapatan'), fmtMoney(m.estimatedRevenue, currency, loc), 'provider', revenueNote),
      );

      const p = o.provider;
      const provider = h(
        'section',
        { class: 'card' },
        h('h2', { text: t('Provider aktif') }),
        h(
          'div',
          { class: 'provider-line' },
          h('strong', { text: p.id }),
          p.demo ? badge(t('DEMO'), 'demo') : null,
          badge(`${p.ok ? '●' : '○'} ${stateLabel(p.state)}`, p.ok ? 'good' : 'bad'),
        ),
        h('p', { class: 'muted', text: p.message }),
        h('a', { class: 'link', text: t('Kelola jaringan iklan'), attrs: { href: '#/jaringan' } }),
      );

      const { labels, requests, filled } = fillDays(o);
      const any = requests.some((v) => v > 0);
      const chartCard = h(
        'section',
        { class: 'card' },
        h('h2', { text: t('Permintaan per hari') }),
        h('p', { class: 'muted small', text: t('Dihitung server dari game yang memuat peta. Arahkan atau sentuh grafik untuk melihat angkanya.') }),
        any
          ? lineChart({
              labels,
              series: [
                { name: t('Permintaan'), color: '#2a64b0', values: requests },
                { name: t('Terisi materi'), color: '#c27c1e', values: filled },
              ],
              format: (v) => fmtInt(v, loc),
              summary: t('Grafik permintaan dan permintaan terisi per hari, total {a} permintaan dan {b} terisi.', { a: fmtInt(m.requests, loc), b: fmtInt(m.filled, loc) }),
            })
          : emptyView(t('Belum ada permintaan iklan dari game pada rentang ini.'), h('p', { class: 'muted small', text: t('Angka muncul setelah game memuat peta dengan sistem iklan aktif.') })),
        any ? h('a', { class: 'link', text: t('Lihat tabel lengkap di Analitik'), attrs: { href: '#/analitik' } }) : null,
      );

      return [tiles, h('div', { class: 'grid-2' }, chartCard, provider)];
    },
  );
}
