import type { GameState } from '../core/GameState';
import { totalQty } from './InventorySystem';
import { aggregateRequirements, findShortages } from './RecipeSystem';
import type { Catalog } from '../data/catalog';
import { formatRupiah } from '../utils/formatting';
import { loanLimit, BANK_RULES } from './BankSystem';
import { dailyLimit } from './OnlineOrderSystem';
import { tr } from '../i18n/i18n';

/**
 * TUTORIAL INTERAKTIF (0.26.0): mentor yang menemani pemain baru melewati satu siklus usaha penuh.
 *
 * Arsitektur: state machine linear. `state.tutorial` (di save) = indeks langkah aktif, atau TUTORIAL_DONE.
 * - Langkah dengan `done` maju sendiri saat kondisi terpenuhi (pemain benar-benar melakukan aksinya:
 *   membuka panel, memilih menu, membeli bahan, memasak, membuka angkringan, ...).
 * - Langkah tanpa `done` adalah penjelasan; maju saat pemain menekan "Lanjut".
 * - `skip` melompati langkah yang konteksnya sudah lewat (mis. pemain sudah membuka angkringan).
 * - `wait` menahan langkah sampai konteksnya tersedia (mis. Upgrade hanya saat persiapan) tanpa mengunci pemain.
 * Status tiap langkah (selesai / aktif / terkunci) dihitung dari indeks, jadi tidak ada data ganda di save.
 *
 * Deteksi tindakan memakai `TutorialProbe`: state game + elemen UI yang sedang tampil + daftar persiapan dapur.
 * UI (TutorialGuide) membuat probe dari DOM; test membuat probe palsu.
 */

export const TUTORIAL_DONE = 99;

export type TutorialStageId = 'menu' | 'belanja' | 'jualan' | 'laporan' | 'usaha' | 'bank' | 'online' | 'cabang' | 'selesai';

export interface TutorialProbe {
  readonly state: Readonly<GameState>;
  readonly catalog: Catalog;
  /** Elemen UI yang cocok dengan selector sedang tampil. */
  visible(selector: string): boolean;
  /** Daftar persiapan dapur saat ini (resep → porsi). */
  readonly plan: ReadonlyMap<string, number>;
}

export type TutorialStatus = 'selesai' | 'aktif' | 'terkunci';

export interface TutorialStep {
  readonly id: string;
  readonly stage: TutorialStageId;
  /** Judul singkat. */
  readonly title: string;
  /** Instruksi: apa yang harus dilakukan pemain sekarang. */
  readonly instruction: (p: TutorialProbe) => string;
  /** Penjelasan kontekstual (boleh kosong). */
  readonly detail?: (p: TutorialProbe) => string;
  /** Elemen yang disorot (selector CSS, yang pertama tampil dipakai). */
  readonly target?: readonly string[];
  /** Kondisi penyelesaian. Tidak ada = langkah penjelasan, selesai lewat tombol Lanjut. */
  readonly done?: (p: TutorialProbe) => boolean;
  /** Event pemicu yang ditunggu (untuk dokumentasi & debug): mis. 'panel:kitchen', 'state:phase'. */
  readonly trigger: string;
  /** Lewati langkah ini karena konteksnya sudah lewat. */
  readonly skip?: (p: TutorialProbe) => boolean;
  /** Tahan langkah (panduan diperkecil) sampai konteksnya tersedia. Mengembalikan pesan alasan. */
  readonly wait?: (p: TutorialProbe) => string | null;
  /** Batasi tombol bilah aksi lain selama langkah ini. */
  readonly focus?: boolean;
}

export const STAGES: readonly { id: TutorialStageId; label: string }[] = [
  { id: 'menu', label: tr('Menu masakan') },
  { id: 'belanja', label: tr('Membeli bahan') },
  { id: 'jualan', label: tr('Mulai berjualan') },
  { id: 'laporan', label: tr('Laporan harian') },
  { id: 'usaha', label: tr('Upgrade & promosi') },
  { id: 'bank', label: tr('Bank') },
  { id: 'online', label: tr('Pesanan online') },
  { id: 'cabang', label: tr('Cabang') },
  { id: 'selesai', label: tr('Selesai') },
];

