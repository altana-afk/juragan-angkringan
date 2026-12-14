/**
 * STUDIO TEMA SEASON (alat pengembangan, `npm run editor` → /tools/season-studio/).
 *
 * - Tab "Tema": rancang tema season (warna, tekstur panel, latar dunia, warna dunia, partikel, kedip lampu,
 *   pelanggan hantu, lembar sprite buatanmu). Pratinjau langsung di game asli (iframe) dan contoh panel.
 * - Tab "Hadiah season": judul & hadiah khusus tiap season (diamond, kas, item, tema) di level mana saja.
 * - "Simpan ke proyek" menulis src/config/seasonThemes.ts, src/config/monthlySeasons.ts, dan gambar ke
 *   public/season/<id>/ lewat server lokal (tools/season-studio/server.ts). File lama dicadangkan dulu.
 */
import type { MpReward } from '../../src/config/monthlyPassConfig';
import type { SeasonPlan } from '../../src/config/monthlySeasons';
import type { SeasonThemeInput } from '../../src/config/seasonThemes';
import { STUDIO_PARTICLES, STUDIO_SHEETS } from './constants';

type Mutable<T> = T extends (...a: never[]) => unknown ? T : { -readonly [K in keyof T]: Mutable<T[K]> };
type Draft = Mutable<SeasonThemeInput>;
type CssKey = keyof SeasonThemeInput['css'];

interface StudioData {
  themes: Draft[];
  plans: Record<string, Mutable<SeasonPlan>>;
  base: { free: MpReward[]; paid: MpReward[] };
  season: { epochMs: number; days: number; claimGraceDays: number; maxLevel: number };
  items: string[];
  sheets: Record<string, { width: number; height: number }>;
}

const API = '/__season-studio';
const $ = <T extends HTMLElement>(sel: string): T => document.querySelector(sel) as T;

// ------------------------------------------------------------------ DOM kecil

type Child = Node | string | null | undefined | false;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = String(v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'value' && 'value' in el) (el as HTMLInputElement).value = String(v);
    else if (k === 'checked') (el as HTMLInputElement).checked = Boolean(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}

function group(title: string, open: boolean, tag: string, ...body: Child[]): HTMLDetailsElement {
  return h('details', { class: 'group', open }, h('summary', {}, title, tag ? h('span', { class: 'tag' }, tag) : null), h('div', { class: 'group-body' }, ...body));
}

function field(label: string, input: HTMLElement, out?: HTMLOutputElement): HTMLLabelElement {
  return h('label', { class: 'field' }, h('span', { class: 'label' }, label, out ?? null), input);
}

function slider(label: string, value: number, min: number, max: number, step: number, onInput: (v: number) => void, fmt: (v: number) => string = (v) => String(v)): HTMLLabelElement {
  const out = h('output', {}, fmt(value));
  const input = h('input', { type: 'range', min, max, step, value, oninput: (e: Event) => {
    const v = Number((e.target as HTMLInputElement).value);
    out.textContent = fmt(v);
    onInput(v);
  } });
  return field(label, input, out);
}

// ------------------------------------------------------------------ warna

const CSS_KEYS: { key: CssKey; label: string; alpha?: boolean }[] = [
  { key: '--c-bg', label: 'Latar' },
  { key: '--c-panel', label: 'Panel (tembus)', alpha: true },
  { key: '--c-panel-solid', label: 'Panel padat' },
  { key: '--c-panel-edge', label: 'Tepi panel' },
  { key: '--c-border', label: 'Garis' },
  { key: '--c-border-soft', label: 'Garis lembut', alpha: true },
  { key: '--c-accent', label: 'Aksen' },
  { key: '--c-accent-strong', label: 'Aksen terang' },
  { key: '--c-accent-ink', label: 'Teks di aksen' },
  { key: '--c-text', label: 'Teks' },
  { key: '--c-muted', label: 'Teks redup' },
  { key: '--c-btn-top', label: 'Tombol (atas)' },
  { key: '--c-btn-bottom', label: 'Tombol (bawah)' },
];

/** Warna tombol turunan (rumus sama dengan ThemeManager.buttonColors di game). */
function derivedButtons(css: Draft['css']): { top: string; bottom: string } {
  const panel = parseColor(css['--c-panel-solid']).hex;
  const edge = parseColor(css['--c-panel-edge']).hex;
  const top = mix(edge, parseColor(css['--c-accent']).hex, 0.12);
  return { top, bottom: mix(edge, panel, 0.45) };
}
const cssValue = (css: Draft['css'], key: CssKey): string =>
  css[key] ?? (key === '--c-btn-top' ? derivedButtons(css).top : key === '--c-btn-bottom' ? derivedButtons(css).bottom : '#000000');

