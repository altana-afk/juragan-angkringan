/**
 * Panel Admin Multiplayer (docs/multiplayer/ADMIN.md) — halaman terpisah, tidak ikut dimuat pemain.
 *   npm run mp:admin        → http://localhost:5182/ (dev)
 *   npm run mp:admin:build  → dist-mp-admin/ (upload ke mana saja; otorisasi tetap di server)
 *
 * Panel ini hanya tampilan. Siapa admin ditentukan server (secret/var ADMIN_UIDS); selain admin mendapat 404.
 */
import { cloudConfigured } from '../../src/cloud/config';
import type { CloudUser } from '../../src/cloud/firebase';
import {
  ADMIN_ARCHIVE_DAYS,
  type AdminActionResult,
  type AdminBotPersona,
  type AdminBotBudget,
  type AdminBotSummary,
  type AdminLibraryBot,
  ADMIN_BOT_INTERESTS,
  ADMIN_PERSONA_FRACTIONS,
  ADMIN_PERSONA_LIMITS,
  ADMIN_PERSONA_MAX_FAVORITES,
  type AdminPersonaNumberKey,
  ADMIN_MAX_STARTING_CAPITAL,
  type AdminLogEntry,
  type AdminPlayer,
  type AdminPlayerAction,
  type AdminPlayerDetail,
  type AdminRoom,
  type AdminRoomEvents,
  type AdminRoomPlayers,
  type AdminServerInfo,
  type KickMode,
} from '../../src/multiplayer/shared/admin';
import { MP_CONFIG } from '../../src/multiplayer/shared/config';
import { BOT_TEMPLATES, BOT_TEMPLATE_BY_ID } from '../../src/multiplayer/shared/botTemplates';
import {
  BOT_LIFE_ARCHETYPES,
  BOT_LIFE_ARCHETYPE_BY_ID,
  BOT_LIFE_KEYS,
  BOT_LIFE_LABELS,
  type AdminBotActivity,
  type AdminBotActivityLogEntry,
  type AdminBotActivityOverview,
  type BotLifeKey,
} from '../../src/multiplayer/shared/botLife';
import { SP_BOT_TEMPLATES, SP_BOT_TEMPLATE_BY_ID, SP_PERSONA_LIMITS, type AdminSpBot, type AdminSpRunner, type SpBotPersona, type SpPersonaKey } from '../../src/multiplayer/shared/spBot';
import { ADMIN_EVENT_LIMITS, EVENT_DEFS, FESTIVAL_LOCATIONS, TRADE_GOODS, type WorldEvent } from '../../src/multiplayer/shared/events/worldEvents';
import { GOOD_BY_ID } from '../../src/multiplayer/shared/production/productionRules';
import { LOCATION_BY_ID, RECIPE_BY_ID } from '../../src/multiplayer/shared/stall/stallRules';
import { MS_PER_GAME_DAY } from '../../src/multiplayer/shared/worldClock';
import { PRODUCTION_CONFIG } from '../../src/multiplayer/shared/production/productionRules';
import { BUILDING_BY_ID } from '../../src/multiplayer/shared/world/buildings';
import { PLOTS, WORLD_CONFIG } from '../../src/multiplayer/shared/world/worldConfig';

// ------------------------------------------------------------------------------------------- utilitas

const BASE = ((import.meta.env.VITE_MP_API_URL as string | undefined) ?? '').trim().replace(/\/+$/, '');
const DEV_AUTH = import.meta.env.DEV && import.meta.env.VITE_MP_DEV_AUTH === '1';

type Child = Node | string | null | undefined | false;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = String(v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    else if (k === 'value') (e as HTMLInputElement).value = String(v);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) e.append(c);
  return e;
}
const rp = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID');
const when = (ms: number) => new Date(ms).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

let toastTimer = 0;
function toast(text: string, err = false): void {
  const t = document.getElementById('toast')!;
  t.textContent = text;
  t.className = `show${err ? ' err' : ''}`;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (t.className = ''), 2600);
}

// ------------------------------------------------------------------------------------------- API

let devToken: string | null = null;
/** Firebase dimuat hanya bila VITE_FIREBASE_* terisi (tanpanya panel tetap bisa dipakai dengan login dev lokal). */
const fb = cloudConfigured() ? import('../../src/cloud/firebase') : null;
async function token(force = false): Promise<string | null> {
  if (devToken) return devToken;
  return fb ? (await fb).idToken(force) : null;
}
const logOut = async () => fb && (await fb).logOut();

class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function api<T>(method: 'GET' | 'POST', path: string, body?: unknown, retried = false): Promise<T> {
  const t = await token(retried);
  if (!t) throw new ApiError(401, 'Belum masuk.');
  let res: Response;
  try {
    res = await fetch(BASE + path, { method, headers: { Authorization: `Bearer ${t}`, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  } catch {
    throw new ApiError(0, 'Server tidak bisa dihubungi.');
  }
  if (res.status === 401 && !retried && !devToken) return api<T>(method, path, body, true);
  const data = (await res.json().catch(() => null)) as (T & { message?: string }) | null;
  if (!res.ok) throw new ApiError(res.status, data?.message ?? `HTTP ${res.status}`);
  return data as T;
}

const ACTION_ERRORS: Record<string, string> = {
  no_player: 'Pemain tidak ditemukan di room ini.',
  bad_plot: 'ID plot tidak dikenal.',
  plot_taken: 'Plot sudah dimiliki pemain lain.',
  not_owner: 'Itu bukan milik pemain ini.',
  bad_building: 'Bangunan tidak ditemukan.',
  bad_level: `Level harus 1–${PRODUCTION_CONFIG.maxLevel}.`,
  bad_amount: 'Jumlah uang tidak valid.',
  insufficient_funds: 'Saldo pemain tidak cukup untuk dikurangi sebanyak itu.',
  bad_request: 'Permintaan tidak valid.',
};

// ------------------------------------------------------------------------------------------- state

const state = {
  user: null as CloudUser | null,
  adminName: '',
  tab: 'active' as 'active' | 'archived',
  rooms: [] as AdminRoom[],
  roomId: null as string | null,
  room: null as AdminRoomPlayers | null,
  bots: [] as AdminBotSummary[],
  botBudget: null as AdminBotBudget | null,
  /** Bot di storage (dimuat saat sheet storage/room dibuka). */
  library: [] as AdminLibraryBot[],
  /** Pesan bila daftar bot gagal dimuat (mis. server belum diperbarui). */
  botsError: null as string | null,
  log: [] as AdminLogEntry[],
  /** Tempat server berjalan; null = server lama tanpa /api/admin/server (Cloudflare). */
  server: null as AdminServerInfo | null,
  roomTab: 'players' as 'players' | 'bots' | 'log',
  loading: false,
};
const app = document.getElementById('app')!;

// ------------------------------------------------------------------------------------------- lembar / dialog

function sheet(title: string, body: Node[], onClose?: () => void, size?: 'wide'): () => void {
  const close = () => {
    scrim.remove();
    document.removeEventListener('keydown', esc);
    onClose?.();
  };
  const esc = (e: KeyboardEvent) => e.key === 'Escape' && close();
  const scrim = h(
    'div',
    { class: 'scrim', onclick: (e: Event) => e.target === scrim && close() },
    h('div', { class: size === 'wide' ? 'sheet wide' : 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('div', { class: 'sheet-head' }, h('h2', {}, title), h('button', { class: 'btn btn-ghost btn-sm', onclick: close, 'aria-label': 'Tutup' }, '✕')), ...body),
  );
  document.body.append(scrim);
  document.addEventListener('keydown', esc);
  (scrim.querySelector('input, select, textarea, .btn-primary') as HTMLElement | null)?.focus();
  return close;
}

/** Konfirmasi aksi berbahaya; `typeText` = harus mengetik teks ini persis. */
function confirmDanger(title: string, message: string, cta: string, typeText?: string): Promise<boolean> {
  return new Promise((resolve) => {
    let done = false;
    const input = typeText ? h('input', { placeholder: typeText, autocomplete: 'off', 'aria-label': 'Ketik untuk konfirmasi' }) : null;
    const btn = h('button', { class: 'btn btn-danger', disabled: typeText ? true : undefined }, cta);
    input?.addEventListener('input', () => (btn.disabled = input.value !== typeText));
    const close = sheet(
      title,
      [h('p', { class: 'danger-note' }, message), typeText ? h('label', { class: 'field' }, h('span', {}, `Ketik "${typeText}" untuk mengonfirmasi`), input!) : null, h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: () => close() }, 'Batal'), btn)].filter(Boolean) as Node[],
      () => !done && resolve(false),
    );
    btn.addEventListener('click', () => {
      done = true;
      close();
      resolve(true);
    });
  });
}

// ------------------------------------------------------------------------------------------- data

async function loadRooms(): Promise<void> {
  state.rooms = (await api<{ rooms: AdminRoom[] }>('GET', `/api/admin/rooms?status=${state.tab}`)).rooms;
}
async function loadRoom(id: string): Promise<void> {
  const [room, log] = await Promise.all([api<AdminRoomPlayers>('GET', `/api/admin/rooms/${id}/players`), api<{ entries: AdminLogEntry[] }>('GET', `/api/admin/log?room=${id}&limit=60`)]);
  state.room = room;
  state.log = log.entries;
  // Daftar bot memakai rute terpisah; gagal memuat bot tidak boleh menghalangi tampilan room.
  try {
    const res = await api<{ bots: AdminBotSummary[]; budget?: AdminBotBudget | null }>('GET', `/api/admin/rooms/${id}/bots`);
    state.bots = res.bots;
    state.botBudget = res.budget ?? null;
    state.botsError = null;
    await loadLibrary().catch(() => undefined);
  } catch (e) {
    state.bots = [];
    state.botBudget = null;
    state.botsError = botErrorMessage(e);
  }
}
async function loadServer(): Promise<void> {
  state.server = await api<AdminServerInfo>('GET', '/api/admin/server').catch(() => null);
}
async function refresh(): Promise<void> {
  try {
    await Promise.all([loadRooms(), loadServer()]);
    if (state.roomId) await loadRoom(state.roomId);
  } catch (e) {
    toast((e as Error).message, true);
  }
  render();
}

async function playerAction(uid: string, body: AdminPlayerAction, okText: string): Promise<AdminPlayerDetail | null> {
  try {
    const r = await api<AdminActionResult>('POST', `/api/admin/rooms/${state.roomId}/players/${encodeURIComponent(uid)}`, body);
    if (!r.ok) {
      toast(ACTION_ERRORS[r.code ?? 'bad_request'] ?? 'Gagal.', true);
      return null;
    }
    toast(okText);
    void refresh();
    return r.player ?? null;
  } catch (e) {
    toast((e as Error).message, true);
    return null;
  }
}

// ------------------------------------------------------------------------------------------- tampilan

function render(): void {
  if (!state.user && !devToken) return renderLogin();
  const view = state.roomId ? 'room' : 'rooms';
  app.replaceChildren(
    h(
      'header',
      { class: 'topbar' },
      state.roomId ? h('button', { class: 'btn btn-ghost btn-sm back mobile-only', onclick: () => ((state.roomId = null), (state.room = null), render()), 'aria-label': 'Kembali ke daftar room' }, '←') : null,
      h('h1', {}, 'Admin Multiplayer'),
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn btn-ghost btn-sm', onclick: () => void openLibrary() }, 'Storage bot'),
      h('button', { class: 'btn btn-ghost btn-sm', onclick: () => void openSpBots() }, 'Bot single player'),
      h('button', { class: 'btn btn-ghost btn-sm', onclick: () => void openBotActivity() }, 'Aktivitas bot'),
      h('span', { class: 'who' }, state.adminName),
      h('button', { class: 'btn btn-ghost btn-sm', onclick: () => void signOut() }, 'Keluar'),
    ),
    h('main', { class: 'layout', 'data-view': view }, roomsPane(), roomPane()),
  );
}

function roomsPane(): HTMLElement {
  const list = state.rooms.length
    ? h(
        'ul',
        { class: 'list' },
        ...state.rooms.map((r) =>
          h(
            'li',
            {},
            h(
              'button',
              { class: 'row', 'aria-current': String(r.id === state.roomId), onclick: () => void openRoom(r.id) },
              h('span', { class: `dot${r.onlineCount > 0 ? ' on' : ''}`, 'aria-hidden': 'true' }),
              h(
                'span',
                { class: 'main' },
                h('span', { class: 'title' }, r.name),
                h('span', { class: 'sub' }, r.status === 'archived' && r.purgeAt ? `Dihapus permanen ${when(r.purgeAt)}` : `${r.memberCount}/${r.capacity} anggota · ${r.onlineCount} online · ${r.ownerName}`),
              ),
              r.hasPassword ? h('span', { class: 'badge' }, '🔒') : null,
              h('span', { class: 'chev', 'aria-hidden': 'true' }, '›'),
            ),
          ),
        ),
      )
    : h('p', { class: 'empty' }, state.tab === 'active' ? 'Belum ada room aktif.' : 'Tidak ada room di arsip.');
  return h(
    'section',
    { class: 'pane', 'aria-label': 'Daftar room' },
    serverRow(),
    h(
      'div',
      { class: 'seg', role: 'tablist' },
      ...(['active', 'archived'] as const).map((t) =>
        h('button', { role: 'tab', 'aria-selected': String(state.tab === t), onclick: () => ((state.tab = t), void refresh()) }, t === 'active' ? 'Aktif' : 'Arsip'),
      ),
    ),
    state.tab === 'active'
      ? h('button', { class: 'btn btn-primary', onclick: openCreateRoom }, '+ Buat room')
      : h('button', { class: 'btn', onclick: () => void purgeNow() }, `Hapus permanen arsip ≥ ${ADMIN_ARCHIVE_DAYS} hari`),
    list,
  );
}

/** Backup harian dianggap terlambat bila arsip terbaru lebih tua dari ini. */
const BACKUP_STALE_MS = 36 * 3_600_000;

/** Ringkasan satu baris tentang server, di atas daftar room; detail dibuka di lembar. */
function serverRow(): HTMLElement {
  const s = state.server;
  const vps = s?.platform === 'vps';
  const b = s?.backup;
  const stale = vps && (!b || b.latestAt === null || Date.now() - b.latestAt > BACKUP_STALE_MS);
  const sub = !vps ? 'Cloudflare Workers' : stale ? 'Backup harian terlambat' : `Backup terakhir ${when(b!.latestAt!)}`;
  return h(
    'button',
    { class: 'row server-row', onclick: openServer, 'aria-label': `Server ${vps ? 'VPS' : 'Cloudflare'}: ${sub}. Buka detail.` },
    h('span', { class: `dot${stale ? ' warn' : ' on'}`, 'aria-hidden': 'true' }),
    h('span', { class: 'main' }, h('span', { class: 'title' }, `Server ${vps ? 'VPS' : 'Cloudflare'}`), h('span', { class: stale ? 'sub danger-note' : 'sub' }, sub)),
    h('span', { class: 'chev', 'aria-hidden': 'true' }, '›'),
  );
}

function openServer(): void {
  const s = state.server;
  const host = BASE.replace(/^https?:\/\//, '');
  if (!s || s.platform === 'cloudflare') {
    sheet('Server', [facts([['Alamat', host], ['Platform', 'Cloudflare Workers + Durable Objects']]), h('p', { class: 'muted small' }, 'Room bisa dipulihkan ke waktu tertentu (maks. 30 hari) lewat tombol "Pulihkan ke waktu…" di halaman room.')]);
    return;
  }
  const b = s.backup;
  const stale = !b || b.latestAt === null || Date.now() - b.latestAt > BACKUP_STALE_MS;
  const backupText = !b ? 'Folder backup tidak terbaca' : b.latestAt === null ? 'Belum ada backup' : `${when(b.latestAt)} · ${b.count} arsip, disimpan ${b.keepDays} hari`;
  sheet('Server', [
    facts([
      ['Alamat', host],
      ['Platform', 'VPS (Node.js + SQLite)'],
      ['Berjalan sejak', s.startedAt ? when(s.startedAt) : '–'],
      ['Runtime', s.runtime ?? '–'],
      ['Backup terakhir', backupText],
    ]),
    stale ? h('p', { class: 'danger-note' }, 'Backup harian terlambat. Cek di VPS: systemctl status juragan-mp-backup.timer') : null,
    h('p', { class: 'muted small' }, 'Di VPS, room tidak bisa diputar ke waktu tertentu. Untuk memulihkan data, pakai arsip backup harian (langkahnya di docs/multiplayer/VPS_DEPLOYMENT.md).'),
  ].filter(Boolean) as Node[]);
}

/** Server yang belum memuat fitur bot menjawab 404 "Alamat API admin tidak dikenal" untuk rute /bots. */
const SERVER_OUTDATED = 'Server multiplayer belum mendukung bot. Pasang rilis server terbaru di VPS (juragan-mp-install) lalu muat ulang panel.';
function botErrorMessage(e: unknown): string {
  return e instanceof ApiError && e.status === 404 && /alamat api admin/i.test(e.message) ? SERVER_OUTDATED : (e as Error).message;
}

/** Jam WIB (HH.MM) dari timestamp. */
function wib(ms: number): string {
  return new Date(ms + 7 * 3_600_000).toISOString().slice(11, 16).replace(':', '.');
}


/** Kartu bot di room: daftar, status online, dan tombol tambah/keluarkan. */
/** Status bot sebagai teks + kelas warna (tidak hanya warna: teksnya selalu ikut). */
function botStatus(b: AdminBotSummary): { text: string; cls: string } {
  if (b.missing) return { text: 'Tidak aktif', cls: 'warn' };
  if (b.paused) return { text: 'Dijeda', cls: 'idle' };
  return b.online ? { text: 'Online', cls: 'on' } : { text: 'Offline', cls: 'idle' };
}

/** Pasangan label–nilai yang rapi (dipakai kartu bot & storage). */
function facts(pairs: [string, Child][]): HTMLElement {
  return h('dl', { class: 'facts' }, ...pairs.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v))));
}

