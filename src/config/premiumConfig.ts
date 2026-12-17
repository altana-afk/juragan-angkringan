/**
 * KONFIGURASI PREMIUM (0.26.0, diperluas 0.27.0): Diamond, Diamond Shop, Booster Pass (sementara & permanen),
 * Hadiah Harian, Angkringan Pass, Toko Premium, hadiah tutorial. Monthly Pass: src/config/monthlyPassConfig.ts.
 *
 * Semua angka yang memengaruhi ekonomi premium ada di file ini. Ubah angka di sini saja,
 * lalu jalankan `npm test` (tests/premium.test.ts memeriksa aturan keseimbangan dasar, mis. tidak ada
 * celah tukar-untung antara Debt Eraser dan Diamond to Cash).
 *
 * Patokan ekonomi (bot uji, lokasi awal): pendapatan Rp200–670 rb/hari, laba bersih Rp40–220 rb/hari,
 * upgrade Rp60 rb–2,5 jt, cabang Rp1,5/3/5 jt. Nilai dasar 1 diamond = Rp5.000 uang kas.
 *
 * Harga Rupiah sungguhan (QRIS) TIDAK dipercaya dari sini oleh server: server pembayaran punya katalog
 * harganya sendiri (server/payments/src/catalog.ts) dan harus disamakan bila diubah.
 */
import { isEnglish, tr } from '../i18n/i18n';
import type { ExclusiveRarity } from './luckyExclusives';
import { SEASON_THEMES, type SeasonThemeCategory, type SeasonThemeId, type SeasonThemeInput, type SeasonWorldInput } from './seasonThemes';

/** Teks dua bahasa dari file konfigurasi season. */
export const pickLang = (t: { readonly id: string; readonly en: string }): string => (isEnglish() ? t.en : t.id);

/** Nilai dasar satu diamond dalam uang kas game (Rupiah game). */
export const DIAMOND_CASH_VALUE = 5_000;

// ---------------------------------------------------------------- Diamond Shop

export interface CashPackDef {
  readonly id: string;
  readonly diamonds: number;
  readonly cash: number;
}

/** Paket tukar diamond → uang kas. Paket besar sedikit lebih untung (bonus 10% / 20%). */
export const CASH_PACKS: readonly CashPackDef[] = [
  { id: 'cash_001', diamonds: 10, cash: 50_000 },
  { id: 'cash_002', diamonds: 50, cash: 275_000 },
  { id: 'cash_003', diamonds: 150, cash: 900_000 },
  { id: 'cash_004', diamonds: 200, cash: 1_300_000 },
  { id: 'cash_005', diamonds: 500, cash: 3_500_000 },
  { id: 'cash_006', diamonds: 1_000, cash: 7_500_000 },
];

export const DIAMOND_SHOP = {
  /**
   * Debt Eraser: harga = sisa utang (pokok + bunga) ÷ nilai ini, dibulatkan ke atas.
   * Sama dengan nilai dasar diamond, jadi "pinjam lalu hapus" tidak lebih untung dari menukar diamond ke kas.
   */
  debtEraserCashPerDiamond: DIAMOND_CASH_VALUE,
  debtEraserMinDiamonds: 5,
  /** Mass Food Stock: tambah porsi untuk setiap menu terbuka (tetap dibatasi kapasitas per menu). */
  massStockPortions: 5,
  massStockDiamonds: 30,
  /** Lucky Box biasa. */
  luckyBoxDiamonds: 25,
  luckyBoxSpecialDiamonds: 100,
} as const;

/** Lucky Box gratis: satu Lucky Box biasa per hari kalender WIB (reset 00.00 WIB, sama dengan Hadiah Harian). */
export const LUCKY_FREE_PER_DAY = 1;

// ---------------------------------------------------------------- Booster lama (hari game)

/**
 * Booster HARI GAME (0.26.x). Sejak 0.27.0 tidak dijual lagi (K3): item `booster_customer` / `booster_revenue`
 * sekarang mengaktifkan Booster Pass waktu nyata 1 hari. Definisi ini hanya dipakai agar booster lama yang masih
 * berjalan di save pemain tetap selesai sesuai hari game-nya.
 */
export type BoosterKind = 'customer' | 'revenue';

export interface BoosterDef {
  readonly kind: BoosterKind;
  /** Tambahan (0,25 = +25%). */
  readonly bonus: number;
}