function parseColor(v: string | undefined): { hex: string; a: number } {
  v ??= '#000000';
  const m = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?\s*\)/.exec(v);
  if (m) return { hex: '#' + [m[1], m[2], m[3]].map((x) => Number(x).toString(16).padStart(2, '0')).join(''), a: m[4] === undefined ? 1 : Number(m[4]) };
  return { hex: /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : '#000000', a: 1 };
}
function rgba(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Math.round(a * 100) / 100})`;
}
function mix(a: string, b: string, t: number): string {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  const c = (s: number) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return '#' + [16, 8, 0].map((s) => c(s).toString(16).padStart(2, '0')).join('');
}
const hexNum = (hex: string): number => parseInt(hex.slice(1), 16);
const numHex = (n: number): string => '#' + n.toString(16).padStart(6, '0');

/** 11 warna antarmuka dari 3 warna dasar (latar, aksen, teks). */
function deriveCss(bg: string, accent: string, text: string): Draft['css'] {
  const panel = mix(bg, accent, 0.08);
  const light = (parseInt(accent.slice(1, 3), 16) * 299 + parseInt(accent.slice(3, 5), 16) * 587 + parseInt(accent.slice(5, 7), 16) * 114) / 1000 > 140;
  return {
    '--c-bg': mix(bg, '#000000', 0.25),
    '--c-panel': rgba(panel, 0.93),
    '--c-panel-solid': panel,
    '--c-panel-edge': mix(panel, accent, 0.35),
    '--c-border': mix(accent, bg, 0.2),
    '--c-border-soft': rgba(mix(accent, bg, 0.2), 0.45),
    '--c-accent': accent,
    '--c-accent-strong': mix(accent, '#ffffff', 0.35),
    '--c-accent-ink': light ? mix(accent, '#000000', 0.85) : '#ffffff',
    '--c-text': text,
    '--c-muted': mix(text, bg, 0.35),
    '--c-btn-top': mix(mix(panel, accent, 0.35), accent, 0.12),
    '--c-btn-bottom': mix(mix(panel, accent, 0.35), panel, 0.45),
  };
}

// ------------------------------------------------------------------ template

type Cat = NonNullable<Draft['category']>;
interface Preset {
  id: string;
  label: string;
  category: Cat;
  make: () => Draft;
}

/** Bantu membuat template singkat: 3 warna dasar + efek dunia. */
function preset(id: string, category: Cat, name: [string, string], desc: [string, string], colors: [string, string, string], lightTint: number, world?: Draft['world']): Preset {
  return {
    id,
    label: name[0],
    category,
    make: () => ({ id, category, name: { id: name[0], en: name[1] }, description: { id: desc[0], en: desc[1] }, css: deriveCss(...colors), lightTint, ...(world ? { world: clone(world) } : {}) }),
  };
}

const PRESETS: Preset[] = [
  // ---- Tema tampilan: hanya warna & tekstur panel/tombol
  preset('tema_baru', 'tampilan', ['Tema Baru', 'New Theme'], ['Tema eksklusif Monthly Pass.', 'Exclusive Monthly Pass theme.'], ['#2a1c23', '#f2a93b', '#f8ecd9'], 0xffc070),
  preset('batik_sogan', 'tampilan', ['Batik Sogan', 'Sogan Batik'], ['Cokelat sogan & emas keraton.', 'Sogan brown & palace gold.'], ['#3a2414', '#d9a441', '#fbeed6'], 0xffc078),
  preset('neon_kota', 'tampilan', ['Neon Kota', 'City Neon'], ['Ungu malam dengan aksen neon merah muda.', 'Night purple with pink neon accents.'], ['#1d1033', '#ff4fb8', '#f6eaff'], 0xff7ad9),
  preset('daun_pisang', 'tampilan', ['Daun Pisang', 'Banana Leaf'], ['Hijau daun pisang yang segar.', 'Fresh banana-leaf green.'], ['#14301d', '#9fe06a', '#eefbe6'], 0xd8ff9a),
  preset('laut_biru', 'tampilan', ['Laut Biru', 'Deep Sea Blue'], ['Biru laut dalam & aksen toska.', 'Deep sea blue with teal accents.'], ['#0e2235', '#3fd7c7', '#e6fbff'], 0x9ff7ff),

  // ---- Lingkungan: suasana dunia (warna, latar, cuaca/partikel)
  preset('pasar_malam', 'lingkungan', ['Pasar Malam', 'Night Market'], ['Lampion merah, bara api, dan pasar malam yang ramai.', 'Red lanterns, glowing embers, and a busy night market.'], ['#2b1020', '#ff6b4a', '#fff0e6'], 0xff7a4a,
    { grade: { saturation: 0.25, contrast: 0.1 }, overlay: { color: '#ff5a2a', alpha: 0.06 }, particles: 'embers', flicker: 0.15 }),
  preset('musim_salju', 'lingkungan', ['Musim Salju', 'Snowy Season'], ['Salju turun pelan di angkringan yang hangat.', 'Snow falls softly over a warm angkringan.'], ['#14202e', '#8fd3ff', '#f2f8ff'], 0xffe2b0,
    { grade: { brightness: 0.05, saturation: -0.2, hue: -10 }, overlay: { color: '#bcd7ff', alpha: 0.07 }, particles: 'snow' }),
  preset('musim_gugur', 'lingkungan', ['Musim Gugur', 'Autumn Lane'], ['Daun jingga berguguran di jalan kampung.', 'Orange leaves drifting down the village lane.'], ['#2e1a10', '#f08a2c', '#fff1e2'], 0xffb060,
    { grade: { saturation: 0.15, hue: -15 }, overlay: { color: '#ff9a3c', alpha: 0.06 }, particles: 'leaves' }),
  preset('malam_berbintang', 'lingkungan', ['Malam Berbintang', 'Starry Night'], ['Langit cerah penuh bintang berkelip.', 'A clear sky full of twinkling stars.'], ['#0f1430', '#9fb8ff', '#eef2ff'], 0xc8d6ff,
    { grade: { brightness: -0.1, hue: 10 }, overlay: { color: '#1a2a6a', alpha: 0.12 }, particles: 'stars' }),
  preset('kabut_pagi', 'lingkungan', ['Kabut Pagi', 'Morning Mist'], ['Kabut tipis dan cahaya lembut menjelang subuh.', 'Thin mist and soft light before dawn.'], ['#24303a', '#a9c7d8', '#f2f7fa'], 0xfff0d0,
    { grade: { brightness: 0.1, saturation: -0.35, contrast: -0.15 }, overlay: { color: '#dfe8ee', alpha: 0.12 }, particles: 'fog' }),
  preset('hujan_deras', 'lingkungan', ['Hujan Deras', 'Heavy Rain'], ['Hujan lebat, jalan basah, lampu temaram.', 'Pouring rain, wet streets, dim lamps.'], ['#121c26', '#6fb0e0', '#e8f2fa'], 0xffd890,
    { grade: { brightness: -0.15, saturation: -0.3 }, overlay: { color: '#1c3448', alpha: 0.18 }, particles: 'rain', flicker: 0.2 }),
  preset('bawah_laut', 'lingkungan', ['Bawah Laut', 'Under the Sea'], ['Angkringan tenggelam di dasar laut, gelembung naik pelan.', 'An angkringan on the sea floor, bubbles rising.'], ['#06283a', '#4fe0d0', '#e0fffb'], 0x7ff0ff,
    { grade: { hue: 40, saturation: 0.1, brightness: -0.05 }, overlay: { color: '#0a6a8a', alpha: 0.2 }, particles: 'bubbles' }),
  preset('gunung_berapi', 'lingkungan', ['Kaki Gunung', 'Volcano Foothills'], ['Langit merah dan abu vulkanik turun pelan.', 'A red sky and volcanic ash drifting down.'], ['#2a0e0a', '#ff6a30', '#ffece4'], 0xff7040,
    { grade: { saturation: 0.1, contrast: 0.2, hue: -10 }, overlay: { color: '#8a2a10', alpha: 0.15 }, particles: 'ash', flicker: 0.1 }),

  // ---- Event: suasana khusus (horor, festival, hari raya)
  preset('malam_hantu', 'event', ['Malam Hantu', 'Haunted Night'], ['Lampu berkedip, cahaya arwah, dan pelanggan dari alam lain.', 'Flickering lamps, spirit lights, and customers from the other side.'], ['#0d1a14', '#7dffb0', '#e6fff0'], 0x9fffcf,
    { grade: { brightness: -0.3, saturation: -0.6, contrast: 0.15, hue: 20 }, overlay: { color: '#0b2a1f', alpha: 0.25 }, particles: 'wisps', flicker: 0.75, customers: { style: 'ghost', tint: '#cfe8ff', alpha: 0.55 } }),
  preset('jumat_kliwon', 'event', ['Malam Jumat Kliwon', 'Kliwon Friday Night'], ['Kabut tebal, lampu hampir padam, suasana merinding.', 'Thick fog, dying lamps, a chilling night.'], ['#140a1c', '#c77dff', '#f3e8ff'], 0xb08aff,
    { grade: { brightness: -0.35, saturation: -0.7, hue: -30 }, overlay: { color: '#20082e', alpha: 0.3 }, particles: 'fog', flicker: 0.9, customers: { style: 'ghost', tint: '#e6d6ff', alpha: 0.45 } }),
  preset('festival_bunga', 'event', ['Festival Bunga', 'Flower Festival'], ['Kelopak bunga beterbangan dan warna-warna cerah.', 'Drifting petals and bright colors.'], ['#2a1626', '#ff8fc0', '#fff2f8'], 0xffc6e0,
    { grade: { saturation: 0.3, brightness: 0.05 }, particles: 'petals' }),
  preset('lebaran', 'event', ['Malam Lebaran', 'Eid Night'], ['Hijau & emas, kilau takbiran di langit malam.', 'Green & gold, takbir sparkles in the night sky.'], ['#0f2a1c', '#e8c04a', '#f5fbe8'], 0xffe08a,
    { grade: { saturation: 0.15 }, overlay: { color: '#e8c04a', alpha: 0.04 }, particles: 'sparkles' }),
  preset('imlek', 'event', ['Imlek', 'Lunar New Year'], ['Merah & emas, lampion terbang ke langit.', 'Red & gold, lanterns floating to the sky.'], ['#3a0a0c', '#ffcc33', '#fff0e0'], 0xff5030,
    { grade: { saturation: 0.25, contrast: 0.1 }, overlay: { color: '#ff2020', alpha: 0.06 }, particles: 'lanterns' }),
  preset('agustusan', 'event', ['Agustusan', 'Independence Day'], ['Merah putih dan konfeti tujuh belasan.', 'Red & white with Independence Day confetti.'], ['#2a0c0c', '#ff3b3b', '#ffffff'], 0xffe0d0,
    { grade: { saturation: 0.2, brightness: 0.05 }, particles: 'confetti' }),
  preset('tahun_baru', 'event', ['Tahun Baru', 'New Year'], ['Kilau emas dan konfeti pergantian tahun.', 'Golden sparkles and New Year confetti.'], ['#10102a', '#ffd54a', '#fffbe6'], 0xfff0b0,
    { grade: { contrast: 0.1, saturation: 0.1 }, overlay: { color: '#2a2a80', alpha: 0.08 }, particles: 'confetti' }),
  preset('malam_natal', 'event', ['Malam Natal', 'Christmas Eve'], ['Salju, merah-hijau, dan lampu hangat.', 'Snow, red & green, and warm lights.'], ['#10261a', '#e23b3b', '#fff6ef'], 0xffd29a,
    { grade: { brightness: 0.05, saturation: 0.05 }, overlay: { color: '#ffffff', alpha: 0.05 }, particles: 'snow' }),
];

const CATEGORY_HELP: Record<Cat, string> = {
  tampilan: 'Tema: biasanya hanya warna & tekstur panel/tombol. Di game: label "Tema …" dan masuk kelompok "Tema tampilan".',
  lingkungan: 'Lingkungan: biasanya mengubah suasana dunia (warna, latar, cuaca/partikel). Di game: label "Lingkungan …".',
  event: 'Event: suasana khusus (horor, festival, hari raya), boleh mengubah wujud pelanggan. Di game: label "Event …".',
};
const CATEGORY_LABEL: Record<Cat, string> = { tampilan: 'Tema (tampilan)', lingkungan: 'Lingkungan', event: 'Event' };

// ------------------------------------------------------------------ state

let data!: StudioData;
let draft: Draft;
/** ID tema yang sedang disunting di proyek (null = tema baru belum tersimpan). */
let editingId: string | null = null;
const assign = { on: true, season: 2, track: 'paid' as 'free' | 'paid', level: 30 };
let planSeason = 2;
let planDraft: Mutable<SeasonPlan> | null = null;
let dirty = false;

const status = (msg: string, kind: '' | 'ok' | 'err' = ''): void => {
  const el = $('#status');
  el.textContent = msg;
  el.className = `status ${kind}`;
};

const kids = (...c: Child[]): Node[] => c.filter((x): x is Node | string => x !== null && x !== undefined && x !== false).map((x) => (typeof x === 'string' ? document.createTextNode(x) : x));
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const currentSeason = (): number => Math.max(1, Math.floor((Date.now() - data.season.epochMs) / (data.season.days * 86_400_000)) + 1);
const seasonDates = (s: number): string => {
  const start = data.season.epochMs + (s - 1) * data.season.days * 86_400_000;
  const f = (ms: number) => new Date(ms).toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric' });
  return `${f(start)} – ${f(start + data.season.days * 86_400_000)}`;
};

// ------------------------------------------------------------------ pratinjau

const iframe = $<HTMLIFrameElement>('#game');
let previewTimer = 0;
function pushPreview(): void {
  dirty = true;
  renderMock();
  window.clearTimeout(previewTimer);
  previewTimer = window.setTimeout(() => iframe.contentWindow?.postMessage({ type: 'season-studio:preview', theme: draft }, location.origin), 200);
}
window.addEventListener('message', (e) => {
  if (e.origin === location.origin && (e.data as { type?: string })?.type === 'season-studio:ready' && draft) iframe.contentWindow?.postMessage({ type: 'season-studio:preview', theme: draft }, location.origin);
});

function imgUrl(path: string | undefined): string | null {
  if (!path) return null;
  return path.startsWith('data:') ? path : `/${path}`;
}

function renderMock(): void {
  const mock = $('#mock');
  for (const { key } of CSS_KEYS) mock.style.setProperty(key, cssValue(draft.css, key));
  const img = imgUrl(draft.panelImage);
  mock.classList.toggle('has-image', Boolean(img));
  if (img) {
    mock.style.setProperty('--img', `url("${img}")`);
    mock.style.setProperty('--veil', rgba(parseColor(draft.css['--c-panel-solid']).hex, draft.panelVeil ?? 0.75));
  }
  mock.replaceChildren(
    h('div', { class: 'mock-pill' }, 'Kas ', h('b', {}, 'Rp1.250.000')),
    h('div', { class: 'mock-pill' }, 'Hari ', h('b', {}, '12')),
    h('div', { class: 'mock-panel' },
      h('h3', {}, draft.name.id || 'Nama tema'),
      h('p', {}, draft.description.id || 'Deskripsi tema'),
      h('div', { class: 'mock-row' }, h('span', {}, 'Sate usus'), h('span', {}, 'Rp3.000')),
      h('div', { class: 'mock-row' }, h('span', {}, 'Wedang jahe'), h('span', {}, 'Rp5.000')),
      h('span', { class: 'mock-btn' }, 'Beli'),
      h('span', { class: 'mock-btn alt' }, 'Batal'),
    ),
    h('div', { class: 'mock-bar' }, ...['Belanja', 'Persiapan', 'Usaha'].map((t) => h('span', { class: 'mock-wood' }, t)), h('span', { class: 'mock-wood go' }, 'Mulai Berjualan')),
  );
}

// ------------------------------------------------------------------ berkas gambar

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}
function imageSize(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error('Gambar tidak bisa dibaca'));
    img.src = url;
  });
}

function imageSlot(opts: { label: string; value: string | undefined; accept?: string; help?: string; extra?: HTMLElement[]; check?: (url: string) => Promise<string | null>; onChange: (v: string | undefined) => void }): HTMLElement {
  const thumb = h('div', { class: 'thumb' });
  const msg = h('p', { class: 'help' }, opts.help ?? '');
  const set = (v: string | undefined): void => {
    const u = imgUrl(v);
    thumb.style.backgroundImage = u ? `url("${u}")` : '';
    remove.disabled = !v;
  };
  const input = h('input', { type: 'file', accept: opts.accept ?? 'image/png,image/jpeg,image/webp', onchange: async (e: Event) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    (e.target as HTMLInputElement).value = '';
    if (!f) return;
    const url = await readFile(f);
    const problem = opts.check ? await opts.check(url) : null;
    if (problem) {
      msg.textContent = problem;
      msg.className = 'help warn';
      return;
    }
    msg.textContent = `${f.name} (${Math.round(f.size / 1024)} KB), belum disimpan`;
    msg.className = 'help';
    set(url);
    opts.onChange(url);
  } });
  const remove = h('button', { type: 'button', class: 'btn small danger', onclick: () => {
    set(undefined);
    opts.onChange(undefined);
  } }, 'Hapus');
  set(opts.value);
  return h('div', { class: 'field' }, h('span', { class: 'label' }, opts.label),
    h('div', { class: 'image-slot' }, thumb, h('div', { class: 'grow' }, h('div', { class: 'row' }, h('span', { class: 'btn small file-btn' }, 'Pilih gambar…', input), remove, ...(opts.extra ?? [])), msg)));
}

// ------------------------------------------------------------------ tab Tema

function renderTheme(): void {
  const pane = $('#pane-theme');
  const w = (draft.world ??= {});
  const pick = h('select', { 'aria-label': 'Tema yang disunting', onchange: (e: Event) => {
    const v = (e.target as HTMLSelectElement).value;
    if (dirty && !confirm('Perubahan yang belum disimpan akan hilang. Lanjut?')) {
      (e.target as HTMLSelectElement).value = editingId ? `t:${editingId}` : '';
      return;
    }
    if (v.startsWith('t:')) loadTheme(data.themes.find((t) => t.id === v.slice(2))!, v.slice(2));
    else if (v.startsWith('p:')) loadTheme(PRESETS.find((p) => p.id === v.slice(2))!.make(), null);
  } },
    h('optgroup', { label: 'Tema di proyek' }, ...data.themes.map((t) => h('option', { value: `t:${t.id}`, selected: editingId === t.id }, `${t.name.id} (${t.id})`))),
    ...(['tampilan', 'lingkungan', 'event'] as const).map((cat) => h('optgroup', { label: `Template baru · ${CATEGORY_LABEL[cat]}` }, ...PRESETS.filter((p) => p.category === cat).map((p) => h('option', { value: `p:${p.id}` }, p.label)))),
  );
  if (!editingId) pick.prepend(h('option', { value: '', selected: true }, `Draf baru: ${draft.name.id}`));

  const released = editingId !== null;
  const text = (label: string, get: () => string, set: (v: string) => void, attrs: Record<string, unknown> = {}): HTMLLabelElement =>
    field(label, h('input', { type: 'text', value: get(), ...attrs, oninput: (e: Event) => {
      set((e.target as HTMLInputElement).value);
      pushPreview();
    } }));

  // Warna
  const base3 = { bg: parseColor(draft.css['--c-panel-solid']).hex, accent: parseColor(draft.css['--c-accent']).hex, text: parseColor(draft.css['--c-text']).hex };
  const colors = h('div', { class: 'colors' }, ...CSS_KEYS.map(({ key, label, alpha }) => {
    const c = parseColor(cssValue(draft.css, key));
    const color = h('input', { type: 'color', value: c.hex, 'aria-label': label });
    const a = alpha ? h('input', { type: 'range', min: 0.3, max: 1, step: 0.01, value: c.a, 'aria-label': `${label} tembus` }) : null;
    const update = (): void => {
      draft.css[key] = alpha ? rgba(color.value, Number(a!.value)) : color.value;
      pushPreview();
    };
    color.addEventListener('input', update);
    a?.addEventListener('input', update);
    return h('div', { class: 'color' }, color, h('span', { class: 'name', title: key }, label), a);
  }));
  const quick = (k: 'bg' | 'accent' | 'text', label: string): HTMLElement => h('label', { class: 'color' }, h('input', { type: 'color', value: base3[k], oninput: (e: Event) => (base3[k] = (e.target as HTMLInputElement).value) }), h('span', { class: 'name' }, label));

  const grade = (w.grade ??= {});
  const ov = w.overlay;
  const cust = w.customers ?? { style: 'normal' as const };

  pane.replaceChildren(...kids(
    field('Sunting tema', pick),
    released ? h('p', { class: 'help warn' }, 'Tema ini sudah ada di proyek. Jangan ubah ID-nya bila sudah dirilis ke pemain.') : null,

    group('Identitas', true, '',
      h('div', { class: 'row' },
        text('ID (huruf kecil, angka, _)', () => draft.id, (v) => (draft.id = v.trim()), { pattern: '[a-z0-9_]{3,40}', readonly: released }),
        field('Jenis hadiah', h('select', { onchange: (e: Event) => {
          draft.category = (e.target as HTMLSelectElement).value as Draft['category'];
          pushPreview();
        } }, ...(['tampilan', 'lingkungan', 'event'] as const).map((v) => h('option', { value: v, selected: (draft.category ?? 'tampilan') === v }, CATEGORY_LABEL[v])))),
      ),
      h('p', { class: 'help' }, CATEGORY_HELP[draft.category ?? 'tampilan']),
      h('div', { class: 'row' }, text('Nama (Indonesia)', () => draft.name.id, (v) => (draft.name.id = v)), text('Nama (Inggris)', () => draft.name.en, (v) => (draft.name.en = v))),
      text('Deskripsi (Indonesia)', () => draft.description.id, (v) => (draft.description.id = v)),
      text('Deskripsi (Inggris)', () => draft.description.en, (v) => (draft.description.en = v)),
    ),

    group('Warna antarmuka', true, '11 warna',
      h('p', { class: 'help' }, 'Cara cepat: pilih 3 warna dasar lalu tekan Buat. Setelah itu setiap warna bisa diatur sendiri.'),
      h('div', { class: 'row' }, quick('bg', 'Panel'), quick('accent', 'Aksen'), quick('text', 'Teks'),
        h('button', { type: 'button', class: 'btn small shrink', onclick: () => {
          draft.css = deriveCss(base3.bg, base3.accent, base3.text);
          pushPreview();
          renderTheme();
        } }, 'Buat')),
      colors,
      h('label', { class: 'color' }, h('input', { type: 'color', value: numHex(draft.lightTint), oninput: (e: Event) => {
        draft.lightTint = hexNum((e.target as HTMLInputElement).value);
        pushPreview();
      } }), h('span', { class: 'name' }, 'Warna cahaya lampu di dunia')),
    ),

    group('Tekstur panel', false, draft.panelImage ? 'ada gambar' : '',
      imageSlot({ label: 'Gambar tekstur panel', value: draft.panelImage, help: 'Mis. kayu, kain batik, kertas tua. Ditutup warna panel agar teks tetap terbaca.', onChange: (v) => {
        if (v) draft.panelImage = v;
        else delete draft.panelImage;
        pushPreview();
      } }),
      slider('Ketebalan warna penutup', draft.panelVeil ?? 0.75, 0.3, 0.95, 0.01, (v) => {
        draft.panelVeil = v;
        pushPreview();
      }, (v) => `${Math.round(v * 100)}%`),
    ),

    group('Dunia & lingkungan', true, '',
      imageSlot({ label: 'Gambar latar di belakang peta', value: w.backdrop, help: 'Langit, siluet kota, hutan… Tampil di area kosong sekitar peta. Disarankan 1920×1080.', onChange: (v) => {
        if (v) w.backdrop = v;
        else delete w.backdrop;
        pushPreview();
      } }),
      slider('Kecerahan', grade.brightness ?? 0, -1, 1, 0.05, (v) => ((grade.brightness = v), pushPreview())),
      slider('Saturasi warna', grade.saturation ?? 0, -1, 1, 0.05, (v) => ((grade.saturation = v), pushPreview())),
      slider('Kontras', grade.contrast ?? 0, -1, 1, 0.05, (v) => ((grade.contrast = v), pushPreview())),
      slider('Geser warna', grade.hue ?? 0, -180, 180, 5, (v) => ((grade.hue = v), pushPreview()), (v) => `${v}°`),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: Boolean(ov), onchange: (e: Event) => {
        if ((e.target as HTMLInputElement).checked) w.overlay = { color: '#000000', alpha: 0.15 };
        else delete w.overlay;
        pushPreview();
        renderTheme();
      } }), 'Lapisan warna di atas dunia'),
      ov ? h('div', { class: 'row' }, h('input', { type: 'color', class: 'shrink', value: ov.color, oninput: (e: Event) => ((ov.color = (e.target as HTMLInputElement).value), pushPreview()) }),
        slider('Tebal lapisan', ov.alpha, 0, 0.6, 0.01, (v) => ((ov.alpha = v), pushPreview()), (v) => `${Math.round(v * 100)}%`)) : null,
      field('Partikel', h('select', { onchange: (e: Event) => {
        w.particles = (e.target as HTMLSelectElement).value as NonNullable<Draft['world']>['particles'];
        pushPreview();
      } }, ...STUDIO_PARTICLES.map((p) => h('option', { value: p, selected: (w.particles ?? 'none') === p }, PARTICLE_LABEL[p])))),
      slider('Kedip lampu', w.flicker ?? 0, 0, 1, 0.05, (v) => ((w.flicker = v), pushPreview()), (v) => (v >= 0.6 ? `${v} (horor)` : String(v))),
    ),

    group('Pelanggan', w.customers?.style === 'ghost', w.customers?.style === 'ghost' ? 'hantu' : 'normal',
      field('Gaya pelanggan', h('select', { onchange: (e: Event) => {
        const style = (e.target as HTMLSelectElement).value as 'normal' | 'ghost';
        w.customers = style === 'ghost' ? { style, tint: '#cfe8ff', alpha: 0.55 } : { style };
        pushPreview();
        renderTheme();
      } }, h('option', { value: 'normal', selected: cust.style === 'normal' }, 'Normal'), h('option', { value: 'ghost', selected: cust.style === 'ghost' }, 'Hantu (tembus pandang, melayang)'))),
      cust.style === 'ghost' ? h('div', { class: 'row' },
        h('input', { type: 'color', class: 'shrink', value: cust.tint ?? '#cfe8ff', 'aria-label': 'Warna hantu', oninput: (e: Event) => ((w.customers = { ...cust, tint: (e.target as HTMLInputElement).value }), pushPreview()) }),
        slider('Kepekatan', cust.alpha ?? 0.55, 0.15, 1, 0.05, (v) => ((w.customers = { ...(w.customers ?? cust), alpha: v }), pushPreview()))) : null,
      h('p', { class: 'help' }, 'Ingin wujud pelanggan benar-benar baru (mis. pocong, kuntilanak)? Gambar ulang lembar "characters" di bagian Sprite di bawah.'),
    ),

    group('Sprite buatanmu', Boolean(w.sprites && Object.keys(w.sprites).length), w.sprites ? `${Object.keys(w.sprites).length} lembar` : '',
      h('p', { class: 'help' }, 'Unduh lembar asli, gambar ulang di Aseprite/Photoshop tanpa mengubah ukuran & letak setiap gambar, lalu unggah kembali.'),
      ...STUDIO_SHEETS.map((sheet) => {
        const size = data.sheets[sheet];
        return imageSlot({
          label: `${SHEET_LABEL[sheet]} (${size ? `${size.width}×${size.height}` : '?'} px)`,
          value: w.sprites?.[sheet],
          accept: 'image/png',
          extra: [h('a', { class: 'btn small', href: `/src/assets/atlas/${sheet}.png`, download: `${sheet}-asli.png` }, 'Unduh asli')],
          check: async (url) => {
            const s = await imageSize(url);
            return size && (s.width !== size.width || s.height !== size.height) ? `Ukuran harus ${size.width}×${size.height} px (sekarang ${s.width}×${s.height}).` : null;
          },
          onChange: (v) => {
            const sprites = { ...(w.sprites ?? {}) };
            if (v) sprites[sheet] = v;
            else delete sprites[sheet];
            if (Object.keys(sprites).length) w.sprites = sprites;
            else delete w.sprites;
            pushPreview();
          },
        });
      }),
    ),

    group('Pasang sebagai hadiah', true, '',
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: assign.on, onchange: (e: Event) => {
        assign.on = (e.target as HTMLInputElement).checked;
        renderTheme();
      } }), 'Pasang tema ini ke hadiah season saat disimpan'),
      assign.on ? h('div', { class: 'row' },
        field('Season', h('input', { type: 'number', min: 1, value: assign.season, oninput: (e: Event) => (assign.season = Number((e.target as HTMLInputElement).value)) })),
        field('Jalur', h('select', { onchange: (e: Event) => (assign.track = (e.target as HTMLSelectElement).value as 'free' | 'paid') }, h('option', { value: 'paid', selected: assign.track === 'paid' }, 'Paid'), h('option', { value: 'free', selected: assign.track === 'free' }, 'Free'))),
        field('Level', h('input', { type: 'number', min: 1, max: 60, value: assign.level, oninput: (e: Event) => (assign.level = Number((e.target as HTMLInputElement).value)) })),
      ) : null,
      assign.on ? h('p', { class: 'help' }, `Season ${assign.season}: ${seasonDates(assign.season)}. Season berjalan sekarang: ${currentSeason()}.`) : null,
    ),
  ));
}

const PARTICLE_LABEL: Record<string, string> = { none: 'Tidak ada', fog: 'Kabut', fireflies: 'Kunang-kunang', embers: 'Bara api', snow: 'Salju', petals: 'Kelopak bunga', wisps: 'Cahaya arwah', rain: 'Hujan', leaves: 'Daun gugur', stars: 'Bintang berkelip', bubbles: 'Gelembung', confetti: 'Konfeti', sparkles: 'Kilau emas', lanterns: 'Lampion terbang', ash: 'Abu', dust: 'Debu cahaya' };
const SHEET_LABEL: Record<string, string> = { characters: 'Pelanggan & tokoh', buildings: 'Bangunan & gerobak', props: 'Properti (meja, lampu, dll.)' };

function loadTheme(t: Draft, id: string | null): void {
  draft = clone(t);
  editingId = id;
  dirty = false;
  renderTheme();
  pushPreview();
  dirty = false;
  status(id ? `Menyunting ${id}.` : 'Draf baru dari template. Ganti ID & nama, lalu simpan.');
}

// ------------------------------------------------------------------ tab Hadiah season

const REWARD_LABEL = (r: MpReward | undefined): string => {
  if (!r) return '–';
  switch (r.kind) {
    case 'cash':
      return `Kas Rp${r.amount.toLocaleString('id-ID')}`;
    case 'diamonds':
      return `${r.amount} diamond`;
    case 'item':
      return `${r.qty}× ${r.item}`;
    case 'theme':
      return `Tema ${r.themeId}`;
    case 'badge':
      return 'Lencana';
  }
};

function renderPlan(): void {
  const pane = $('#pane-plan');
  planDraft ??= clone(data.plans[String(planSeason)] ?? { title: { id: `Season ${planSeason}`, en: `Season ${planSeason}` } });
  const plan = planDraft;
  const rows: { track: 'free' | 'paid'; level: number; reward: MpReward }[] = [];
  for (const track of ['free', 'paid'] as const) for (const [lv, r] of Object.entries(plan[track] ?? {})) if (r) rows.push({ track, level: Number(lv), reward: r as MpReward });
  rows.sort((a, b) => a.level - b.level || a.track.localeCompare(b.track));

  const write = (list: typeof rows): void => {
    const free: Record<number, MpReward> = {};
    const paid: Record<number, MpReward> = {};
    for (const r of list) (r.track === 'free' ? free : paid)[r.level] = r.reward;
    if (Object.keys(free).length) plan.free = free;
    else delete plan.free;
    if (Object.keys(paid).length) plan.paid = paid;
    else delete plan.paid;
  };

  const themeIds = data.themes.map((t) => t.id);
  const rowEl = (r: (typeof rows)[number], i: number): HTMLElement => {
    const update = (patch: Partial<(typeof rows)[number]>): void => {
      rows[i] = { ...r, ...patch };
      write(rows);
      renderPlan();
    };
    const kindSel = h('select', { 'aria-label': 'Jenis hadiah', onchange: (e: Event) => {
      const k = (e.target as HTMLSelectElement).value;
      const reward: MpReward = k === 'cash' ? { kind: 'cash', amount: 50000 } : k === 'diamonds' ? { kind: 'diamonds', amount: 100 } : k === 'item' ? { kind: 'item', item: data.items[0] as never, qty: 1 } : { kind: 'theme', themeId: (themeIds[0] ?? '') as never };
      update({ reward });
    } }, ...[['diamonds', 'Diamond'], ['cash', 'Uang kas'], ['item', 'Item'], ['theme', 'Tema']].map(([v, l]) => h('option', { value: v, selected: r.reward.kind === v }, l!)));
    const rw = r.reward;
    const num = (val: number, set: (n: number) => void, label: string): HTMLInputElement =>
      h('input', { type: 'number', min: 1, value: val, 'aria-label': label, onchange: (e: Event) => set(Math.max(1, Math.round(Number((e.target as HTMLInputElement).value)))) });
    const value =
      rw.kind === 'cash' || rw.kind === 'diamonds'
        ? num(rw.amount, (n) => update({ reward: { ...rw, amount: n } }), 'Jumlah')
        : rw.kind === 'item'
          ? h('div', { class: 'value' },
              h('select', { 'aria-label': 'Item', onchange: (e: Event) => update({ reward: { ...rw, item: (e.target as HTMLSelectElement).value as never } }) }, ...data.items.map((it) => h('option', { value: it, selected: it === rw.item }, it))),
              num(rw.qty, (n) => update({ reward: { ...rw, qty: n } }), 'Jumlah item'))
          : rw.kind === 'theme'
            ? h('select', { 'aria-label': 'Tema', onchange: (e: Event) => update({ reward: { kind: 'theme', themeId: (e.target as HTMLSelectElement).value as never } }) }, ...themeIds.map((t) => h('option', { value: t, selected: t === rw.themeId }, t)))
            : h('span', {}, REWARD_LABEL(rw));
    const base = data.base[r.track][r.level - 1];
    return h('div', { class: 'plan-row' },
      h('select', { 'aria-label': 'Jalur', onchange: (e: Event) => update({ track: (e.target as HTMLSelectElement).value as 'free' | 'paid' }) }, h('option', { value: 'paid', selected: r.track === 'paid' }, 'Paid'), h('option', { value: 'free', selected: r.track === 'free' }, 'Free')),
      h('input', { type: 'number', min: 1, max: 60, value: r.level, 'aria-label': 'Level', onchange: (e: Event) => update({ level: Math.max(1, Math.min(60, Math.round(Number((e.target as HTMLInputElement).value)))) }) }),
      kindSel,
      h('button', { type: 'button', class: 'btn small danger', 'aria-label': 'Hapus baris', onclick: () => {
        rows.splice(i, 1);
        write(rows);
        renderPlan();
      } }, '×'),
      h('div', { class: 'value wide' }, value),
      h('span', { class: 'base' }, `Hadiah dasar level ini: ${REWARD_LABEL(base)}${r.track === 'paid' && r.level === 50 ? ' (lencana, jangan diganti)' : ''}`),
    );
  };

  const cur = currentSeason();
  pane.replaceChildren(...kids(
    h('div', { class: 'row' },
      field('Season', h('select', { onchange: (e: Event) => {
        planSeason = Number((e.target as HTMLSelectElement).value);
        planDraft = null;
        renderPlan();
      } }, ...Array.from({ length: 12 }, (_, i) => i + 1).map((s) => h('option', { value: s, selected: s === planSeason }, `Season ${s}${s === cur ? ' (berjalan)' : s < cur ? ' (selesai)' : ''}${data.plans[String(s)] ? '' : ' · belum diatur'}`)))),
    ),
    h('p', { class: 'help' }, `${seasonDates(planSeason)} WIB.`),
    planSeason <= cur ? h('p', { class: 'help warn' }, 'Season ini sudah berjalan/selesai. Sebaiknya jangan mengubah hadiahnya.') : null,
    group('Judul season', true, '',
      h('div', { class: 'row' },
        field('Indonesia', h('input', { type: 'text', value: plan.title.id, oninput: (e: Event) => (plan.title.id = (e.target as HTMLInputElement).value) })),
        field('Inggris', h('input', { type: 'text', value: plan.title.en, oninput: (e: Event) => (plan.title.en = (e.target as HTMLInputElement).value) })),
      ),
    ),
    group('Hadiah khusus', true, `${rows.length} hadiah`,
      h('p', { class: 'help' }, 'Level yang tidak ditulis memakai hadiah dasar. Hadiah bisa diamond, uang kas, item, atau tema/lingkungan/event dari tab Tema.'),
      h('div', { class: 'plan-list' }, ...rows.map(rowEl)),
      h('button', { type: 'button', class: 'btn small', onclick: () => {
        const used = new Set(rows.filter((r) => r.track === 'paid').map((r) => r.level));
        const level = [10, 20, 30, 40, 60, 5, 15, 25, 35, 45, 55].find((l) => !used.has(l)) ?? 1;
        rows.push({ track: 'paid', level, reward: { kind: 'diamonds', amount: 100 } });
        write(rows);
        renderPlan();
      } }, '+ Tambah hadiah'),
    ),
  ));
}

// ------------------------------------------------------------------ simpan & tab

async function post(path: string, body: unknown): Promise<Record<string, unknown>> {
  const res = await fetch(`${API}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const out = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(String(out.error ?? `HTTP ${res.status}`));
  return out;
}