function sessionChips(b: AdminBotSummary): HTMLElement {
  const now = Date.now();
  if (!b.schedule.length) return h('span', { class: 'muted' }, '–');
  return h(
    'span',
    { class: 'chips' },
    ...b.schedule.map((x) => h('span', { class: `chip${x.start <= now && now < x.end ? ' now' : x.end <= now ? ' past' : ''}` }, `${wib(x.start)}–${wib(x.end)}`)),
  );
}

function botItem(b: AdminBotSummary): HTMLElement {
  const st = botStatus(b);
  const tpl = b.persona?.template ? (BOT_TEMPLATE_BY_ID.get(b.persona.template)?.name ?? b.persona.template) : 'Persona acak';
  const inLibrary = state.library.some((l) => l.uid === b.uid);
  const nextText = b.paused ? 'Dijeda admin' : b.online ? `Online sampai ${wib(b.sessionEnd)} WIB` : b.nextSession ? `${wib(b.nextSession)} WIB` : '–';
  return h(
    'li',
    { class: 'item' },
    h(
      'div',
      { class: 'item-head' },
      h('span', { class: `status ${st.cls}` }, st.text),
      h('strong', { class: 'item-name' }, b.username),
      b.missing ? null : h('span', { class: 'muted' }, tpl),
      inLibrary ? h('span', { class: 'tag' }, 'Di storage') : null,
    ),
    b.missing
      ? h('p', { class: 'muted small' }, 'Slot ada di lobby, tetapi data bot tidak ada di room. Keluarkan lalu tambah lagi.')
      : facts([
          ['Resep favorit', b.favorites.map((f) => RECIPE_BY_ID.get(f)?.name ?? f).join(', ') || '–'],
          ['Sesi per hari', String(b.sessionsPerDay)],
          [b.online ? 'Sesi berjalan' : 'Online berikutnya', nextText],
          ['Jadwal hari ini (WIB)', sessionChips(b)],
        ]),
    h(
      'div',
      { class: 'item-actions' },
      b.missing ? null : h('button', { class: 'btn btn-sm', onclick: () => void pauseBot(b) }, b.paused ? 'Lanjutkan' : 'Jeda'),
      b.missing || !b.persona ? null : h('button', { class: 'btn btn-sm', onclick: () => openPersona(b) }, 'Persona…'),
      b.missing || !b.persona || inLibrary ? null : h('button', { class: 'btn btn-sm', onclick: () => void importToLibrary(b) }, 'Simpan ke storage'),
      h('button', { class: 'btn btn-sm btn-danger', onclick: () => void removeBot(b) }, 'Keluarkan'),
    ),
  );
}

/** Pemakaian kuota tulis hari ini sebagai dua meter: jatah bot dan batas room. */
function budgetMeter(): HTMLElement | null {
  const bud = state.botBudget;
  if (!bud) return null;
  const unlimited = bud.limit === null && bud.guard === null;
  const bar = (label: string, used: number, max: number | null) => {
    if (max === null) {
      return h('div', { class: 'meter' }, h('div', { class: 'meter-label' }, h('span', {}, label), h('span', { class: 'num' }, `${used.toLocaleString('id-ID')} baris`)));
    }
    const pct = max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 100;
    return h(
      'div',
      { class: 'meter' },
      h('div', { class: 'meter-label' }, h('span', {}, label), h('span', { class: 'num' }, `${used.toLocaleString('id-ID')} / ${max.toLocaleString('id-ID')} baris`)),
      h('div', { class: `meter-track${pct >= 90 ? ' hot' : ''}`, role: 'meter', 'aria-label': label, 'aria-valuemin': '0', 'aria-valuemax': String(max), 'aria-valuenow': String(used) }, h('span', { style: `width:${pct}%` })),
    );
  };
  return h(
    'div',
    { class: 'card' },
    h('div', { class: 'card-head' }, h('h3', {}, unlimited ? 'Tulisan database hari ini' : 'Kuota tulis hari ini'), h('span', { class: 'muted small' }, unlimited ? 'Tanpa batas di VPS' : 'Reset 07.00 WIB')),
    bar('Tulisan bot', bud.botWrites, bud.limit),
    bar('Tulisan seluruh room', bud.roomWrites, bud.guard),
    bud.exhausted ? h('p', { class: 'danger-note' }, 'Kuota habis. Semua bot offline sampai reset.') : null,
  );
}

function botsTab(r: AdminRoomPlayers): Node[] {
  const canAdd = !r.room.archived && state.botsError !== SERVER_OUTDATED;
  const head = h(
    'div',
    { class: 'tab-head' },
    h('p', { class: 'muted small' }, 'Bot memang offline di luar jadwal sesinya. Jadwal tersebar acak setelah jam bangun.'),
    canAdd
      ? h(
          'div',
          { class: 'actions' },
          h('button', { class: 'btn btn-primary btn-sm', onclick: () => void openAddFromLibrary() }, 'Tambah dari storage…'),
          h('button', { class: 'btn btn-sm', onclick: () => openAddBot() }, 'Bot baru…'),
        )
      : null,
  );
  const list = state.bots.length
    ? h('ul', { class: 'items' }, ...state.bots.map(botItem))
    : h('p', { class: state.botsError ? 'danger-note' : 'empty' }, state.botsError ?? 'Belum ada bot di room ini.');
  return [head, budgetMeter(), list].filter((n): n is HTMLElement => n !== null);
}

/** Tambah satu bot ke room. Username boleh dikosongkan (dibuat otomatis oleh server). */
function openAddBot(): void {
  const name = h('input', { maxlength: '20', placeholder: 'Kosongkan untuk otomatis', autocomplete: 'off', 'aria-label': 'Username bot' });
  const capital = h('input', { type: 'number', min: '0', max: String(ADMIN_MAX_STARTING_CAPITAL), step: '1000', placeholder: 'Kosongkan = modal awal room', 'aria-label': 'Modal awal bot' });
  const groups = [...new Set(BOT_TEMPLATES.map((t) => t.group))];
  const template = h(
    'select',
    { 'aria-label': 'Template persona' },
    ...groups.map((g) => h('optgroup', { label: g }, ...BOT_TEMPLATES.filter((t) => t.group === g).map((t) => h('option', { value: t.id }, t.name)))),
  ) as HTMLSelectElement;
  template.value = 'seimbang';
  const desc = h('p', { class: 'muted small' }, BOT_TEMPLATE_BY_ID.get(template.value)?.description ?? '');
  template.addEventListener('change', () => (desc.textContent = BOT_TEMPLATE_BY_ID.get(template.value)?.description ?? ''));
  const btn = h('button', { class: 'btn btn-primary' }, 'Tambah bot');
  const close = sheet('Tambah bot', [
    h('p', { class: 'muted' }, 'Bot mengikuti aturan yang sama dengan pemain. Jika room penuh, bot tidak bisa masuk.'),
    h('label', { class: 'field' }, h('span', {}, `Template persona (${BOT_TEMPLATES.length} pilihan)`), template),
    desc,
    h('label', { class: 'field' }, h('span', {}, 'Username'), name),
    h('label', { class: 'field' }, h('span', {}, 'Modal awal (Rp)'), capital),
    btn,
  ]);
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      const body: Record<string, unknown> = { template: template.value };
      if (name.value.trim()) body.username = name.value.trim();
      if (capital.value.trim() !== '') body.startingCapital = Number(capital.value);
      const r = await api<{ username: string }>('POST', `/api/admin/rooms/${state.roomId}/bots`, body);
      close();
      toast(`Bot ${r.username} ditambahkan.`);
      await refresh();
    } catch (e) {
      toast(botErrorMessage(e), true);
      btn.disabled = false;
    }
  });
}

async function pauseBot(b: AdminBotSummary): Promise<void> {
  try {
    await api('POST', `/api/admin/rooms/${state.roomId}/bots/${encodeURIComponent(b.uid)}/pause`, { paused: !b.paused });
    toast(b.paused ? `${b.username} dilanjutkan.` : `${b.username} dijeda.`);
    await refresh();
  } catch (e) {
    toast(botErrorMessage(e), true);
  }
}

const INTEREST_LABEL: Record<(typeof ADMIN_BOT_INTERESTS)[number], string> = {
  upgrade: 'Upgrade angkringan',
  move: 'Pindah lokasi',
  recipe: 'Resep sendiri',
  land: 'Tanah & bangunan',
  market: 'Pasar',
  shares: 'Saham',
  group: 'Kelompok usaha',
  staff: 'Pegawai',
};