export const BOOSTERS: Readonly<Record<BoosterKind, BoosterDef>> = {
  customer: { kind: 'customer', bonus: 0.25 },
  revenue: { kind: 'revenue', bonus: 0.15 },
};

// ---------------------------------------------------------------- Booster Pass (0.27.0)

/**
 * Jenis Booster Pass. Versi SEMENTARA dibeli dengan diamond (1/3/7 hari dunia nyata, waktu server) di
 * Diamond Shop; versi PERMANEN dibeli dengan uang asli (QRIS) di Toko Premium > Angkringan Pass.
 */
export type BoosterPassKind = 'income' | 'customers' | 'storage';
export const BOOSTER_PASS_KINDS: readonly BoosterPassKind[] = ['income', 'customers', 'storage'];

/** Durasi paket (hari dunia nyata; 1 hari = 24 jam). */
export type BoosterPassDays = 1 | 3 | 7;
export const BOOSTER_PASS_DAYS: readonly BoosterPassDays[] = [1, 3, 7];
export const BOOSTER_PASS_PRICES: Readonly<Record<BoosterPassDays, number>> = { 1: 50, 3: 145, 7: 320 };
export const REAL_DAY_MS = 86_400_000;
/** Perpanjangan dibatasi: masa aktif paling jauh 30 hari ke depan per jenis. */
export const BOOSTER_PASS_MAX_AHEAD_MS = 30 * REAL_DAY_MS;

/**
 * Efek premium dalam satu bentuk. SEMUA sumber (Angkringan Pass, Booster Pass sementara, Booster Pass permanen)
 * ditulis dengan bentuk ini dan DIJUMLAHKAN (aditif, dari nilai dasar) oleh src/premium/modifiers.ts.
 * Tidak ada perkalian berantai. Ubah angka di sini saja.
 */
export interface EffectSet {
  /** +% pendapatan menu (0,2 = +20%). */
  readonly revenue?: number;
  /** +% peluang rombongan pelanggan datang. */
  readonly customerGroup?: number;
  /** +% hadiah harian. */
  readonly dailyReward?: number;
  /** Porsi gratis per menu terbuka, sekali per hari game (angkringan utama). */
  readonly mainStockPerMenu?: number;
  /** Porsi gratis per menu terbuka untuk tiap cabang yang buka. */
  readonly branchStockPerMenu?: number;
  /** Tambahan batas pesanan online per hari. */
  readonly onlineOrders?: number;
  /** +% kapasitas gudang dari kapasitas dasar (500 + upgrade gudang). */
  readonly storage?: number;
  /** +% porsi maksimum sekali masak dari porsi dasar (40 + upgrade). */
  readonly cookPortions?: number;
  /** + poin kepuasan pelanggan (skala 0–100) saat cuaca hujan atau panas. */
  readonly weatherSatisfaction?: number;
}

/** Booster Pass SEMENTARA (diamond). */
export const BOOSTER_PASS_EFFECTS: Readonly<Record<BoosterPassKind, EffectSet>> = {
  income: { revenue: 0.2, dailyReward: 0.05, mainStockPerMenu: 5 },
  customers: { customerGroup: 0.2, dailyReward: 0.05, mainStockPerMenu: 5 },
  storage: { storage: 0.25, cookPortions: 0.2, weatherSatisfaction: 5 },
};

/** Booster Pass PERMANEN (QRIS). */
export const PERMANENT_BOOSTER_EFFECTS: Readonly<Record<BoosterPassKind, EffectSet>> = {
  income: { revenue: 0.2, dailyReward: 0.15, mainStockPerMenu: 5 },
  customers: { customerGroup: 0.2, dailyReward: 0.15, mainStockPerMenu: 5 },
  storage: { storage: 1.5, cookPortions: 0.2, weatherSatisfaction: 10 },
};

/** Booster lama (hari game) dipetakan ke bentuk efek yang sama. */
export const LEGACY_BOOSTER_EFFECTS: Readonly<Record<BoosterKind, EffectSet>> = {
  customer: { customerGroup: BOOSTERS.customer.bonus },
  revenue: { revenue: BOOSTERS.revenue.bonus },
};

