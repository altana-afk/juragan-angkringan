/** Komponen kecil yang dipakai semua halaman: status memuat/kosong/gagal, kartu angka, toast, dialog konfirmasi. */
import { ApiError, type Session } from './api';
import { h, nextId, type Child } from './dom';
import { t } from './i18n';

export interface AppCtx {
  session: Session;
  /** Admin boleh mengubah; viewer hanya membaca (kontrol ubah tidak ditampilkan). */
  canEdit: boolean;
  /** Provider aktif adalah MockAdProvider. */
  demo: boolean;
  toast(message: string, kind?: 'ok' | 'error'): void;
  /** Muat ulang status provider aktif (spanduk DATA DEMO). */
  refreshDemo(): Promise<void>;
}

/** Pesan error yang bisa dibaca pemilik (bukan kode mentah). */
export function errorText(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 0) return t('Tidak bisa terhubung ke server iklan. Periksa apakah backend berjalan.');
    if (e.status === 401) return t('Sesi berakhir. Silakan masuk lagi.');
    if (e.status === 403) return t('Akun ini tidak punya izin untuk tindakan tersebut.');
    if (e.status === 429) return t('Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.');
    if (e.status >= 500) return t('Server mengalami kesalahan. Coba lagi nanti.');
    return t('Ditolak server: {message}', { message: e.message });
  }
  return t('Terjadi kesalahan yang tidak terduga.');
}

export function loadingView(): HTMLElement {
  return h('div', { class: 'state state-loading', attrs: { role: 'status', 'aria-live': 'polite' } }, h('span', { class: 'spinner', attrs: { 'aria-hidden': 'true' } }), t('Memuat data…'));
}

export function emptyView(message: string, ...extra: Child[]): HTMLElement {
  return h('div', { class: 'state state-empty' }, h('p', { text: message }), ...extra);
}

export function errorView(e: unknown, retry: () => void): HTMLElement {
  return h(
    'div',
    { class: 'state state-error', attrs: { role: 'alert' } },
    h('p', { text: errorText(e) }),
    h('button', { class: 'btn', text: t('Coba lagi'), attrs: { type: 'button' }, on: { click: retry } }),
  );
}

/** Jalankan pemuat data dengan tampilan memuat & gagal + tombol coba lagi. */
export async function withLoading<T>(slot: HTMLElement, load: () => Promise<T>, view: (data: T) => Child | Child[]): Promise<void> {
  slot.replaceChildren(loadingView());
  slot.setAttribute('aria-busy', 'true');
  try {
    const data = await load();
    const out = view(data);
    slot.replaceChildren(...(Array.isArray(out) ? out : [out]).filter((c): c is Node | string => c !== null && c !== undefined && c !== false).map((c) => (typeof c === 'number' ? String(c) : c)));
  } catch (e) {
    slot.replaceChildren(errorView(e, () => void withLoading(slot, load, view)));
  } finally {
    slot.removeAttribute('aria-busy');
  }
}

export function pageHeader(title: string, intro: string, ...actions: Child[]): HTMLElement {
  return h(
    'header',
    { class: 'page-head' },
    h('div', { class: 'page-head-text' }, h('h1', { text: title }), h('p', { class: 'muted', text: intro })),
    actions.length ? h('div', { class: 'page-head-actions' }, ...actions) : null,
  );
}

export function badge(text: string, tone: 'neutral' | 'good' | 'bad' | 'demo' | 'accent' = 'neutral'): HTMLElement {
  return h('span', { class: `badge badge-${tone}`, text });
}

/** Label sumber angka: server / diagnostik game / provider. */
export function sourceTag(kind: 'server' | 'game' | 'provider'): HTMLElement {
  const label = kind === 'server' ? t('Dihitung server') : kind === 'game' ? t('Diagnostik game') : t('Dari provider');
  return h('span', { class: `source source-${kind}`, text: label });
}

export function statTile(label: string, value: string, source: 'server' | 'game' | 'provider' | null, note?: string): HTMLElement {
  return h(
    'div',
    { class: 'stat' },
    h('p', { class: 'stat-label', text: label }),
    h('p', { class: 'stat-value', text: value }),
    source ? sourceTag(source) : null,
    note ? h('p', { class: 'stat-note', text: note }) : null,
  );
}

/** Kelompok tombol pilihan (mis. 7 / 30 / 90 hari). */
export function segmented<V extends string | number>(label: string, options: { value: V; label: string }[], current: V, onPick: (v: V) => void): HTMLElement {
  const group = h('div', { class: 'segmented', attrs: { role: 'group', 'aria-label': label } });
  for (const o of options) {
    group.append(
      h('button', {
        class: 'seg-btn',
        text: o.label,
        attrs: { type: 'button', 'aria-pressed': o.value === current ? 'true' : 'false' },
        on: { click: () => onPick(o.value) },
      }),
    );
  }
  return group;
}

/** Baris form: label terlihat + input + petunjuk. */
export function field(label: string, input: HTMLInputElement | HTMLSelectElement, hint?: string): HTMLElement {
  const id = input.id || nextId();
  input.id = id;
  const hintId = hint ? `${id}-hint` : null;
  if (hintId) input.setAttribute('aria-describedby', hintId);
  return h('div', { class: 'field' }, h('label', { text: label, attrs: { for: id } }), input, hint ? h('p', { class: 'hint', text: hint, attrs: { id: hintId } }) : null);
}

/** Saklar (checkbox) dengan label di sampingnya. */
export function toggle(label: string, checked: boolean, opts: { disabled?: boolean; hint?: string; onChange?: (v: boolean) => void } = {}): { el: HTMLElement; input: HTMLInputElement } {
  const input = h('input', { attrs: { type: 'checkbox', role: 'switch', checked, disabled: opts.disabled } });
  if (opts.onChange) input.addEventListener('change', () => opts.onChange?.(input.checked));
  const id = nextId('sw');
  input.id = id;
  const el = h(
    'div',
    { class: 'toggle-row' },
    h('label', { class: 'toggle', attrs: { for: id } }, input, h('span', { class: 'toggle-track', attrs: { 'aria-hidden': 'true' } }), h('span', { class: 'toggle-text', text: label })),
    opts.hint ? h('p', { class: 'hint', text: opts.hint }) : null,
  );
  return { el, input };
}

/** Dialog konfirmasi native (<dialog>): Esc membatalkan, fokus kembali ke pemicu. */
export function confirmDialog(title: string, body: string, confirmLabel: string, danger = false): Promise<boolean> {
  return new Promise((resolve) => {
    const opener = document.activeElement as HTMLElement | null;
    const dlg = h('dialog', { class: 'dialog', attrs: { 'aria-labelledby': 'dlg-title' } });
    const done = (v: boolean): void => {
      dlg.close();
      dlg.remove();
      opener?.focus();
      resolve(v);
    };
    dlg.append(
      h('h2', { text: title, attrs: { id: 'dlg-title' } }),
      h('p', { text: body }),
      h(
        'div',
        { class: 'dialog-actions' },
        h('button', { class: 'btn', text: t('Batal'), attrs: { type: 'button' }, on: { click: () => done(false) } }),
        h('button', { class: danger ? 'btn btn-danger' : 'btn btn-primary', text: confirmLabel, attrs: { type: 'button' }, on: { click: () => done(true) } }),
      ),
    );
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      done(false);
    });
    document.body.append(dlg);
    dlg.showModal();
  });
}

/** Unduh teks sebagai file (CSV). */
export function download(name: string, text: string, mime = 'text/csv;charset=utf-8'): void {
  const blob = new Blob(['﻿', text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = h('a', { attrs: { href: url, download: name } });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