/** Muat ulang game pratinjau agar memakai file yang baru disimpan. */
function reloadGame(): void {
  iframe.contentWindow?.location.reload();
}

async function reload(): Promise<void> {
  const res = await fetch(`${API}/data`);
  if (!res.ok) throw new Error('Server studio tidak menjawab. Jalankan lewat npm run editor.');
  data = (await res.json()) as StudioData;
}

/** Buang nilai kosong agar file tetap ringkas. */
function cleanDraft(t: Draft): Draft {
  const out = clone(t);
  const w = out.world;
  if (w) {
    if (w.grade) {
      for (const k of Object.keys(w.grade) as (keyof typeof w.grade)[]) if (!w.grade[k]) delete w.grade[k];
      if (!Object.keys(w.grade).length) delete w.grade;
    }
    if (w.particles === 'none') delete w.particles;
    if (!w.flicker) delete w.flicker;
    if (w.customers?.style === 'normal' && !w.customers.tint) delete w.customers;
    if (!Object.keys(w).length) delete out.world;
  }
  if (out.category === 'tampilan') delete out.category;
  if (!out.panelImage) delete out.panelVeil;
  return out;
}

$('#save').addEventListener('click', async () => {
  const btn = $<HTMLButtonElement>('#save');
  btn.disabled = true;
  try {
    if ($('#pane-plan').hidden) {
      if (!/^[a-z0-9_]{3,40}$/.test(draft.id)) throw new Error('ID tema hanya huruf kecil, angka, garis bawah (3–40 karakter).');
      if (!editingId && data.themes.some((t) => t.id === draft.id)) throw new Error(`ID "${draft.id}" sudah dipakai tema lain.`);
      if (!draft.name.id.trim() || !draft.name.en.trim()) throw new Error('Isi nama Indonesia & Inggris.');
      status('Menyimpan…');
      await post('/theme', { theme: cleanDraft(draft), ...(assign.on ? { assign } : {}) });
      await reload();
      const saved = data.themes.find((t) => t.id === draft.id)!;
      loadTheme(saved, saved.id);
      planDraft = null;
      reloadGame();
      status(`Tersimpan: tema ${saved.id}${assign.on ? `, dipasang di Season ${assign.season} ${assign.track} level ${assign.level}` : ''}. Jalankan npm test sebelum rilis.`, 'ok');
    } else {
      if (!planDraft!.title.id.trim() || !planDraft!.title.en.trim()) throw new Error('Isi judul season Indonesia & Inggris.');
      if (planDraft!.paid?.[50]) throw new Error('Level 50 Paid adalah Lencana Juragan Bulanan. Pakai level lain.');
      status('Menyimpan…');
      await post('/plan', { season: planSeason, plan: planDraft });
      await reload();
      planDraft = null;
      renderPlan();
      reloadGame();
      status(`Tersimpan: hadiah Season ${planSeason}. Jalankan npm test sebelum rilis.`, 'ok');
    }
  } catch (e) {
    status(e instanceof Error ? e.message : String(e), 'err');
  } finally {
    btn.disabled = false;
  }
});