/** Isi Paket Bahan Baku (satuan stok, bukan kemasan). Cukup untuk ±10 porsi menu awal. */
export const INGREDIENT_PACK: Readonly<Record<string, number>> = {
  beras: 8,
  telur: 10,
  tempe: 10,
  tahu: 10,
  minyak: 20,
  bawang: 10,
  cabai: 10,
  kecap: 10,
  teh: 20,
  gula: 20,
  air_minum: 20,
  es_batu: 10,
};
export const INGREDIENT_PACK_DIAMOND_VALUE = 12;

/** Paket Bahan Eksklusif (hadiah Monthly Pass Paid): 2× isi paket biasa + bahan lauk. */
export const INGREDIENT_PACK_PREMIUM: Readonly<Record<string, number>> = {
  ...Object.fromEntries(Object.entries(INGREDIENT_PACK).map(([id, n]) => [id, n * 2])),
  ayam: 10,
  ati_ampela: 10,
  usus: 10,
  kopi: 20,
  susu: 10,
};
export const INGREDIENT_PACK_PREMIUM_DIAMOND_VALUE = 30;

/** Voucher (hadiah Monthly Pass): dipakai sekali saat membeli upgrade / membuka cabang. */
export const VOUCHERS = {
  /** Potongan biaya upgrade angkringan. */
  upgrade: { discount: 0.25, maxCash: 600_000 },
  /** Potongan biaya membuka cabang baru. */
  branch: { discount: 0.3, maxCash: 1_500_000 },
} as const;
export type VoucherKind = keyof typeof VOUCHERS;

/**
 * Item premium. `booster_customer` / `booster_revenue` / `booster_storage` = Booster Pass SEMENTARA 1 hari
 * (waktu nyata) yang belum dipakai. Id dua booster pertama sama dengan 0.26.x supaya item lama tetap terpakai (K3).
 */
export type ItemId =
  | 'booster_customer'
  | 'booster_revenue'
  | 'booster_storage'
  | 'lucky_box'
  | 'lucky_box_special'
  | 'lucky_box_premium'
  | 'ingredient_pack'
  | 'ingredient_pack_premium'
  | 'voucher_upgrade'
  | 'voucher_branch';

export const ITEM_IDS: readonly ItemId[] = [
  'booster_customer',
  'booster_revenue',
  'booster_storage',
  'lucky_box',
  'lucky_box_special',
  'lucky_box_premium',
  'ingredient_pack',
  'ingredient_pack_premium',
  'voucher_upgrade',
  'voucher_branch',
];

/** Item → Booster Pass 1 hari yang diaktifkan saat item dipakai. */
export const BOOSTER_ITEMS: Readonly<Partial<Record<ItemId, BoosterPassKind>>> = {
  booster_customer: 'customers',
  booster_revenue: 'income',
  booster_storage: 'storage',
};

/** Item → voucher yang dipindah ke save saat dipakai. */
export const VOUCHER_ITEMS: Readonly<Partial<Record<ItemId, VoucherKind>>> = {
  voucher_upgrade: 'upgrade',
  voucher_branch: 'branch',
};

export const ITEM_DIAMOND_VALUE: Readonly<Record<ItemId, number>> = {
  booster_customer: BOOSTER_PASS_PRICES[1],
  booster_revenue: BOOSTER_PASS_PRICES[1],
  booster_storage: BOOSTER_PASS_PRICES[1],
  lucky_box: DIAMOND_SHOP.luckyBoxDiamonds,
  lucky_box_special: DIAMOND_SHOP.luckyBoxSpecialDiamonds,
  lucky_box_premium: 150,
  ingredient_pack: INGREDIENT_PACK_DIAMOND_VALUE,
  ingredient_pack_premium: INGREDIENT_PACK_PREMIUM_DIAMOND_VALUE,
  voucher_upgrade: 60,
  voucher_branch: 150,
};

/** Isi Lucky Box. Bobot relatif; hasil diundi dengan benih tetap sehingga muat ulang tidak mengubah hasil. */
export type LuckyPrize =
  | { readonly kind: 'cash'; readonly min: number; readonly max: number; readonly weight: number }
  | { readonly kind: 'diamonds'; readonly min: number; readonly max: number; readonly weight: number }
  | { readonly kind: 'item'; readonly item: ItemId; readonly qty: number; readonly weight: number }
  /** Hadiah khas Lucky Box (src/config/luckyExclusives.ts) dengan kelangkaan ini, yang belum dimiliki. */
  | { readonly kind: 'exclusive'; readonly rarity: ExclusiveRarity; readonly weight: number };

