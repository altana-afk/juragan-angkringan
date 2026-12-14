import type { MpReward } from './monthlyPassConfig';

/**
 * HADIAH MONTHLY PASS PER SEASON.
 *
 * Setiap season memakai HADIAH DASAR (FREE_TRACK & PAID_TRACK di monthlyPassConfig.ts), lalu level yang kamu tulis
 * di sini MENGGANTI hadiah dasar di level itu. Jadi untuk season baru kamu cukup menulis hadiah spesialnya saja,
 * misalnya dua tema baru di level 30 & 60; 58 level lainnya otomatis memakai hadiah dasar.
 *
 * Season yang tidak ditulis di sini tetap jalan dengan hadiah dasar (tanpa tema baru), jadi game tidak pernah rusak
 * walau kamu lupa mengisi season berikutnya.
 *
 * Jenis hadiah yang bisa dipakai:
 *   { kind: 'cash', amount: 50000 }                      uang kas
 *   { kind: 'diamonds', amount: 100 }                    diamond
 *   { kind: 'item', item: 'lucky_box_premium', qty: 1 }  item (lihat ITEM_IDS di premiumConfig.ts)
 *   { kind: 'theme', themeId: 'senja_kopi' }             tema (buat dulu di seasonThemes.ts)
 *
 * Aturan (diperiksa otomatis oleh `npm test`, pesan kesalahannya menjelaskan apa yang salah):
 *   - level 1–60; level 50 Paid Track adalah Lencana Juragan Bulanan, jangan diganti;
 *   - JANGAN mengubah hadiah season yang SUDAH berjalan: pemain yang sudah mengklaim menerima hadiah lama;
 *   - siapkan season berikutnya sebelum season berjalan berakhir, lalu rilis seperti biasa.
 *
 * Tanggal tiap season: Season 1 mulai di MONTHLY_SEASON.epochMs, setiap season 30 hari.
 * Lihat tanggalnya di halaman admin, tab "Hadiah season".
 */
export interface SeasonPlan {
  /** Nama season yang tampil di panel Monthly Pass. */
  readonly title: { readonly id: string; readonly en: string };
  /** Hadiah Free Track pengganti, per level. */
  readonly free?: Readonly<Partial<Record<number, MpReward>>>;
  /** Hadiah Paid Track pengganti, per level. */
  readonly paid?: Readonly<Partial<Record<number, MpReward>>>;
}

export const SEASON_PLANS: Readonly<Record<number, SeasonPlan>> = {
  1: {
    title: { id: 'Senja & Hujan', en: 'Dusk & Rain' },
    paid: {
      30: { kind: 'theme', themeId: 'senja_kopi' },
      60: { kind: 'theme', themeId: 'malam_hujan' },
    },
  },

  // Contoh Season 2: dua tema baru (buat dulu di seasonThemes.ts) + hadiah Free yang lebih besar di level 60.
  // 2: {
  //   title: { id: 'Pasar Malam', en: 'Night Market' },
  //   paid: {
  //     30: { kind: 'theme', themeId: 'pasar_malam' },
  //     60: { kind: 'theme', themeId: 'fajar_pagi' },
  //   },
  //   free: {
  //     60: { kind: 'diamonds', amount: 300 },
  //   },
  // },
};