// ---------------------------------------------------------------- pembantu kondisi

/** Pemain sudah memasak hari ini (porsi gratis Pass/Diamond tidak dihitung, jadi tutorial masak tetap berjalan). */
const hasProducts = (s: Readonly<GameState>): boolean => Object.values(s.ledger.prepared).some((n) => n > 0);
const hasIngredients = (s: Readonly<GameState>): boolean => Object.values(s.inventory.ingredients).some((b) => totalQty(b) > 0);
const prep = (p: TutorialProbe): boolean => p.state.phase === 'persiapan';
const planOrders = (p: TutorialProbe): { recipeId: string; portions: number }[] => [...p.plan.entries()].filter(([, n]) => n > 0).map(([recipeId, portions]) => ({ recipeId, portions }));

/** Bahan yang masih kurang untuk daftar persiapan (kosong = cukup). */
export function planShortages(p: TutorialProbe): { ingredientId: string; missing: number }[] {
  const orders = planOrders(p);
  if (!orders.length) return [];
  return findShortages(p.state, aggregateRequirements(p.catalog, orders));
}

/** Kebutuhan bahan daftar persiapan: id → { butuh, ada } (untuk daftar periksa di panduan). */
export function planNeeds(p: TutorialProbe): { ingredientId: string; need: number; have: number }[] {
  const req = aggregateRequirements(p.catalog, planOrders(p));
  return Object.entries(req).map(([ingredientId, need]) => ({ ingredientId, need, have: totalQty(p.state.inventory.ingredients[ingredientId]) }));
}

const waitPrep = (p: TutorialProbe): string | null => (prep(p) ? null : tr('Lanjut saat persiapan hari berikutnya.'));
const anyOpen = (p: TutorialProbe, ...sel: string[]): boolean => sel.some((s) => p.visible(s));

// ---------------------------------------------------------------- langkah

