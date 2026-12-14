/**
 * TEMA HADIAH SEASON MONTHLY PASS.
 *
 * Tambah tema baru untuk season berikutnya cukup di SATU tempat: salin satu blok di bawah, ganti `id`, nama,
 * deskripsi, dan warnanya. Tema otomatis:
 *   - masuk daftar tema game (bisa dipakai setelah didapat),
 *   - menjadi produk "hadiah eksklusif" yang tidak bisa dibeli (game & server),
 *   - punya nama Indonesia & Inggris (tidak perlu menyunting file terjemahan).
 * Lalu pasang tema itu di `src/config/monthlySeasons.ts`.
 *
 * Aturan:
 *   - `id` huruf kecil, angka, dan garis bawah saja, unik, dan JANGAN diganti setelah dirilis
 *     (pemain yang sudah memilikinya menyimpan id ini).
 *   - Warna dalam format #rrggbb atau rgba(...). `lightTint` = warna cahaya lampu di dunia game (0xrrggbb).
 *   - Gambar disimpan di public/season/<id>/ dan ditulis sebagai 'season/<id>/nama.png'.
 *
 * Cara paling mudah: pakai Studio Tema Season (`npm run editor`, lalu buka /tools/season-studio/).
 * Studio menulis file ini & menyimpan gambarnya untukmu.
 */
/** Jenis hadiah tema (menentukan labelnya di Monthly Pass): tampilan panel, lingkungan dunia, atau event khusus. */
export type SeasonThemeCategory = 'tampilan' | 'lingkungan' | 'event';

/** Partikel layar yang tersedia (digambar game, tanpa gambar tambahan). */
export const SEASON_PARTICLES = ['none', 'fog', 'fireflies', 'embers', 'snow', 'petals', 'wisps', 'rain', 'leaves', 'stars', 'bubbles', 'confetti', 'sparkles', 'lanterns', 'ash', 'dust'] as const;
export type SeasonParticles = (typeof SEASON_PARTICLES)[number];

/** Lembar sprite yang boleh diganti (gambar ulang dari lembar asli, ukuran harus sama). */
export const SEASON_SHEETS = ['characters', 'buildings', 'props'] as const;
export type SeasonSheet = (typeof SEASON_SHEETS)[number];

/** Efek pada dunia game (opsional). Semua angka boleh dihilangkan = tidak berubah. */
export interface SeasonWorldInput {
  /** Gambar latar di belakang peta (langit, siluet kota, hutan…), path di folder public/. */
  readonly backdrop?: string;
  /** Warna dunia: kecerahan −1..1, saturasi −1..1, kontras −1..1, geser warna −180..180 derajat. */
  readonly grade?: { readonly brightness?: number; readonly saturation?: number; readonly contrast?: number; readonly hue?: number };
  /** Lapisan warna tipis di atas dunia. alpha 0..0.6. */
  readonly overlay?: { readonly color: string; readonly alpha: number };
  readonly particles?: SeasonParticles;
  /** Kekuatan kedip lampu 0..1 (0.6+ terasa horor). */
  readonly flicker?: number;
  /** Tampilan pelanggan: normal, atau "hantu" (tembus pandang, melayang, warna pucat). */
  readonly customers?: { readonly style: 'normal' | 'ghost'; readonly tint?: string; readonly alpha?: number };
  /** Ganti lembar sprite dengan gambar buatanmu (path di public/). */
  readonly sprites?: Partial<Record<SeasonSheet, string>>;
}

export interface SeasonThemeInput {
  readonly id: string;
  readonly name: { readonly id: string; readonly en: string };
  readonly description: { readonly id: string; readonly en: string };
  readonly css: {
    readonly '--c-bg': string;
    readonly '--c-panel': string;
    readonly '--c-panel-solid': string;
    readonly '--c-panel-edge': string;
    readonly '--c-border': string;
    readonly '--c-border-soft': string;
    readonly '--c-accent': string;
    readonly '--c-accent-strong': string;
    readonly '--c-accent-ink': string;
    readonly '--c-text': string;
    readonly '--c-muted': string;
    /** Warna tombol (opsional; kosong = diturunkan otomatis dari warna panel & aksen). */
    readonly '--c-btn-top'?: string;
    readonly '--c-btn-bottom'?: string;
  };
  readonly lightTint: number;
  /** Jenis hadiah (default 'tampilan'). */
  readonly category?: SeasonThemeCategory;
  /** Tekstur panel (path di public/), ditutup warna panel setipis `panelVeil` (0..1, default 0.75) agar teks tetap terbaca. */
  readonly panelImage?: string;
  readonly panelVeil?: number;
  readonly world?: SeasonWorldInput;
}

