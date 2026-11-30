/**
 * Halaman Analitik: angka per tanggal / lokasi / billboard untuk rentang pilihan, dikelompokkan menurut sumbernya,
 * plus unduh CSV. Diagnostik game (render, terlihat) sengaja dipisah dari impresi valid dari provider.
 */
import { api } from '../api';
import { h } from '../dom';
import { fmtDay, fmtInt, fmtMoney, fmtPct, isoDay, lastDays, toCsv } from '../format';
import { locale, t } from '../i18n';
import { mapLabel } from '../labels';
import type { Analytics, AnalyticsRow, Provider } from '../types';
import { badge, download, emptyView, field, pageHeader, segmented, sourceTag, statTile, withLoading, type AppCtx } from '../ui';

type Tab = 'date' | 'map' | 'billboard';
let range = lastDays(30, Date.now());
let tab: Tab = 'date';

export function renderAnalytics(root: HTMLElement, ctx: AppCtx): void {
  const body = h('div', { class: 'page-body' });
  const from = h('input', { attrs: { type: 'date', value: range.from, max: isoDay(Date.now()), required: true } });
  const to = h('input', { attrs: { type: 'date', value: range.to, max: isoDay(Date.now()), required: true } });
  const msg = h('p', { class: 'row-msg', attrs: { 'aria-live': 'polite' } });
  const form = h(
    'form',
    { class: 'filters filters-dates', attrs: { novalidate: true } },
    field(t('Dari'), from),
    field(t('Sampai'), to),
    h('button', { class: 'btn btn-primary', text: t('Tampilkan'), attrs: { type: 'submit' } }),
    segmented(
      t('Rentang cepat'),
      [7, 30, 90].map((d) => ({ value: d, label: t('{n} hari', { n: d }) })),
      0,
      (d) => {
        range = lastDays(d, Date.now());
        renderAnalytics(root, ctx);
      },
    ),
    msg,
  );
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!from.value || !to.value || from.value > to.value) {
      msg.textContent = t('Tanggal "dari" harus sebelum atau sama dengan "sampai".');
      return;
    }
    range = { from: from.value, to: to.value };
    renderAnalytics(root, ctx);
  });
  root.replaceChildren(pageHeader(t('Analitik'), t('Rincian angka iklan. Tanggal memakai zona waktu UTC, sama dengan server.')), form, body);

  void withLoading(
    body,
    () => Promise.all([api<Analytics>('GET', `/api/admin/analytics?from=${range.from}&to=${range.to}`), api<{ providers: Provider[] }>('GET', '/api/admin/providers')]),
    ([a, { providers }]) => view(a, providers.find((p) => p.active)?.config.currency ?? 'USD', () => renderAnalytics(root, ctx)),
  );
}

