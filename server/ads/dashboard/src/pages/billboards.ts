/**
 * Halaman Billboard: daftar semua billboard di peta game, cari & saring, nyalakan/matikan, ganti nama.
 * Status "ikut peta" = memakai pengaturan aktif dari file peta (editor peta); dashboard bisa menimpanya.
 */
import { api } from '../api';
import { h } from '../dom';
import { t } from '../i18n';
import { kindLabel, mapLabel } from '../labels';
import type { Billboard } from '../types';
import { badge, emptyView, errorText, field, pageHeader, withLoading, type AppCtx } from '../ui';

interface Filters {
  q: string;
  map: string;
  kind: string;
  status: string;
}
const filters: Filters = { q: '', map: '', kind: '', status: '' };

type Mode = 'map' | 'on' | 'off';
const modeOf = (b: Billboard): Mode => (b.override === null ? 'map' : b.override ? 'on' : 'off');

export function renderBillboards(root: HTMLElement, ctx: AppCtx): void {
  const body = h('div', { class: 'page-body' });
  root.replaceChildren(pageHeader(t('Billboard'), t('Semua papan iklan yang ada di peta game. Billboard yang dimatikan menampilkan iklan kampung bawaan (placeholder).')), body);
  void withLoading(body, () => api<{ billboards: Billboard[] }>('GET', '/api/admin/billboards'), ({ billboards }) => view(billboards, ctx));
}

function view(all: Billboard[], ctx: AppCtx): HTMLElement[] {
  if (!all.length) return [emptyView(t('Belum ada billboard di peta. Tambahkan lewat editor peta (alat Billboard).'))];
  const maps = [...new Set(all.map((b) => b.mapId))].sort();
  const kinds = [...new Set(all.map((b) => b.kind))];

  const list = h('ul', { class: 'rows', attrs: { 'aria-label': t('Daftar billboard') } });
  const count = h('p', { class: 'muted small', attrs: { 'aria-live': 'polite' } });

  const q = h('input', { attrs: { type: 'search', value: filters.q, placeholder: t('Nama atau id'), autocomplete: 'off' } });
  const mapSel = select([{ v: '', l: t('Semua lokasi') }, ...maps.map((m) => ({ v: m, l: mapLabel(m) }))], filters.map);
  const kindSel = select([{ v: '', l: t('Semua jenis') }, ...kinds.map((k) => ({ v: k, l: kindLabel(k) }))], filters.kind);
  const statusSel = select(
    [
      { v: '', l: t('Semua status') },
      { v: 'active', l: t('Aktif') },
      { v: 'inactive', l: t('Nonaktif') },
    ],
    filters.status,
  );

  const draw = (): void => {
    filters.q = q.value.trim().toLowerCase();
    filters.map = mapSel.value;
    filters.kind = kindSel.value;
    filters.status = statusSel.value;
    const shown = all.filter(
      (b) =>
        (!filters.q || b.id.includes(filters.q) || b.name.toLowerCase().includes(filters.q)) &&
        (!filters.map || b.mapId === filters.map) &&
        (!filters.kind || b.kind === filters.kind) &&
        (!filters.status || (filters.status === 'active') === b.active),
    );
    count.textContent = t('{n} dari {total} billboard', { n: shown.length, total: all.length });
    list.replaceChildren(...(shown.length ? shown.map((b) => row(b, ctx, draw)) : [h('li', { class: 'row-empty', text: t('Tidak ada billboard yang cocok dengan saringan.') })]));
  };
  q.addEventListener('input', draw);
  for (const s of [mapSel, kindSel, statusSel]) s.addEventListener('change', draw);
  const reset = h('button', {
    class: 'btn btn-quiet',
    text: t('Hapus saringan'),
    attrs: { type: 'button' },
    on: {
      click: () => {
        q.value = '';
        mapSel.value = kindSel.value = statusSel.value = '';
        draw();
      },
    },
  });

  const bar = h('div', { class: 'filters', attrs: { role: 'search' } }, field(t('Cari'), q), field(t('Lokasi'), mapSel), field(t('Jenis'), kindSel), field(t('Status'), statusSel), reset);
  draw();
  return [bar, count, list];
}