export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  // ---- Tahap 1: menu masakan
  {
    id: 'menu.open',
    stage: 'menu',
    title: tr('Buka dapur'),
    instruction: () => tr('Selamat datang, Juragan! Aku Mbok Darmi, mentor angkringanmu. Ketuk tombol Masak untuk membuka Persiapan Dapur.'),
    detail: () => tr('Semua dagangan dimulai dari dapur: kamu memilih menu apa yang mau dijual dan berapa porsi.'),
    target: ['[data-tut="action-kitchen"]'],
    done: (p) => p.visible('.sheet-kitchen'),
    trigger: 'panel:kitchen',
    skip: (p) => !prep(p) || hasProducts(p.state),
    focus: true,
  },
  {
    id: 'menu.pick',
    stage: 'menu',
    title: tr('Pilih menu & porsi'),
    instruction: () => tr('Tekan "+ Tambah" pada satu menu, misalnya Nasi Goreng atau Es Teh, lalu atur jumlah porsinya dengan tombol − / +.'),
    detail: () => tr('Kartu menu menunjukkan perkiraan modal per porsi dan untungnya. Mulailah dengan 5–10 porsi per menu.'),
    target: ['.sheet-kitchen .recipe-grid', '[data-tut="action-kitchen"]'],
    done: (p) => planOrders(p).length > 0,
    trigger: 'kitchen:plan',
    skip: (p) => !prep(p) || hasProducts(p.state),
  },
  {
    id: 'menu.read',
    stage: 'menu',
    title: tr('Bahan & modal'),
    instruction: (p) => {
      const orders = planOrders(p);
      const portions = orders.reduce((s, o) => s + o.portions, 0);
      return tr('Lihat Daftar persiapan: setiap chip bahan menulis "butuh/ada". Makin banyak porsi, makin banyak bahan dan modal. Rencanamu sekarang {portions} porsi.', { portions });
    },
    detail: () => tr('Chip merah berarti bahan belum cukup. Ringkasan di bawah menghitung total porsi, modal, dan potensi penjualan.'),
    target: ['.sheet-kitchen .plan-list', '.sheet-kitchen .panel-footer'],
    trigger: 'ack',
    skip: (p) => !prep(p) || hasProducts(p.state),
  },
  // ---- Tahap 2: membeli bahan
  {
    id: 'shop.open',
    stage: 'belanja',
    title: tr('Pergi belanja'),
    instruction: () => tr('Bahan belum ada di gudang. Tutup dapur (×), lalu ketuk Belanja.'),
    detail: () => tr('Di toko, filter "Dipakai menu" menampilkan bahan untuk daftar persiapanmu.'),
    target: ['[data-tut="action-shop"]', '.sheet-kitchen .modal-close'],
    done: (p) => p.visible('.sheet-shop'),
    trigger: 'panel:shop',
    skip: (p) => !prep(p) || hasProducts(p.state) || (hasIngredients(p.state) && planOrders(p).length > 0 && planShortages(p).length === 0),
    focus: true,
  },
  {
    id: 'shop.buy',
    stage: 'belanja',
    title: tr('Beli bahan yang kurang'),
    instruction: (p) =>
      planOrders(p).length
        ? planShortages(p).length
          ? tr('Tambahkan kemasan bahan yang masih kurang (lihat daftar di bawah), periksa total harga, lalu tekan Beli.')
          : tr('Bahan sudah cukup untuk daftar persiapanmu. Tekan Beli jika keranjang masih berisi, atau tutup toko.')
        : tr('Daftar persiapan kosong (mungkin game dimuat ulang). Beli bahan menu awal: beras, telur, minyak, teh, gula, air minum, es batu.'),
    detail: (p) => tr('Harga bahan berubah setiap hari. Kas kamu sekarang {money}; jangan habiskan semuanya untuk satu menu.', { money: formatRupiah(p.state.player.money) }),
    target: ['.sheet-shop', '[data-tut="action-shop"]'],
    done: (p) => (planOrders(p).length ? planShortages(p).length === 0 && hasIngredients(p.state) : hasIngredients(p.state) && p.state.stats.totalPurchases > 0),
    trigger: 'state:beli-bahan',
    skip: (p) => !prep(p) || hasProducts(p.state),
  },
  {
    id: 'cook.do',
    stage: 'belanja',
    title: tr('Masak'),
    instruction: () => tr('Bahan cukup! Tutup toko, buka Masak lagi, lalu tekan Masak semua. Pelanggan hanya bisa membeli produk yang sudah matang.'),
    detail: () => tr('Produk matang punya umur simpan. Yang tidak laku bisa basi, jadi masak secukupnya.'),
    target: ['.sheet-kitchen .panel-buttons .btn-primary', '[data-tut="action-kitchen"]', '.sheet-shop .modal-close'],
    done: (p) => hasProducts(p.state),
    trigger: 'state:masak',
    skip: (p) => !prep(p),
    focus: true,
  },
  // ---- Tahap 3: mulai berjualan
  {
    id: 'sell.start',
    stage: 'jualan',
    title: tr('Buka angkringan'),
    instruction: () => tr('Stok siap di papan "Siap Dijual". Tutup panel, lalu tekan Buka (Mulai Berjualan).'),
    detail: () => tr('Angkringan buka jam 17.00 sampai 02.00. Kamu masih bisa memasak lagi saat berjualan.'),
    target: ['[data-tut="action-start"]', '.sheet-kitchen .modal-close'],
    done: (p) => p.state.phase !== 'persiapan',
    trigger: 'state:mulai-jualan',
    focus: true,
  },
  {
    id: 'sell.watch',
    stage: 'jualan',
    title: tr('Pelanggan datang'),
    instruction: () => tr('Pelanggan datang berombongan (1–4 orang). Mereka antre, duduk, lalu memesan dari stok di papan Siap Dijual.'),
    detail: () => tr('Kalau menu yang dicari habis, sebagian mau mengganti menu lain, sebagian pergi kecewa. Stok yang pas membuat pelanggan puas dan popularitas naik.'),
    target: ['.stock-board'],
    trigger: 'ack',
    skip: (p) => p.state.phase !== 'berjualan',
  },
  {
    id: 'sell.talk',
    stage: 'jualan',
    title: tr('Interaksi pelanggan'),
    instruction: () => tr('Gelembung "…" di atas pelanggan berarti ia ingin mengobrol. Ketuk untuk mendengar kabar kampung; waktu berhenti selama mengobrol.'),
    detail: () => tr('Pelanggan bernama yang sering dilayani dengan baik makin dekat denganmu dan membuka cerita.'),
    target: ['.stock-board'],
    trigger: 'ack',
    skip: (p) => p.state.phase !== 'berjualan',
  },
  {
    id: 'sell.income',
    stage: 'jualan',
    title: tr('Pendapatan'),
    instruction: () => tr('Setiap pesanan dibayar langsung: angka Kas di kiri atas bertambah. Kamu bisa mempercepat waktu dengan 2× atau 3×.'),
    detail: () => tr('Pendapatan = harga jual × porsi terjual. Modal bahan sudah keluar saat belanja, jadi untung baru terlihat di laporan malam nanti.'),
    target: ['.hud-money', '.speed-group'],
    trigger: 'ack',
    skip: (p) => p.state.phase !== 'berjualan',
  },
  {
    id: 'sell.finish',
    stage: 'jualan',
    title: tr('Sampai tutup'),
    instruction: () => tr('Biarkan angkringan berjualan sampai jam 02.00. Tekan 3× jika ingin lebih cepat.'),
    target: ['.speed-group'],
    done: (p) => p.state.phase === 'evaluasi' || (p.state.phase === 'persiapan' && p.state.calendar.day > 1),
    trigger: 'state:tutup',
  },
  // ---- Tahap 4: laporan harian
  {
    id: 'report.revenue',
    stage: 'laporan',
    title: tr('Pendapatan'),
    instruction: (p) => tr('Total penjualan hari ini {revenue}: uang dari semua porsi yang dibeli pelanggan.', { revenue: formatRupiah(p.state.lastReport?.revenue ?? 0) }),
    detail: () => tr('Ini belum untung, karena belum dikurangi biaya.'),
    target: ['[data-tut="rep-revenue"]'],
    trigger: 'ack',
    skip: (p) => p.state.phase !== 'evaluasi',
  },
  {
    id: 'report.costs',
    stage: 'laporan',
    title: tr('Modal & pengeluaran'),
    instruction: (p) => {
      const r = p.state.lastReport;
      return tr('Biaya bahan baku {ingredients} adalah modal belanjamu hari ini. Pengeluaran lain: sewa/operasional {operational} dan promosi {promo}.', {
        ingredients: formatRupiah(r?.ingredientCost ?? 0),
        operational: formatRupiah(r?.operationalCost ?? 0),
        promo: formatRupiah(r?.promotionCost ?? 0),
      });
    },
    detail: () => tr('Bahan yang belum terpakai tetap tersimpan di gudang untuk besok (selama belum basi).'),
    target: ['[data-tut="rep-costs"]'],
    trigger: 'ack',
    skip: (p) => p.state.phase !== 'evaluasi',
  },
  {
    id: 'report.profit',
    stage: 'laporan',
    title: tr('Keuntungan bersih'),
    instruction: (p) => {
      const net = p.state.lastReport?.netProfit ?? 0;
      return net >= 0
        ? tr('Keuntungan bersih {net}: pendapatan dikurangi semua biaya hari ini. Angka inilah yang menambah kas usahamu.', { net: formatRupiah(net) })
        : tr('Hari ini rugi {net}. Wajar di hari pertama karena modal bahan dibeli sekaligus; sisa bahan masih bisa dipakai besok.', { net: formatRupiah(-net) });
    },
    detail: () => tr('Laba kotor (penjualan − modal produk yang terjual) menunjukkan apakah harga jualmu sudah menutup modal.'),
    target: ['[data-tut="rep-net"]', '.sheet-report .report-hero'],
    trigger: 'ack',
    skip: (p) => p.state.phase !== 'evaluasi',
  },
  {
    id: 'report.customers',
    stage: 'laporan',
    title: tr('Pelanggan & stok'),
    instruction: (p) => {
      const r = p.state.lastReport;
      const sold = r ? r.topSellers.reduce((s, [, n]) => s + n, 0) : 0;
      const left = r ? r.leftovers.reduce((s, [, n]) => s + n, 0) : 0;
      return tr('{customers} rombongan datang. Menu terlaris terjual {sold} porsi dan {left} porsi tersisa di papan.', { customers: r?.customers ?? 0, sold, left });
    },
    detail: () => tr('Sisa stok bisa dijual besok kalau belum basi. "Habis dicari" berarti kamu kehilangan pembeli: masak lebih banyak menu itu.'),
    target: ['[data-tut="rep-customers"]'],
    trigger: 'ack',
    skip: (p) => p.state.phase !== 'evaluasi',
  },
  {
    id: 'report.factors',
    stage: 'laporan',
    title: tr('Faktor penjualan'),
    instruction: () => tr('Hasil penjualan dipengaruhi popularitas, cuaca, lokasi, hari (akhir pekan lebih ramai), harga jual, dan cukup tidaknya stok.'),
    detail: () => tr('Pelanggan yang puas menaikkan popularitas; popularitas membuat lebih banyak rombongan datang besok.'),
    target: ['[data-tut="rep-popularity"]', '.sheet-report .report-hero'],
    trigger: 'ack',
    skip: (p) => p.state.phase !== 'evaluasi',
  },
  {
    id: 'report.next',
    stage: 'laporan',
    title: tr('Hari berikutnya'),
    instruction: () => tr('Tekan "Lanjutkan ke Hari 2". Bahan & produk yang basi dibuang otomatis.'),
    target: ['.sheet-report .modal-actions .btn-primary'],
    done: (p) => p.state.phase === 'persiapan',
    trigger: 'state:hari-baru',
  },
  // ---- Tahap 5: upgrade & promosi
  {
    id: 'biz.open',
    stage: 'usaha',
    title: tr('Menu Usaha'),
    instruction: () => tr('Hari baru! Ketuk Usaha. Di sana ada Upgrade, Promosi, Pengantaran, Cabang, Statistik, dan Bank.'),
    target: ['[data-tut="action-usaha"]'],
    done: (p) => anyOpen(p, '.business-sheet.is-open', '.sheet-upgrade', '.sheet-promo', '.sheet-bank', '.sheet-online', '.sheet-branch'),
    trigger: 'sheet:usaha',
    wait: waitPrep,
    focus: true,
  },
  {
    id: 'biz.upgrade',
    stage: 'usaha',
    title: tr('Upgrade'),
    instruction: () => tr('Pilih Upgrade.'),
    target: ['.business-item[data-panel="upgrade"]', '[data-tut="action-usaha"]'],
    done: (p) => p.visible('.sheet-upgrade'),
    trigger: 'panel:upgrade',
    wait: waitPrep,
  },
  {
    id: 'biz.upgradeInfo',
    stage: 'usaha',
    title: tr('Jenis upgrade'),
    instruction: () => tr('Upgrade dibeli sekali dan berlaku seterusnya: gerobak (kapasitas & level usaha), peralatan (masak lebih banyak, stok awet), tempat (kursi, kenyamanan), dan lingkungan.'),
    detail: (p) => tr('Setiap kartu menulis biaya dan efeknya. Upgrade termurah bisa dicoba kalau kas cukup (kas sekarang {money}); tidak wajib membeli sekarang.', { money: formatRupiah(p.state.player.money) }),
    target: ['.sheet-upgrade'],
    trigger: 'ack',
    wait: waitPrep,
  },
  {
    id: 'biz.promo',
    stage: 'usaha',
    title: tr('Promosi'),
    instruction: () => tr('Tutup Upgrade, buka Usaha → Promosi.'),
    target: ['.business-item[data-panel="promo"]', '[data-tut="action-usaha"]', '.sheet-upgrade .modal-close'],
    done: (p) => p.visible('.sheet-promo'),
    trigger: 'panel:promo',
    wait: waitPrep,
  },
  {
    id: 'biz.promoInfo',
    stage: 'usaha',
    title: tr('Cara kerja promosi'),
    instruction: () => tr('Promosi berlaku satu hari: membayar sekali untuk menambah peluang rombongan datang dan menarik pelanggan baru.'),
    detail: () => tr('Promosi baru untung kalau stokmu cukup untuk tambahan pembeli. Panel ini memperkirakan jumlah rombongan hari ini.'),
    target: ['.sheet-promo'],
    trigger: 'ack',
    wait: waitPrep,
  },
  // ---- Tahap 6: bank
  {
    id: 'bank.open',
    stage: 'bank',
    title: tr('Bank'),
    instruction: () => tr('Tutup Promosi lalu buka Usaha → Bank (atau ketuk angka Kas di kiri atas).'),
    target: ['.business-item[data-panel="bank"]', '.hud-money', '.sheet-promo .modal-close'],
    done: (p) => p.visible('.sheet-bank'),
    trigger: 'panel:bank',
    wait: waitPrep,
  },
  {
    id: 'bank.deposit',
    stage: 'bank',
    title: tr('Deposito'),
    instruction: () =>
      tr('Deposito: setor minimal {min} untuk 1, 2, atau 4 minggu. Bunga {rate}% per hari masuk ke saldo deposito, dan saat jatuh tempo ada bonus.', { min: formatRupiah(BANK_RULES.minDeposit), rate: BANK_RULES.depositDailyRate * 100 }),
    detail: () => tr('Kamu boleh mencairkan kapan saja (pokok + bunga, tanpa bonus jatuh tempo). Jangan mendepositokan uang yang besok dibutuhkan untuk belanja.'),
    target: ['[data-tut="bank-deposit"]'],
    trigger: 'ack',
    wait: waitPrep,
  },
  {
    id: 'bank.loan',
    stage: 'bank',
    title: tr('Pinjaman'),
    instruction: (p) => tr('Pinjaman: plafonmu sekarang {limit}. Bunganya {rate}% per hari dari sisa pokok. Saat jatuh tempo, sisa utang dipotong otomatis dari kas.', { limit: formatRupiah(loanLimit(p.state)), rate: BANK_RULES.loanDailyRate * 100 }),
    detail: () => tr('Pinjaman adalah kewajiban, bukan pendapatan. Pinjam hanya untuk sesuatu yang menghasilkan lebih dari bunganya. Kas minus 3 hari berturut-turut = bangkrut.'),
    target: ['[data-tut="bank-loan"]'],
    trigger: 'ack',
    wait: waitPrep,
  },
  // ---- Tahap 7: pesanan online
  {
    id: 'online.open',
    stage: 'online',
    title: tr('Pesanan online'),
    instruction: () => tr('Tutup Bank, lalu buka Usaha → Pengantaran.'),
    target: ['.business-item[data-panel="delivery"]', '[data-tut="action-usaha"]', '.sheet-bank .modal-close'],
    done: (p) => p.visible('.sheet-online'),
    trigger: 'panel:delivery',
    wait: waitPrep,
  },
  {
    id: 'online.info',
    stage: 'online',
    title: tr('Cara kerja pesanan online'),
    instruction: (p) => tr('Pilih cara antar: kurir sendiri (gaji harian, ongkir masuk kas) atau ojol (komisi per pesanan). Saat berjualan, pesanan masuk lewat tombol Pesanan; batasnya {limit} pesanan per hari.', { limit: dailyLimit(p.state) }),
    detail: () => tr('Setiap pesanan menunjukkan menu, jumlah porsi, dan nilainya. Terima jika stok cukup; stoknya sama dengan pembeli di tempat. Pesanan selesai setelah diantar, lalu uangnya masuk kas.'),
    target: ['.sheet-online'],
    trigger: 'ack',
    wait: waitPrep,
  },
  // ---- Tahap 8: cabang
  {
    id: 'branch.open',
    stage: 'cabang',
    title: tr('Cabang'),
    instruction: () => tr('Tutup Pengantaran, lalu buka Usaha → Cabang.'),
    target: ['.business-item[data-panel="branches"]', '[data-tut="action-usaha"]', '.sheet-online .modal-close'],
    done: (p) => p.visible('.sheet-branch'),
    trigger: 'panel:branches',
    wait: waitPrep,
  },
  {
    id: 'branch.info',
    stage: 'cabang',
    title: tr('Membuka cabang'),
    instruction: () => tr('Cabang adalah angkringan kedua yang berjualan sendiri dijaga karyawan. Cabang pertama butuh level usaha 2, popularitas 40, dan modal Rp1,5 jt.'),
    detail: () => tr('Bedanya dengan angkringan utama: kamu tidak melayani langsung. Kirim produk matang dari toko utama saat persiapan; hasil jualan dikurangi sewa & gaji masuk kas setiap tutup. Buka cabang saat modal sudah longgar.'),
    target: ['.sheet-branch'],
    trigger: 'ack',
    wait: waitPrep,
  },
  // ---- Selesai
  {
    id: 'finish',
    stage: 'selesai',
    title: tr('Siklus angkringan'),
    instruction: () => tr('Kamu sudah melalui satu siklus penuh: pilih menu → belanja → masak → berjualan → baca laporan → kembangkan usaha.'),
    detail: () => tr('Ulangi siklus ini setiap hari. Panduan lengkap selalu ada di Menu → Panduan & Info, dan tutorial bisa diulang dari Menu.'),
    trigger: 'ack',
  },
];