export type LuckyBoxId = 'lucky_box' | 'lucky_box_special' | 'lucky_box_premium';

export const LUCKY_BOX_TABLE: Readonly<Record<LuckyBoxId, readonly LuckyPrize[]>> = {
  lucky_box: [
    { kind: 'cash', min: 60_000, max: 150_000, weight: 40 },
    { kind: 'diamonds', min: 10, max: 30, weight: 25 },
    { kind: 'diamonds', min: 100, max: 300, weight: 5 },
    { kind: 'item', item: 'booster_customer', qty: 1, weight: 15 },
    { kind: 'item', item: 'booster_revenue', qty: 1, weight: 10 },
    { kind: 'item', item: 'ingredient_pack', qty: 1, weight: 10 },
    { kind: 'exclusive', rarity: 'langka', weight: 4 },
    { kind: 'exclusive', rarity: 'sangat_langka', weight: 1 },
  ],
  lucky_box_special: [
    { kind: 'cash', min: 150_000, max: 300_000, weight: 35 },
    { kind: 'cash', min: 550_000, max: 3_000_000, weight: 3 },
    { kind: 'diamonds', min: 25, max: 60, weight: 30 },
    { kind: 'diamonds', min: 400, max: 800, weight: 3 },
    { kind: 'item', item: 'booster_customer', qty: 2, weight: 15 },
    { kind: 'item', item: 'booster_revenue', qty: 2, weight: 10 },
    { kind: 'item', item: 'ingredient_pack', qty: 2, weight: 10 },
    { kind: 'exclusive', rarity: 'langka', weight: 8 },
    { kind: 'exclusive', rarity: 'sangat_langka', weight: 2 },
  ],
  /** Lucky Box Premium (hadiah Monthly Pass Paid). */
  lucky_box_premium: [
    { kind: 'cash', min: 300_000, max: 600_000, weight: 30 },
    { kind: 'cash', min: 1_000_000, max: 4_000_000, weight: 4 },
    { kind: 'diamonds', min: 60, max: 120, weight: 26 },
    { kind: 'diamonds', min: 500, max: 900, weight: 4 },
    { kind: 'item', item: 'booster_storage', qty: 2, weight: 12 },
    { kind: 'item', item: 'ingredient_pack_premium', qty: 1, weight: 12 },
    { kind: 'item', item: 'voucher_upgrade', qty: 1, weight: 8 },
    { kind: 'item', item: 'voucher_branch', qty: 1, weight: 4 },
    { kind: 'exclusive', rarity: 'langka', weight: 10 },
    { kind: 'exclusive', rarity: 'sangat_langka', weight: 4 },
  ],
};

// ---------------------------------------------------------------- Hadiah harian

export interface DailyRewardDef {
  readonly day: number;
  readonly cash?: number;
  readonly diamonds?: number;
  readonly items?: Partial<Record<ItemId, number>>;
}

/** Siklus 7 hari. Hari ke-7 = Lucky Box spesial. Setelah hari ke-7 kembali ke hari 1. */
export const DAILY_REWARDS: readonly DailyRewardDef[] = [
  { day: 1, cash: 50_000 },
  { day: 2, cash: 25_000, items: { ingredient_pack: 1 } },
  { day: 3, cash: 25_000, diamonds: 15 },
  { day: 4, cash: 45_000, items: { booster_customer: 1 } },
  { day: 5, cash: 75_000, items: { ingredient_pack: 1 } },
  { day: 6, diamonds: 25, items: { booster_revenue: 1 } },
  { day: 7, items: { lucky_box_special: 1 } },
];

export const DAILY_RULES = {
  /** Zona waktu reset: Asia/Jakarta (UTC+7, tanpa musim panas). */
  utcOffsetMinutes: 7 * 60,
  /** Jam perangkat dianggap mundur jika lebih awal dari waktu tertinggi yang pernah terlihat dikurangi ini. */
  rollbackToleranceMs: 10 * 60 * 1000,
  historyLimit: 30,
} as const;

// ---------------------------------------------------------------- Angkringan Pass

