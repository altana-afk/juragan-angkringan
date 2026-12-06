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
  type AdminBotSummary,
  ADMIN_BOT_INTERESTS,
  ADMIN_MAX_STARTING_CAPITAL,
  type AdminLogEntry,
  type AdminPlayer,
  type AdminPlayerAction,
  type AdminPlayerDetail,
  type AdminRoom,
  type AdminRoomEvents,
  type AdminRoomPlayers,
  type KickMode,
} from '../../src/multiplayer/shared/admin';
import { MP_CONFIG } from '../../src/multiplayer/shared/config';
import { BOT_TEMPLATES, BOT_TEMPLATE_BY_ID } from '../../src/multiplayer/shared/botTemplates';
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
  /** Pesan bila daftar bot gagal dimuat (mis. server belum diperbarui). */
  botsError: null as string | null,
  log: [] as AdminLogEntry[],
  roomTab: 'players' as 'players' | 'log',
  loading: false,
};
const app = document.getElementById('app')!;

// ------------------------------------------------------------------------------------------- lembar / dialog

function sheet(title: string, body: Node[], onClose?: () => void): () => void {
  const close = () => {
    scrim.remove();
    document.removeEventListener('keydown', esc);
    onClose?.();
  };
  const esc = (e: KeyboardEvent) => e.key === 'Escape' && close();
  const scrim = h(
    'div',
    { class: 'scrim', onclick: (e: Event) => e.target === scrim && close() },
    h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('div', { class: 'sheet-head' }, h('h2', {}, title), h('button', { class: 'btn btn-ghost btn-sm', onclick: close, 'aria-label': 'Tutup' }, '✕')), ...body),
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
    state.bots = (await api<{ bots: AdminBotSummary[] }>('GET', `/api/admin/rooms/${id}/bots`)).bots;
    state.botsError = null;
  } catch (e) {
    state.bots = [];
    state.botsError = botErrorMessage(e);
  }
}
async function refresh(): Promise<void> {
  try {
    await loadRooms();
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

/** Server yang belum memuat fitur bot menjawab 404 "Alamat API admin tidak dikenal" untuk rute /bots. */
const SERVER_OUTDATED = 'Server multiplayer belum mendukung bot. Deploy ulang server (npm run mp:deploy) lalu muat ulang panel.';
function botErrorMessage(e: unknown): string {
  return e instanceof ApiError && e.status === 404 && /alamat api admin/i.test(e.message) ? SERVER_OUTDATED : (e as Error).message;
}

/** Jam WIB (HH.MM) dari timestamp. */
function wib(ms: number): string {
  return new Date(ms + 7 * 3_600_000).toISOString().slice(11, 16).replace(':', '.');
}

/** Jadwal online hari ini + sesi berikutnya. Bot memang offline di luar sesi ini (bukan error). */
function scheduleText(b: AdminBotSummary): string {
  if (b.paused) return 'dijeda';
  const today = b.schedule.map((s) => `${wib(s.start)}–${wib(s.end)}`).join(', ');
  const next = b.online ? `online sampai ${wib(b.sessionEnd)}` : b.nextSession ? `online berikutnya ${wib(b.nextSession)} WIB` : '';
  return `${next}${today ? ` · sesi hari ini: ${today}` : ''}`;
}

/** Kartu bot di room: daftar, status online, dan tombol tambah/keluarkan. */
function botsCard(r: AdminRoomPlayers): HTMLElement {
  const list = state.bots.length
    ? h(
        'ul',
        { class: 'list' },
        ...state.bots.map((b) =>
          h(
            'li',
            {},
            h('span', { class: 'badge' }, b.missing ? 'tidak aktif' : b.paused ? 'dijeda' : b.online ? 'online' : 'offline'),
            ' ',
            h('strong', {}, b.username),
            h(
              'span',
              { class: 'muted' },
              b.missing
                ? ' · slot ada di lobby, data bot tidak ada di room. Keluarkan lalu tambah lagi.'
                : ` · ${b.persona?.template ? `${BOT_TEMPLATE_BY_ID.get(b.persona.template)?.name ?? b.persona.template} · ` : ''}${b.favorites.map((f) => RECIPE_BY_ID.get(f)?.name ?? f).join(', ')} · ${b.sessionsPerDay} sesi/hari · ${scheduleText(b)}`,
            ),
            ' ',
            b.missing ? null : h('button', { class: 'btn btn-ghost btn-sm', onclick: () => void pauseBot(b) }, b.paused ? 'Lanjutkan' : 'Jeda'),
            b.missing || !b.persona ? null : h('button', { class: 'btn btn-ghost btn-sm', onclick: () => openPersona(b) }, 'Persona…'),
            h('button', { class: 'btn btn-ghost btn-sm', onclick: () => void removeBot(b) }, 'Keluarkan'),
          ),
        ),
      )
    : h('p', { class: state.botsError ? 'danger-note' : 'empty' }, state.botsError ?? 'Belum ada bot di room ini.');
  const add = r.room.archived || state.botsError === SERVER_OUTDATED ? null : h('button', { class: 'btn btn-sm', onclick: () => openAddBot() }, 'Tambah bot…');
  return h('div', { class: 'card' }, h('h3', {}, `Bot (${state.bots.length})`), list, add);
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

/** Ubah persona bot. Hanya nilai yang berubah yang dikirim; server memeriksa batasnya. */
function openPersona(b: AdminBotSummary): void {
  const p = b.persona!;
  const num = (key: keyof AdminBotPersona, label: string, min: number, max: number, step: number) => {
    const input = h('input', { type: 'number', min: String(min), max: String(max), step: String(step), value: String(p[key]), 'aria-label': label });
    return { key, input, field: h('label', { class: 'field' }, h('span', {}, `${label} (${min}–${max})`), input) };
  };
  const fields = [
    num('markup', 'Markup harga', 0.5, 2, 0.05),
    num('restockBelow', 'Masak ulang bila stok di bawah', 1, 30, 1),
    num('batch', 'Porsi sekali masak', 1, 50, 1),
    num('wakeHour', 'Jam bangun WIB — paling awal bot boleh online; sesi tersebar acak setelahnya', 0, 12, 1),
    num('sessionsPerDay', 'Sesi online per hari', 1, 6, 1),
    num('sessionMinutes', 'Lama sesi (menit)', 10, 180, 1),
    num('tickMinutes', 'Jeda antar tindakan (menit)', 1, 30, 1),
    num('ambition', 'Peluang langkah strategis', 0, 1, 0.05),
    num('risk', 'Bagian saldo untuk investasi', 0, 0.9, 0.05),
    num('maxPlots', 'Plot maksimal', 0, 3, 1),
    num('maxOwnRecipes', 'Resep sendiri maksimal', 0, 5, 1),
    num('maxLicenses', 'Resep berlisensi maksimal', 0, 5, 1),
  ];
  const interests = ADMIN_BOT_INTERESTS.map((k) => {
    const input = h('input', { type: 'number', min: '0', max: '1', step: '0.05', value: String(p.interests[k]), 'aria-label': INTEREST_LABEL[k] });
    return { k, input, field: h('label', { class: 'field' }, h('span', {}, `Minat: ${INTEREST_LABEL[k]} (0–1)`), input) };
  });
  const favorites = h('input', { value: p.favorites.join(', '), 'aria-label': 'Resep favorit' });
  const btn = h('button', { class: 'btn btn-primary' }, 'Simpan persona');
  const close = sheet(`Persona ${b.username}`, [
    h('p', { class: 'muted' }, `Seed ${p.seed}. Perubahan berlaku mulai tindakan berikutnya; jadwal online dihitung ulang.`),
    h('label', { class: 'field' }, h('span', {}, 'Resep favorit (id, pisahkan koma)'), favorites),
    ...fields.map((f) => f.field),
    ...interests.map((f) => f.field),
    btn,
  ]);
  btn.addEventListener('click', async () => {
    const patch: Record<string, unknown> = {};
    for (const f of fields) if (Number(f.input.value) !== p[f.key]) patch[f.key] = Number(f.input.value);
    const changed: Record<string, number> = {};
    for (const f of interests) if (Number(f.input.value) !== p.interests[f.k]) changed[f.k] = Number(f.input.value);
    if (Object.keys(changed).length) patch.interests = changed;
    const fav = favorites.value.split(',').map((x) => x.trim()).filter(Boolean);
    if (fav.join(',') !== p.favorites.join(',')) patch.favorites = fav;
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
    h('div', { class: 'sheet-head' }, h('h2', {}, r.room.name), r.room.archived ? h('span', { class: 'badge warn' }, 'Diarsipkan') : null),
    h(
      'dl',
      { class: 'kv' },
      h('dt', {}, 'ID'),
      h('dd', {}, r.room.id),
      h('dt', {}, 'Pemain'),
      h('dd', {}, `${r.players.length}/${r.room.capacity} · ${online} online`),
      h('dt', {}, 'Modal awal'),
      h('dd', {}, rp(r.room.startingCapital)),
      ...(meta ? [h('dt', {}, 'Dibuat'), h('dd', {}, when(meta.createdAt)), h('dt', {}, 'Terakhir aktif'), h('dd', {}, when(meta.lastActiveAt))] : []),
    ),
    h(
      'div',
      { class: 'actions' },
      r.room.archived
        ? h('button', { class: 'btn btn-primary', onclick: () => void restoreRoom() }, 'Pulihkan room')
        : h('button', { class: 'btn btn-danger', onclick: () => void archiveRoom() }, 'Hapus room…'),
      r.room.archived ? null : h('button', { class: 'btn', onclick: () => void openEvents() }, 'Event dunia…'),
      r.room.archived ? null : h('button', { class: 'btn', onclick: () => openRewind() }, 'Pulihkan ke waktu…'),
      h('button', { class: 'btn', onclick: () => void refresh() }, 'Muat ulang'),
    ),
  );
  const players = r.players.length
    ? h('ul', { class: 'list' }, ...r.players.map((p) => h('li', {}, playerRow(p))))
    : h('p', { class: 'empty' }, 'Belum ada pemain di room ini.');
  const log = state.log.length
    ? h(
        'ul',
        { class: 'log' },
        ...state.log.map((e) => h('li', {}, h('time', {}, when(e.at)), h('span', {}, `${ACTION_LABELS[e.action] ?? e.action}${e.targetUid ? ` · ${r.players.find((p) => p.uid === e.targetUid)?.username ?? e.targetUid}` : ''}${e.detail ? ` · ${summarizeDetail(e.detail)}` : ''}`))),
      )
    : h('p', { class: 'empty' }, 'Belum ada aksi admin di room ini.');
  return h(
    'section',
    { class: 'pane', 'aria-label': 'Detail room' },
    h(
      'div',
      { class: 'detail-grid' },
      h('div', { class: 'pane', style: 'padding:0' }, info, h('div', { class: 'card' }, h('h3', {}, `Pemain (${r.players.length})`), players), botsCard(r)),
      h('div', { class: 'card' }, h('h3', {}, 'Log admin'), log),
    ),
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
};

function summarizeDetail(json: string): string {
  try {
    const d = JSON.parse(json) as Record<string, unknown>;
    return Object.entries(d)
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .map(([k, v]) => `${k}: ${typeof v === 'number' && /delta|capital/i.test(k) ? rp(v) : String(v)}`)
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