function view(a: Analytics, currency: string, rerender: () => void): HTMLElement[] {
  const loc = locale();
  const m = a.totals;
  const groups = h(
    'div',
    { class: 'source-groups' },
    group(t('Dari server'), t('Dihitung backend dari permintaan game.'), 'server', [
      statTile(t('Permintaan'), fmtInt(m.requests, loc), null),
      statTile(t('Terisi materi'), fmtInt(m.filled, loc), null),
      statTile(t('Fill rate'), fmtPct(m.fillRate, loc), null),
      statTile(t('Tingkat error'), fmtPct(m.errorRate, loc), null),
    ]),
    group(t('Diagnostik game'), t('Dilaporkan game pemain. Berguna untuk memeriksa tampilan, bukan dasar pembayaran.'), 'game', [
      statTile(t('Materi dipasang'), fmtInt(m.renders, loc), null),
      statTile(t('Terlihat pemain'), fmtInt(m.visible, loc), null),
      statTile(t('Saat offline atau demo'), fmtInt(m.offlineOrDemo, loc), null),
    ]),
    group(t('Dari provider'), a.demo ? t('Provider demo tidak pernah mengonfirmasi impresi dan tidak punya eCPM.') : t('Hanya impresi yang dikonfirmasi provider. Estimasi = impresi valid ÷ 1.000 × eCPM.'), 'provider', [
      statTile(t('Impresi valid'), fmtInt(m.validImpressions, loc), null),
      statTile(t('Estimasi pendapatan'), fmtMoney(m.estimatedRevenue, currency, loc), null),
      statTile(t('Pendapatan dilaporkan provider'), fmtMoney(m.providerReportedRevenue, currency, loc), null, t('Belum tersedia sampai provider sungguhan terpasang.')),
    ]),
  );

  const rowsOf: Record<Tab, AnalyticsRow[]> = { date: a.byDate, map: a.byMap, billboard: a.byBillboard };
  const keyLabel: Record<Tab, string> = { date: t('Tanggal'), map: t('Lokasi'), billboard: t('Billboard') };
  const keyText = (k: string): string => (tab === 'date' ? fmtDay(k, loc, true) : tab === 'map' ? mapLabel(k) : k);
  const rows = rowsOf[tab];

  const tabs = segmented(
    t('Kelompokkan menurut'),
    [
      { value: 'date' as Tab, label: t('Per tanggal') },
      { value: 'map' as Tab, label: t('Per lokasi') },
      { value: 'billboard' as Tab, label: t('Per billboard') },
    ],
    tab,
    (v) => {
      tab = v;
      rerender();
    },
  );

  const cols: { label: string; get: (r: AnalyticsRow) => number | null; fmt: (v: number | null) => string }[] = [
    { label: t('Permintaan'), get: (r) => r.requests, fmt: (v) => fmtInt(v, loc) },
    { label: t('Terisi'), get: (r) => r.filled, fmt: (v) => fmtInt(v, loc) },
    { label: t('Fill rate'), get: (r) => r.fillRate, fmt: (v) => fmtPct(v, loc) },
    { label: t('Dipasang'), get: (r) => r.renders, fmt: (v) => fmtInt(v, loc) },
    { label: t('Terlihat'), get: (r) => r.visible, fmt: (v) => fmtInt(v, loc) },
    { label: t('Offline/demo'), get: (r) => r.offlineOrDemo, fmt: (v) => fmtInt(v, loc) },
    { label: t('Impresi valid'), get: (r) => r.validImpressions, fmt: (v) => fmtInt(v, loc) },
    { label: t('Error'), get: (r) => r.errors, fmt: (v) => fmtInt(v, loc) },
    { label: t('Estimasi ({currency})', { currency }), get: (r) => r.estimatedRevenue, fmt: (v) => fmtMoney(v, currency, loc) },
  ];

  const exportBtn = h('button', {
    class: 'btn',
    text: t('Unduh CSV'),
    attrs: { type: 'button', disabled: !rows.length },
    on: {
      click: () => {
        const csv = toCsv(
          [keyLabel[tab], ...cols.map((c) => c.label)],
          rows.map((r) => [tab === 'date' ? r.key : keyText(r.key), ...cols.map((c) => {
            const v = c.get(r);
            return v === null ? null : Math.round(v * 100) / 100;
          })]),
        );
        download(`iklan-${tab}-${a.range.from}_${a.range.to}.csv`, csv);
      },
    },
  });

  const table = rows.length
    ? h(
        'div',
        { class: 'table-wrap', attrs: { tabindex: 0, role: 'region', 'aria-label': t('Tabel analitik') } },
        h(
          'table',
          {},
          h('thead', {}, h('tr', {}, h('th', { text: keyLabel[tab], attrs: { scope: 'col' } }), ...cols.map((c) => h('th', { class: 'num', text: c.label, attrs: { scope: 'col' } })))),
          h('tbody', {}, ...rows.map((r) => h('tr', {}, h('th', { text: keyText(r.key), attrs: { scope: 'row' } }), ...cols.map((c) => h('td', { class: 'num', text: c.fmt(c.get(r)) }))))),
        ),
      )
    : emptyView(t('Tidak ada data pada rentang {from} sampai {to}.', { from: fmtDay(a.range.from, loc, true), to: fmtDay(a.range.to, loc, true) }));

  return [
    h('div', { class: 'range-line' }, h('p', { class: 'muted', text: t('{from} sampai {to}', { from: fmtDay(a.range.from, loc, true), to: fmtDay(a.range.to, loc, true) }) }), a.demo ? badge(t('DATA DEMO'), 'demo') : null),
    groups,
    h('section', { class: 'card' }, h('div', { class: 'table-head' }, h('h2', { text: t('Rincian') }), tabs, exportBtn), table),
  ];
}

function group(title: string, note: string, source: 'server' | 'game' | 'provider', tiles: HTMLElement[]): HTMLElement {
  return h('section', { class: `source-group group-${source}` }, h('div', { class: 'group-head' }, h('h2', { text: title }), sourceTag(source)), h('p', { class: 'muted small', text: note }), h('div', { class: 'stats stats-tight' }, ...tiles));
}