export const PASS_EFFECTS = {
  /** +45% peluang rombongan pelanggan datang (angkringan utama). */
  customerGroupBonus: 0.45,
  /** +35% dari nilai penjualan menu (di tempat, online, cabang), dicatat sebagai baris terpisah. */
  revenueBonus: 0.35,
  /** +50% hadiah harian. */
  dailyRewardBonus: 0.5,
  /** Porsi gratis per menu terbuka setiap pergantian hari game. */
  mainStockPerMenu: 10,
  branchStockPerMenu: 15,
  /** Tambahan batas pesanan online per hari. */
  onlineOrdersBonus: 12,
} as const;

/** Angkringan Pass dalam bentuk EffectSet (dipakai penjumlahan terpusat di modifiers.ts). */
export const PASS_EFFECT_SET: EffectSet = {
  revenue: PASS_EFFECTS.revenueBonus,
  customerGroup: PASS_EFFECTS.customerGroupBonus,
  dailyReward: PASS_EFFECTS.dailyRewardBonus,
  mainStockPerMenu: PASS_EFFECTS.mainStockPerMenu,
  branchStockPerMenu: PASS_EFFECTS.branchStockPerMenu,
  onlineOrders: PASS_EFFECTS.onlineOrdersBonus,
};

// ---------------------------------------------------------------- Tutorial

export const TUTORIAL_REWARD = { cash: 100_000, diamonds: 30 } as const;

// ---------------------------------------------------------------- Toko Premium (QRIS)

export type ProductKind = 'theme' | 'diamonds' | 'pass' | 'perm_booster' | 'monthly_pass';

export interface ProductDef {
  readonly id: string;
  readonly kind: ProductKind;
  readonly name: string;
  readonly description: string;
  /** Harga Rupiah sungguhan (harus sama dengan katalog server). */
  readonly price: number;
  readonly diamonds?: number;
  readonly bonusDiamonds?: number;
  readonly themeId?: ThemeId;
  /** Booster Pass permanen (kind 'perm_booster'). */
  readonly booster?: BoosterPassKind;
  /** Tidak dijual (didapat dari hadiah, mis. tema eksklusif Monthly Pass). */
  readonly rewardOnly?: boolean;
}

export type ThemeId = 'classic_night' | 'modern_urban' | 'traditional_nusantara' | 'neon_street' | 'premium_gold' | SeasonThemeId;

export const DEFAULT_THEME: ThemeId = 'classic_night';

export const PRODUCTS: readonly ProductDef[] = [
  { id: 'theme_modern_urban', kind: 'theme', themeId: 'modern_urban', name: tr('Modern Urban'), description: tr('Panel abu-abu beton, aksen biru langit, lampu putih kebiruan.'), price: 15_000 },
  { id: 'theme_traditional_nusantara', kind: 'theme', themeId: 'traditional_nusantara', name: tr('Traditional Nusantara'), description: tr('Cokelat sogan & merah bata bermotif, lampu minyak jingga.'), price: 15_000 },
  { id: 'theme_neon_street', kind: 'theme', themeId: 'neon_street', name: tr('Neon Street'), description: tr('Ungu malam, aksen magenta & sian, lampu neon.'), price: 19_000 },
  { id: 'theme_premium_gold', kind: 'theme', themeId: 'premium_gold', name: tr('Premium Gold'), description: tr('Hitam pekat & emas, lampu keemasan.'), price: 25_000 },

  { id: 'diamond_starter', kind: 'diamonds', name: tr('Starter Diamond'), description: tr('Cukup untuk mencoba Diamond Shop.'), price: 15_000, diamonds: 60 },
  { id: 'diamond_small', kind: 'diamonds', name: tr('Small Diamond'), description: tr('Paket kecil dengan bonus.'), price: 29_000, diamonds: 120, bonusDiamonds: 10 },
  { id: 'diamond_medium', kind: 'diamonds', name: tr('Medium Diamond'), description: tr('Pilihan paling seimbang.'), price: 75_000, diamonds: 300, bonusDiamonds: 50 },
  { id: 'diamond_large', kind: 'diamonds', name: tr('Large Diamond'), description: tr('Bonus 25%.'), price: 149_000, diamonds: 600, bonusDiamonds: 150 },
  { id: 'diamond_ultimate', kind: 'diamonds', name: tr('Ultimate Diamond'), description: tr('Bonus terbesar.'), price: 299_000, diamonds: 1_200, bonusDiamonds: 400 },
  { id: 'diamond_ultimate_v2', kind: 'diamonds', name: tr('Ultimate+ Diamond'), description: tr('Bonus lebih besar.'), price: 799_000, diamonds: 5_000, bonusDiamonds: 1_000 },

  { id: 'angkringan_pass', kind: 'pass', name: tr('Angkringan Pass'), description: tr('Keuntungan permanen, tanpa masa berlaku.'), price: 249_000 },

  // 0.27.0: Booster Pass permanen (tambahan, tidak menggantikan Angkringan Pass).
  { id: 'perm_booster_income', kind: 'perm_booster', booster: 'income', name: tr('Booster Income Pass — Permanent'), description: tr('+20% pendapatan menu, +15% hadiah harian, +5 porsi setiap menu. Selamanya.'), price: 49_000 },
  { id: 'perm_booster_customers', kind: 'perm_booster', booster: 'customers', name: tr('Booster Customers Pass — Permanent'), description: tr('+20% rombongan pelanggan, +15% hadiah harian, +5 porsi setiap menu. Selamanya.'), price: 49_000 },
  { id: 'perm_booster_storage', kind: 'perm_booster', booster: 'storage', name: tr('Booster Storage Pass — Permanent'), description: tr('+150% kapasitas gudang, +20% porsi/masak, +10 kepuasan saat hujan & panas. Selamanya.'), price: 79_000 },

  // 0.27.0: Monthly Pass (Paid Track satu season, tanpa perpanjangan otomatis).
  { id: 'monthly_pass', kind: 'monthly_pass', name: tr('Monthly Pass'), description: tr('Membuka Paid Track satu season (30 hari). Tidak diperpanjang otomatis.'), price: 129_000 },

  // Tema eksklusif hadiah Monthly Pass (tidak dijual), dibuat otomatis dari src/config/seasonThemes.ts.
  ...SEASON_THEMES.map(
    (t): ProductDef => ({ id: `theme_${t.id}`, kind: 'theme', themeId: t.id, name: pickLang(t.name), description: pickLang(t.description), price: 0, rewardOnly: true }),
  ),
];