/** Isian persona yang bisa dipakai ulang (bot di room & bot storage). `patch()` hanya berisi nilai yang berubah. */
function personaForm(p: AdminBotPersona): { nodes: Node[]; patch: () => Record<string, unknown> } {
  // Batas diambil dari ADMIN_PERSONA_LIMITS: sama persis dengan yang diperiksa server.
  const num = (key: AdminPersonaNumberKey, label: string) => {
    const [min, max] = ADMIN_PERSONA_LIMITS[key];
    const step = ADMIN_PERSONA_FRACTIONS.has(key) ? 0.01 : 1;
    const input = h('input', { type: 'number', min: String(min), max: String(max), step: String(step), value: String(p[key]), 'aria-label': label });
    return { key, input, field: h('label', { class: 'field' }, h('span', {}, `${label} (${min}–${max})`), input) };
  };
  const fields = [
    num('markup', 'Markup harga'),
    num('restockBelow', 'Masak ulang bila stok di bawah'),
    num('batch', 'Porsi sekali masak'),
    num('spendShare', 'Bagian saldo untuk belanja bahan'),
    num('wakeHour', 'Jam bangun WIB'),
    num('sleepHour', 'Jam tidur WIB (24 = tengah malam)'),
    num('sessionsPerDay', 'Sesi per hari kerja'),
    num('weekendSessions', 'Sesi per hari Sabtu/Minggu'),
    num('sessionMinutes', 'Lama sesi (menit)'),
    num('tickMinutes', 'Jeda antar tindakan (menit)'),
    num('skipDayChance', 'Peluang tidak main seharian'),
    num('idleChance', 'Peluang diam saat online (AFK)'),
    num('tickJitter', 'Variasi jeda tindakan (±)'),
    num('priceJitter', 'Variasi harga harian (±)'),
    num('ambition', 'Peluang langkah strategis'),
    num('risk', 'Bagian saldo untuk investasi'),
    num('maxPlots', 'Plot maksimal'),
    num('maxOwnRecipes', 'Resep sendiri maksimal'),
    num('maxLicenses', 'Resep berlisensi maksimal'),
  ];
  const interests = ADMIN_BOT_INTERESTS.map((k) => {
    const input = h('input', { type: 'number', min: '0', max: '1', step: '0.05', value: String(p.interests[k]), 'aria-label': INTEREST_LABEL[k] });
    return { k, input, field: h('label', { class: 'field' }, h('span', {}, INTEREST_LABEL[k]), input) };
  });
  const favorites = h('input', { value: p.favorites.join(', '), 'aria-label': 'Resep favorit' });
  const pick = (keys: AdminPersonaNumberKey[]) => fields.filter((f) => keys.includes(f.key)).map((f) => f.field);
  const group = (title: string, hint: string, children: Node[]) => h('fieldset', { class: 'group' }, h('legend', {}, title), h('p', { class: 'muted small' }, hint), h('div', { class: 'group-grid' }, ...children));
  const nodes: Node[] = [
    group('Dagangan', 'Menu dan cara bot memasak.', [h('label', { class: 'field wide' }, h('span', {}, `Resep favorit (id, pisahkan koma, maks. ${ADMIN_PERSONA_MAX_FAVORITES})`), favorites), ...pick(['markup', 'restockBelow', 'batch', 'spendShare'])]),
    group('Jadwal online', 'Kapan dan seberapa sering bot bermain. Sesi tersebar acak di antara jam bangun dan jam tidur.', pick(['wakeHour', 'sleepHour', 'sessionsPerDay', 'weekendSessions', 'sessionMinutes', 'tickMinutes'])),
    group('Kebiasaan manusia', 'Membuat bot tidak terlalu teratur: kadang libur, kadang diam, harga dan jeda tidak selalu sama.', pick(['skipDayChance', 'idleChance', 'tickJitter', 'priceJitter'])),
    group('Strategi', 'Seberapa berani bot berkembang.', pick(['ambition', 'risk', 'maxPlots', 'maxOwnRecipes', 'maxLicenses'])),
    group('Minat (0–1)', 'Makin tinggi, makin sering bidang itu dipilih.', interests.map((f) => f.field)),
  ];
  const patch = (): Record<string, unknown> => {
    const patch: Record<string, unknown> = {};
    for (const f of fields) if (Number(f.input.value) !== p[f.key]) patch[f.key] = Number(f.input.value);
    const changed: Record<string, number> = {};
    for (const f of interests) if (Number(f.input.value) !== p.interests[f.k]) changed[f.k] = Number(f.input.value);
    if (Object.keys(changed).length) patch.interests = changed;
    const fav = favorites.value.split(',').map((x) => x.trim()).filter(Boolean);
    if (fav.join(',') !== p.favorites.join(',')) patch.favorites = fav;
    return patch;
  };
  return { nodes, patch };
}

/** Ubah persona bot. Hanya nilai yang berubah yang dikirim; server memeriksa batasnya. */
function openPersona(b: AdminBotSummary): void {
  const p = b.persona!;
  const form = personaForm(p);
  const btn = h('button', { class: 'btn btn-primary' }, 'Simpan persona');
  const close = sheet(`Persona ${b.username}`, [h('p', { class: 'muted' }, `Seed ${p.seed}. Perubahan berlaku mulai tindakan berikutnya; jadwal online dihitung ulang.`), ...form.nodes, btn], undefined, 'wide');
  btn.addEventListener('click', async () => {
    const patch = form.patch();
    if (!Object.keys(patch).length) return close();
    btn.disabled = true;
    try {
      await api('POST', `/api/admin/rooms/${state.roomId}/bots/${encodeURIComponent(b.uid)}/persona`, patch);
      close();
      toast(`Persona ${b.username} disimpan.`);
      await refresh();
    } catch (e) {
      toast(botErrorMessage(e), true);
      btn.disabled = false;
    }
  });
}

async function loadLibrary(): Promise<void> {
  state.library = (await api<{ bots: AdminLibraryBot[] }>('GET', '/api/admin/bot-library')).bots;
}

function templateSelect(value: string): { select: HTMLSelectElement; desc: HTMLElement } {
  const groups = [...new Set(BOT_TEMPLATES.map((t) => t.group))];
  const select = h(
    'select',
    { 'aria-label': 'Template persona' },
    ...groups.map((g) => h('optgroup', { label: g }, ...BOT_TEMPLATES.filter((t) => t.group === g).map((t) => h('option', { value: t.id }, t.name)))),
  ) as HTMLSelectElement;
  select.value = value;
  const desc = h('p', { class: 'muted small' }, BOT_TEMPLATE_BY_ID.get(select.value)?.description ?? '');
  select.addEventListener('change', () => (desc.textContent = BOT_TEMPLATE_BY_ID.get(select.value)?.description ?? ''));
  return { select, desc };
}

function libraryLine(b: AdminLibraryBot): string {
  const p = b.persona;
  const tpl = p.template ? `${BOT_TEMPLATE_BY_ID.get(p.template)?.name ?? p.template} · ` : '';
  const capital = b.startingCapital === null ? 'modal awal room' : `modal Rp${b.startingCapital.toLocaleString('id-ID')}`;
  return `${tpl}${p.sessionsPerDay} sesi/hari dari jam ${p.wakeHour} · tiap ${p.tickMinutes} mnt · ${capital} · dipakai di ${b.rooms.length} room`;
}

/** Daftar bot storage: buat, ubah, hapus. */
async function openLibrary(): Promise<void> {
  try {
    await loadLibrary();
  } catch (e) {
    toast(botErrorMessage(e), true);
    return;
  }
  const roomName = (id: string) => state.rooms.find((r) => r.id === id)?.name ?? id;
  const list = state.library.length
    ? h(
        'ul',
        { class: 'items' },
        ...state.library.map((b) => {
          const p = b.persona;
          return h(
            'li',
            { class: 'item' },
            h(
              'div',
              { class: 'item-head' },
              h('strong', { class: 'item-name' }, b.username),
              h('span', { class: 'muted' }, p.template ? (BOT_TEMPLATE_BY_ID.get(p.template)?.name ?? p.template) : 'Persona kustom'),
            ),
            facts([
              ['Jadwal', `${p.sessionsPerDay} sesi/hari, mulai jam ${p.wakeHour}.00 WIB, ${p.sessionMinutes} menit`],
              ['Tempo', `1 tindakan tiap ${p.tickMinutes} menit`],
              ['Modal awal', b.startingCapital === null ? 'Ikut modal awal room' : rp(b.startingCapital)],
              ['Dipakai di', b.rooms.length ? b.rooms.map(roomName).join(', ') : 'Belum dipakai'],
            ]),
            h(
              'div',
              { class: 'item-actions' },
              h('button', { class: 'btn btn-sm', onclick: () => (close(), openLibraryEdit(b)) }, 'Ubah…'),
              h('button', { class: 'btn btn-sm btn-danger', onclick: () => void deleteFromLibrary(b, close) }, 'Hapus'),
            ),
          );
        }),
      )
    : h('p', { class: 'empty' }, 'Storage masih kosong. Buat bot baru di sini, atau buka tab Bot di sebuah room lalu pilih "Simpan ke storage".');
  const close = sheet(`Storage bot (${state.library.length})`, [
    h(
      'div',
      { class: 'tab-head' },
      h('p', { class: 'muted small' }, 'Atur sekali, pakai di banyak room lewat tab Bot → "Tambah dari storage". Username sama di setiap room.'),
      h('button', { class: 'btn btn-primary btn-sm', onclick: () => (close(), openLibraryEdit(null)) }, 'Buat bot baru'),
    ),
    list,
  ], undefined, 'wide');
}

/** Buat (b = null) atau ubah bot storage. */
function openLibraryEdit(b: AdminLibraryBot | null): void {
  const tpl = templateSelect(b?.persona.template ?? 'seimbang');
  const name = h('input', { maxlength: '20', placeholder: 'Kosongkan untuk otomatis', autocomplete: 'off', 'aria-label': 'Username bot' });
  const capital = h('input', { type: 'number', min: '0', max: String(ADMIN_MAX_STARTING_CAPITAL), step: '1000', placeholder: 'Kosongkan = modal awal room', value: b?.startingCapital == null ? '' : String(b.startingCapital), 'aria-label': 'Modal awal bot' });
  const form = b ? personaForm(b.persona) : null;
  const apply = h('input', { type: 'checkbox' }) as HTMLInputElement;
  const btn = h('button', { class: 'btn btn-primary' }, b ? 'Simpan' : 'Simpan ke storage');
  const close = sheet(b ? `Ubah ${b.username}` : 'Bot baru di storage', [
    h('label', { class: 'field' }, h('span', {}, b ? 'Ganti template (menimpa persona di bawah)' : `Template persona (${BOT_TEMPLATES.length} pilihan)`), tpl.select),
    tpl.desc,
    b ? null : h('label', { class: 'field' }, h('span', {}, 'Username'), name),
    h('label', { class: 'field' }, h('span', {}, 'Modal awal (Rp)'), capital),
    ...(form ? [h('p', { class: 'muted' }, 'Persona (atur setelah template dipilih; persona bisa diubah lagi kapan saja).'), ...form.nodes] : [h('p', { class: 'muted small' }, 'Setelah disimpan, buka "Ubah…" untuk mengatur persona secara rinci.')]),
    b && b.rooms.length ? h('label', { class: 'field check' }, apply, h('span', {}, ` Terapkan juga ke ${b.rooms.length} room yang sedang memakai bot ini`)) : null,
    btn,
  ].filter((n): n is Node => n !== null), undefined, 'wide');
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      const body: Record<string, unknown> = { startingCapital: capital.value.trim() === '' ? null : Number(capital.value) };
      if (b) {
        if (tpl.select.value !== (b.persona.template ?? '')) body.template = tpl.select.value;
        else {
          const patch = form!.patch();
          if (Object.keys(patch).length) body.patch = patch;
        }
        if (apply.checked) body.applyToRooms = true;
        const r = await api<{ failedRooms: string[] }>('POST', `/api/admin/bot-library/${encodeURIComponent(b.uid)}`, body);
        toast(r.failedRooms.length ? `Disimpan, tetapi ${r.failedRooms.length} room gagal diperbarui.` : `${b.username} disimpan.`, r.failedRooms.length > 0);
      } else {
        body.template = tpl.select.value;
        if (name.value.trim()) body.username = name.value.trim();
        const r = await api<{ bot: AdminLibraryBot }>('POST', '/api/admin/bot-library', body);
        toast(`${r.bot.username} disimpan di storage.`);
      }
      close();
      await loadLibrary();
      if (state.roomId) await refresh();
    } catch (e) {
      toast(botErrorMessage(e), true);
      btn.disabled = false;
    }
  });
}

async function deleteFromLibrary(b: AdminLibraryBot, closeList: () => void): Promise<void> {
  const note = b.rooms.length ? ` Bot ini masih bermain di ${b.rooms.length} room dan tetap di sana sampai dikeluarkan.` : '';
  if (!(await confirmDanger('Hapus dari storage?', `${b.username} dihapus dari storage.${note}`, 'Hapus'))) return;
  try {
    await api('POST', `/api/admin/bot-library/${encodeURIComponent(b.uid)}/delete`);
    toast(`${b.username} dihapus dari storage.`);
    closeList();
    await openLibrary();
  } catch (e) {
    toast(botErrorMessage(e), true);
  }
}

