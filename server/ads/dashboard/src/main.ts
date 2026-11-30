/**
 * Dashboard admin iklan billboard (Milestone 5).
 * Rute berbasis hash (#/ringkasan …) supaya cukup satu index.html yang dilayani backend di /admin/.
 */
import './styles.css';
import { api, clearSession, getSession, login, rememberInMemory, type Session } from './api';
import { h } from './dom';
import { lang, setLang, t, type Lang } from './i18n';
import { renderAnalytics } from './pages/analytics';
import { renderBillboards } from './pages/billboards';
import { renderOverview } from './pages/overview';
import { renderPlacement } from './pages/placement';
import { renderProviders } from './pages/providers';
import { renderSettings } from './pages/settings';
import type { Provider } from './types';
import { errorText, type AppCtx } from './ui';

interface Route {
  path: string;
  label: () => string;
  render: (root: HTMLElement, ctx: AppCtx) => void;
}

const ROUTES: Route[] = [
  { path: 'ringkasan', label: () => t('Ringkasan'), render: renderOverview },
  { path: 'billboard', label: () => t('Billboard'), render: renderBillboards },
  { path: 'jaringan', label: () => t('Jaringan Iklan'), render: renderProviders },
  { path: 'penempatan', label: () => t('Penempatan'), render: renderPlacement },
  { path: 'analitik', label: () => t('Analitik'), render: renderAnalytics },
  { path: 'pengaturan', label: () => t('Pengaturan'), render: renderSettings },
];

const app = document.getElementById('app') as HTMLElement;
document.documentElement.lang = lang();

function currentRoute(): Route {
  const p = location.hash.replace(/^#\/?/, '');
  return ROUTES.find((r) => r.path === p) ?? (ROUTES[0] as Route);
}

// ---------------------------------------------------------------- toast

const toasts = h('div', { class: 'toasts', attrs: { 'aria-live': 'polite', role: 'status' } });
function toast(message: string, kind: 'ok' | 'error' = 'ok'): void {
  const n = h('p', { class: `toast toast-${kind}`, text: message });
  toasts.append(n);
  while (toasts.children.length > 3) toasts.firstElementChild?.remove();
  setTimeout(() => n.remove(), kind === 'error' ? 6000 : 3500);
}

// ---------------------------------------------------------------- bahasa

function langSwitch(onChange: () => void): HTMLElement {
  const sel = h('select', { class: 'lang', attrs: { 'aria-label': t('Bahasa') } });
  for (const [v, l] of [
    ['id', 'Bahasa Indonesia'],
    ['en', 'English'],
  ] as [Lang, string][]) {
    sel.append(h('option', { text: l, attrs: { value: v, selected: v === lang() } }));
  }
  sel.addEventListener('change', () => {
    setLang(sel.value as Lang);
    onChange();
  });
  return sel;
}

// ---------------------------------------------------------------- login

function showLogin(reason?: string): void {
  document.title = `${t('Masuk')} · ${t('Dashboard Iklan')}`;
  const user = h('input', { attrs: { id: 'login-user', type: 'text', autocomplete: 'username', required: true, maxlength: 64, autocapitalize: 'none', spellcheck: 'false' } });
  const pass = h('input', { attrs: { id: 'login-pass', type: 'password', autocomplete: 'current-password', required: true, maxlength: 256 } });
  const msg = h('p', { class: 'form-error', attrs: { role: 'alert' }, text: reason ?? '' });
  const submit = h('button', { class: 'btn btn-primary btn-block', text: t('Masuk'), attrs: { type: 'submit' } });
  const form = h(
    'form',
    { class: 'login-card', attrs: { novalidate: true } },
    h('p', { class: 'brand', text: 'Juragan Angkringan' }),
    h('h1', { text: t('Dashboard Iklan') }),
    h('p', { class: 'muted', text: t('Masuk dengan akun admin atau viewer yang diatur di backend iklan.') }),
    h('div', { class: 'field' }, h('label', { text: t('Nama pengguna'), attrs: { for: 'login-user' } }), user),
    h('div', { class: 'field' }, h('label', { text: t('Kata sandi'), attrs: { for: 'login-pass' } }), pass),
    msg,
    submit,
    h('div', { class: 'login-foot' }, langSwitch(() => showLogin())),
  );
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!user.value.trim() || !pass.value) {
      msg.textContent = t('Isi nama pengguna dan kata sandi.');
      return;
    }
    submit.disabled = true;
    submit.textContent = t('Memeriksa…');
    msg.textContent = '';
    try {
      const s = await login(user.value.trim(), pass.value);
      rememberInMemory(s);
      pass.value = '';
      if (!location.hash) location.hash = '#/ringkasan';
      void showApp(s);
    } catch (err) {
      const status = (err as { status?: number }).status;
      msg.textContent = status === 401 ? t('Nama pengguna atau kata sandi salah.') : errorText(err);
      submit.disabled = false;
      submit.textContent = t('Masuk');
      pass.focus();
    }
  });
  app.replaceChildren(h('main', { class: 'login' }, form), toasts);
  (reason ? pass : user).focus();
}

