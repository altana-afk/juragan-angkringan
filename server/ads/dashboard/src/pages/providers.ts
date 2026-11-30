/**
 * Halaman Jaringan Iklan: provider yang terpasang di backend, status, uji koneksi, provider aktif,
 * eCPM dari laporan resmi, dan kredensial (hanya bisa ditulis; tidak pernah ditampilkan kembali).
 * Saat ini hanya MockAdProvider (DEMO). Jaringan sungguhan ditambahkan di Milestone 4 bila terverifikasi.
 */
import { api } from '../api';
import { h } from '../dom';
import { fmtDateTime } from '../format';
import { locale, t } from '../i18n';
import { stateLabel } from '../labels';
import type { Provider } from '../types';
import { badge, confirmDialog, emptyView, errorText, field, pageHeader, toggle, withLoading, type AppCtx } from '../ui';

export function renderProviders(root: HTMLElement, ctx: AppCtx): void {
  const body = h('div', { class: 'page-body' });
  const reload = (): void => renderProviders(root, ctx);
  root.replaceChildren(pageHeader(t('Jaringan Iklan'), t('Sumber materi iklan untuk billboard. Hanya satu provider yang aktif pada satu waktu.')), body);
  void withLoading(body, () => api<{ providers: Provider[] }>('GET', '/api/admin/providers'), ({ providers }) => [
    h('p', { class: 'note' }, t('Saat ini hanya provider DEMO yang terpasang. Jaringan iklan sungguhan akan ditambahkan setelah syarat dan izinnya diperiksa.')),
    ...(providers.length ? providers.map((p) => card(p, ctx, reload)) : [emptyView(t('Belum ada provider terpasang di backend.'))]),
  ]);
}