export const SEASON_THEMES = [
  {
    id: 'senja_kopi',
    name: { id: 'Senja Kopi', en: 'Coffee Dusk' },
    description: {
      id: 'Tema eksklusif Monthly Pass: cokelat kopi & jingga senja.',
      en: 'Exclusive Monthly Pass theme: coffee brown & dusk orange.',
    },
    css: {
      '--c-bg': '#1b120d',
      '--c-panel': 'rgba(43, 28, 20, 0.93)',
      '--c-panel-solid': '#2b1c14',
      '--c-panel-edge': '#6b3f22',
      '--c-border': '#e0874a',
      '--c-border-soft': 'rgba(224, 135, 74, 0.45)',
      '--c-accent': '#ff9f5a',
      '--c-accent-strong': '#ffc08a',
      '--c-accent-ink': '#2e1405',
      '--c-text': '#fff1e4',
      '--c-muted': '#d9b9a0',
    },
    lightTint: 0xffa860,
  },
  {
    id: 'malam_hujan',
    name: { id: 'Malam Hujan', en: 'Rainy Night' },
    description: {
      id: 'Tema eksklusif Monthly Pass: biru hujan & lampu kuning hangat.',
      en: 'Exclusive Monthly Pass theme: rainy blue & warm yellow lamps.',
    },
    css: {
      '--c-bg': '#0a1118',
      '--c-panel': 'rgba(18, 30, 42, 0.93)',
      '--c-panel-solid': '#121e2a',
      '--c-panel-edge': '#2d4a63',
      '--c-border': '#6fa3c7',
      '--c-border-soft': 'rgba(111, 163, 199, 0.45)',
      '--c-accent': '#f6c453',
      '--c-accent-strong': '#ffd97e',
      '--c-accent-ink': '#2b1f02',
      '--c-text': '#eaf3fb',
      '--c-muted': '#a3b9cb',
    },
    lightTint: 0xffd27a,
  },
  {
    id: 'festival_bunga',
    category: 'lingkungan',
    name: { id: 'Festival Bunga', en: 'Flower Festival' },
    description: { id: 'Kelopak bunga beterbangan dan warna-warna cerah.', en: 'Drifting petals and bright colors.' },
    css: {
      '--c-bg': '#20111d',
      '--c-panel': 'rgba(59, 32, 50, 0.93)',
      '--c-panel-solid': '#3b2032',
      '--c-panel-edge': '#804764',
      '--c-border': '#d477a1',
      '--c-border-soft': 'rgba(212, 119, 161, 1)',
      '--c-accent': '#ff8fc0',
      '--c-accent-strong': '#ffb6d6',
      '--c-accent-ink': '#26151d',
      '--c-text': '#fff2f8',
      '--c-muted': '#b4a5af',
    },
    lightTint: 0xffc6e0,
    world: { grade: { saturation: 0.4, brightness: 0.1 }, particles: 'petals', flicker: 0.85 },
    panelImage: 'season/festival_bunga/panel.jpg',
    panelVeil: 0.3,
  },
  {
    id: 'musim_salju',
    category: 'lingkungan',
    name: { id: 'Musim Salju', en: 'Snowy Season' },
    description: { id: 'Salju turun pelan di angkringan yang hangat.', en: 'Snow falls softly over a warm angkringan.' },
    css: {
      '--c-bg': '#0f1823',
      '--c-panel': 'rgba(30, 46, 63, 1)',
      '--c-panel-solid': '#1e2e3f',
      '--c-panel-edge': '#466882',
      '--c-border': '#76afd5',
      '--c-border-soft': 'rgba(118, 175, 213, 0.62)',
      '--c-accent': '#8fd3ff',
      '--c-accent-strong': '#b6e2ff',
      '--c-accent-ink': '#152026',
      '--c-text': '#f2f8ff',
      '--c-muted': '#a4acb6',
    },
    lightTint: 0xffe2b0,
    world: {
      grade: { brightness: 0.05, saturation: -0.2, hue: -10 },
      overlay: { color: '#bcd7ff', alpha: 0.21 },
      particles: 'snow',
    },
  },
] as const satisfies readonly SeasonThemeInput[];

export type SeasonThemeId = (typeof SEASON_THEMES)[number]['id'];
