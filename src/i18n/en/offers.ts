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

  // premium/payments/PaymentClient.ts
  'Penawaran ini dibayar dengan diamond.': 'This offer is paid with diamonds.',

  // premium/PremiumService.ts
  '{name} dibeli: {items}.': '{name} purchased: {items}.',
  'Isi {name} diterima: {items}.': '{name} received: {items}.',
  'Penawaran butuh akun. Masuk ke akun dulu.': 'Offers need an account. Sign in first.',

  // ui/premium/PremiumStorePanel.ts
  Penawaran: 'Offers',
  'Paket terbatas yang berganti dari waktu ke waktu. Harga & isi selalu mengikuti server.': 'Limited bundles that change from time to time. Prices and contents always follow the server.',
  'Uang kas masuk ke permainan yang sedang dimainkan di perangkat ini. Diamond, item, booster, dan tema masuk ke akunmu.':
    'Cash goes into the game currently being played on this device. Diamonds, items, boosters and themes go to your account.',
  'Diamond dipotong dari akunmu setelah server menyetujui pembelian.': 'Diamonds are deducted from your account once the server approves the purchase.',
  'Beli {name} seharga {n} diamond': { one: 'Buy {name} for {n} diamond', other: 'Buy {name} for {n} diamonds', count: 'n' },
  '✓ Sudah dibeli': '✓ Purchased',
  '✓ Batas pembelian tercapai': '✓ Purchase limit reached',
  'Sisa {n}×': '{n}× left',
  'Berakhir dalam {time}': 'Ends in {time}',
};