function card(p: Provider, ctx: AppCtx, reload: () => void): HTMLElement {
  const loc = locale();
  const st = p.status;
  const msg = h('p', { class: 'row-msg', attrs: { 'aria-live': 'polite' } });
  const section = h(
    'section',
    { class: 'card provider' },
    h(
      'div',
      { class: 'provider-head' },
      h('h2', { text: p.name }),
      h('div', { class: 'badges' }, p.demo ? badge(t('DEMO'), 'demo') : null, p.active ? badge(t('Provider aktif'), 'accent') : null, badge(p.enabled ? t('Dinyalakan') : t('Dimatikan'), p.enabled ? 'good' : 'neutral')),
    ),
    h(
      'dl',
      { class: 'facts' },
      h('dt', { text: t('Id') }),
      h('dd', { class: 'mono', text: p.id }),
      h('dt', { text: t('Jenis adapter') }),
      h('dd', { class: 'mono', text: p.adapter }),
      h('dt', { text: t('Status') }),
      h('dd', {}, st ? badge(`${st.ok ? '●' : '○'} ${stateLabel(st.state)}`, st.ok ? 'good' : 'bad') : t('Tidak diketahui'), st ? h('span', { class: 'muted small', text: ` ${st.message}` }) : null),
      h('dt', { text: t('Uji terakhir') }),
      h('dd', { text: p.lastTest ? `${p.lastTest.ok ? t('Berhasil') : t('Gagal')} · ${fmtDateTime(p.lastTest.at, loc)} · ${p.lastTest.message}` : t('Belum pernah diuji') }),
      h('dt', { text: t('Kredensial') }),
      h('dd', { text: p.demo ? t('Tidak diperlukan (demo)') : p.hasCredentials ? t('Tersimpan terenkripsi') : t('Belum diisi') }),
    ),
  );
  if (!ctx.canEdit) return section;

  // --- tindakan cepat
  const enabled = toggle(t('Nyalakan provider ini'), p.enabled, {
    onChange: async (v) => {
      enabled.input.disabled = true;
      try {
        await api('PUT', `/api/admin/providers/${p.id}`, { enabled: v });
        ctx.toast(v ? t('{name} dinyalakan.', { name: p.name }) : t('{name} dimatikan.', { name: p.name }));
        await ctx.refreshDemo();
        reload();
      } catch (e) {
        enabled.input.checked = !v;
        msg.textContent = errorText(e);
      } finally {
        enabled.input.disabled = false;
      }
    },
  });
  const actions = h('div', { class: 'actions' });
  const test = h('button', { class: 'btn', text: t('Uji koneksi'), attrs: { type: 'button' } });
  test.addEventListener('click', async () => {
    test.disabled = true;
    msg.textContent = t('Menguji…');
    try {
      const r = await api<{ ok: boolean; message: string }>('POST', `/api/admin/providers/${p.id}/test`, {});
      ctx.toast(r.ok ? t('Koneksi berhasil: {message}', { message: r.message }) : t('Koneksi gagal: {message}', { message: r.message }), r.ok ? 'ok' : 'error');
      reload();
    } catch (e) {
      msg.textContent = errorText(e);
      test.disabled = false;
    }
  });
  actions.append(test);
  if (!p.active) {
    const activate = h('button', { class: 'btn btn-primary', text: t('Jadikan provider aktif'), attrs: { type: 'button', disabled: !p.enabled } });
    activate.addEventListener('click', async () => {
      const ok = await confirmDialog(t('Ganti provider aktif?'), t('Billboard di game akan mengambil materi dari {name} pada pembaruan berikutnya.', { name: p.name }), t('Ganti provider'));
      if (!ok) return;
      try {
        await api('PUT', '/api/admin/settings', { activeProvider: p.id });
        ctx.toast(t('{name} sekarang provider aktif.', { name: p.name }));
        await ctx.refreshDemo();
        reload();
      } catch (e) {
        msg.textContent = errorText(e);
      }
    });
    actions.append(activate);
    if (!p.enabled) actions.append(h('span', { class: 'muted small', text: t('Nyalakan dulu sebelum dijadikan aktif.') }));
  }
  section.append(h('div', { class: 'card-block' }, enabled.el, actions, msg));

  // --- konfigurasi
  const ecpm = h('input', { attrs: { type: 'number', min: 0, max: 1000, step: 0.01, inputmode: 'decimal', value: p.config.ecpm ?? '', disabled: p.demo } });
  const currency = h('input', { attrs: { type: 'text', maxlength: 3, value: p.config.currency ?? 'USD', autocomplete: 'off', pattern: '[A-Z]{3}', disabled: p.demo } });
  const note = h('input', { attrs: { type: 'text', maxlength: 200, value: p.config.note ?? '', autocomplete: 'off' } });
  const cfgMsg = h('p', { class: 'row-msg', attrs: { 'aria-live': 'polite' } });
  const cfg = h(
    'form',
    { class: 'card-block form-grid', attrs: { novalidate: true } },
    h('h3', { text: t('Laporan pendapatan') }),
    field(t('eCPM'), ecpm, p.demo ? t('Provider demo tidak punya eCPM, jadi estimasi pendapatan selalu kosong.') : t('Pendapatan per 1.000 impresi valid, salin dari laporan resmi provider. Kosongkan bila belum ada.')),
    field(t('Mata uang'), currency, t('Kode 3 huruf, mis. USD atau IDR.')),
    field(t('Catatan'), note, t('Mis. periode laporan yang dipakai.')),
    h('div', { class: 'form-actions' }, h('button', { class: 'btn btn-primary', text: t('Simpan konfigurasi'), attrs: { type: 'submit' } })),
    cfgMsg,
  );
  cfg.addEventListener('submit', async (e) => {
    e.preventDefault();
    const config: Record<string, unknown> = {};
    if (!p.demo) {
      const raw = ecpm.value.trim();
      const v = raw === '' ? null : Number(raw);
      if (v !== null && (!Number.isFinite(v) || v < 0 || v > 1000)) {
        cfgMsg.textContent = t('eCPM harus angka 0 sampai 1.000.');
        return;
      }
      const cur = currency.value.trim().toUpperCase();
      if (!/^[A-Z]{3}$/.test(cur)) {
        cfgMsg.textContent = t('Mata uang harus 3 huruf.');
        return;
      }
      config.ecpm = v;
      config.currency = cur;
    }
    if (note.value.trim()) config.note = note.value.trim();
    if (!Object.keys(config).length) {
      cfgMsg.textContent = t('Tidak ada yang diubah.');
      return;
    }
    try {
      await api('PUT', `/api/admin/providers/${p.id}`, { config });
      ctx.toast(t('Konfigurasi {name} disimpan.', { name: p.name }));
      reload();
    } catch (err) {
      cfgMsg.textContent = errorText(err);
    }
  });
  section.append(cfg);

  // --- kredensial (provider sungguhan saja)
  if (!p.demo) {
    const secret = h('input', { attrs: { type: 'password', autocomplete: 'new-password', maxlength: 4096, spellcheck: 'false' } });
    const credMsg = h('p', { class: 'row-msg', attrs: { 'aria-live': 'polite' } });
    const cred = h(
      'form',
      { class: 'card-block form-grid', attrs: { novalidate: true } },
      h('h3', { text: t('Kredensial') }),
      field(t('Kunci atau token API baru'), secret, t('Disimpan terenkripsi di server dan tidak pernah ditampilkan lagi, termasuk kepada admin.')),
      h('div', { class: 'form-actions' }, h('button', { class: 'btn btn-primary', text: t('Simpan kredensial'), attrs: { type: 'submit' } })),
      credMsg,
    );
    cred.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!secret.value.trim()) {
        credMsg.textContent = t('Isi kredensial terlebih dulu.');
        return;
      }
      try {
        await api('PUT', `/api/admin/providers/${p.id}`, { credentials: secret.value });
        secret.value = '';
        ctx.toast(t('Kredensial disimpan.'));
        reload();
      } catch (err) {
        credMsg.textContent = errorText(err);
      }
    });
    if (p.hasCredentials) {
      const clear = h('button', { class: 'btn btn-danger', text: t('Hapus kredensial'), attrs: { type: 'button' } });
      clear.addEventListener('click', async () => {
        if (!(await confirmDialog(t('Hapus kredensial?'), t('Provider tidak bisa mengambil iklan sampai kredensial baru diisi.'), t('Hapus'), true))) return;
        try {
          await api('PUT', `/api/admin/providers/${p.id}`, { credentials: null });
          ctx.toast(t('Kredensial dihapus.'));
          reload();
        } catch (err) {
          credMsg.textContent = errorText(err);
        }
      });
      cred.querySelector('.form-actions')?.append(clear);
    }
    section.append(cred);
  }
  return section;
}