async function importToLibrary(b: AdminBotSummary): Promise<void> {
  try {
    await api('POST', '/api/admin/bot-library/import', { roomId: state.roomId, uid: b.uid });
    toast(`${b.username} disimpan ke storage.`);
    await refresh();
  } catch (e) {
    toast(botErrorMessage(e), true);
  }
}

/** Pilih satu atau beberapa bot storage untuk dimasukkan ke room ini. */
async function openAddFromLibrary(): Promise<void> {
  try {
    await loadLibrary();
  } catch (e) {
    toast(botErrorMessage(e), true);
    return;
  }
  const roomId = state.roomId!;
  const available = state.library.filter((b) => !b.rooms.includes(roomId));
  const checks = available.map((b) => ({ b, input: h('input', { type: 'checkbox', 'aria-label': `Pilih ${b.username}` }) as HTMLInputElement }));
  const btn = h('button', { class: 'btn btn-primary' }, 'Masukkan ke room');
  const close = sheet('Tambah dari storage', [
    h('p', { class: 'muted small' }, 'Centang bot yang ingin dimasukkan. Bot yang sudah ada di room ini tidak ditampilkan.'),
    available.length
      ? h(
          'ul',
          { class: 'items' },
          ...checks.map(({ b, input }) =>
            h('li', { class: 'item pick' }, h('label', { class: 'pick-label' }, input, h('span', { class: 'row-text' }, h('strong', {}, b.username), h('span', { class: 'muted small' }, libraryLine(b))))),
          ),
        )
      : h('p', { class: 'empty' }, state.library.length ? 'Semua bot storage sudah ada di room ini.' : 'Storage masih kosong. Buka "Storage bot" di atas untuk membuat bot.'),
    ...(available.length ? [btn] : []),
  ]);
  btn.addEventListener('click', async () => {
    const picked = checks.filter((c) => c.input.checked).map((c) => c.b);
    if (!picked.length) return toast('Pilih minimal satu bot.', true);
    btn.disabled = true;
    let ok = 0;
    const errors: string[] = [];
    for (const b of picked) {
      try {
        await api('POST', `/api/admin/rooms/${roomId}/bots`, { libraryUid: b.uid });
        ok++;
      } catch (e) {
        errors.push(`${b.username}: ${botErrorMessage(e)}`);
      }
    }
    close();
    toast(errors.length ? `${ok} bot masuk. Gagal: ${errors.join('; ')}` : `${ok} bot masuk ke room.`, errors.length > 0);
    await refresh();
  });
}

// ------------------------------------------------------------------------------------------- bot single player

const SP_ACTIVITY: Record<string, { text: string; cls: string }> = {
  playing: { text: 'Sedang main', cls: 'on' },
  break: { text: 'Rehat sebentar', cls: 'idle' },
  resting: { text: 'Istirahat', cls: 'idle' },
  sleeping: { text: 'Tidur', cls: 'idle' },
  paused: { text: 'Dijeda', cls: 'idle' },
  error: { text: 'Error', cls: 'warn' },
  multiplayer: { text: 'Main multiplayer', cls: 'idle' },
};

function spStatus(b: AdminSpBot, now: number): { text: string; cls: string } {
  if (b.status === 'deleting') return { text: 'Sedang dihapus', cls: 'warn' };
  if (b.status === 'paused') return SP_ACTIVITY.paused!;
  // Laporan lebih tua dari 15 menit = runner berhenti / belum menjalankan bot ini.
  if (!b.report || !b.reportAt || now - b.reportAt > 15 * 60_000) return { text: 'Menunggu runner', cls: 'idle' };
  return SP_ACTIVITY[b.report.activity] ?? { text: b.report.activity, cls: 'idle' };
}

function spRunnerLine(runner: AdminSpRunner, now: number): HTMLElement {
  if (!runner.lastSeenAt) return h('p', { class: 'danger-note' }, 'Runner di VPS belum pernah terhubung. Bot tercatat di sini tetapi belum bermain. Lihat docs/multiplayer/SP_BOT.md untuk memasangnya.');
  const ago = Math.round((now - runner.lastSeenAt) / 60_000);
  const stale = ago > 15;
  return h(
    'p',
    { class: stale ? 'danger-note' : 'muted small' },
    `${stale ? 'Runner tidak melapor' : 'Runner terhubung'} · laporan terakhir ${ago <= 0 ? 'baru saja' : `${ago} menit lalu`}${runner.host ? ` · ${runner.host}` : ''}${runner.version ? ` · ${runner.version}` : ''}`,
  );
}

function spSessionChips(b: AdminSpBot, now: number): HTMLElement {
  if (!b.schedule.length) return h('span', { class: 'muted' }, 'Libur hari ini');
  return h('span', { class: 'chips' }, ...b.schedule.map((x) => h('span', { class: `chip${x.start <= now && now < x.end ? ' now' : x.end <= now ? ' past' : ''}` }, `${wib(x.start)}–${wib(x.end)}`)));
}

function spItem(b: AdminSpBot, now: number, reload: () => void): HTMLElement {
  const st = spStatus(b, now);
  const rep = b.report;
  const tpl = b.persona.template ? (SP_BOT_TEMPLATE_BY_ID.get(b.persona.template)?.name ?? b.persona.template) : 'Persona kustom';
  return h(
    'li',
    { class: 'item' },
    h('div', { class: 'item-head' }, h('span', { class: `status ${st.cls}` }, st.text), h('strong', { class: 'item-name' }, b.username), h('span', { class: 'muted' }, tpl)),
    facts([
      ['Hari permainan', rep ? String(rep.day) : '–'],
      ['Uang', rep ? rp(rep.money) : '–'],
      ['Rekor pendapatan sehari', rep ? rp(rep.bestDayRevenue) : '–'],
      ['Dimainkan hari ini', rep ? `${rep.daysToday} / ${b.persona.maxDaysPerRealDay} hari` : `0 / ${b.persona.maxDaysPerRealDay} hari`],
      ['Sesi hari ini (WIB)', spSessionChips(b, now)],
    ]),
    rep?.error ? h('p', { class: 'danger-note' }, `Error terakhir: ${rep.error}`) : null,
    b.status === 'deleting'
      ? h('p', { class: 'muted small' }, 'Runner akan menghapus akun leaderboard & save bot ini pada putaran berikutnya.')
      : h(
          'div',
          { class: 'item-actions' },
          h('button', { class: 'btn btn-sm', onclick: () => void spPause(b, reload) }, b.status === 'paused' ? 'Lanjutkan' : 'Jeda'),
          h('button', { class: 'btn btn-sm', onclick: () => openSpPersona(b, reload) }, 'Persona…'),
          h('button', { class: 'btn btn-sm btn-danger', onclick: () => void spDelete(b, reload) }, 'Hapus…'),
        ),
  );
}

/** Daftar & kontrol bot single player. */
async function openSpBots(): Promise<void> {
  const body = h('div', { class: 'tab-body' }, h('p', { class: 'muted' }, 'Memuat…'));
  const close = sheet('Bot single player', [body], undefined, 'wide');
  const load = async () => {
    let data: { bots: AdminSpBot[]; runner: AdminSpRunner; serverNow: number };
    try {
      data = await api('GET', '/api/admin/sp-bots');
    } catch (e) {
      body.replaceChildren(h('p', { class: 'danger-note' }, botErrorMessage(e)), h('button', { class: 'btn btn-sm', onclick: () => void load() }, 'Coba lagi'));
      return;
    }
    const now = data.serverNow;
    const count = (pred: (b: AdminSpBot) => boolean) => data.bots.filter(pred).length;
    const playing = count((b) => spStatus(b, now).text === 'Sedang main');
    // Form tambah
    const qty = h('input', { type: 'number', min: '1', max: '50', value: '1', 'aria-label': 'Jumlah bot' }) as HTMLInputElement;
    const tpl = h('select', { 'aria-label': 'Template persona' }, ...SP_BOT_TEMPLATES.map((t) => h('option', { value: t.id }, t.name))) as HTMLSelectElement;
    const desc = h('p', { class: 'muted small' }, SP_BOT_TEMPLATES[0]!.description);
    tpl.addEventListener('change', () => (desc.textContent = SP_BOT_TEMPLATE_BY_ID.get(tpl.value)?.description ?? ''));
    const name = h('input', { maxlength: '16', placeholder: 'Kosongkan untuk otomatis', autocomplete: 'off', 'aria-label': 'Username (hanya untuk 1 bot)' }) as HTMLInputElement;
    const addBtn = h('button', { class: 'btn btn-primary' }, 'Tambah bot');
    addBtn.addEventListener('click', async () => {
      addBtn.disabled = true;
      try {
        const n = Number(qty.value);
        const r = await api<{ bots: AdminSpBot[] }>('POST', '/api/admin/sp-bots', { count: n, template: tpl.value, ...(name.value.trim() ? { username: name.value.trim() } : {}) });
        toast(`${r.bots.length} bot ditambahkan: ${r.bots.map((b) => b.username).join(', ')}.`);
        await load();
      } catch (e) {
        toast(botErrorMessage(e), true);
        addBtn.disabled = false;
      }
    });
    body.replaceChildren(
      spRunnerLine(data.runner, now),
      h(
        'dl',
        { class: 'stats' },
        h('div', {}, h('dt', {}, 'Total bot'), h('dd', { class: 'num' }, String(data.bots.length))),
        h('div', {}, h('dt', {}, 'Sedang main'), h('dd', { class: 'num' }, String(playing))),
        h('div', {}, h('dt', {}, 'Dijeda'), h('dd', { class: 'num' }, String(count((b) => b.status === 'paused')))),
        h('div', {}, h('dt', {}, 'Menunggu dihapus'), h('dd', { class: 'num' }, String(count((b) => b.status === 'deleting')))),
      ),
      h(
        'fieldset',
        { class: 'group' },
        h('legend', {}, 'Tambah bot'),
        h('p', { class: 'muted small' }, 'Setiap bot mendapat username, persona, dan jadwal istirahat sendiri. Template hanya titik awal; persona tiap bot tetap berbeda.'),
        h(
          'div',
          { class: 'group-grid' },
          h('label', { class: 'field' }, h('span', {}, 'Jumlah (1–50)'), qty),
          h('label', { class: 'field' }, h('span', {}, `Template (${SP_BOT_TEMPLATES.length})`), tpl),
          h('label', { class: 'field' }, h('span', {}, 'Username (hanya untuk 1 bot)'), name),
        ),
        desc,
        addBtn,
      ),
      data.bots.length
        ? h('ul', { class: 'items' }, ...data.bots.map((b) => spItem(b, now, () => void load())))
        : h('p', { class: 'empty' }, 'Belum ada bot single player.'),
      h('button', { class: 'btn btn-sm', onclick: () => void load() }, 'Muat ulang'),
    );
  };
  void load();
  // Muat ulang otomatis tiap 30 detik selama panel terbuka (dilewati saat admin sedang mengisi form).
  const timer = setInterval(() => {
    if (!body.isConnected) return clearInterval(timer);
    const active = document.activeElement;
    const typing = active instanceof HTMLInputElement || active instanceof HTMLSelectElement;
    if (!typing && document.visibilityState === 'visible' && document.querySelectorAll('.sheet').length <= 1) void load();
  }, 30_000);
  void close;
}

// ------------------------------------------------------------------------------------------- aktivitas bot global

const MODE_TEXT: Record<string, string> = { IDLE: 'Istirahat', SINGLE_PLAYER: 'Single player', MULTIPLAYER: 'Multiplayer' };
const END_REASON: Record<string, string> = {
  planned: 'durasi rencana selesai',
  window_end: 'jam main habis',
  daily_limit: 'batas hari harian',
  switch: 'ganti mode/room',
  admin_stop: 'dihentikan admin',
  paused: 'dijeda',
  expired: 'lease habis',
  recovered: 'dipulihkan setelah crash',
  room_ended: 'sesi room berakhir',
  start_failed: 'gagal mulai',
  requested: 'diminta berhenti',
  shutdown: 'runner berhenti',
  deleting: 'bot dihapus',
  error: 'error',
};
const EVENT_TEXT: Record<string, string> = {
  BOT_DECISION: 'Keputusan',
  BOT_ACTIVITY_CLAIMED: 'Hak aktivitas diambil',
  BOT_ACTIVITY_REJECTED: 'Hak aktivitas ditolak',
  BOT_SP_STARTED: 'Mulai single player',
  BOT_MP_JOINED: 'Masuk room',
  BOT_MP_LEFT: 'Keluar room',
  BOT_MODE_SWITCH: 'Ganti mode',
  BOT_ROOM_SWITCH: 'Pindah room',
  BOT_ACTIVITY_RELEASED: 'Hak aktivitas dilepas',
  BOT_SESSION_RECOVERED: 'Sesi dipulihkan',
  BOT_SESSION_EXPIRED: 'Lease habis',
  BOT_ADMIN: 'Tindakan admin',
};

