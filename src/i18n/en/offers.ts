/**
 * Terjemahan Inggris untuk Toko Dinamis: penawaran & bundle (0.28.0).
 * Digabung ke EN_STRINGS di strings.ts. Aturan sama: kunci = teks Indonesia persis, placeholder sama.
 */
import type { PluralEntry } from './strings';

export const OFFERS_EN: Readonly<Record<string, string | PluralEntry>> = {
  // premium/offers.ts
  'Uang kas {cash}': '{cash} cash',
  '{name} {days} hari': { one: '{name} {days} day', other: '{name} {days} days', count: 'days' },

  // premium/ops.ts
  'Penawaran butuh koneksi ke server.': 'Offers need a connection to the server.',
  'Penawaran ini sudah tidak tersedia.': 'This offer is no longer available.',
  'Penawaran ini dibayar dengan QRIS.': 'This offer is paid with QRIS.',
  'Batas pembelian penawaran ini sudah habis.': "You've reached the purchase limit for this offer.",
  'Isi penawaran ini sudah diterima.': 'The contents of this offer were already received.',
};