function tabs(ids: [string, string][], onShow?: (id: string) => void): void {
  for (const [tab] of ids) {
    $(`#${tab}`).addEventListener('click', () => {
      for (const [t, p] of ids) {
        const on = t === tab;
        $(`#${t}`).setAttribute('aria-selected', String(on));
        $(`#${t}`).tabIndex = on ? 0 : -1;
        $(`#${p}`).hidden = !on;
      }
      onShow?.(tab);
    });
  }
}
tabs([['tab-theme', 'pane-theme'], ['tab-plan', 'pane-plan']], (t) => {
  $('#save').textContent = t === 'tab-plan' ? 'Simpan hadiah season' : 'Simpan ke proyek';
  if (t === 'tab-plan') renderPlan();
});
tabs([['tab-game', 'view-game'], ['tab-ui', 'view-ui']]);
window.addEventListener('beforeunload', (e) => {
  if (dirty) e.preventDefault();
});

(async () => {
  try {
    await reload();
    planSeason = Math.max(2, currentSeason() + 1);
    assign.season = planSeason;
    const first = data.themes[data.themes.length - 1];
    if (first) loadTheme(first, first.id);
    else loadTheme(PRESETS[0]!.make(), null);
  } catch (e) {
    status(e instanceof Error ? e.message : String(e), 'err');
  }
})();