function activityStatus(b: AdminBotActivity): { text: string; cls: string } {
  if (b.paused && b.mode === 'IDLE') return { text: 'Dijeda', cls: 'idle' };
  if (b.lock === 'expired') return { text: `${MODE_TEXT[b.mode]} · lease habis`, cls: 'warn' };
  if (b.mode === 'IDLE') return { text: 'Istirahat', cls: 'idle' };
  if (b.status === 'pending') return { text: `${MODE_TEXT[b.mode]} · menunggu mulai`, cls: 'idle' };
  if (b.endRequestedAt) return { text: `${MODE_TEXT[b.mode]} · diminta berhenti`, cls: 'idle' };
  return { text: MODE_TEXT[b.mode]!, cls: 'on' };
}

function minutes(ms: number): string {
  const m = Math.max(0, Math.round(ms / 60_000));
  return m < 60 ? `${m} mnt` : `${Math.floor(m / 60)} j ${m % 60} mnt`;
}

function activityItem(b: AdminBotActivity, now: number, reload: () => void): HTMLElement {
  const st = activityStatus(b);
  const arche = BOT_LIFE_ARCHETYPE_BY_ID.get(b.life.archetype)?.name ?? b.life.archetype;
  const capable = [b.spId ? 'SP' : null, b.mpUid ? 'MP' : null].filter(Boolean).join(' + ');
  const where = b.mode === 'MULTIPLAYER' ? (b.roomName ? `${b.roomName} (${b.roomId})` : b.roomId) : b.mode === 'SINGLE_PLAYER' ? 'Single player' : '–';
  const last = b.lastMode ? `${MODE_TEXT[b.lastMode]}${b.lastRoomId ? ` · ${b.lastRoomId}` : ''}${b.lastSessionEnd ? ` · selesai ${when(b.lastSessionEnd)}` : ''}${b.lastEndReason ? ` (${END_REASON[b.lastEndReason] ?? b.lastEndReason})` : ''}` : '–';
  const plan = b.nextPlan?.mode ? ` → ${MODE_TEXT[b.nextPlan.mode]}${b.nextPlan.roomId ? ` ${b.nextPlan.roomId}` : ''}` : '';
  return h(
    'li',
    { class: 'item' },
    h('div', { class: 'item-head' }, h('span', { class: `status ${st.cls}` }, st.text), h('strong', { class: 'item-name' }, b.username), h('span', { class: 'muted' }, `${arche} · ${capable || 'tanpa mode'}`)),
    facts([
      ['Sekarang', where ?? '–'],
      ['Mulai', b.sessionStartedAt ? `${when(b.sessionStartedAt)} (${minutes(now - b.sessionStartedAt)})` : '–'],
      ['Rencana selesai', b.plannedEnd ? `${wib(b.plannedEnd)} WIB` : '–'],
      ['Lock', b.lock === 'none' ? 'tidak ada' : `${b.lock === 'held' ? 'dipegang' : 'kedaluwarsa'}${b.owner ? ` oleh ${b.owner}` : ''}${b.leaseExpiresAt ? ` · lease s/d ${wib(b.leaseExpiresAt)}` : ''}`],
      ['Aktivitas sebelumnya', last],
      ['Keputusan berikutnya', b.mode === 'IDLE' || b.nextDecisionAt ? `${b.nextDecisionAt <= now ? 'segera' : `${wib(b.nextDecisionAt)} WIB`}${plan}` : '–'],
      ['Alasan terakhir', b.lastReason ?? '–'],
      ['Suka SP / MP', `${Math.round(b.life.singlePlayerPreference * 100)}% / ${Math.round(b.life.multiplayerPreference * 100)}%`],
    ]),
    h(
      'div',
      { class: 'item-actions' },
      b.mode !== 'IDLE' ? h('button', { class: 'btn btn-sm', onclick: () => void activityStop(b, reload) }, 'Hentikan') : null,
      h('button', { class: 'btn btn-sm', onclick: () => void activityPause(b, reload) }, b.paused ? 'Lanjutkan' : 'Jeda'),
      h('button', { class: 'btn btn-sm', onclick: () => openActivityLife(b, reload) }, 'Preferensi…'),
      h('button', { class: 'btn btn-sm', onclick: () => void openActivityHistory(b) }, 'Riwayat'),
      !b.mpUid ? h('button', { class: 'btn btn-sm', onclick: () => void activityProvision(b, 'mp', reload) }, 'Izinkan multiplayer') : null,
      !b.spId ? h('button', { class: 'btn btn-sm', onclick: () => void activityProvision(b, 'sp', reload) }, 'Izinkan single player') : null,
    ),
  );
}

/** Pusat aktivitas bot: satu sumber kebenaran untuk SP & MP (Global Bot Activity Manager di VPS). */
async function openBotActivity(): Promise<void> {
  const body = h('div', { class: 'tab-body' }, h('p', { class: 'muted' }, 'Memuat…'));
  const close = sheet('Aktivitas bot', [body], undefined, 'wide');
  let filter = 'all';
  const load = async () => {
    let data: AdminBotActivityOverview;
    try {
      data = await api('GET', '/api/admin/bot-activity');
    } catch (e) {
      body.replaceChildren(h('p', { class: 'danger-note' }, botErrorMessage(e)), h('button', { class: 'btn btn-sm', onclick: () => void load() }, 'Coba lagi'));
      return;
    }
    if (!data.enabled) {
      body.replaceChildren(h('p', { class: 'muted' }, 'Global Bot Activity Manager tidak aktif di server ini (hanya tersedia di server VPS dengan BOT_ACTIVITY_MANAGER tidak di-set "off"). Bot memakai jadwal lama.'));
      return;
    }
    const now = data.serverNow;
    const st = data.stats;
    const c = st.counters;
    const sched = data.scheduler;
    const shown = data.bots.filter((b) => filter === 'all' || (filter === 'paused' ? b.paused : b.mode === filter));
    const sel = h(
      'select',
      { 'aria-label': 'Saring bot' },
      ...[
        ['all', 'Semua bot'],
        ['SINGLE_PLAYER', 'Single player'],
        ['MULTIPLAYER', 'Multiplayer'],
        ['IDLE', 'Istirahat'],
        ['paused', 'Dijeda'],
      ].map(([v, t]) => h('option', { value: v, ...(v === filter ? { selected: true } : {}) }, t!)),
    ) as HTMLSelectElement;
    sel.addEventListener('change', () => ((filter = sel.value), void load()));
    body.replaceChildren(
      h('p', { class: 'muted small' }, sched?.lastTickAt ? `Scheduler pusat: putaran terakhir ${wib(sched.lastTickAt)} WIB (${sched.lastTickMs ?? 0} ms), tiap ${Math.round(sched.intervalMs / 1000)} detik.` : 'Scheduler pusat belum berputar.'),
      h(
        'dl',
        { class: 'stats' },
        h('div', {}, h('dt', {}, 'Total bot'), h('dd', { class: 'num' }, String(st.total))),
        h('div', {}, h('dt', {}, 'Istirahat'), h('dd', { class: 'num' }, String(st.idle))),
        h('div', {}, h('dt', {}, 'Single player'), h('dd', { class: 'num' }, String(st.singlePlayer))),
        h('div', {}, h('dt', {}, 'Multiplayer'), h('dd', { class: 'num' }, String(st.multiplayer))),
        h('div', {}, h('dt', {}, 'Dijeda'), h('dd', { class: 'num' }, String(st.paused))),
      ),
      facts([
        ['Bot per room', st.perRoom.length ? h('span', { class: 'chips' }, ...st.perRoom.map((r) => h('span', { class: 'chip' }, `${r.roomName ?? r.roomId}: ${r.bots}`))) : 'Tidak ada bot di room'],
        ['Sesi SP / MP', `${c.sp_sessions ?? 0} / ${c.mp_sessions ?? 0}`],
        ['Pindah room / ganti mode', `${c.room_switches ?? 0} / ${c.mode_switches ?? 0}`],
        ['Klaim ditolak', String(c.rejected ?? 0)],
        ['Lease habis / dipulihkan', `${c.expired ?? 0} / ${c.recovered ?? 0}`],
      ]),
      h('label', { class: 'field' }, h('span', {}, `Tampilkan (${shown.length})`), sel),
      shown.length ? h('ul', { class: 'items' }, ...shown.map((b) => activityItem(b, now, () => void load()))) : h('p', { class: 'empty' }, 'Tidak ada bot.'),
      h('button', { class: 'btn btn-sm', onclick: () => void load() }, 'Muat ulang'),
    );
  };
  void load();
  const timer = setInterval(() => {
    if (!body.isConnected) return clearInterval(timer);
    const active = document.activeElement;
    const typing = active instanceof HTMLInputElement || active instanceof HTMLSelectElement;
    if (!typing && document.visibilityState === 'visible' && document.querySelectorAll('.sheet').length <= 1) void load();
  }, 30_000);
  void close;
}

async function activityStop(b: AdminBotActivity, reload: () => void): Promise<void> {
  if (!(await confirmDanger('Hentikan aktivitas bot?', `${b.username} berhenti ${b.mode === 'MULTIPLAYER' ? `dan keluar dari room ${b.roomName ?? b.roomId}` : 'bermain single player (runner berhenti setelah hari yang sedang dimainkan)'}, lalu istirahat sebelum memutuskan lagi.`, 'Hentikan'))) return;
  try {
    const r = await api<{ pending: boolean }>('POST', `/api/admin/bot-activity/${b.botId}/stop`);
    toast(r.pending ? `${b.username} diminta berhenti; runner melepasnya di putaran berikutnya.` : `${b.username} dihentikan.`);
    reload();
  } catch (e) {
    toast(botErrorMessage(e), true);
  }
}

async function activityPause(b: AdminBotActivity, reload: () => void): Promise<void> {
  try {
    await api('POST', `/api/admin/bot-activity/${b.botId}/pause`, { paused: !b.paused });
    toast(b.paused ? `${b.username} dilanjutkan.` : `${b.username} dijeda (aktivitas yang berjalan dihentikan).`);
    reload();
  } catch (e) {
    toast(botErrorMessage(e), true);
  }
}

async function activityProvision(b: AdminBotActivity, mode: 'mp' | 'sp', reload: () => void): Promise<void> {
  const text = mode === 'mp' ? `${b.username} mendapat profil multiplayer & masuk storage bot, sehingga scheduler bisa memasukkannya ke room.` : `${b.username} mendapat akun single player (runner memasang username leaderboard).`;
  if (!(await confirmDanger(mode === 'mp' ? 'Izinkan multiplayer?' : 'Izinkan single player?', text, 'Izinkan'))) return;
  try {
    await api('POST', `/api/admin/bot-activity/${b.botId}/provision`, { mode });
    toast('Bot diperbarui.');
    reload();
  } catch (e) {
    toast(botErrorMessage(e), true);
  }
}

function openActivityLife(b: AdminBotActivity, reload: () => void): void {
  const arche = h('select', { 'aria-label': 'Ganti tipe' }, h('option', { value: '' }, 'Tidak diganti'), ...BOT_LIFE_ARCHETYPES.map((a) => h('option', { value: a.id }, a.name))) as HTMLSelectElement;
  const desc = h('p', { class: 'muted small' }, BOT_LIFE_ARCHETYPE_BY_ID.get(b.life.archetype)?.description ?? '');
  arche.addEventListener('change', () => (desc.textContent = BOT_LIFE_ARCHETYPE_BY_ID.get(arche.value || b.life.archetype)?.description ?? ''));
  const inputs = new Map<BotLifeKey, HTMLInputElement>();
  const fields = BOT_LIFE_KEYS.map((k) => {
    const input = h('input', { type: 'number', min: '0', max: '1', step: '0.05', value: String(b.life[k]), 'aria-label': BOT_LIFE_LABELS[k].label }) as HTMLInputElement;
    inputs.set(k, input);
    return h('label', { class: 'field' }, h('span', {}, `${BOT_LIFE_LABELS[k].label} (0–1)`), input, h('small', { class: 'muted' }, BOT_LIFE_LABELS[k].hint));
  });
  const btn = h('button', { class: 'btn btn-primary' }, 'Simpan preferensi');
  const close = sheet(
    `Preferensi ${b.username}`,
    [
      h('p', { class: 'muted small' }, `Tipe sekarang: ${BOT_LIFE_ARCHETYPE_BY_ID.get(b.life.archetype)?.name ?? b.life.archetype}. Seed ${b.life.seed}. Dipakai pada keputusan berikutnya; aktivitas yang sedang berjalan tidak diputus.`),
      h('label', { class: 'field' }, h('span', {}, 'Ganti tipe (menimpa nilai di bawah)'), arche),
      desc,
      h('fieldset', { class: 'group' }, h('legend', {}, 'Preferensi aktivitas'), h('div', { class: 'group-grid' }, ...fields)),
      btn,
    ],
    undefined,
    'wide',
  );
  btn.addEventListener('click', async () => {
    const patch: Record<string, unknown> = {};
    if (arche.value) patch.archetype = arche.value;
    else for (const [k, input] of inputs) if (Number(input.value) !== b.life[k]) patch[k] = Number(input.value);
    if (!Object.keys(patch).length) return close();
    btn.disabled = true;
    try {
      await api('POST', `/api/admin/bot-activity/${b.botId}/life`, { patch });
      toast(`Preferensi ${b.username} disimpan.`);
      close();
      reload();
    } catch (e) {
      toast(botErrorMessage(e), true);
      btn.disabled = false;
    }
  });
}

