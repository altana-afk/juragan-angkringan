# Handover: Toko Dinamis (penawaran & bundle tanpa deploy)

> Untuk dikerjakan di Claude Code. Baca dokumen ini sampai habis sebelum mengubah kode.
> Repo: `altana-afk/juragan-angkringan`, branch `main` (commit dasar `176117d`, versi 0.27.0).
> Pemilik: Altana (bukan programmer profesional). Komunikasi & komentar kode dalam **bahasa Indonesia**.

## 1. Tujuan

Altana ingin menambah/mengubah/mematikan **penawaran toko** dari **halaman admin**, tanpa mengubah kode dan tanpa
deploy GitHub. Contoh penawaran pertama:

| Penawaran | Harga | Isi | Batas |
| --- | --- | --- | --- |
| StarterPack | Rp15.000 (QRIS) | 100 diamond, Rp500.000 uang kas, Booster Income Pass 1 hari, Booster Customers Pass 1 hari | 1× per akun |
| MegaBonus | Rp149.000 (QRIS) | 1000 diamond, Rp8.000.000 uang kas, Booster Income/Customers/Storage Pass masing-masing 7 hari | 1× per akun |

Keduanya dibuat lewat migrasi sebagai **nonaktif**; Altana menyalakannya sendiri dari admin.

## 2. Keputusan yang sudah diambil

1. **Sumber kebenaran = D1** (Worker `server/payments`). Game hanya menampilkan apa yang dikirim server.
2. **Harga & isi selalu dibaca server saat pesanan dibuat**, lalu **dibekukan di pesanan** (snapshot JSON). Mengubah
   penawaran tidak mengubah pesanan yang sudah ada/dibayar.
3. **Wajib login** untuk membeli penawaran (isi masuk akun, bisa dipulihkan di perangkat lain).
4. **Batas beli dijaga database** (kunci unik / hitungan dalam transaksi), bukan oleh tombol di UI.
5. Isi paket hanya dari jenis yang **sudah ada**: `diamonds`, `cash`, `booster` (kind + hari), `item` (id + qty),
   `theme` (tema yang sudah ada di game). **Tema yang benar-benar baru tetap butuh deploy** (aset di `public/`).
6. Harga bisa **QRIS (Rupiah)** atau **diamond**. Penawaran diamond tidak lewat Midtrans dan bisa jalan sekarang.
7. Saat `PURCHASES_ENABLED=false` (Midtrans belum aktif) penawaran QRIS tetap tampil dengan tombol "Segera hadir";
   penawaran diamond tetap bisa dibeli.

## 3. Arsitektur yang sudah ada (pelajari dulu)

| Bagian | File | Catatan |
| --- | --- | --- |
| Katalog produk statis | `server/payments/src/catalog.ts` (`SERVER_PRODUCTS`), `src/config/premiumConfig.ts` (`PRODUCTS`) | Produk tetap (diamond pack, Pass, tema, booster permanen, Monthly Pass) **tidak diubah**. Penawaran adalah sistem terpisah. |
| Pesanan QRIS | `server/payments/src/service.ts` (`createOrder`, `fulfil`, `handleNotification`, `reconcile`) | `fulfil` memanggil `repo.markPaidAndGrant`. Pola stamp + `COALESCE` untuk idempotensi. |
| Hibah diamond | tabel `diamond_grants` (+ `account_credited_at`) | Pola "server mencatat hibah → dompet akun mengkredit sekali". **Tiru pola ini** untuk isi penawaran. |
| Dompet akun | `server/payments/src/account.ts` (`AccountService.run`, `parseState`, `commitAccount`) | Operasi idempoten dengan `idempotencyKey`, versi baris, stamp. |
| Aturan operasi bersama (game & server) | `src/premium/ops.ts` (`runOp`, `parseOp`, `opKey`, `OpOutcome`) | Contoh hadiah berisi kas: `mp_claim` → `grantMpReward` mengembalikan `cash` di outcome. |
| Efek ke save (sekali) | `src/premium/PremiumService.ts` (`applyEffect`, `appliedOps`) | Uang kas masuk save lewat `applyEffect` dengan pencatatan `appliedOps` (tidak dobel). |
| Booster Pass | `src/premium/profile.ts` (`activateBoosterPass`, batas 30 hari ke depan) | Isi booster di paket memakai fungsi ini. |
| UI toko | `src/ui/premium/PremiumStorePanel.ts` (tab `themes`/`diamonds`/`pass`/`monthly`, `priceButton`, `buy`, `openQrisModal`) | Tambah tab/bagian "Penawaran". |
| Klien pembayaran | `src/premium/payments/PaymentClient.ts` (`PaymentSync`, `purchasesOpen`, `syncTime`) | Tambah pengambilan daftar penawaran. |
| Halaman admin | `server/payments/src/admin.ts`, `adminPage.ts`, rute `/v1/admin/*` di `worker.ts`, log `admin_log` | Tambah tab "Penawaran". Token `ADMIN_TOKEN`. |
| Migrasi D1 | `server/payments/migrations/0001…0005` | Migrasi baru = **`0006_shop_offers.sql`**. Tambahkan juga ke setup `tests/paymentsD1.test.ts` dan `tests/` lain yang membaca migrasi. |
| Rate limit | `RATE_LIMITS` di `worker.ts`, `repo.hitRateLimit` | Pakai untuk rute baru. |