function select(options: { v: string; l: string }[], value: string): HTMLSelectElement {
  const s = h('select');
  for (const o of options) s.append(h('option', { text: o.l, attrs: { value: o.v, selected: o.v === value } }));
  return s;
}

function row(b: Billboard, ctx: AppCtx, redraw: () => void): HTMLElement {
  const status = h(
    'div',
    { class: 'row-status' },
    badge(b.active ? t('Aktif') : t('Nonaktif'), b.active ? 'good' : 'neutral'),
    h('span', { class: 'muted small', text: b.override === null ? t('ikut peta') : t('diatur dashboard') }),
  );
  const nameEl = h('p', { class: 'row-title', text: b.name || b.id });
  const main = h(
    'div',
    { class: 'row-main' },
    nameEl,
    b.name && b.name !== b.id ? h('p', { class: 'muted small mono', text: b.id }) : null,
    h('p', { class: 'row-meta' }, h('span', { text: mapLabel(b.mapId) }), h('span', { text: kindLabel(b.kind) }), h('span', { text: t('Slot {slot}', { slot: b.slot || '-' }) }), h('span', { text: t('{n} materi siap', { n: b.creatives.length }) })),
  );
  const li = h('li', { class: 'row', attrs: { 'data-id': b.id } }, main, status);
  if (!ctx.canEdit) return li;

  const msg = h('p', { class: 'row-msg', attrs: { 'aria-live': 'polite' } });
  const modeSel = select(
    [
      { v: 'map', l: b.mapEnabled ? t('Ikut peta (aktif)') : t('Ikut peta (nonaktif)') },
      { v: 'on', l: t('Paksa aktif') },
      { v: 'off', l: t('Paksa nonaktif') },
    ],
    modeOf(b),
  );
  modeSel.setAttribute('aria-label', t('Status tayang {name}', { name: b.name || b.id }));
  modeSel.addEventListener('change', async () => {
    const mode = modeSel.value as Mode;
    modeSel.disabled = true;
    try {
      const r = await api<{ billboard: Billboard }>('PUT', `/api/admin/billboards/${b.id}`, { override: mode === 'map' ? null : mode === 'on' });
      Object.assign(b, r.billboard);
      ctx.toast(t('Status {name} disimpan.', { name: b.name || b.id }));
      redraw();
    } catch (e) {
      modeSel.value = modeOf(b);
      msg.textContent = errorText(e);
    } finally {
      modeSel.disabled = false;
    }
  });

  const rename = h('button', { class: 'btn btn-quiet', text: t('Ganti nama'), attrs: { type: 'button' } });
  rename.addEventListener('click', () => {
    const input = h('input', { attrs: { type: 'text', value: b.name, maxlength: 80, required: true, 'aria-label': t('Nama baru untuk {id}', { id: b.id }) } });
    const form = h(
      'form',
      { class: 'inline-form', attrs: { novalidate: true } },
      input,
      h('button', { class: 'btn btn-primary', text: t('Simpan'), attrs: { type: 'submit' } }),
      h('button', { class: 'btn btn-quiet', text: t('Batal'), attrs: { type: 'button' }, on: { click: () => (form.replaceWith(nameEl), rename.focus()) } }),
    );
    form.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        form.replaceWith(nameEl);
        rename.focus();
      }
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = input.value.trim();
      if (!name) {
        msg.textContent = t('Nama tidak boleh kosong.');
        return;
      }
      try {
        const r = await api<{ billboard: Billboard }>('PUT', `/api/admin/billboards/${b.id}`, { name });
        Object.assign(b, r.billboard);
        ctx.toast(t('Nama disimpan.'));
        redraw();
      } catch (err) {
        msg.textContent = errorText(err);
      }
    });
    nameEl.replaceWith(form);
    input.focus();
    input.select();
  });

  li.append(h('div', { class: 'row-actions' }, modeSel, rename), msg);
  return li;
}