async function openActivityHistory(b: AdminBotActivity): Promise<void> {
  const body = h('div', { class: 'tab-body' }, h('p', { class: 'muted' }, 'Memuat…'));
  sheet(`Riwayat ${b.username}`, [body], undefined, 'wide');
  try {
    const { entries } = await api<{ entries: AdminBotActivityLogEntry[] }>('GET', `/api/admin/bot-activity/${b.botId}/history?limit=100`);
    const detail = (d: string | null) => {
      if (!d) return '';
      try {
        const o = JSON.parse(d) as Record<string, unknown>;
        return Object.entries(o)
          .map(([k, v]) => (k === 'reason' && typeof v === 'string' ? (END_REASON[v] ?? v) : `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`))
          .join(' · ');
      } catch {
        return d;
      }
    };
    body.replaceChildren(
      entries.length
        ? h(
            'ul',
            { class: 'log' },
            ...entries.map((e) =>
              h(
                'li',
                {},
                h('time', {}, when(e.at)),
                h('span', {}, h('strong', {}, EVENT_TEXT[e.event] ?? e.event), e.mode ? ` · ${MODE_TEXT[e.mode] ?? e.mode}` : '', e.roomId ? ` · ${e.roomId}` : '', e.detail ? h('div', { class: 'muted small' }, detail(e.detail)) : null),
              ),
            ),
          )
        : h('p', { class: 'empty' }, 'Belum ada riwayat.'),
    );
  } catch (e) {
    body.replaceChildren(h('p', { class: 'danger-note' }, botErrorMessage(e)));
  }
}

async function spPause(b: AdminSpBot, reload: () => void): Promise<void> {
  try {
    await api('POST', `/api/admin/sp-bots/${b.id}/pause`, { paused: b.status !== 'paused' });
    toast(b.status === 'paused' ? `${b.username} dilanjutkan.` : `${b.username} dijeda.`);
    reload();
  } catch (e) {
    toast(botErrorMessage(e), true);
  }
}

async function spDelete(b: AdminSpBot, reload: () => void): Promise<void> {
  if (!(await confirmDanger('Hapus bot single player?', `${b.username} dihapus penuh: nama & rekornya hilang dari leaderboard, save-nya di VPS dihapus, dan username bisa dipakai lagi. Tidak bisa dibatalkan.`, 'Hapus', b.username))) return;
  try {
    await api('POST', `/api/admin/sp-bots/${b.id}/delete`);
    toast(`${b.username} akan dihapus runner pada putaran berikutnya.`);
    reload();
  } catch (e) {
    toast(botErrorMessage(e), true);
  }
}

const SP_GROUPS: { title: string; hint: string; keys: SpPersonaKey[] }[] = [
  { title: 'Cara bermain', hint: 'Menentukan seberapa jago & gaya dagangnya.', keys: ['skill', 'priceFactor', 'stockBias', 'upgradeAppetite', 'cashReserve'] },
  { title: 'Jadwal & istirahat', hint: 'Bot hanya bermain di dalam sesi; di luar itu tidur atau istirahat.', keys: ['wakeHour', 'sleepHour', 'sessionsPerDay', 'sessionMinutes', 'restDaysPerWeek'] },
  { title: 'Tempo', hint: 'Seberapa cepat bot memainkan hari permainan.', keys: ['dayPaceMinutes', 'breakChance', 'maxDaysPerRealDay'] },
];

function openSpPersona(b: AdminSpBot, reload: () => void): void {
  const p = b.persona;
  const tpl = h('select', { 'aria-label': 'Ganti template' }, h('option', { value: '' }, 'Tidak diganti'), ...SP_BOT_TEMPLATES.map((t) => h('option', { value: t.id }, t.name))) as HTMLSelectElement;
  const inputs = new Map<SpPersonaKey, HTMLInputElement>();
  const groups = SP_GROUPS.map((g) =>
    h(
      'fieldset',
      { class: 'group' },
      h('legend', {}, g.title),
      h('p', { class: 'muted small' }, g.hint),
      h(
        'div',
        { class: 'group-grid' },
        ...g.keys.map((k) => {
          const lim = SP_PERSONA_LIMITS[k];
          const input = h('input', { type: 'number', min: String(lim.min), max: String(lim.max), step: lim.int ? (k === 'cashReserve' ? '10000' : '1') : '0.05', value: String(p[k]), 'aria-label': lim.label }) as HTMLInputElement;
          inputs.set(k, input);
          return h('label', { class: 'field' }, h('span', {}, `${lim.label} (${lim.min}–${lim.max})`), input, lim.hint ? h('small', { class: 'muted' }, lim.hint) : null);
        }),
      ),
    ),
  );
  const btn = h('button', { class: 'btn btn-primary' }, 'Simpan persona');
  const close = sheet(
    `Persona ${b.username}`,
    [
      h('p', { class: 'muted small' }, `Seed ${p.seed}. Perubahan dipakai runner paling lambat satu menit lagi; jadwal hari ini dihitung ulang.`),
      h('label', { class: 'field' }, h('span', {}, 'Ganti template (menimpa nilai di bawah)'), tpl),
      ...groups,
      btn,
    ],
    undefined,
    'wide',
  );
  btn.addEventListener('click', async () => {
    const patch: Record<string, number> = {};
    for (const [k, input] of inputs) if (Number(input.value) !== (p as SpBotPersona)[k]) patch[k] = Number(input.value);
    const body: Record<string, unknown> = {};
    if (tpl.value) body.template = tpl.value;
    else if (Object.keys(patch).length) body.patch = patch;
    else return close();
    btn.disabled = true;
    try {
      await api('POST', `/api/admin/sp-bots/${b.id}/persona`, body);
      toast(`Persona ${b.username} disimpan.`);
      close();
      reload();
    } catch (e) {
      toast(botErrorMessage(e), true);
      btn.disabled = false;
    }
  });
}

async function removeBot(b: AdminBotSummary): Promise<void> {
  if (!(await confirmDanger('Keluarkan bot?', `${b.username} akan keluar dari room dan slotnya kosong.`, 'Keluarkan'))) return;
  try {
    await api('POST', `/api/admin/rooms/${state.roomId}/bots/${encodeURIComponent(b.uid)}/remove`);
    toast(`${b.username} dikeluarkan.`);
    await refresh();
  } catch (e) {
    toast(botErrorMessage(e), true);
  }
}

function roomPane(): HTMLElement {
  const r = state.room;
  if (!state.roomId || !r) return h('section', { class: 'pane' }, h('p', { class: 'empty' }, state.roomId ? 'Memuat room…' : 'Pilih room di kiri untuk melihat pemain.'));
  const meta = state.rooms.find((x) => x.id === r.room.id);
  const online = r.players.filter((p) => p.online).length;
  const info = h(
    'div',
    { class: 'card' },
    h('div', { class: 'room-title' }, h('h2', {}, r.room.name), h('span', { class: 'muted small num' }, r.room.id), r.room.archived ? h('span', { class: 'status warn' }, 'Diarsipkan') : null),
    h(
      'dl',
      { class: 'stats' },
      h('div', {}, h('dt', {}, 'Anggota'), h('dd', { class: 'num' }, `${r.players.length} / ${r.room.capacity}`)),
      h('div', {}, h('dt', {}, 'Online'), h('dd', { class: 'num' }, String(online))),
      h('div', {}, h('dt', {}, 'Modal awal'), h('dd', { class: 'num' }, rp(r.room.startingCapital))),
      ...(meta ? [h('div', {}, h('dt', {}, 'Terakhir aktif'), h('dd', {}, when(meta.lastActiveAt))), h('div', {}, h('dt', {}, 'Dibuat'), h('dd', {}, when(meta.createdAt)))] : []),
    ),
    h(
      'div',
      { class: 'actions' },
      h('button', { class: 'btn btn-sm', onclick: () => void refresh() }, 'Muat ulang'),
      r.room.archived ? null : h('button', { class: 'btn btn-sm', onclick: () => void openEvents() }, 'Event dunia…'),
      r.room.archived || state.server?.rewind === false ? null : h('button', { class: 'btn btn-sm', onclick: () => openRewind() }, 'Pulihkan ke waktu…'),
      r.room.archived
        ? h('button', { class: 'btn btn-primary btn-sm', onclick: () => void restoreRoom() }, 'Pulihkan room')
        : h('button', { class: 'btn btn-danger btn-sm', onclick: () => void archiveRoom() }, 'Hapus room…'),
    ),
  );
  const players = r.players.length
    ? h('ul', { class: 'list' }, ...r.players.map((p) => h('li', {}, playerRow(p))))
    : h('p', { class: 'empty' }, 'Belum ada pemain di room ini.');
  const log = state.log.length
    ? h(
        'ul',
        { class: 'log' },
        ...state.log.map((e) =>
          h(
            'li',
            {},
            h('time', {}, when(e.at)),
            h(
              'span',
              {},
              h('strong', {}, ACTION_LABELS[e.action] ?? e.action),
              e.targetUid ? ` · ${r.players.find((p) => p.uid === e.targetUid)?.username ?? e.targetUid}` : '',
              e.detail && summarizeDetail(e.detail) ? h('span', { class: 'muted' }, ` · ${summarizeDetail(e.detail)}`) : null,
            ),
          ),
        ),
      )
    : h('p', { class: 'empty' }, 'Belum ada aksi admin di room ini.');
  const humans = r.players.filter((p) => !p.bot).length;
  const tabs: [typeof state.roomTab, string][] = [
    ['players', `Pemain (${r.players.length})`],
    ['bots', `Bot (${state.bots.length})`],
    ['log', 'Log admin'],
  ];
  const body: Node[] =
    state.roomTab === 'bots'
      ? botsTab(r)
      : state.roomTab === 'log'
        ? [h('div', { class: 'card' }, log)]
        : [h('p', { class: 'muted small' }, `${humans} pemain asli, ${r.players.length - humans} bot. Pilih nama untuk mengelola saldo, plot, larangan, atau reset.`), players];
  return h(
    'section',
    { class: 'pane room-pane', 'aria-label': 'Detail room' },
    info,
    h(
      'div',
      { class: 'seg', role: 'tablist', 'aria-label': 'Bagian room' },
      ...tabs.map(([id, label]) => h('button', { role: 'tab', 'aria-selected': String(state.roomTab === id), onclick: () => ((state.roomTab = id), render()) }, label)),
    ),
    h('div', { class: 'tab-body', role: 'tabpanel' }, ...body),
  );
}

const ACTION_LABELS: Record<string, string> = {
  room_create: 'Room dibuat',
  room_archive: 'Room diarsipkan',
  room_restore: 'Room dipulihkan',
  room_purge: 'Room dihapus permanen',
  reset: 'Reset progres',
  money: 'Ubah saldo',
  plot: 'Plot',
  building: 'Bangunan',
  kick_disconnect: 'Diputus',
  kick_ban24h: 'Dilarang 24 jam',
  kick_ban: 'Dilarang permanen',
  unban: 'Larangan dicabut',
  event_start: 'Event dimulai',
  event_stop: 'Event dihentikan',
  event_auto: 'Jadwal event otomatis',
  room_rewind: 'Room dipulihkan ke waktu lampau',
  bot_add: 'Bot ditambahkan',
  bot_remove: 'Bot dikeluarkan',
  bot_delete: 'Bot dihapus',
  bot_pause: 'Bot dijeda/dilanjutkan',
  bot_persona: 'Persona bot diubah',
  bot_library_add: 'Bot dibuat di storage',
  bot_library_import: 'Bot disimpan ke storage',
  bot_library_update: 'Bot storage diubah',
  bot_library_delete: 'Bot dihapus dari storage',
  sp_bot_add: 'Bot single player ditambahkan',
  sp_bot_pause: 'Bot single player dijeda',
  sp_bot_resume: 'Bot single player dilanjutkan',
  sp_bot_persona: 'Persona bot single player diubah',
  sp_bot_delete: 'Bot single player dihapus',
  bot_activity_stop: 'Aktivitas bot dihentikan',
  bot_activity_pause: 'Aktivitas bot dijeda',
  bot_activity_resume: 'Aktivitas bot dilanjutkan',
  bot_activity_life: 'Preferensi aktivitas bot diubah',
  bot_activity_link: 'Bot SP & MP digabung',
  bot_activity_provision: 'Mode bot ditambahkan',
  bot_autojoin: 'Bot masuk room (otomatis)',
};
const DETAIL_LABELS: Record<string, string> = { count: 'jumlah bot', username: 'nama', library: 'dari storage', template: 'template', seed: 'seed', startingCapital: 'modal', delta: 'jumlah', note: 'catatan', reason: 'alasan' };

function summarizeDetail(json: string): string {
  try {
    const d = JSON.parse(json) as Record<string, unknown> | null;
    if (!d || typeof d !== 'object') return '';
    return Object.entries(d)
      .filter(([k, v]) => v !== null && v !== undefined && v !== '' && k !== 'seed')
      .map(([k, v]) => (v === true ? (DETAIL_LABELS[k] ?? k) : `${DETAIL_LABELS[k] ?? k}: ${typeof v === 'number' && /delta|capital/i.test(k) ? rp(v) : String(v)}`))
      .join(', ')
      .slice(0, 120);
  } catch {
    return json.slice(0, 80);
  }
}

