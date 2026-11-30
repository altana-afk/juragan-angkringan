/**
 * Halaman Pengaturan: perilaku iklan di game (dikirim ke game lewat /api/ads/config) dan pengaturan server.
 * Batas angka sama dengan validasi server (server/ads/validate.ts) supaya kesalahan ketahuan sebelum dikirim.
 */
import { api } from '../api';
import { h } from '../dom';
import { t } from '../i18n';
import type { Mime, ServerSettings } from '../types';
import { errorText, field, pageHeader, toggle, withLoading, type AppCtx } from '../ui';

interface NumSpec {
  key: 'rotationSeconds' | 'minRotationSeconds' | 'refreshSeconds' | 'cacheTtlSeconds' | 'timeoutMs' | 'maxCreativeBytes';
  label: string;
  hint: string;
  min: number;
  max: number;
  /** Nilai di form = nilai server ÷ scale (mis. byte → KB). */
  scale: number;
}

export function renderSettings(root: HTMLElement, ctx: AppCtx): void {
  const body = h('div', { class: 'page-body' });
  root.replaceChildren(pageHeader(t('Pengaturan'), t('Perubahan dipakai game saat memuat konfigurasi iklan berikutnya.')), body);
  void withLoading(body, () => api<{ settings: ServerSettings }>('GET', '/api/admin/settings'), ({ settings }) => form(settings, ctx, () => renderSettings(root, ctx)));
}