## 4. Rancangan

### 4.1 Tabel (migrasi `0006_shop_offers.sql`)

```sql
CREATE TABLE IF NOT EXISTS shop_offers (
  id           TEXT PRIMARY KEY,            -- 'starter_pack' (huruf kecil, angka, _)
  name         TEXT NOT NULL,               -- JSON {"id":"...","en":"..."}
  description  TEXT NOT NULL,               -- JSON {"id":"...","en":"..."}
  price_kind   TEXT NOT NULL CHECK (price_kind IN ('idr','diamonds')),
  price        INTEGER NOT NULL CHECK (price > 0),
  contents     TEXT NOT NULL,               -- JSON array isi paket (lihat 4.2)
  limit_per_account INTEGER,                -- NULL = tanpa batas; 1 = sekali
  starts_at    INTEGER,                     -- ms, NULL = langsung
  ends_at      INTEGER,                     -- ms, NULL = tanpa akhir
  badge        TEXT,                        -- mis. "Hemat 70%" (JSON 2 bahasa)
  art          TEXT,                        -- nama ikon dari src/ui/premium/art.ts
  sort         INTEGER NOT NULL DEFAULT 0,
  active       INTEGER NOT NULL DEFAULT 0,
  version      INTEGER NOT NULL DEFAULT 1,  -- naik setiap diubah admin
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL
);

-- Setiap pembelian yang LUNAS (QRIS) atau berhasil (diamond).
CREATE TABLE IF NOT EXISTS offer_purchases (
  purchase_id  TEXT PRIMARY KEY,            -- order_id QRIS, atau 'D-<idemKey>' untuk diamond
  uid          TEXT NOT NULL,
  offer_id     TEXT NOT NULL,
  offer_version INTEGER NOT NULL,
  contents     TEXT NOT NULL,               -- snapshot isi saat dibeli
  price_kind   TEXT NOT NULL,
  price        INTEGER NOT NULL,
  purchased_at INTEGER NOT NULL,
  credited_at  INTEGER                      -- NULL = belum masuk dompet akun (pola diamond_grants)
);
CREATE INDEX IF NOT EXISTS idx_offer_purchases_uid ON offer_purchases (uid, offer_id);
```

Pesanan QRIS untuk penawaran tetap di `payment_orders` dengan `product_id = 'offer:<id>'`. Tambahkan kolom
`offer_snapshot TEXT` (ALTER TABLE) berisi `{id, version, price, contents}` saat pesanan dibuat. `fulfil` memakai
snapshot ini, **bukan** isi penawaran terbaru.

Seed StarterPack & MegaBonus di migrasi yang sama dengan `active = 0` (`INSERT OR IGNORE`).

### 4.2 Format isi paket (`contents`)

```json
[
  { "kind": "diamonds", "amount": 100 },
  { "kind": "cash", "amount": 500000 },
  { "kind": "booster", "booster": "income", "days": 1 },
  { "kind": "booster", "booster": "customers", "days": 1 },
  { "kind": "item", "item": "lucky_box", "qty": 1 },
  { "kind": "theme", "themeId": "senja_kopi" }
]
```

Buat modul bersama **`src/premium/offers.ts`** (dipakai game, server, dan admin):
- tipe `OfferContent`, `OfferDef`, `OfferView`;
- `validateContents(x): string[]` (daftar masalah dalam bahasa Indonesia): `amount`/`qty`/`days` bilangan bulat > 0
  dalam batas wajar (diamond ≤ 100.000, kas ≤ 1.000.000.000, hari ≤ 30, qty ≤ 100), `booster` ∈ `BOOSTER_PASS_KINDS`,
  `item` ∈ `ITEM_IDS`, `themeId` ada di `THEMES`, minimal 1 isi, maksimal 12;
- `contentLabel(c)` untuk UI (pakai `tr()`; tambahkan terjemahan EN di `src/i18n/en/`).

### 4.3 Alur beli