/** Produk Booster Pass permanen per jenis. */
export function permBoosterProduct(kind: BoosterPassKind): ProductDef {
  return PRODUCTS.find((p) => p.kind === 'perm_booster' && p.booster === kind)!;
}

export function productById(id: string): ProductDef | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export interface ThemeDef {
  readonly id: ThemeId;
  readonly name: string;
  /** Tema gratis yang dimiliki semua pemain. */
  readonly free: boolean;
  /** Variabel CSS antarmuka. */
  readonly css: Readonly<Record<string, string>>;
  /** Warna cahaya lampu & api di dunia game (Phaser), 0xRRGGBB. null = warna asli aset. */
  readonly lightTint: number | null;
  /** Warna contoh untuk kartu pratinjau: [panel, tepi, aksen, teks]. */
  readonly swatch: readonly [string, string, string, string];
  /** Tema season (0.27.1): jenis hadiah, tekstur panel, dan efek dunia. */
  readonly category?: SeasonThemeCategory;
  readonly panelImage?: string;
  readonly panelVeil?: number;
  readonly world?: SeasonWorldInput;
  readonly description?: string;
}

/** Ubah masukan seasonThemes.ts (atau draf dari Studio) menjadi tema game. */
export function seasonThemeDef(t: SeasonThemeInput): ThemeDef {
  return {
    id: t.id as ThemeId,
    name: pickLang(t.name),
    free: false,
    css: t.css,
    lightTint: t.lightTint,
    swatch: [t.css['--c-panel-solid'], t.css['--c-border'], t.css['--c-accent'], t.css['--c-text']],
    category: t.category ?? 'tampilan',
    ...(t.panelImage ? { panelImage: t.panelImage, panelVeil: t.panelVeil ?? 0.75 } : {}),
    ...(t.world ? { world: t.world } : {}),
    description: pickLang(t.description),
  };
}

