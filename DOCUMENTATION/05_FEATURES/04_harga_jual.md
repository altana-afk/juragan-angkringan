# Harga Jual (di tempat & online)

> Bagian dari [05_FEATURES](README.md) · audit 2026-11-30 · versi 0.24.0. Status narasi: **VERIFIED** (diperiksa dari source code yang dirujuk di bawah).

## 1. Tujuan fitur (penjelasan sederhana)

Pemain boleh mengatur harga jual setiap menu. Harga lebih mahal dari "harga wajar" membuat pelanggan kurang berminat dan kurang puas; lebih murah membuat lebih laku tapi untung tipis.

## 2. Cara pemain menggunakannya

Di panel Persiapan, tiap menu punya tombol −/+ harga dan label penilaian (mis. "Wajar"). Harga khusus pesanan online diatur di panel Pesanan.

## 3. Cara kerja di dalam kode (penjelasan teknis)

`setPrice()` (src/systems/PricingSystem.ts:67) membulatkan ke Rp500 dan membatasi 50–200% harga wajar (`salePrice` di recipes.json). `priceAppealFactor()` (baris 51) dipakai DemandSystem untuk minat, `overpricePenalty()` (baris 56) dipakai SalesSystem untuk kepuasan. `onlinePriceOf()`/`setOnlinePrice()` mengatur harga online (null = ikut harga di tempat). Pintu masuk UI: `ctx.actions.setPrice()` & `setOnlinePrice()`.

## 5. Data yang dipakai & dihasilkan

`state.prices: Record<recipeId, Rupiah>` dan harga online di `state.online` (lihat 09a).

## 6. Hubungan dengan sistem lain

Permintaan & Penjualan (minat, kepuasan), Pesanan online (minat pembeli online `onlinePriceAppeal`).

## 7. UI & aset terkait

`KitchenPanel` (stepper harga), `OnlineOrderPanel`.

## 8. Kondisi normal, kondisi gagal, dan pengecualian

Harga di luar batas otomatis dipotong ke batas, bukan ditolak.

## 9. Potensi bug & risiko perubahan

Mengubah `PRICE_RULES` mengubah keseimbangan ekonomi seluruh game.

## 10. Lampiran teknis (otomatis dari source)

### File yang mengimplementasikan

| File | Baris | Keterangan | Diimpor oleh |
|---|---|---|---|
| `src/systems/PricingSystem.ts` | 84 | — | BranchSystem, DemandSystem, GameActions, OnlineOrderSystem, SalesSystem, BranchPanel, GuidePanel, KitchenPanel, OnlineOrderPanel, onlinePrices.test (+2) |

### Function utama

| Function | Lokasi | Keterangan (komentar kode) |
|---|---|---|
| `salePriceOf()` | `src/systems/PricingSystem.ts`:23 | — |
| `onlinePriceOf()` | `src/systems/PricingSystem.ts`:28 | Harga untuk pesanan online: harga khusus online jika diatur, selain itu harga di tempat. |
| `setOnlinePrice()` | `src/systems/PricingSystem.ts`:33 | Atur harga online (null = ikut harga di tempat). Batas sama dengan harga di tempat. |
| `priceRatio()` | `src/systems/PricingSystem.ts`:46 | — |
| `priceAppealFactor()` | `src/systems/PricingSystem.ts`:51 | Pengali minat dari rasio harga. |
| `overpricePenalty()` | `src/systems/PricingSystem.ts`:56 | Penalti kepuasan (≤ 0) untuk satu item yang dibeli dengan rasio harga tertentu. |
| `priceBounds()` | `src/systems/PricingSystem.ts`:61 | — |
| `setPrice()` | `src/systems/PricingSystem.ts`:67 | Atur harga jual (dibulatkan ke Rp500 & dibatasi 50–200% harga wajar). |
| `priceVerdict()` | `src/systems/PricingSystem.ts`:78 | Label singkat penilaian harga untuk UI. |

### Pintu masuk dari UI (method `GameActions` yang memakai fitur ini)

| Method | Baris | Alasan perubahan state (`reason`) |
|---|---|---|
| `ctx.actions.setPrice()` | src/systems/GameActions.ts:503 | `atur-harga` |
| `ctx.actions.setOnlinePrice()` | src/systems/GameActions.ts:508 | `harga-online` |

Lihat juga: registry function di [04_FUNCTION_REGISTRY](../04_FUNCTION_REGISTRY/), event di [06_EVENT_SYSTEM.md](../06_EVENT_SYSTEM.md), data di [09_DATA_STRUCTURE.md](../09_DATA_STRUCTURE.md).