**QRIS (`price_kind = 'idr'`)**
1. `POST /v1/orders { productId: 'offer:starter_pack', idempotencyKey }`. Di `service.createOrder`:
   penawaran harus aktif & dalam masa tayang, `purchasesOpen`, batas belum habis
   (`COUNT(offer_purchases) + pesanan pending yang belum kedaluwarsa < limit`), lalu simpan `offer_snapshot`.
   Pesanan pending yang sama dipakai ulang (seperti produk sekali-beli sekarang).
2. Midtrans lunas → `fulfil` → dalam **satu batch atomik**: tandai lunas + `INSERT OR IGNORE INTO offer_purchases`
   dari snapshot. Jika batas sudah penuh saat lunas (balapan dua perangkat), **tetap catat** (uang sudah masuk) dan
   tulis ke log agar admin bisa refund. Jangan menolak pembayaran yang sah.

**Diamond (`price_kind = 'diamonds'`)**
- Operasi akun baru `{ type: 'offer_buy', offerId }` di `src/premium/ops.ts`. Server membaca penawaran (ctx berisi
  penawaran & jumlah pembelian), cek batas, potong diamond, beri isi, dan catat `offer_purchases` dalam commit yang
  sama (perluas `AccountCommit` seperti `mpClaim`). Mode tamu: **tolak** (wajib login).

**Mengkredit isi ke dompet (QRIS)**
- Catatan pola lama: `diamond_grants` dikredit otomatis di dalam **setiap** `AccountService.run`
  (`repo.uncreditedGrants` → `creditedGrants` di commit, `server/payments/src/account.ts` ±baris 107–142).
  Untuk penawaran pakai operasi akun eksplisit `{ type: 'offer_claim', purchaseId }`, karena **uang kas harus
  kembali sebagai outcome** agar game bisa memasukkannya ke save; panggil otomatis setelah pembayaran lunas dan saat
  dompet dimuat/dipulihkan (`PaymentClient` → `doAttach`/restore). Server: isi pembelian yang `credited_at IS NULL` → kredit diamond, item,
  booster (`activateBoosterPass`, abaikan batas 30 hari bila perlu, catat di log booster), tema (entitlement), set
  `credited_at` dengan pola stamp yang sama. Outcome membawa `cash` → game memasukkan uang kas ke save **sekali**
  lewat `applyEffect` + `appliedOps`.
- Uang kas masuk ke **permainan yang sedang dimainkan** di perangkat itu (sama seperti hadiah kas Monthly Pass).
  Tulis ini jelas di deskripsi penawaran & dokumentasi.

### 4.4 API

| Rute | Siapa | Isi |
| --- | --- | --- |
| `GET /v1/offers` | publik (opsional login) | Penawaran aktif & dalam masa tayang: nama, deskripsi, harga, isi, badge, sisa batas untuk akun itu bila login, `purchasesOpen` |
| `POST /v1/orders` | login | Sudah ada; terima `offer:<id>` |
| `POST /v1/account/ops` | login | Op baru `offer_buy`, `offer_claim` |
| `GET /v1/admin/offers` | admin | Semua penawaran + jumlah terjual + pendapatan |
| `POST /v1/admin/offers` | admin | Buat/ubah (validasi `validateContents`, naikkan `version`, catat `admin_log`) |
| `POST /v1/admin/offers/:id/active` | admin | Nyalakan/matikan |
| `GET /v1/admin/offers/:id/buyers` | admin | Daftar pembeli |

Jangan izinkan **hapus** penawaran yang sudah pernah dibeli (cukup nonaktifkan); pembelian lama merujuknya.

### 4.5 UI game (`PremiumStorePanel.ts`)

- Tab/bagian baru **"Penawaran"** paling depan bila ada penawaran aktif (kalau tidak ada, sembunyikan).
- Kartu: ikon, nama, badge, daftar isi (ikon + label), harga (Rupiah atau 💎), sisa waktu (bila `ends_at`), status
  ("Sudah dibeli", "Sisa 1×", "Segera hadir" saat QRIS ditutup), tombol beli. Tamu: ajakan masuk akun.
- Data diambil saat toko dibuka (`GET /v1/offers`) dengan cache singkat; gagal memuat → sembunyikan bagian, jangan
  merusak tab lain.
- Ikuti instruksi proyek: **desain bersih, rapi, tidak ramai di ponsel; versi desktop relevan**. Semua warna pakai
  variabel tema (`--c-*`, `--c-btn-*`), jangan warna tetap.
- QRIS: pakai `openQrisModal` yang sudah ada. Setelah lunas → `reconnect`/klaim otomatis → notifikasi isi diterima.

### 4.6 Halaman admin (`adminPage.ts`)