export const THEMES: readonly ThemeDef[] = [
  {
    id: 'classic_night',
    name: tr('Classic Night'),
    free: true,
    css: {},
    lightTint: null,
    swatch: ['#2a1c23', '#c98a46', '#f2b544', '#fff3df'],
  },
  {
    id: 'modern_urban',
    name: tr('Modern Urban'),
    free: false,
    css: {
      '--c-bg': '#11161c',
      '--c-panel': 'rgba(28, 34, 42, 0.92)',
      '--c-panel-solid': '#1c222a',
      '--c-panel-edge': '#3b4654',
      '--c-border': '#7d93ab',
      '--c-border-soft': 'rgba(125, 147, 171, 0.45)',
      '--c-accent': '#5ec2f2',
      '--c-accent-strong': '#8ad6ff',
      '--c-accent-ink': '#062233',
      '--c-text': '#eef4fa',
      '--c-muted': '#a8b6c4',
    },
    lightTint: 0xdfefff,
    swatch: ['#1c222a', '#7d93ab', '#5ec2f2', '#eef4fa'],
  },
  {
    id: 'traditional_nusantara',
    name: tr('Traditional Nusantara'),
    free: false,
    css: {
      '--c-bg': '#1a0f0a',
      '--c-panel': 'rgba(52, 30, 18, 0.93)',
      '--c-panel-solid': '#341e12',
      '--c-panel-edge': '#7a3b1e',
      '--c-border': '#b5542b',
      '--c-border-soft': 'rgba(181, 84, 43, 0.5)',
      '--c-accent': '#e0a13a',
      '--c-accent-strong': '#f2c063',
      '--c-accent-ink': '#2b1305',
      '--c-text': '#fbeedd',
      '--c-muted': '#d3b593',
    },
    lightTint: 0xffb066,
    swatch: ['#341e12', '#b5542b', '#e0a13a', '#fbeedd'],
  },
  {
    id: 'neon_street',
    name: tr('Neon Street'),
    free: false,
    css: {
      '--c-bg': '#0d0a1c',
      '--c-panel': 'rgba(24, 16, 44, 0.92)',
      '--c-panel-solid': '#18102c',
      '--c-panel-edge': '#4a2a7a',
      '--c-border': '#d14bd8',
      '--c-border-soft': 'rgba(209, 75, 216, 0.45)',
      '--c-accent': '#3ee8e0',
      '--c-accent-strong': '#7ff6f0',
      '--c-accent-ink': '#04201f',
      '--c-text': '#f4ecff',
      '--c-muted': '#bba9d9',
    },
    lightTint: 0xd987ff,
    swatch: ['#18102c', '#d14bd8', '#3ee8e0', '#f4ecff'],
  },
  {
    id: 'premium_gold',
    name: tr('Premium Gold'),
    free: false,
    css: {
      '--c-bg': '#0b0907',
      '--c-panel': 'rgba(20, 17, 12, 0.94)',
      '--c-panel-solid': '#14110c',
      '--c-panel-edge': '#4d3c16',
      '--c-border': '#d4af37',
      '--c-border-soft': 'rgba(212, 175, 55, 0.45)',
      '--c-accent': '#e8c25a',
      '--c-accent-strong': '#ffd978',
      '--c-accent-ink': '#2a1f04',
      '--c-text': '#fff7e0',
      '--c-muted': '#cdbb8c',
    },
    lightTint: 0xffd36b,
    swatch: ['#14110c', '#d4af37', '#e8c25a', '#fff7e0'],
  },
  ...SEASON_THEMES.map((t) => seasonThemeDef(t)),
];

export function themeById(id: string): ThemeDef | undefined {
  return THEMES.find((t) => t.id === id);
}

/** Batas riwayat yang disimpan di perangkat. */
/**
 * Dompet akun (server pembayaran): diamond & item pemain yang login disimpan di server supaya sama di semua
 * perangkat. Diamond tamu (belum login) dipindah SEKALI ke akun saat pertama login di perangkat itu, dengan batas
 * ini (diamond tamu tersimpan di perangkat dan bisa diubah orang yang paham teknis, jadi jumlahnya dibatasi).
 */
export const ACCOUNT_RULES = {
  guestImportMaxDiamonds: 300,
  guestImportMaxItemsEach: 5,
  /** Berapa perangkat tamu yang boleh dipindah ke satu akun. */
  guestImportMaxDevices: 3,
  /** Batas waktu pengembalian diamond jika efek di game gagal diterapkan (mis. utang berubah). */
  refundWindowMs: 30 * 60_000,
  /** Batas atas harga Debt Eraser yang diterima server (pengaman angka tidak wajar). */
  debtEraserMaxDiamonds: 1_000_000,
} as const;

export const LEDGER_LIMIT = 200;
export const PAYMENT_HISTORY_LIMIT = 50;
