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
 */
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
  };
  readonly lightTint: number;
}

export const SEASON_THEMES = [
  // ---- Season 1
  {
    id: 'senja_kopi',
    name: { id: 'Senja Kopi', en: 'Coffee Dusk' },
    description: { id: 'Tema eksklusif Monthly Pass: cokelat kopi & jingga senja.', en: 'Exclusive Monthly Pass theme: coffee brown & dusk orange.' },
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
    description: { id: 'Tema eksklusif Monthly Pass: biru hujan & lampu kuning hangat.', en: 'Exclusive Monthly Pass theme: rainy blue & warm yellow lamps.' },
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

  // ---- Season 2 (contoh, hapus tanda komentar & ubah sesukamu)
  // {
  //   id: 'pasar_malam',
  //   name: { id: 'Pasar Malam', en: 'Night Market' },
  //   description: { id: 'Tema eksklusif Monthly Pass: merah lampion & ungu malam.', en: 'Exclusive Monthly Pass theme: lantern red & night purple.' },
  //   css: { ...11 warna seperti di atas... },
  //   lightTint: 0xff7a5c,
  // },
] as const satisfies readonly SeasonThemeInput[];

export type SeasonThemeId = (typeof SEASON_THEMES)[number]['id'];