function form(s: ServerSettings, ctx: AppCtx, reload: () => void): HTMLElement {
  const ro = !ctx.canEdit;
  const g = s.game;
  const nums: NumSpec[] = [
    { key: 'rotationSeconds', label: t('Ganti materi setiap (detik)'), hint: t('10 sampai 3.600. Tidak boleh lebih kecil dari batas minimum di bawah.'), min: 10, max: 3600, scale: 1 },
    { key: 'minRotationSeconds', label: t('Batas minimum pergantian (detik)'), hint: t('10 sampai 3.600.'), min: 10, max: 3600, scale: 1 },
    { key: 'refreshSeconds', label: t('Ambil konfigurasi baru setiap (detik)'), hint: t('120 sampai 86.400.'), min: 120, max: 86400, scale: 1 },
    { key: 'cacheTtlSeconds', label: t('Simpan materi di perangkat selama (detik)'), hint: t('60 sampai 604.800 (7 hari). Tidak pernah melewati akhir kampanye.'), min: 60, max: 604800, scale: 1 },
    { key: 'timeoutMs', label: t('Batas waktu unduh (milidetik)'), hint: t('1.000 sampai 20.000.'), min: 1000, max: 20000, scale: 1 },
    { key: 'maxCreativeBytes', label: t('Ukuran file materi maksimum (KB)'), hint: t('1 sampai 2.048 KB.'), min: 1024, max: 2 * 1024 * 1024, scale: 1024 },
  ];
  const inputs = new Map<NumSpec['key'], HTMLInputElement>();
  const numFields = nums.map((n) => {
    const input = h('input', { attrs: { type: 'number', min: n.min / n.scale, max: n.max / n.scale, step: 1, inputmode: 'numeric', value: Math.round(g[n.key] / n.scale), required: true, disabled: ro } });
    inputs.set(n.key, input);
    return field(n.label, input, n.hint);
  });

  const enabled = toggle(t('Tampilkan iklan di billboard game'), g.enabled, { disabled: ro, hint: t('Mati = semua billboard menampilkan iklan kampung bawaan. Game tetap berjalan normal.') });
  const offline = toggle(t('Pakai materi tersimpan saat offline'), g.offlineFallback, { disabled: ro, hint: t('Bila mati, billboard kembali ke placeholder saat perangkat offline.') });
  const mimes: { v: Mime; l: string }[] = [
    { v: 'image/png', l: 'PNG' },
    { v: 'image/jpeg', l: 'JPEG' },
    { v: 'image/webp', l: 'WebP' },
  ];
  const mimeBoxes = mimes.map((m) => ({ m, box: h('input', { attrs: { type: 'checkbox', checked: g.allowedMimes.includes(m.v), disabled: ro } }) }));
  const mimeSet = h(
    'fieldset',
    { class: 'checks' },
    h('legend', { text: t('Format gambar yang diterima') }),
    ...mimeBoxes.map(({ m, box }) => h('label', { class: 'check' }, box, m.l)),
  );

  const logging = toggle(t('Catat log permintaan'), s.logging, { disabled: ro, hint: t('Log tidak menyimpan alamat IP lengkap.') });
  const diag = toggle(t('Simpan diagnostik dari game'), s.collectDiagnostics, { disabled: ro, hint: t('Data render dan terlihat untuk memeriksa tampilan billboard.') });
  const consent = toggle(t('Minta persetujuan pemain sebelum diagnostik dikirim'), s.requireConsent, { disabled: ro, hint: t('Disimpan sekarang, mulai dipakai game pada Milestone 6.') });
  const retention = h('input', { attrs: { type: 'number', min: 7, max: 400, step: 1, inputmode: 'numeric', value: s.retentionDays, required: true, disabled: ro } });

  const msg = h('p', { class: 'row-msg', attrs: { 'aria-live': 'polite', role: 'status' } });
  const el = h(
    'form',
    { class: 'settings', attrs: { novalidate: true } },
    h('section', { class: 'card form-grid' }, h('h2', { text: t('Iklan di game') }), enabled.el, offline.el, ...numFields, mimeSet),
    h('section', { class: 'card form-grid' }, h('h2', { text: t('Server') }), logging.el, diag.el, consent.el, field(t('Simpan statistik harian selama (hari)'), retention, t('7 sampai 400. Data lebih lama dihapus otomatis.')), h('p', { class: 'muted small', text: t('Provider aktif diatur di halaman Jaringan Iklan.') })),
  );
  if (ro) {
    el.prepend(h('p', { class: 'note', text: t('Akun ini hanya bisa melihat pengaturan.') }));
    return el;
  }
  el.append(
    h(
      'div',
      { class: 'form-actions sticky-actions' },
      h('button', { class: 'btn btn-quiet', text: t('Kembalikan'), attrs: { type: 'button' }, on: { click: reload } }),
      h('button', { class: 'btn btn-primary', text: t('Simpan pengaturan'), attrs: { type: 'submit' } }),
      msg,
    ),
  );

  el.addEventListener('submit', async (e) => {
    e.preventDefault();
    const game: Record<string, unknown> = { enabled: enabled.input.checked, offlineFallback: offline.input.checked };
    for (const n of nums) {
      const input = inputs.get(n.key);
      const v = Math.round(Number(input?.value) * n.scale);
      if (!input || !Number.isFinite(v) || v < n.min || v > n.max) {
        msg.textContent = t('Periksa "{label}": di luar batas yang diizinkan.', { label: n.label });
        input?.focus();
        return;
      }
      game[n.key] = v;
    }
    if ((game.rotationSeconds as number) < (game.minRotationSeconds as number)) {
      msg.textContent = t('Ganti materi tidak boleh lebih cepat dari batas minimum pergantian.');
      inputs.get('rotationSeconds')?.focus();
      return;
    }
    const allowed = mimeBoxes.filter((x) => x.box.checked).map((x) => x.m.v);
    if (!allowed.length) {
      msg.textContent = t('Pilih minimal satu format gambar.');
      return;
    }
    game.allowedMimes = allowed;
    const days = Number(retention.value);
    if (!Number.isInteger(days) || days < 7 || days > 400) {
      msg.textContent = t('Lama simpan statistik harus 7 sampai 400 hari.');
      retention.focus();
      return;
    }
    msg.textContent = t('Menyimpan…');
    try {
      await api('PUT', '/api/admin/settings', { game, logging: logging.input.checked, collectDiagnostics: diag.input.checked, requireConsent: consent.input.checked, retentionDays: days });
      ctx.toast(t('Pengaturan disimpan.'));
      reload();
    } catch (err) {
      msg.textContent = errorText(err);
    }
  });
  return el;
}