export function stepAt(index: number): TutorialStep | undefined {
  return index >= 0 && index < TUTORIAL_STEPS.length ? TUTORIAL_STEPS[index] : undefined;
}

export function stepIndex(id: string): number {
  return TUTORIAL_STEPS.findIndex((s) => s.id === id);
}

export function stepStatus(current: number, index: number): TutorialStatus {
  if (current >= TUTORIAL_DONE || index < current) return 'selesai';
  return index === current ? 'aktif' : 'terkunci';
}

/** Nomor tahap (1–8) & jumlah tahap untuk penunjuk "Tahap 2/8". */
export function stageNumber(stage: TutorialStageId): { n: number; total: number } {
  const total = STAGES.length - 1;
  return { n: Math.min(total, STAGES.findIndex((s) => s.id === stage) + 1), total };
}

/**
 * Langkah berikutnya setelah memeriksa probe: melompati langkah yang sudah terpenuhi atau sudah lewat.
 * Langkah penjelasan (tanpa `done`) berhenti di sini sampai pemain menekan Lanjut (`acknowledge`).
 */
export function advanceTutorial(current: number, p: TutorialProbe, acknowledge = false): number {
  if (current >= TUTORIAL_DONE) return TUTORIAL_DONE;
  let step = current;
  let ack = acknowledge;
  for (;;) {
    const def = stepAt(step);
    if (!def) return TUTORIAL_DONE;
    if (def.skip?.(p)) {
      step++;
      continue;
    }
    if (def.wait?.(p)) return step;
    if (def.done) {
      if (def.done(p)) {
        step++;
        continue;
      }
      return step;
    }
    // Langkah penjelasan.
    if (ack) {
      ack = false;
      // Langkah terakhir: Lanjut menyelesaikan tutorial.
      step++;
      continue;
    }
    return step;
  }
}

/** Petakan tutorial lama (0.25.x, 5 langkah) ke tutorial baru saat save dimigrasi. */
export function migrateTutorialStep(oldStep: number, day: number): number {
  if (oldStep >= TUTORIAL_DONE) return TUTORIAL_DONE;
  return day > 1 ? stepIndex('biz.open') : 0;
}
