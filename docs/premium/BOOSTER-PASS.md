# Booster Pass (0.27.0)

Dokumen ini menjelaskan Booster Pass **sementara** (Diamond Shop) dan **permanen** (Toko Premium > Angkringan Pass),
cara efeknya dijumlahkan, dan di mana kodenya. Bagian akun & cloud save ada di [`AKUN-CLOUD-SAVE.md`](AKUN-CLOUD-SAVE.md),
Monthly Pass di [`MONTHLY-PASS.md`](MONTHLY-PASS.md).

## 1. Ringkasan

| Jenis | Tempat beli | Bayar | Lama | Disimpan di |
| --- | --- | --- | --- | --- |
| Booster Income / Customers / Storage Pass | Diamond Shop | 50 / 145 / 320 diamond (1 / 3 / 7 hari) | Hari **dunia nyata**, jam server | Dompet akun (`boosters.until`) atau profil tamu |
| Booster … Pass — Permanent | Toko Premium > Angkringan Pass | QRIS: Income Rp49.000, Customers Rp49.000, Storage Rp79.000 | Selamanya | Entitlement server (`entitlements`) |

Booster tetap berjalan saat game ditutup karena waktunya dihitung dari jam server, bukan hari game.

## 2. Efek (dikonfigurasi di `src/config/premiumConfig.ts`)

| Sumber | Pendapatan | Rombongan | Hadiah harian | Porsi gratis/menu | Gudang | Porsi/masak | Kepuasan hujan & panas |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Income (sementara) | +20% | | +5% | +5 | | | |
| Customers (sementara) | | +20% | +5% | +5 | | | |
| Storage (sementara) | | | | | +25% | +20% | +5 |
| Income (permanen) | +20% | | +15% | +5 | | | |
| Customers (permanen) | | +20% | +15% | +5 | | | |
| Storage (permanen) | | | | | +150% | +20% | +10 |
| Angkringan Pass | `PASS_EFFECTS` | | | | | | |

Tabel: `BOOSTER_PASS_EFFECTS`, `PERMANENT_BOOSTER_EFFECTS`, `PASS_EFFECT_SET`. Ubah angka di sana saja.

## 3. Aturan penumpukan (stacking)

- **Dijumlahkan dari nilai dasar** (`src/premium/modifiers.ts`, `effectTotal`). Contoh rombongan: Pass +X% + permanen
  +20% + sementara +20% = 1 + X + 0,2 + 0,2, **bukan** dikali berantai.
- Booster sejenis **tidak dobel**: membeli Income 1 hari dua kali = 2 hari, efek tetap +20%.
- Perpanjangan dihitung dari `max(sekarang, berakhir)` dan dibatasi 30 hari ke depan (`BOOSTER_PASS_MAX_AHEAD_MS`).
- Permanen + sementara sejenis **boleh** dijumlahkan (dua sumber berbeda).
- **Booster yang habis di tengah hari game tetap aktif sampai hari itu selesai** (K8): saat hari dimulai, daftar booster
  aktif disalin ke `state.premium.dayBoosters`; di hari yang sama daftar hanya bisa bertambah.
- Gudang: bonus = `floor(kapasitas dasar × total bonus gudang)` ditambah ke kapasitas dasar (500 + upgrade, K7).
- Porsi gratis: tiap sumber punya **catatan klaim** sendiri (`premium.stockDays[sumber]`, Pass tetap `passStockDay`),
  jadi stok gratis tidak diberikan dua kali walau game dimuat ulang.

## 4. Booster lama (K3)

Booster hari game 0.26.x tidak dijual lagi. Item `booster_customer` / `booster_revenue` yang masih ada di inventaris
dipakai sebagai **Booster Pass 1 hari** (24 jam nyata). Booster lama yang sedang aktif di save tetap berjalan sampai
hari gamenya selesai (`LEGACY_BOOSTER_EFFECTS`). Permintaan operasi `'booster'` dari versi lama dibaca server sebagai
`booster_pass` 1 hari.

## 5. Alur pembelian

**Sementara (diamond):** `DiamondShopPanel` → `PremiumService.buyBoosterPass(kind, days)` → operasi akun
`{type:'booster_pass', kind, days}` (kunci idempotensi) → `runOp` di server: aktifkan dulu, lalu potong diamond (tidak
bisa dikembalikan setelah aktif) → snapshot dompet → game memperbarui `dayBoosters`. Mode tamu memakai aturan yang
sama di profil perangkat.

**Permanen (QRIS):** Toko Premium → pesanan `perm_booster_*` → Midtrans → notifikasi server → entitlement. Produk
sekali-beli: pesanan kedua ditolak bila sudah dimiliki; QR yang masih aktif dipakai ulang. Dipulihkan lewat
"Pulihkan pembelian" dan ikut ke semua perangkat yang login.

## 6. UI

- Diamond Shop: kartu per booster dengan tombol 1 / 3 / 7 hari (harga diamond), keterangan efek, sisa waktu, dan
  strip **Booster aktif** (sementara, permanen, Pass). Diperbarui tiap 30 detik.
- Toko Premium > Angkringan Pass: bagian **Booster Pass Permanen**.
- Ponsel: kartu satu kolom, tombol durasi 3 kolom setinggi 44px. Desktop: grid otomatis.

## 7. File

`src/config/premiumConfig.ts`, `src/premium/{modifiers,profile,ops,effects,freeStock,PremiumService}.ts`,
`src/systems/{EconomySystem,CookingSystem,SalesSystem}.ts`, `src/core/{GameActions,GameContext,GameState}.ts`,
`src/ui/premium/{DiamondShopPanel,PremiumStorePanel,DailyRewardPanel}.ts`, `server/payments/src/{account,catalog,service}.ts`.

## 8. Test

`tests/monthlyPass.test.ts` (perpanjangan, batas 30 hari, penjumlahan efek, booster habis di tengah hari, gudang &
cuaca, voucher), `tests/premium.test.ts` (beli lewat game, hadiah harian dengan bonus), `tests/payments*.test.ts`.