function playerRow(p: AdminPlayer): HTMLElement {
  return h(
    'button',
    { class: 'row', onclick: () => void openPlayer(p.uid) },
    h('span', { class: `dot${p.online ? ' on' : ''}`, 'aria-label': p.online ? 'online' : 'offline' }),
    h('span', { class: 'main' }, h('span', { class: 'title' }, p.username), h('span', { class: 'sub num' }, `${rp(p.balance)} · ${p.plots} plot · ${p.buildings} bangunan`)),
    p.bot ? h('span', { class: 'badge' }, 'bot') : null,
    p.ban ? h('span', { class: 'badge warn' }, p.ban.until ? 'Dilarang 24j' : 'Dilarang') : null,
    h('span', { class: 'chev', 'aria-hidden': 'true' }, '›'),
  );
}

// ------------------------------------------------------------------------------------------- pemain

/** Kartu khusus bot di detail pemain: keluarkan dari room (data tetap) atau hapus seluruhnya. */
function botPlayerCard(p: AdminPlayerDetail, closeSheet: () => void): HTMLElement {
  const active = state.bots.find((b) => b.uid === p.uid);
  const removeOnly = async () => {
    if (!(await confirmDanger('Keluarkan bot?', `${p.username} keluar dari room dan slotnya kosong. Progresnya tetap tersimpan di daftar pemain.`, 'Keluarkan'))) return;
    try {
      await api('POST', `/api/admin/rooms/${state.roomId}/bots/${encodeURIComponent(p.uid)}/remove`);
      toast(`${p.username} dikeluarkan.`);
      closeSheet();
      await refresh();
    } catch (e) {
      toast(botErrorMessage(e), true);
    }
  };
  const remove = async () => {
    if (!(await confirmDanger('Hapus bot?', `${p.username} dikeluarkan, seluruh progresnya di room ini (saldo, plot, bangunan, angkringan, pasar, saham) dihapus, dan username-nya bisa dipakai lagi. Tidak bisa dibatalkan.`, 'Hapus', p.username))) return;
    try {
      await api('POST', `/api/admin/rooms/${state.roomId}/bots/${encodeURIComponent(p.uid)}/delete`);
      toast(`${p.username} dihapus.`);
      closeSheet();
      await refresh();
    } catch (e) {
      toast(botErrorMessage(e), true);
    }
  };
  return h(
    'div',
    { class: 'card' },
    h('h3', {}, 'Bot'),
    h('p', { class: 'muted small' }, active ? 'Akun ini bot yang aktif di room. Pemain lain tidak melihat tanda bot.' : 'Akun ini bot yang sudah tidak aktif (slotnya sudah dilepas); datanya masih ada.'),
    h(
      'div',
      { class: 'actions' },
      active ? h('button', { class: 'btn', onclick: () => void removeOnly() }, 'Keluarkan bot') : null,
      h('button', { class: 'btn btn-danger', onclick: () => void remove() }, 'Hapus bot…'),
    ),
  );
}

async function openPlayer(uid: string): Promise<void> {
  let p: AdminPlayerDetail;
  try {
    p = await api<AdminPlayerDetail>('GET', `/api/admin/rooms/${state.roomId}/players/${encodeURIComponent(uid)}`);
  } catch (e) {
    toast((e as Error).message, true);
    return;
  }
  const body = h('div', { class: 'detail-grid', style: 'display:flex;flex-direction:column;gap:14px' });
  const close = sheet(p.username, [body]);
  const draw = (d: AdminPlayerDetail) => {
    body.replaceChildren(...playerDetail(d, (next) => (next ? draw(next) : close())));
  };
  draw(p);
}

function playerDetail(p: AdminPlayerDetail, redraw: (p: AdminPlayerDetail | null) => void): Node[] {
  const act = async (body: AdminPlayerAction, okText: string) => {
    const next = await playerAction(p.uid, body, okText);
    if (next) redraw(next);
  };
  // Uang
  const amount = h('input', { type: 'number', inputmode: 'numeric', placeholder: '±Rp, mis. 100000', 'aria-label': 'Perubahan saldo (Rp)' });
  const note = h('input', { maxlength: '120', placeholder: 'Catatan (opsional)', 'aria-label': 'Catatan perubahan saldo' });
  // Plot bebas untuk diberikan
  const free = PLOTS.filter((x) => !p.plotList.some((o) => o.id === x.id));
  const plotSel = h('select', { 'aria-label': 'Plot yang diberikan' }, ...free.map((x) => h('option', { value: x.id }, `${x.id} · ${x.zone} · ${x.size}`)));
  const reason = h('input', { maxlength: '120', placeholder: 'Alasan (opsional, terlihat pemain)', 'aria-label': 'Alasan kick' });
  const kick = async (mode: KickMode) => {
    const label = mode === 'disconnect' ? 'putus koneksi' : mode === 'ban24h' ? 'dilarang 24 jam' : 'dilarang permanen';
    if (mode !== 'disconnect' && !(await confirmDanger('Larang pemain', `${p.username} akan ${label} dari room ini.`, 'Larang'))) return;
    await act({ action: 'kick', mode, reason: reason.value || undefined }, `${p.username} ${label}.`);
  };

  return [
    h(
      'div',
      { class: 'card' },
      h(
        'dl',
        { class: 'kv' },
        h('dt', {}, 'Status'),
        h('dd', {}, p.online ? 'Online' : `Terakhir ${when(p.lastSeenAt)}`),
        h('dt', {}, 'Saldo'),
        h('dd', {}, rp(p.balance)),
        h('dt', {}, 'Gudang'),
        h('dd', {}, `${p.inventory} barang`),
        h('dt', {}, 'Angkringan'),
        h('dd', {}, p.stall ? `${p.stall.locationId} · pop. ${p.stall.popularity} · stok ${p.stall.stock}` : '–'),
        h('dt', {}, 'Bergabung'),
        h('dd', {}, when(p.joinedAt)),
        h('dt', {}, 'UID'),
        h('dd', { class: 'small' }, p.uid),
      ),
      p.ban ? h('p', { class: 'danger-note' }, `Dilarang ${p.ban.until ? `sampai ${when(p.ban.until)}` : 'permanen'}${p.ban.reason ? ` · ${p.ban.reason}` : ''}`) : null,
    ),
    h(
      'div',
      { class: 'card' },
      h('h3', {}, 'Uang'),
      h('div', { class: 'row-2' }, amount, note),
      h(
        'button',
        {
          class: 'btn btn-primary',
          onclick: () => {
            const delta = Math.trunc(Number(amount.value));
            if (!delta) return toast('Isi jumlah, mis. 100000 atau -50000.', true);
            void act({ action: 'money', delta, note: note.value || undefined }, `Saldo ${delta > 0 ? '+' : ''}${rp(delta)}.`);
          },
        },
        'Terapkan',
      ),
    ),
    h(
      'div',
      { class: 'card' },
      h('h3', {}, `Plot & bangunan (${p.plotList.length})`),
      p.plotList.length
        ? h(
            'ul',
            { class: 'list' },
            ...p.plotList.map((pl) => {
              const b = pl.building;
              const lv = b
                ? h(
                    'select',
                    { class: 'btn-sm', style: 'width:auto;min-height:36px', 'aria-label': `Level ${pl.id}` },
                    ...Array.from({ length: PRODUCTION_CONFIG.maxLevel }, (_, i) => h('option', { value: String(i + 1), selected: b.level === i + 1 ? 'selected' : undefined }, `Lv ${i + 1}`)),
                  )
                : null;
              lv?.addEventListener('change', () => void act({ action: 'building', op: 'level', buildingId: b!.id, level: Number(lv.value) }, `Level ${pl.id} → ${lv.value}.`));
              return h(
                'li',
                { class: 'row', style: 'cursor:default;flex-wrap:wrap' },
                h('span', { class: 'main' }, h('span', { class: 'title' }, `${pl.id} · ${b ? (BUILDING_BY_ID.get(b.type)?.name ?? b.type) : 'kosong'}`), h('span', { class: 'sub' }, `${pl.zone} · ${pl.size}`)),
                lv,
                b
                  ? h(
                      'button',
                      {
                        class: 'btn btn-sm btn-danger',
                        onclick: async () => (await confirmDanger('Hapus bangunan', `Bangunan di ${pl.id} dihapus tanpa ganti rugi.`, 'Hapus')) && act({ action: 'building', op: 'remove', buildingId: b.id }, 'Bangunan dihapus.'),
                      },
                      'Hapus',
                    )
                  : null,
                h(
                  'button',
                  {
                    class: 'btn btn-sm btn-danger',
                    onclick: async () => (await confirmDanger('Lepas plot', `Plot ${pl.id} kembali kosong${b ? ' (bangunannya ikut hilang)' : ''}, tanpa ganti rugi.`, 'Lepas')) && act({ action: 'plot', op: 'release', plotId: pl.id }, `Plot ${pl.id} dilepas.`),
                  },
                  'Lepas',
                ),
              );
            }),
          )
        : h('p', { class: 'muted small' }, 'Belum punya plot.'),
      free.length ? h('div', { class: 'row-2' }, plotSel, h('button', { class: 'btn', onclick: () => void act({ action: 'plot', op: 'grant', plotId: plotSel.value }, `Plot ${plotSel.value} diberikan.`) }, 'Beri plot gratis')) : null,
    ),
    h(
      'div',
      { class: 'card' },
      h('h3', {}, 'Keluarkan'),
      reason,
      h(
        'div',
        { class: 'actions' },
        h('button', { class: 'btn', onclick: () => void kick('disconnect') }, 'Putus saja'),
        h('button', { class: 'btn btn-danger', onclick: () => void kick('ban24h') }, 'Larang 24 jam'),
        h('button', { class: 'btn btn-danger', onclick: () => void kick('ban') }, 'Larang permanen'),
      ),
      p.ban ? h('button', { class: 'btn', onclick: () => void act({ action: 'unban' }, 'Larangan dicabut.') }, 'Cabut larangan') : null,
    ),
    ...(p.bot ? [botPlayerCard(p, () => redraw(null))] : []),
    h(
      'div',
      { class: 'card' },
      h('h3', {}, 'Reset progres'),
      h('p', { class: 'muted small' }, `Saldo kembali ke modal awal room, plot/bangunan/gudang/etalase/angkringan dikosongkan, kontrak dibatalkan (escrow pemain lain dikembalikan).`),
      h('button', { class: 'btn btn-danger', onclick: async () => (await confirmDanger('Reset progres', `Semua progres ${p.username} di room ini dihapus. Tidak bisa dibatalkan.`, 'Reset', p.username)) && act({ action: 'reset' }, 'Progres direset.') }, 'Reset progres…'),
    ),
    h(
      'div',
      { class: 'card' },
      h('h3', {}, 'Riwayat saldo'),
      p.ledger.length
        ? h('ul', { class: 'log' }, ...p.ledger.map((l) => h('li', {}, h('time', {}, when(l.at)), h('span', { class: 'num' }, `${l.delta > 0 ? '+' : ''}${rp(l.delta)} · ${l.reason}${l.ref ? ` · ${l.ref}` : ''} → ${rp(l.balanceAfter)}`))))
        : h('p', { class: 'muted small' }, 'Belum ada transaksi.'),
    ),
  ];
}

// ------------------------------------------------------------------------------------------- room

async function openRoom(id: string): Promise<void> {
  state.roomId = id;
  state.room = null;
  render();
  try {
    await loadRoom(id);
  } catch (e) {
    toast((e as Error).message, true);
  }
  render();
}

function openCreateRoom(): void {
  const name = h('input', { maxlength: String(MP_CONFIG.room.nameMax), placeholder: 'Nama room', autocomplete: 'off', 'aria-label': 'Nama room' });
  const cap = h('input', { type: 'number', min: String(MP_CONFIG.room.minCapacity), max: String(MP_CONFIG.room.maxCapacity), value: '10', 'aria-label': 'Maks. pemain' });
  const capital = h('input', { type: 'number', min: '0', value: String(WORLD_CONFIG.startingCapital), 'aria-label': 'Modal awal (Rp)' });
  const pass = h('input', { type: 'password', autocomplete: 'new-password', placeholder: 'Kosongkan jika tanpa password', 'aria-label': 'Password room' });
  const btn = h('button', { class: 'btn btn-primary' }, 'Buat room');
  const close = sheet('Buat room', [
    h('label', { class: 'field' }, h('span', {}, 'Nama room'), name),
    h('div', { class: 'row-2' }, h('label', { class: 'field' }, h('span', {}, `Maks. pemain (≤ ${MP_CONFIG.room.maxCapacity})`), cap), h('label', { class: 'field' }, h('span', {}, 'Modal awal (Rp)'), capital)),
    h('label', { class: 'field' }, h('span', {}, 'Password (opsional)'), pass),
    btn,
  ]);
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      const r = await api<{ roomId: string }>('POST', '/api/admin/rooms', { name: name.value, capacity: Number(cap.value), startingCapital: Number(capital.value), ...(pass.value ? { password: pass.value } : {}) });
      close();
      toast('Room dibuat.');
      await refresh();
      void openRoom(r.roomId);
    } catch (e) {
      toast((e as Error).message, true);
      btn.disabled = false;
    }
  });
}

// ------------------------------------------------------------------------------------------- event dunia (M9)