Tab baru **"Penawaran"**: tabel penawaran (aktif, harga, terjual, pendapatan, masa tayang), tombol aktif/nonaktif,
formulir buat/ubah (ID, nama & deskripsi 2 bahasa, jenis harga, harga, batas per akun, mulai/berakhir dalam WIB,
badge, urutan, ikon) dan **editor isi paket** (baris: jenis → nilai), pratinjau kartu, daftar pembeli. Validasi
di server; tampilkan pesan masalahnya.

## 5. Keamanan (wajib)

- Harga, isi, batas, masa tayang **hanya** dari server. Klien hanya mengirim `offerId`.
- Snapshot isi di pesanan; `fulfil` & klaim memakai snapshot.
- Semua kredit idempoten (stamp, `INSERT OR IGNORE`, `credited_at IS NULL`).
- Notifikasi Midtrans: aturan yang sudah ada (tanda tangan, nominal = harga snapshot, `purchases_closed`).
- Rate limit untuk `GET /v1/offers` (per IP) dan pembelian.
- Hapus akun (`deleteAccountData`): `offer_purchases` termasuk **catatan keuangan** → anonimkan/pertahankan seperti
  `payment_orders`, jangan dihapus.

## 6. Tes yang harus ditambah

- `src/premium/offers.ts`: validasi isi (kasus valid & tiap jenis salah).
- Server (Memory **dan** D1, `tests/payments*.test.ts`):
  - pesanan `offer:` untuk penawaran nonaktif / belum mulai / sudah berakhir / batas habis → ditolak;
  - snapshot: ubah isi setelah pesanan dibuat → yang diberikan tetap isi lama;
  - lunas → `offer_purchases` tercatat sekali walau notifikasi datang 2×;
  - `offer_claim` mengkredit sekali (panggil 2×, dua perangkat);
  - `offer_buy` diamond: saldo kurang, batas 1×, klik ganda (idempotensi);
  - balapan dua perangkat saat batas 1 → pembayaran kedua tetap dicatat + log.
- Game: uang kas dari `offer_claim` masuk save sekali (muat ulang tidak menggandakan).
- Admin: buat/ubah/aktifkan, validasi ditolak dengan pesan jelas, log tercatat.
- `tests/i18n.test.ts` harus tetap lulus (semua `tr()` punya terjemahan EN, tanpa key yatim).
- Jalankan `npm run check` (typecheck + 1000+ tes + build). Semua harus lulus sebelum push.

## 7. Langkah kerja yang disarankan (commit per langkah)

1. `src/premium/offers.ts` + tes validasi.
2. Migrasi 0006 + repo (Memory & D1) + tes repo.
3. Server: `GET /v1/offers`, pesanan `offer:`, `fulfil`, op `offer_buy` & `offer_claim` + tes.
4. Admin: API + tab Penawaran + tes.
5. Game: klien, tab Penawaran di toko, klaim otomatis, efek kas + tes. Cek tampilan ponsel (390×844) & desktop.
6. Dokumentasi `docs/premium/TOKO-DINAMIS.md` (cara membuat penawaran dari admin), changelog **0.28.0**,
   `docs/PROGRESS.md`.
7. Deploy: push `main` (game) **dan** `cd server/payments && npm run deploy:production` (migrasi 0006 + Worker).
   Produksi & biaya butuh persetujuan Altana; sandbox boleh.

## 8. Hal yang perlu diperhatikan

- Altana bekerja di Windows (`D:\Ada proyek\juragan-angkringan`), pakai PowerShell. Pastikan dia di branch `main`
  (`git branch`) sebelum `git pull`. Pernah salah branch (`ccr-…`).
- Midtrans produksi **belum aktif** (`PURCHASES_ENABLED = "false"` di `[env.production]`). Penawaran QRIS akan tampil
  "Segera hadir" sampai aktif.
- Season Monthly Pass 1 mulai 14 Des 2026 (sudah berjalan). Jangan ubah `MONTHLY_SEASON.epochMs`.
- Jangan baca/stage `.env` atau `.env.local`. Jangan menaruh rahasia di frontend.
- Dokumen proyek terkait: `docs/premium/RENCANA-0.27.md`, `AKUN-CLOUD-SAVE.md`, `BOOSTER-PASS.md`,
  `MONTHLY-PASS.md`, `HADIAH-SEASON.md`, `ADMIN.md`.

## 9. Prompt pembuka untuk Claude Code

```
Baca docs/premium/HANDOVER-TOKO-DINAMIS.md sampai habis, lalu periksa file yang disebut di bagian 3.
Kerjakan langkah 1–6 di bagian 7 berurutan, satu commit per langkah, jalankan npm run check setiap langkah.
Jelaskan ke saya dalam bahasa Indonesia yang sederhana. Tanyakan dulu sebelum deploy produksi.
```
