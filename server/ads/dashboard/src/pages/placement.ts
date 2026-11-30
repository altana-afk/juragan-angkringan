/**
 * Halaman Penempatan: Ad Slot (ukuran area iklan), prioritas slot, billboard di tiap slot,
 * dan materi yang sedang tayang dari provider aktif (dengan pratinjau).
 */
import { api } from '../api';
import { h } from '../dom';
import { fmtBytes, fmtDateTime, fmtInt } from '../format';
import { locale, t } from '../i18n';
import { mapLabel } from '../labels';
import type { Billboard, Creative, CreativesResponse, Slot } from '../types';
import { badge, emptyView, errorText, field, pageHeader, withLoading, type AppCtx } from '../ui';

export function renderPlacement(root: HTMLElement, ctx: AppCtx): void {
  const body = h('div', { class: 'page-body' });
  const reload = (): void => renderPlacement(root, ctx);
  root.replaceChildren(pageHeader(t('Penempatan'), t('Ad Slot menentukan ukuran area iklan. Setiap billboard memakai satu slot; materi iklan hanya tayang di slot dengan rasio yang sama.')), body);
  void withLoading(
    body,
    () => Promise.all([api<{ slots: Slot[] }>('GET', '/api/admin/slots'), api<CreativesResponse>('GET', '/api/admin/creatives'), api<{ billboards: Billboard[] }>('GET', '/api/admin/billboards')]),
    ([{ slots }, cr, { billboards }]) => {
      const out: HTMLElement[] = [];
      if (cr.error) out.push(h('p', { class: 'note note-bad', attrs: { role: 'alert' }, text: t('Provider gagal memberi daftar materi: {message}', { message: cr.error }) }));
      else if (!cr.gameEnabled) out.push(h('p', { class: 'note', text: t('Iklan di game sedang dimatikan (Pengaturan), jadi tidak ada materi yang tayang.') }));
      else if (!cr.provider.enabled) out.push(h('p', { class: 'note', text: t('Provider aktif sedang dimatikan, jadi tidak ada materi yang tayang.') }));
      if (!slots.length) out.push(emptyView(t('Belum ada Ad Slot. Slot dibaca dari src/data/adSlots.json.')));
      const byId = new Map(billboards.map((b) => [b.id, b]));
      for (const s of slots) out.push(slotCard(s, cr.creatives.filter((c) => c.slot === s.id), cr.demo, byId, ctx, reload));
      return out;
    },
  );
}

function slotCard(s: Slot, creatives: Creative[], demo: boolean, byId: Map<string, Billboard>, ctx: AppCtx, reload: () => void): HTMLElement {
  const loc = locale();
  const card = h(
    'section',
    { class: 'card slot' },
    h('div', { class: 'provider-head' }, h('h2', { text: s.name }), h('div', { class: 'badges' }, badge(t('Rasio {aspect}', { aspect: s.aspect })), badge(t('Prioritas {n}', { n: s.priority })))),
    h('p', { class: 'muted small mono', text: s.id }),
  );

  // Billboard di slot ini.
  const bbs = s.billboards.map((id) => byId.get(id)).filter((b): b is Billboard => !!b);
  const details = h('details', { class: 'slot-billboards' }, h('summary', { text: t('{n} billboard memakai slot ini', { n: bbs.length }) }));
  if (bbs.length) {
    details.append(h('ul', { class: 'plain-list' }, ...bbs.map((b) => h('li', {}, h('span', { text: b.name || b.id }), h('span', { class: 'muted small', text: ` · ${mapLabel(b.mapId)}` }), b.active ? null : h('span', { class: 'muted small', text: ` · ${t('nonaktif')}` })))));
  }
  card.append(details);

  // Materi yang tayang.
  card.append(h('h3', { text: t('Materi yang sedang tayang') }));
  if (!creatives.length) card.append(h('p', { class: 'muted', text: t('Tidak ada materi aktif untuk slot ini. Billboard menampilkan iklan kampung bawaan.') }));
  else {
    card.append(
      h(
        'ul',
        { class: 'creatives' },
        ...creatives.map((c) =>
          h(
            'li',
            { class: 'creative' },
            h('img', {
              attrs: { src: `/api/ads/creatives/${encodeURIComponent(c.id)}`, alt: t('Pratinjau {label}', { label: c.label }), width: c.width, height: c.height, loading: 'lazy', decoding: 'async' },
            }),
            h(
              'div',
              { class: 'creative-info' },
              h('p', { class: 'row-title', text: c.label }),
              demo ? badge(t('DEMO'), 'demo') : null,
              h('p', { class: 'muted small', text: `${c.width}×${c.height} · ${c.mime.replace('image/', '').toUpperCase()} · ${fmtBytes(c.bytes, loc)}` }),
              h('p', { class: 'muted small', text: t('Tayang {from} sampai {to}', { from: fmtDateTime(c.startsAt, loc), to: fmtDateTime(c.endsAt, loc) }) }),
              h('p', { class: 'muted small', text: t('Prioritas {p} · bobot {w}', { p: fmtInt(c.priority, loc), w: fmtInt(c.weight, loc) }) }),
            ),
          ),
        ),
      ),
    );
  }

  if (ctx.canEdit) {
    const name = h('input', { attrs: { type: 'text', value: s.name, maxlength: 80, required: true, autocomplete: 'off' } });
    const prio = h('input', { attrs: { type: 'number', min: 0, max: 100, step: 1, value: s.priority, inputmode: 'numeric', required: true } });
    const msg = h('p', { class: 'row-msg', attrs: { 'aria-live': 'polite' } });
    const form = h(
      'form',
      { class: 'card-block form-grid', attrs: { novalidate: true } },
      h('h3', { text: t('Ubah slot') }),
      field(t('Nama slot'), name),
      field(t('Prioritas (0–100)'), prio, t('Dipakai provider saat membagi stok iklan: angka lebih besar didahulukan.')),
      h('div', { class: 'form-actions' }, h('button', { class: 'btn btn-primary', text: t('Simpan slot'), attrs: { type: 'submit' } })),
      msg,
    );
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const p = Number(prio.value);
      if (!Number.isInteger(p) || p < 0 || p > 100) {
        msg.textContent = t('Prioritas harus bilangan bulat 0 sampai 100.');
        return;
      }
      if (!name.value.trim()) {
        msg.textContent = t('Nama tidak boleh kosong.');
        return;
      }
      try {
        await api('PUT', `/api/admin/slots/${s.id}`, { name: name.value.trim(), priority: p });
        ctx.toast(t('Slot {name} disimpan.', { name: name.value.trim() }));
        reload();
      } catch (err) {
        msg.textContent = errorText(err);
      }
    });
    card.append(form);
  }
  return card;
}