const EVENT_NAMES: Record<WorldEvent['kind'], string> = {
  festival: '🎉 Festival (pelanggan satu lokasi naik)',
  hujan: '🌧 Hujan deras (pelanggan semua lokasi turun)',
  kelangkaan: '📈 Kelangkaan (harga NPC satu barang naik)',
  panen: '🌾 Pasokan melimpah (harga NPC satu barang turun)',
  pesanan: '📦 Pesanan besar (harga jual ke NPC naik)',
  listrik: '⚡ Tarif listrik naik (biaya produksi naik)',
};
const gameWhen = (ms: number): string => {
  const day = Math.floor(ms / MS_PER_GAME_DAY) + 1;
  const min = Math.floor((ms % MS_PER_GAME_DAY) / 60_000);
  return `Hari ${day} · ${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
};
const eventLabel = (e: WorldEvent): string =>
  `${EVENT_NAMES[e.kind].split(' (')[0]}${e.location ? ` · ${LOCATION_BY_ID.get(e.location)?.name ?? e.location}` : ''}${e.item ? ` · ${GOOD_BY_ID.get(e.item)?.name ?? e.item}` : ''}`;

let closeEvents: () => void = () => undefined;
let eventsBusy = false;

async function openEvents(): Promise<void> {
  const id = state.roomId!;
  let close = () => {};
  const draw = async (): Promise<void> => {
    let ev: AdminRoomEvents;
    try {
      ev = await api<AdminRoomEvents>('GET', `/api/admin/rooms/${id}/events`);
    } catch (e) {
      toast((e as Error).message, true);
      return;
    }
    const send = async (body: Record<string, unknown>, ok: string) => {
      if (eventsBusy) return;
      eventsBusy = true;
      try {
        const r = await api<AdminActionResult>('POST', `/api/admin/rooms/${id}/events`, body);
        if (!r.ok) throw new Error('Perintah ditolak server (periksa isian).');
        toast(ok);
        void openEvents();
        void refresh();
      } catch (e) {
        toast((e as Error).message, true);
      } finally {
        eventsBusy = false;
      }
    };
    const row = (e: WorldEvent, soon: boolean) =>
      h(
        'li',
        {},
        h('div', { class: 'row-text' }, h('strong', {}, eventLabel(e)), h('span', { class: 'sub' }, `${e.admin ? 'Admin' : 'Otomatis'} · ${soon ? `mulai ${gameWhen(e.startMs)}` : `sampai ${gameWhen(e.endMs)}`}`)),
        e.admin ? h('button', { class: 'btn', onclick: () => void send({ op: 'stop', id: e.id }, soon ? 'Event dibatalkan.' : 'Event dihentikan.') }, soon ? 'Batalkan' : 'Hentikan') : null,
      );
    const kind = h('select', { 'aria-label': 'Jenis event' }, ...(Object.keys(EVENT_DEFS) as WorldEvent['kind'][]).map((k) => h('option', { value: k }, EVENT_NAMES[k])));
    const loc = h('select', { 'aria-label': 'Lokasi festival' }, ...FESTIVAL_LOCATIONS.map((l) => h('option', { value: l }, LOCATION_BY_ID.get(l)?.name ?? l)));
    const item = h('select', { 'aria-label': 'Barang' }, ...TRADE_GOODS.map((g) => h('option', { value: g }, GOOD_BY_ID.get(g)?.name ?? g)));
    const days = h('input', { type: 'number', min: '1', max: String(ADMIN_EVENT_LIMITS.maxDays), value: '1', 'aria-label': 'Lama (hari game)' });
    const delay = h('input', { type: 'number', min: '0', max: String(ADMIN_EVENT_LIMITS.maxDelayDays * 24), value: '0', 'aria-label': 'Mulai dalam (jam game)' });
    const locField = h('label', { class: 'field' }, h('span', {}, 'Lokasi'), loc);
    const itemField = h('label', { class: 'field' }, h('span', {}, 'Barang'), item);
    const sync = () => {
      locField.hidden = kind.value !== 'festival';
      itemField.hidden = !['kelangkaan', 'panen', 'pesanan'].includes(kind.value);
    };
    kind.addEventListener('change', sync);
    sync();
    const startBtn = h('button', { class: 'btn btn-primary' }, 'Mulai event');
    startBtn.addEventListener('click', () => {
      const k = kind.value;
      void send(
        { op: 'start', kind: k, days: Number(days.value), delayHours: Number(delay.value), ...(k === 'festival' ? { location: loc.value } : {}), ...(['kelangkaan', 'panen', 'pesanan'].includes(k) ? { item: item.value } : {}) },
        'Event dimulai. Pemain online langsung melihatnya.',
      );
    });
    // Satu lembar saja: lembar lama ditutup saat isi terbaru siap.
    closeEvents();
    close = sheet('Event dunia', [
      h('p', { class: 'sub' }, `Waktu dunia sekarang: ${gameWhen(ev.gameNow)} (1 hari game = 15 menit nyata).`),
      h(
        'label',
        { class: 'field check' },
        (() => {
          const box = h('input', { type: 'checkbox', ...(ev.auto ? { checked: 'checked' } : {}) });
          box.addEventListener('change', () => void send({ op: 'auto', on: box.checked }, box.checked ? 'Jadwal event otomatis dinyalakan.' : 'Jadwal event otomatis dimatikan.'));
          return box;
        })(),
        h('span', {}, 'Jadwal event otomatis (acak harian dari server)'),
      ),
      h('h3', {}, 'Sedang berlangsung'),
      ev.active.length ? h('ul', { class: 'list' }, ...ev.active.map((e) => row(e, false))) : h('p', { class: 'empty' }, 'Tidak ada.'),
      h('h3', {}, 'Akan datang'),
      ev.upcoming.length ? h('ul', { class: 'list' }, ...ev.upcoming.map((e) => row(e, true))) : h('p', { class: 'empty' }, 'Tidak ada.'),
      h('h3', {}, 'Picu event baru'),
      h('label', { class: 'field' }, h('span', {}, 'Jenis'), kind),
      locField,
      itemField,
      h('div', { class: 'row-2' }, h('label', { class: 'field' }, h('span', {}, `Lama (hari game, 1–${ADMIN_EVENT_LIMITS.maxDays})`), days), h('label', { class: 'field' }, h('span', {}, 'Mulai dalam (jam game, 0 = sekarang)'), delay)),
      startBtn,
    ]);
  };
  await draw();
  closeEvents = close;
}

/** Pemulihan titik-waktu (M10): seluruh isi room kembali ke waktu yang dipilih (maks. 30 hari, hanya di Cloudflare). */
function openRewind(): void {
  const r = state.room!;
  const pad = (n: number) => String(n).padStart(2, '0');
  const d = new Date(Date.now() - 3600_000);
  const at = h('input', { type: 'datetime-local', value: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`, 'aria-label': 'Waktu tujuan' });
  const name = h('input', { autocomplete: 'off', placeholder: r.room.name, 'aria-label': 'Ketik nama room' });
  const btn = h('button', { class: 'btn btn-danger' }, 'Pulihkan room');
  const close = sheet('Pulihkan room ke waktu lampau', [
    h('p', { class: 'sub' }, 'SEMUA isi room (saldo, plot, bangunan, angkringan, pasar, investasi) kembali seperti pada waktu itu. Perubahan setelahnya hilang. Pemain online diputus sebentar lalu tersambung lagi. Bisa dibatalkan dengan memulihkan lagi ke waktu sesaat sebelum pemulihan ini (tercatat di log).'),
    h('label', { class: 'field' }, h('span', {}, 'Waktu tujuan (zona waktu perangkat ini, maks. 30 hari lalu)'), at),
    h('label', { class: 'field' }, h('span', {}, `Ketik nama room: ${r.room.name}`), name),
    btn,
  ]);
  btn.addEventListener('click', async () => {
    const t = new Date(at.value).getTime();
    if (!Number.isFinite(t)) return toast('Waktu tidak valid.', true);
    if (name.value !== r.room.name) return toast('Nama room tidak cocok.', true);
    btn.disabled = true;
    try {
      await api('POST', `/api/admin/rooms/${r.room.id}/rewind`, { at: t, confirmName: name.value });
      close();
      toast('Room dipulihkan. Pemain akan tersambung ulang.');
      setTimeout(() => void refresh(), 1500);
    } catch (e) {
      toast((e as Error).message, true);
      btn.disabled = false;
    }
  });
}

async function archiveRoom(): Promise<void> {
  const r = state.room!;
  if (!(await confirmDanger('Hapus room', `Semua pemain diputus dan room hilang dari lobby. Data disimpan ${ADMIN_ARCHIVE_DAYS} hari di Arsip (bisa dipulihkan), lalu dihapus permanen.`, 'Hapus room', r.room.name))) return;
  try {
    const res = await api<{ disconnected: number }>('POST', `/api/admin/rooms/${r.room.id}/archive`, { confirmName: r.room.name });
    toast(`Room diarsipkan · ${res.disconnected} pemain diputus.`);
    state.roomId = null;
    state.room = null;
    await refresh();
  } catch (e) {
    toast((e as Error).message, true);
  }
}

async function restoreRoom(): Promise<void> {
  try {
    await api('POST', `/api/admin/rooms/${state.roomId}/restore`);
    toast('Room dipulihkan & muncul lagi di lobby.');
    state.tab = 'active';
    await refresh();
  } catch (e) {
    toast((e as Error).message, true);
  }
}

async function purgeNow(): Promise<void> {
  if (!(await confirmDanger('Hapus permanen', `Room yang sudah ≥ ${ADMIN_ARCHIVE_DAYS} hari di arsip dihapus permanen beserta datanya.`, 'Hapus permanen'))) return;
  try {
    const r = await api<{ purged: string[] }>('POST', '/api/admin/purge-expired');
    toast(r.purged.length ? `${r.purged.length} room dihapus permanen.` : 'Tidak ada room yang sudah waktunya.');
    await refresh();
  } catch (e) {
    toast((e as Error).message, true);
  }
}

// ------------------------------------------------------------------------------------------- login

function renderLogin(message = ''): void {
  if (!BASE) {
    app.replaceChildren(h('div', { class: 'login' }, h('h1', {}, 'Admin Multiplayer'), h('p', { class: 'danger-note' }, 'VITE_MP_API_URL belum diisi di .env / .env.local.')));
    return;
  }
  const email = h('input', { type: 'email', autocomplete: 'username', placeholder: 'Email', 'aria-label': 'Email' });
  const pw = h('input', { type: 'password', autocomplete: 'current-password', placeholder: 'Password', 'aria-label': 'Password' });
  const devName = DEV_AUTH ? h('input', { placeholder: 'admin', 'aria-label': 'Nama dev', value: 'admin' }) : null;
  app.replaceChildren(
    h(
      'div',
      { class: 'login' },
      h('h1', {}, 'Admin Multiplayer'),
      h('p', { class: 'muted small' }, 'Masuk dengan akun yang UID-nya terdaftar di ADMIN_UIDS server.'),
      message ? h('p', { class: 'danger-note' }, message) : null,
      fb ? h('div', { class: 'card' }, h('button', { class: 'btn btn-primary', onclick: () => void fb.then((f) => f.signInGoogle()).catch((e: Error) => toast(e.message, true)) }, 'Masuk dengan Google')) : null,
      fb
        ? h(
            'form',
            { class: 'card', onsubmit: (e: Event) => (e.preventDefault(), void fb.then((f) => f.signInEmail(email.value, pw.value)).catch((err: Error) => toast(err.message, true))) },
            email,
            pw,
            h('button', { class: 'btn', type: 'submit' }, 'Masuk dengan email'),
          )
        : null,
      !fb && !DEV_AUTH ? h('p', { class: 'danger-note' }, 'Firebase belum dikonfigurasi (VITE_FIREBASE_* di .env).') : null,
      devName
        ? h(
            'div',
            { class: 'card' },
            h('h3', {}, 'Login dev (lokal)'),
            devName,
            h(
              'button',
              {
                class: 'btn',
                onclick: async () => {
                  const res = await fetch(`${BASE}/api/dev/token`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: devName.value }) }).catch(() => null);
                  const data = (await res?.json().catch(() => null)) as { token?: string } | null;
                  if (!data?.token) return toast('Login dev gagal (server AUTH_MODE=dev?).', true);
                  devToken = data.token;
                  void start();
                },
              },
              'Masuk dev',
            ),
          )
        : null,
    ),
  );
}

async function start(): Promise<void> {
  try {
    const me = await api<{ username: string; uid: string }>('GET', '/api/admin/me');
    state.adminName = me.username || me.uid;
  } catch (e) {
    const status = (e as ApiError).status;
    devToken = null;
    if (state.user) await logOut().catch(() => undefined);
    state.user = null;
    renderLogin(status === 404 ? 'Akun ini bukan admin. Tambahkan UID-nya ke ADMIN_UIDS di server.' : (e as Error).message);
    return;
  }
  await refresh();
}

async function signOut(): Promise<void> {
  devToken = null;
  state.roomId = null;
  state.room = null;
  if (state.user) await logOut().catch(() => undefined);
  state.user = null;
  renderLogin();
}

renderLogin();
void fb?.then((f) =>
  f.watchUser((u) => {
    state.user = u;
    if (u) void start();
  }),
);