// ---------------------------------------------------------------- aplikasi

let ctx: AppCtx | null = null;

async function showApp(session: Session): Promise<void> {
  const content = h('main', { class: 'content', attrs: { id: 'konten', tabindex: -1 } });
  const banner = h('div', { class: 'demo-banner', attrs: { role: 'note', hidden: true } });
  const navList = (onPick?: () => void): HTMLElement =>
    h(
      'ul',
      { class: 'nav' },
      ...ROUTES.map((r) =>
        h('li', {}, h('a', { class: 'nav-link', text: r.label(), attrs: { href: `#/${r.path}`, 'data-path': r.path }, on: { click: () => onPick?.() } })),
      ),
    );

  const logout = (): void => {
    clearSession();
    rememberInMemory(null);
    ctx = null;
    showLogin();
  };
  const who = (): HTMLElement =>
    h(
      'div',
      { class: 'who' },
      h('p', { class: 'who-name', text: session.user }),
      h('p', { class: 'muted small', text: session.role === 'admin' ? t('Admin: bisa mengubah') : t('Viewer: hanya melihat') }),
    );
  const footer = (): HTMLElement =>
    h(
      'div',
      { class: 'side-foot' },
      who(),
      langSwitch(() => void showApp(session)),
      h('button', { class: 'btn btn-quiet btn-block', text: t('Keluar'), attrs: { type: 'button' }, on: { click: logout } }),
    );

  // Desktop: sidebar. HP: bilah atas + laci menu (<dialog>, Esc menutup).
  const side = h('nav', { class: 'side', attrs: { 'aria-label': t('Navigasi utama') } }, h('p', { class: 'brand', text: 'Juragan Angkringan' }), h('p', { class: 'brand-sub', text: t('Dashboard Iklan') }), navList(), footer());
  const drawer = h('dialog', { class: 'drawer', attrs: { 'aria-label': t('Menu') } });
  const closeDrawer = (): void => drawer.close();
  drawer.append(
    h('div', { class: 'drawer-head' }, h('p', { class: 'brand', text: t('Dashboard Iklan') }), h('button', { class: 'btn btn-quiet', text: t('Tutup'), attrs: { type: 'button' }, on: { click: closeDrawer } })),
    h('nav', { attrs: { 'aria-label': t('Navigasi utama') } }, navList(closeDrawer)),
    footer(),
  );
  drawer.addEventListener('click', (e) => {
    if (e.target === drawer) closeDrawer();
  });
  const pageTitle = h('p', { class: 'top-title' });
  const menuBtn = h('button', { class: 'btn btn-quiet menu-btn', text: t('Menu'), attrs: { type: 'button', 'aria-haspopup': 'dialog' }, on: { click: () => drawer.showModal() } });
  const top = h('header', { class: 'top' }, h('p', { class: 'brand', text: t('Iklan') }), pageTitle, menuBtn);

  app.replaceChildren(
    h('a', { class: 'skip', text: t('Langsung ke isi'), attrs: { href: '#konten' }, on: { click: (e) => (e.preventDefault(), content.focus()) } }),
    h('div', { class: 'shell' }, side, h('div', { class: 'main-col' }, top, banner, content)),
    drawer,
    toasts,
  );

  const refreshDemo = async (): Promise<void> => {
    try {
      const { providers } = await api<{ providers: Provider[] }>('GET', '/api/admin/providers');
      const active = providers.find((p) => p.active);
      const demo = active?.demo ?? false;
      if (ctx) ctx.demo = demo;
      banner.hidden = !demo;
      banner.replaceChildren(h('strong', { text: t('DATA DEMO') }), ' ', t('Provider aktif adalah MockAdProvider. Materi iklan fiktif, tidak ada impresi berbayar, dan tidak ada pendapatan.'));
    } catch {
      /* spanduk tetap seperti sebelumnya; halaman sendiri menampilkan error */
    }
  };
  ctx = { session, canEdit: session.role === 'admin', demo: false, toast, refreshDemo };

  const route = (): void => {
    if (!ctx) return;
    const r = currentRoute();
    for (const a of document.querySelectorAll<HTMLAnchorElement>('.nav-link')) {
      if (a.dataset.path === r.path) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    pageTitle.textContent = r.label();
    document.title = `${r.label()} · ${t('Dashboard Iklan')}`;
    r.render(content, ctx);
  };
  window.onhashchange = route;
  route();
  await refreshDemo();
}

window.addEventListener('admin:session-ended', () => {
  if (ctx) {
    ctx = null;
    showLogin(t('Sesi berakhir. Silakan masuk lagi.'));
  }
});

const existing = getSession();
if (existing) {
  rememberInMemory(existing);
  void showApp(existing);
} else showLogin();
