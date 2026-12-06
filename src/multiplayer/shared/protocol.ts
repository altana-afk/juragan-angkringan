/**
 * Format pesan WebSocket antara client dan room (Durable Object), plus validasi input.
 *
 * Aturan:
 * - Semua pesan berupa JSON dengan field `t` (tipe).
 * - Server TIDAK mempercayai identitas di dalam pesan: siapa pengirimnya ditentukan dari
 *   koneksi yang sudah diverifikasi saat masuk (tiket room).
 * - Pesan dari client divalidasi ketat dengan `parseClientMessage`; yang tidak dikenal ditolak.
 */
import type { WorldEvent } from './events/worldEvents';
import { MP_CONFIG, PLAYER_STATUSES, type PlayerStatus } from './config';
import type { HaltReason } from './production/productionRules';
import type { ProductionStaffSettings } from './staff/staffRules';
import type { ClockAnchor } from './worldClock';

// ---------------------------------------------------------------------------
// Client → server
// ---------------------------------------------------------------------------

/** Minta jam server (sinkronisasi jam tampilan). */
export interface PingMsg {
  t: 'ping';
  /** Jam client saat mengirim (ms). Dikembalikan apa adanya. */
  c: number;
}
/** Ganti status singkat pemain (dari daftar tetap). */
export interface StatusMsg {
  t: 'status';
  status: PlayerStatus;
}
/** Avatar berjalan ke titik tujuan (ubin). Animasi berjalan dihitung lokal di tiap client. */
export interface MoveMsg {
  t: 'move';
  x: number;
  y: number;
}
/** Minta snapshot ulang (mis. setelah tab tertidur lama). */
export interface ResyncMsg {
  t: 'resync';
}
/**
 * Minta server menghitung produksi & pegawai milikku sampai sekarang (dikirim client tiap jam game saat tab terlihat).
 * Tanpa ini, pemain yang hanya melihat peta tidak memicu perhitungan malas sehingga Asisten Produksi tampak diam.
 */
export interface SettleMsg {
  t: 'settle';
}

/**
 * Aksi ekonomi/dunia (M2+). `id` dibuat client (unik per aksi) → server menyimpan hasilnya, sehingga
 * aksi yang terkirim ulang (retry, koneksi putus) tidak diproses dua kali.
 */
export type ActMsg =
  | { t: 'act'; id: string; a: 'buyPlot'; plot: string }
  | { t: 'act'; id: string; a: 'build'; plot: string; type: string }
  // Angkringan pribadi (M3) — selalu angkringan MILIK PENGIRIM; tidak ada field pemilik.
  /** `order` (opsional, M6) = urutan bahan dari minigame racik; server yang menilai & memberi bonus mutu. */
  | { t: 'act'; id: string; a: 'cook'; recipe: string; qty: number; order?: string[] }
  | { t: 'act'; id: string; a: 'setPrice'; recipe: string; price: number | null }
  | { t: 'act'; id: string; a: 'upgrade'; upgrade: string }
  | { t: 'act'; id: string; a: 'move'; location: string }
  // Resep sendiri (M6) — selalu milik pengirim.
  | { t: 'act'; id: string; a: 'createRecipe'; base: string; extras: string[]; name: string }
  | { t: 'act'; id: string; a: 'deleteRecipe'; recipe: string }
  | { t: 'act'; id: string; a: 'shareRecipe'; recipe: string; share: 'private' | 'public' | 'licensed'; fee: number }
  | { t: 'act'; id: string; a: 'licenseRecipe'; recipe: string }
  | { t: 'act'; id: string; a: 'dropLicense'; recipe: string }
  // Investasi & kelompok usaha (M7). `stall` = uid pemilik angkringan. `forGroup` = atas nama kelompok (ketua saja).
  | { t: 'act'; id: string; a: 'offerShares'; stall: string; bp: number; price: number; forGroup: boolean }
  | { t: 'act'; id: string; a: 'cancelShareOffer'; offer: string }
  | { t: 'act'; id: string; a: 'buyShares'; offer: string; bp: number; forGroup: boolean }
  | { t: 'act'; id: string; a: 'createGroup'; name: string }
  | { t: 'act'; id: string; a: 'joinGroup'; group: string }
  | { t: 'act'; id: string; a: 'leaveGroup' }
  | { t: 'act'; id: string; a: 'groupDeposit'; amount: number }
  | { t: 'act'; id: string; a: 'groupDistribute' }
  | { t: 'act'; id: string; a: 'groupKick'; member: string }
  // Produksi & gudang (M4) — selalu gudang/bangunan MILIK PENGIRIM.
  | { t: 'act'; id: string; a: 'buyGoods'; item: string; qty: number }
  | { t: 'act'; id: string; a: 'sellGoods'; item: string; qty: number }
  | { t: 'act'; id: string; a: 'toggleBuilding'; building: string; on: boolean }
  | { t: 'act'; id: string; a: 'upgradeBuilding'; building: string }
  | { t: 'act'; id: string; a: 'demolish'; building: string }
  // M13 — pasar lahan. `buyLand` membawa isi penawaran yang dilihat pembeli (harga, jenis, bangunan, level):
  // server menolak (`offer_changed`) bila penawaran sudah berbeda, jadi pembeli membeli tepat yang ia lihat.
  | { t: 'act'; id: string; a: 'offerLand'; plot: string; kind: 'plot' | 'plot_building'; price: number }
  | { t: 'act'; id: string; a: 'cancelLandOffer'; offer: string }
  | { t: 'act'; id: string; a: 'buyLand'; offer: string; price: number; kind: 'plot' | 'plot_building'; buildingType: string | null; level: number }
  // M14 — pegawai. `hireStaff` hanya membawa spesialisasi, urutan kandidat & hari game yang dilihat; server menghitung
  // ulang kandidatnya (tingkat, nama, gaji, biaya) sehingga tidak bisa dimanipulasi klien.
  | { t: 'act'; id: string; a: 'hireStaff'; spec: 'stall' | 'promo' | 'production'; slot: number; day: number }
  | { t: 'act'; id: string; a: 'pauseStaff'; employee: string; paused: boolean }
  | { t: 'act'; id: string; a: 'fireStaff'; employee: string }
  // M15 — aturan kerja pegawai (saat ini Asisten Angkringan). Server membersihkan & membatasi isinya.
  | { t: 'act'; id: string; a: 'setStaffSettings'; employee: string; settings: unknown }
  // Pasar antar pemain & kontrak (M5).
  | { t: 'act'; id: string; a: 'listGoods'; item: string; qty: number; price: number }
  | { t: 'act'; id: string; a: 'cancelListing'; listing: string }
  | { t: 'act'; id: string; a: 'buyListing'; listing: string; qty: number }
  | { t: 'act'; id: string; a: 'offerContract'; item: string; qtyPerDay: number; price: number; days: number }
  | { t: 'act'; id: string; a: 'acceptContract'; contract: string }
  | { t: 'act'; id: string; a: 'cancelContract'; contract: string };

/** Minta tampilan angkringan seorang pemain (milik sendiri atau kunjungan). `uid` null = berhenti melihat. */
export interface ViewStallMsg {
  t: 'stall';
  uid: string | null;
}

/** Buka/tutup panel pasar: selama terbuka server mengirim pembaruan `market`. */
export interface ViewMarketMsg {
  t: 'market';
  open: boolean;
}

/** Buka/tutup panel Investasi (M7). */
export interface ViewInvestMsg {
  t: 'invest';
  open: boolean;
}

/** Buka/tutup menu Pegawai (M14) → server mengirim `staff` selama terbuka. */
export interface ViewStaffMsg {
  t: 'staff';
  open: boolean;
}

/** Minta papan peringkat (M8). */
export interface ViewRankMsg {
  t: 'rank';
}

export type ClientMessage = PingMsg | StatusMsg | MoveMsg | ResyncMsg | SettleMsg | ActMsg | ViewStallMsg | ViewMarketMsg | ViewInvestMsg | ViewRankMsg | ViewStaffMsg;

// ---------------------------------------------------------------------------
// Server → client
// ---------------------------------------------------------------------------

/** Data publik seorang pemain di room (tanpa saldo / data pribadi). */
export interface PublicPlayer {
  uid: string;
  username: string;
  online: boolean;
  status: PlayerStatus;
  x: number;
  y: number;
  /** Jam server (ms) pertama kali bergabung ke room. */
  joinedAt: number;
  /** Jam server (ms) terakhir terlihat online. */
  lastSeenAt: number;
}

export interface RoomInfo {
  id: string;
  name: string;
  capacity: number;
  ownerUid: string;
}

export interface WelcomeMsg {
  t: 'welcome';
  protocol: number;
  you: string;
  room: RoomInfo;
  clock: ClockAnchor;
  serverNow: number;
  players: PublicPlayer[];
  /** true jika ini koneksi pertama pemain di room ini (baru bergabung). */
  firstVisit: boolean;
}

export interface PlayerUpdateMsg {
  t: 'player';
  player: PublicPlayer;
}
export interface PongMsg {
  t: 'pong';
  c: number;
  s: number;
}
export interface ClockMsg {
  t: 'clock';
  clock: ClockAnchor;
  serverNow: number;
}
export interface ErrorMsg {
  t: 'error';
  code: ErrorCode;
  message: string;
}

/** Kepemilikan satu plot (data publik). */
export interface PlotState {
  id: string;
  ownerUid: string | null;
  ownerName: string | null;
  /** M13: plot sedang ditawarkan di pasar lahan (info publik). */
  forSale?: { offerId: string; price: number; kind: 'plot' | 'plot_building' } | null;
}

/** M13: penawaran lahan (publik untuk semua anggota room). */
export interface LandOfferView {
  id: string;
  plotId: string;
  kind: 'plot' | 'plot_building';
  sellerUid: string;
  sellerName: string;
  price: number;
  bookValue: number;
  /** Isi bangunan yang ikut dijual (null = plot saja). Status produksi saat ini. */
  building: { type: string; level: number; running: boolean; halt: string | null } | null;
  createdAt: number;
  createdGameMs: number;
  mine: boolean;
}

/** M14: menu Pegawai (hanya untuk pemiliknya). */
export interface StaffMsg {
  t: 'staff';
  /** Hari game kandidat saat ini & kapan kandidat berganti. */
  day: number;
  nextDayGameMs: number;
  employees: {
    id: string;
    spec: 'stall' | 'promo' | 'production';
    name: string;
    tier: 'pemula' | 'terampil' | 'ahli';
    wage: number;
    status: 'active' | 'paused' | 'strike';
    unpaidDays: number;
    hiredGameMs: number;
    /** M15: aturan kerja (Asisten Angkringan: aturan per menu, boleh beli, anggaran harian & yang sudah dipakai hari ini). */
    settings?: { rules: Record<string, { on: boolean; trigger: number; qty: number }>; allowBuy: boolean; dailyBudget: number; spentToday: number };
    /** M15: pekerjaan per jam game (Asisten Angkringan). */
    jobsPerHour?: number;
    /** M17: pengaturan Asisten Produksi + belanja/jumlah beli hari ini. */
    prodSettings?: ProductionStaffSettings & { spentToday: number; qtyToday: number };
    /** M17: interval pemeriksaan (jam game) Asisten Produksi. */
    checkHours?: number;
  }[];
  /** M17: bangunan produksi & isi gudang pemilik (untuk layar pengaturan Asisten Produksi). */
  production?: {
    capacity: number;
    used: number;
    buildings: { id: string; plot: string; type: string; level: number; inputs: Record<string, number>; outputs: string[] }[];
    items: { id: string; qty: number; nextExpiryGameMs: number }[];
  };
  /** M16: kontribusi Asisten Promosi (hari ini & 7 hari game), gaji promosi 7 hari, kursi/jam & popularitas. */
  promo: {
    today: { customers: number; sold: number; revenue: number };
    week: { customers: number; sold: number; revenue: number };
    weekWages: number;
    seatsPerHour: number;
    popularity: number;
  };
  /** M15: menu angkringan pemilik (untuk aturan masak otomatis) & porsi maks. sekali masak. */
  menu: { items: { id: string; name: string; own: boolean; stock: number }[]; maxCook: number };
  candidates: Record<'stall' | 'promo' | 'production', { key: string; spec: 'stall' | 'promo' | 'production'; slot: number; day: number; name: string; tier: 'pemula' | 'terampil' | 'ahli'; wage: number; hireCost: number }[]>;
  /** Riwayat terbaru: hire, fire, pause, resume, wage (amount = total, detail = jumlah hari), strike, back, quit. */
  log: { name: string; spec: 'stall' | 'promo' | 'production'; kind: string; amount: number; detail: string | null; gameMs: number }[];
}

/** M13: riwayat jual beli lahan yang melibatkan pemain ini. */
export interface LandTradeView {
  plotId: string;
  kind: 'plot' | 'plot_building';
  buildingType: string | null;
  level: number;
  price: number;
  commission: number;
  role: 'buyer' | 'seller';
  otherName: string;
  gameMs: number;
}

/** Bangunan di dunia produksi (data publik — tanpa keuangan pemilik). */
export interface BuildingState {
  id: string;
  plotId: string;
  ownerUid: string;
  ownerName: string;
  type: string;
  level: number;
  /** Waktu game (ms) konstruksi selesai. Selesai/belum dihitung dari jam dunia. */
  readyGameMs: number;
  /** Produksi (M4): dinyalakan pemilik? */
  running: boolean;
  /** Alasan berhenti saat terakhir dihitung server (null = berjalan normal). */
  halt: HaltReason | null;
  /** Awal siklus produksi yang sedang berjalan (waktu game, ms). */
  cycleStartGameMs: number;
}

/** Snapshot dunia produksi, dikirim setelah `welcome` dan saat resync. */
export interface WorldMsg {
  t: 'world';
  layoutVersion: number;
  plots: PlotState[];
  buildings: BuildingState[];
  /** Saldo MILIK PENERIMA saja (tidak pernah saldo orang lain). */
  wallet: number;
}
export interface PlotMsg {
  t: 'plot';
  plot: PlotState;
}
export interface BuildingMsg {
  t: 'building';
  building: BuildingState;
}
/** Bangunan dihancurkan pemiliknya (M12) → plot kembali kosong, kepemilikan plot tetap. */
export interface BuildingGoneMsg {
  t: 'buildingGone';
  plotId: string;
  buildingId: string;
}
export interface WalletMsg {
  t: 'wallet';
  balance: number;
}
/** Data publik angkringan (boleh dilihat pengunjung). */
/** Resep sendiri (M6). */
export interface OwnRecipeView {
  id: string;
  name: string;
  /** Resep dasar & bahan tambahan HANYA dikirim ke pemilik resep (null untuk pemain lain: rahasia dapur). */
  base: string | null;
  extras: string[] | null;
  category: string;
  /** Harga jual dasar & modal bahan per porsi (dihitung server; pemain lain tetap bisa menimbang tanpa tahu bahannya). */
  salePrice: number;
  unitCost: number;
  tier: 'sangat_cocok' | 'cocok' | 'cukup' | 'kurang';
  /** Pemilik resep (berbeda dari pemilik angkringan bila resep dipakai lewat lisensi). */
  ownerUid: string;
  ownerName: string;
  /** private = hanya pemilik; public = boleh dipakai gratis; licensed = bayar `fee` per porsi ke pemilik. */
  share: 'private' | 'public' | 'licensed';
  fee: number;
}

export interface StallPublic {
  ownerUid: string;
  ownerName: string;
  location: string;
  upgrades: string[];
  popularity: number;
  /** M8: reputasi 0–100 & jumlah angkringan pesaing di lokasi yang sama. */
  reputation: number;
  rivals: number;
  /** Menu yang dijual: harga & apakah masih ada porsi. */
  menu: { recipe: string; price: number; available: boolean; /** M6: kualitas porsi tersedia (rata-rata, efektif). */ quality: number | null }[];
  /** M6: resep sendiri pemilik (nama & susunan terlihat pengunjung; tidak ada paten kombinasi). */
  recipes: OwnRecipeView[];
  /** Resep bawaan yang terbuka. Sekali terbuka tetap terbuka walau saldo/popularitas turun lagi. */
  unlocked: string[];
  today: { day: number; customers: number; sold: number };
  /** Waktu game penjualan terakhir dihitung server. */
  settledGameMs: number;
}
/** Tambahan HANYA untuk pemilik. */
export interface StallPrivate {
  stock: { recipe: string; qty: number; expiresGameMs: number; quality: number }[];
  today: { revenue: number; lost: number; rent: number; wasted: number };
  yesterday: { customers: number; sold: number; revenue: number; lost: number } | null;
  /** Resep pemain lain di room yang dibagikan (publik/berlisensi) + apakah sudah kupakai. */
  recipeMarket: (OwnRecipeView & { licensed: boolean })[];
}
export interface StallMsg {
  t: 'stall';
  stall: StallPublic;
  /** Ada hanya jika penerima adalah pemilik. */
  own?: StallPrivate;
}

/** Gudang pribadi (M4) — HANYA dikirim ke pemiliknya. */
export interface InventoryMsg {
  t: 'inv';
  /** `quality` = rata-rata kualitas efektif (M6). */
  items: { item: string; qty: number; expiresGameMs: number; quality: number }[];
  capacity: number;
  used: number;
  /** Ringkasan hari game ini: hasil produksi, biaya operasional, pajak & perawatan, barang terbuang. */
  today: { day: number; produced: number; opCost: number; upkeep: number; wasted: number };
}

export interface MarketListing {
  id: string;
  sellerUid: string;
  sellerName: string;
  item: string;
  qty: number;
  price: number;
  /** Etalase berakhir (barang kembali ke penjual). */
  endsGameMs: number;
  /** Barang basi pada (waktu game). */
  expiresGameMs: number;
  /** Kualitas efektif barang (M6). */
  quality: number;
}

export interface ContractView {
  id: string;
  buyerUid: string;
  buyerName: string;
  sellerUid: string | null;
  sellerName: string | null;
  item: string;
  qtyPerDay: number;
  price: number;
  days: number;
  delivered: number;
  failed: number;
  status: 'open' | 'active' | 'done' | 'cancelled';
  /** Hari game pengiriman pertama (kontrak aktif). */
  startDay: number | null;
}

/** Pasar (M5). Etalase & kontrak terbuka publik; kontrak & kiriman pribadi hanya milik penerima pesan. */
export interface MarketMsg {
  t: 'market';
  listings: MarketListing[];
  contracts: ContractView[];
  shipments: { item: string; qty: number; arrivesGameMs: number; fromName: string; quality: number }[];
}

/** Event dunia (M9): event dari admin + apakah jadwal otomatis aktif. Dikirim saat masuk & saat admin mengubahnya. */
export interface EventsMsg {
  t: 'events';
  auto: boolean;
  custom: WorldEvent[];
}

/** Papan peringkat room (M8). Dikirim sebagai jawaban `{t:'rank'}`. */
export interface RankMsg {
  t: 'rank';
  days: number;
  rows: { uid: string; name: string; location: string; reputation: number; revenue: number; sold: number }[];
}

/** Investasi (M7) — dikirim selama panel Investasi terbuka. Bagian pribadi sesuai penerima. */
export interface InvestMsg {
  t: 'invest';
  /** M13: pasar lahan (semua penawaran aktif di room + riwayat milikku). */
  land: { offers: LandOfferView[]; trades: LandTradeView[] };
  /** Semua penawaran saham di room. */
  offers: { id: string; stallUid: string; stallOwnerName: string; seller: string; sellerName: string; bp: number; pricePerPct: number; mine: boolean; mineGroup: boolean }[];
  /** Saham yang kupegang (pribadi) di angkringan orang lain. */
  holdings: { stallUid: string; ownerName: string; bp: number; received: number }[];
  /** Angkringanku: bagian pemilik, pemegang saham lain, bagi hasil terakhir. */
  myStall: { ownerBp: number; holders: { holder: string; name: string; bp: number }[]; dividends: { day: number; profit: number; paid: number }[] };
  groups: { id: string; name: string; members: number; leaderName: string }[];
  group: {
    id: string;
    name: string;
    leaderUid: string;
    kas: number;
    members: { uid: string; name: string; contributed: number }[];
    holdings: { stallUid: string; ownerName: string; bp: number; received: number }[];
  } | null;
}

export type ActionCode =
  | 'bad_plot'
  | 'plot_taken'
  | 'plot_limit'
  | 'reserved'
  | 'insufficient_funds'
  | 'not_owner'
  | 'plot_occupied'
  | 'bad_type'
  | 'unknown_action'
  | 'bad_recipe'
  | 'locked'
  | 'bad_qty'
  | 'bad_price'
  | 'bad_upgrade'
  | 'owned'
  | 'requirements'
  | 'bad_location'
  | 'same_location'
  | 'bad_item'
  | 'storage_full'
  | 'not_enough'
  | 'bad_building'
  /** Bongkar gudang/cold storage membuat isi gudang melebihi kapasitas. */
  | 'storage_overflow'
  /** Plot sedang ditawarkan di pasar lahan: bangunan & plot dikunci sampai penawaran dibatalkan. */
  | 'listed'
  /** M13: penawaran lahan berubah sejak dilihat pembeli (harga/jenis/bangunan/level). */
  | 'offer_changed'
  /** M13: bangunan masih dibangun → tidak bisa dijual. */
  | 'under_construction'
  /** M13: plot ini sudah ditawarkan. */
  | 'already_offered'
  /** M13: jenis penawaran "plot + bangunan" tetapi plot kosong. */
  | 'no_building'
  /** M14: pegawai sudah tidak ada / spesialisasi atau urutan kandidat tidak valid / sudah punya pegawai spesialisasi ini. */
  | 'staff_gone'
  | 'bad_spec'
  | 'bad_slot'
  | 'staff_exists'
  | 'max_level'
  | 'not_ready'
  | 'bad_price'
  | 'listing_limit'
  | 'contract_limit'
  | 'listing_gone'
  | 'own_listing'
  | 'own_contract'
  | 'contract_taken'
  | 'bad_contract'
  | 'bad_name'
  | 'name_taken'
  | 'recipe_limit'
  | 'incompatible'
  | 'bad_fee'
  | 'not_shared'
  | 'license_limit'
  | 'own_recipe'
  | 'bad_bp'
  | 'offer_gone'
  | 'offer_limit'
  | 'own_offer'
  | 'owner_min'
  | 'not_holder'
  | 'no_group'
  | 'not_leader'
  | 'group_full'
  | 'in_group'
  | 'bad_group_name'
  | 'group_has_shares'
  | 'bad_amount'
  | 'empty_kas'
  | 'bad_target';
export interface ResultMsg {
  t: 'result';
  id: string;
  ok: boolean;
  code?: ActionCode;
  /** true jika hasil ini jawaban ulang untuk aksi yang sudah pernah diproses. */
  replay?: boolean;
}

export type ServerMessage = WelcomeMsg | PlayerUpdateMsg | PongMsg | ClockMsg | ErrorMsg | WorldMsg | PlotMsg | BuildingMsg | BuildingGoneMsg | WalletMsg | ResultMsg | StallMsg | InventoryMsg | MarketMsg | InvestMsg | StaffMsg | RankMsg | EventsMsg;

export type ErrorCode = 'bad_message' | 'rate_limited' | 'too_large' | 'not_member' | 'room_missing' | 'replaced' | 'protocol'
  /** Dikeluarkan admin (boleh masuk lagi kecuali juga dilarang). */
  | 'kicked'
  /** Dilarang masuk room ini oleh admin (sementara / permanen). */
  | 'banned'
  /** Room diarsipkan/dihapus admin. */
  | 'room_closed';

/** Kode penutupan WebSocket khusus game (4000–4999). */
export const CLOSE_CODES = {
  /** Koneksi digantikan koneksi baru dari akun yang sama (tab/perangkat lain). */
  replaced: 4001,
  /** Melanggar batas pesan berulang kali. */
  abuse: 4008,
  /** Bukan anggota room / room tidak ada. */
  forbidden: 4003,
  /** Pemain menutup room secara sengaja. */
  leaving: 4000,
  /** Dikeluarkan / dilarang oleh admin, atau room ditutup admin. Client tidak menyambung ulang otomatis. */
  admin: 4010,
} as const;

// ---------------------------------------------------------------------------
// Validasi
// ---------------------------------------------------------------------------

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string };

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/** Validasi pesan mentah dari client. Teks yang terlalu besar ditolak sebelum di-parse. */
export function parseClientMessage(raw: string | ArrayBuffer): ParseResult<ClientMessage> {
  if (typeof raw !== 'string') return { ok: false, error: 'binary_not_supported' };
  if (raw.length > MP_CONFIG.net.maxClientMessageBytes) return { ok: false, error: 'too_large' };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'invalid_json' };
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: 'not_object' };
  const msg = data as Record<string, unknown>;
  switch (msg.t) {
    case 'ping':
      if (!isFiniteNumber(msg.c)) return { ok: false, error: 'ping_c' };
      return { ok: true, value: { t: 'ping', c: msg.c } };
    case 'status':
      if (typeof msg.status !== 'string' || !(PLAYER_STATUSES as readonly string[]).includes(msg.status)) return { ok: false, error: 'status_value' };
      return { ok: true, value: { t: 'status', status: msg.status as PlayerStatus } };
    case 'move': {
      if (!isFiniteNumber(msg.x) || !isFiniteNumber(msg.y)) return { ok: false, error: 'move_xy' };
      const { width, height } = MP_CONFIG.world;
      if (msg.x < 0 || msg.y < 0 || msg.x > width || msg.y > height) return { ok: false, error: 'move_bounds' };
      // Dibulatkan ke 1/4 ubin: cukup untuk tampilan, menghemat ukuran pesan.
      return { ok: true, value: { t: 'move', x: Math.round(msg.x * 4) / 4, y: Math.round(msg.y * 4) / 4 } };
    }
    case 'resync':
      return { ok: true, value: { t: 'resync' } };
    case 'settle':
      return { ok: true, value: { t: 'settle' } };
    case 'act': {
      if (typeof msg.id !== 'string' || !/^[A-Za-z0-9_-]{8,40}$/.test(msg.id)) return { ok: false, error: 'act_id' };
      const id = msg.id;
      const word = (v: unknown, re: RegExp): v is string => typeof v === 'string' && re.test(v);
      const int = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
      switch (msg.a) {
        case 'buyPlot':
        case 'build': {
          if (!word(msg.plot, /^[A-Z][0-9]{2}$/)) return { ok: false, error: 'act_plot' };
          if (msg.a === 'buyPlot') return { ok: true, value: { t: 'act', id, a: 'buyPlot', plot: msg.plot } };
          if (!word(msg.type, /^[a-z_]{2,32}$/)) return { ok: false, error: 'act_type' };
          return { ok: true, value: { t: 'act', id, a: 'build', plot: msg.plot, type: msg.type } };
        }
        case 'cook':
          if (!word(msg.recipe, /^[a-z0-9_]{2,40}$/)) return { ok: false, error: 'act_recipe' };
          if (!Number.isInteger(msg.qty) || (msg.qty as number) < 1 || (msg.qty as number) > 100) return { ok: false, error: 'act_qty' };
          if (msg.order !== undefined && (!Array.isArray(msg.order) || msg.order.length > 12 || !msg.order.every((e) => word(e, /^[a-z0-9_]{2,40}$/)))) return { ok: false, error: 'act_order' };
          return { ok: true, value: { t: 'act', id, a: 'cook', recipe: msg.recipe, qty: msg.qty as number, ...(msg.order ? { order: msg.order as string[] } : {}) } };
        case 'createRecipe': {
          if (!word(msg.base, /^[a-z0-9_]{2,40}$/)) return { ok: false, error: 'act_recipe' };
          const extras = msg.extras;
          if (!Array.isArray(extras) || extras.length < 1 || extras.length > 3 || !extras.every((e) => word(e, /^[a-z0-9_]{2,40}$/))) return { ok: false, error: 'act_extras' };
          if (typeof msg.name !== 'string' || msg.name.length > 40) return { ok: false, error: 'act_name' };
          return { ok: true, value: { t: 'act', id, a: 'createRecipe', base: msg.base, extras: extras as string[], name: msg.name } };
        }
        case 'deleteRecipe':
        case 'licenseRecipe':
        case 'dropLicense':
          if (!word(msg.recipe, /^own_[a-z0-9]{4,20}$/)) return { ok: false, error: 'act_recipe' };
          return { ok: true, value: { t: 'act', id, a: msg.a, recipe: msg.recipe } };
        case 'offerShares':
          if (!word(msg.stall, /^[A-Za-z0-9_-]{1,128}$/)) return { ok: false, error: 'act_stall' };
          if (!int(msg.bp, 100, 4900) || !int(msg.price, 1, 100_000_000) || typeof msg.forGroup !== 'boolean') return { ok: false, error: 'act_qty' };
          return { ok: true, value: { t: 'act', id, a: 'offerShares', stall: msg.stall, bp: msg.bp, price: msg.price, forGroup: msg.forGroup } };
        case 'cancelShareOffer':
          if (!word(msg.offer, /^so_[a-z0-9]{6,20}$/)) return { ok: false, error: 'act_offer' };
          return { ok: true, value: { t: 'act', id, a: 'cancelShareOffer', offer: msg.offer } };
        case 'buyShares':
          if (!word(msg.offer, /^so_[a-z0-9]{6,20}$/)) return { ok: false, error: 'act_offer' };
          if (!int(msg.bp, 100, 4900) || typeof msg.forGroup !== 'boolean') return { ok: false, error: 'act_qty' };
          return { ok: true, value: { t: 'act', id, a: 'buyShares', offer: msg.offer, bp: msg.bp, forGroup: msg.forGroup } };
        case 'createGroup':
          if (typeof msg.name !== 'string' || msg.name.length > 40) return { ok: false, error: 'act_name' };
          return { ok: true, value: { t: 'act', id, a: 'createGroup', name: msg.name } };
        case 'joinGroup':
          if (!word(msg.group, /^grp_[a-z0-9]{6,20}$/)) return { ok: false, error: 'act_group' };
          return { ok: true, value: { t: 'act', id, a: 'joinGroup', group: msg.group } };
        case 'leaveGroup':
        case 'groupDistribute':
          return { ok: true, value: { t: 'act', id, a: msg.a } };
        case 'groupDeposit':
          if (!int(msg.amount, 1, 1_000_000_000)) return { ok: false, error: 'act_amount' };
          return { ok: true, value: { t: 'act', id, a: 'groupDeposit', amount: msg.amount } };
        case 'groupKick':
          if (!word(msg.member, /^[A-Za-z0-9_-]{1,128}$/)) return { ok: false, error: 'act_member' };
          return { ok: true, value: { t: 'act', id, a: 'groupKick', member: msg.member } };
        case 'shareRecipe':
          if (!word(msg.recipe, /^own_[a-z0-9]{4,20}$/)) return { ok: false, error: 'act_recipe' };
          if (msg.share !== 'private' && msg.share !== 'public' && msg.share !== 'licensed') return { ok: false, error: 'act_share' };
          if (!int(msg.fee, 0, 100_000)) return { ok: false, error: 'act_fee' };
          return { ok: true, value: { t: 'act', id, a: 'shareRecipe', recipe: msg.recipe, share: msg.share, fee: msg.fee as number } };
        case 'setPrice':
          if (!word(msg.recipe, /^[a-z0-9_]{2,40}$/)) return { ok: false, error: 'act_recipe' };
          if (msg.price !== null && (!Number.isInteger(msg.price) || (msg.price as number) < 0 || (msg.price as number) > 10_000_000)) return { ok: false, error: 'act_price' };
          return { ok: true, value: { t: 'act', id, a: 'setPrice', recipe: msg.recipe, price: msg.price as number | null } };
        case 'upgrade':
          if (!word(msg.upgrade, /^[a-z0-9_]{2,40}$/)) return { ok: false, error: 'act_upgrade' };
          return { ok: true, value: { t: 'act', id, a: 'upgrade', upgrade: msg.upgrade } };
        case 'move':
          if (!word(msg.location, /^[a-z0-9-]{2,40}$/)) return { ok: false, error: 'act_location' };
          return { ok: true, value: { t: 'act', id, a: 'move', location: msg.location } };
        case 'buyGoods':
        case 'sellGoods':
          if (!word(msg.item, /^[a-z0-9_]{2,40}$/)) return { ok: false, error: 'act_item' };
          if (!Number.isInteger(msg.qty) || (msg.qty as number) < 1 || (msg.qty as number) > 500) return { ok: false, error: 'act_qty' };
          return { ok: true, value: { t: 'act', id, a: msg.a, item: msg.item, qty: msg.qty as number } };
        case 'toggleBuilding':
          if (!word(msg.building, /^[A-Za-z0-9_-]{2,64}$/)) return { ok: false, error: 'act_building' };
          if (typeof msg.on !== 'boolean') return { ok: false, error: 'act_on' };
          return { ok: true, value: { t: 'act', id, a: 'toggleBuilding', building: msg.building, on: msg.on } };
        case 'upgradeBuilding':
          if (!word(msg.building, /^[A-Za-z0-9_-]{2,64}$/)) return { ok: false, error: 'act_building' };
          return { ok: true, value: { t: 'act', id, a: 'upgradeBuilding', building: msg.building } };
        case 'demolish':
          if (!word(msg.building, /^[A-Za-z0-9_-]{2,64}$/)) return { ok: false, error: 'act_building' };
          return { ok: true, value: { t: 'act', id, a: 'demolish', building: msg.building } };
        case 'offerLand':
          if (!word(msg.plot, /^[A-Z][0-9]{2}$/)) return { ok: false, error: 'act_plot' };
          if (msg.kind !== 'plot' && msg.kind !== 'plot_building') return { ok: false, error: 'act_kind' };
          if (!int(msg.price, 1, 1_000_000_000)) return { ok: false, error: 'act_price' };
          return { ok: true, value: { t: 'act', id, a: 'offerLand', plot: msg.plot, kind: msg.kind, price: msg.price } };
        case 'hireStaff':
          if (msg.spec !== 'stall' && msg.spec !== 'promo' && msg.spec !== 'production') return { ok: false, error: 'act_spec' };
          if (!int(msg.slot, 0, 9)) return { ok: false, error: 'act_slot' };
          if (!int(msg.day, 0, 10_000_000)) return { ok: false, error: 'act_day' };
          return { ok: true, value: { t: 'act', id, a: 'hireStaff', spec: msg.spec, slot: msg.slot, day: msg.day } };
        case 'pauseStaff':
          if (!word(msg.employee, /^[A-Za-z0-9_-]{2,64}$/)) return { ok: false, error: 'act_employee' };
          if (typeof msg.paused !== 'boolean') return { ok: false, error: 'act_paused' };
          return { ok: true, value: { t: 'act', id, a: 'pauseStaff', employee: msg.employee, paused: msg.paused } };
        case 'fireStaff':
          if (!word(msg.employee, /^[A-Za-z0-9_-]{2,64}$/)) return { ok: false, error: 'act_employee' };
          return { ok: true, value: { t: 'act', id, a: 'fireStaff', employee: msg.employee } };
        case 'setStaffSettings':
          if (!word(msg.employee, /^[A-Za-z0-9_-]{2,64}$/)) return { ok: false, error: 'act_employee' };
          if (!msg.settings || typeof msg.settings !== 'object' || JSON.stringify(msg.settings).length > 8000) return { ok: false, error: 'act_settings' };
          return { ok: true, value: { t: 'act', id, a: 'setStaffSettings', employee: msg.employee, settings: msg.settings } };
        case 'cancelLandOffer':
          if (!word(msg.offer, /^[A-Za-z0-9_-]{2,64}$/)) return { ok: false, error: 'act_offer' };
          return { ok: true, value: { t: 'act', id, a: 'cancelLandOffer', offer: msg.offer } };
        case 'buyLand':
          if (!word(msg.offer, /^[A-Za-z0-9_-]{2,64}$/)) return { ok: false, error: 'act_offer' };
          if (msg.kind !== 'plot' && msg.kind !== 'plot_building') return { ok: false, error: 'act_kind' };
          if (!int(msg.price, 1, 1_000_000_000)) return { ok: false, error: 'act_price' };
          if (msg.buildingType !== null && !word(msg.buildingType, /^[a-z_]{2,32}$/)) return { ok: false, error: 'act_type' };
          if (!int(msg.level, 0, 10)) return { ok: false, error: 'act_level' };
          return { ok: true, value: { t: 'act', id, a: 'buyLand', offer: msg.offer, price: msg.price, kind: msg.kind, buildingType: msg.buildingType as string | null, level: msg.level } };
        case 'listGoods':
          if (!word(msg.item, /^[a-z0-9_]{2,40}$/)) return { ok: false, error: 'act_item' };
          if (!int(msg.qty, 1, 500) || !int(msg.price, 1, 100_000_000)) return { ok: false, error: 'act_qty' };
          return { ok: true, value: { t: 'act', id, a: 'listGoods', item: msg.item, qty: msg.qty, price: msg.price } };
        case 'cancelListing':
          if (!word(msg.listing, /^[A-Za-z0-9_-]{2,64}$/)) return { ok: false, error: 'act_listing' };
          return { ok: true, value: { t: 'act', id, a: 'cancelListing', listing: msg.listing } };
        case 'buyListing':
          if (!word(msg.listing, /^[A-Za-z0-9_-]{2,64}$/)) return { ok: false, error: 'act_listing' };
          if (!int(msg.qty, 1, 500)) return { ok: false, error: 'act_qty' };
          return { ok: true, value: { t: 'act', id, a: 'buyListing', listing: msg.listing, qty: msg.qty } };
        case 'offerContract':
          if (!word(msg.item, /^[a-z0-9_]{2,40}$/)) return { ok: false, error: 'act_item' };
          if (!int(msg.qtyPerDay, 1, 200) || !int(msg.price, 1, 100_000_000) || !int(msg.days, 1, 14)) return { ok: false, error: 'act_qty' };
          return { ok: true, value: { t: 'act', id, a: 'offerContract', item: msg.item, qtyPerDay: msg.qtyPerDay, price: msg.price, days: msg.days } };
        case 'acceptContract':
        case 'cancelContract':
          if (!word(msg.contract, /^[A-Za-z0-9_-]{2,64}$/)) return { ok: false, error: 'act_contract' };
          return { ok: true, value: { t: 'act', id, a: msg.a, contract: msg.contract } };
        default:
          return { ok: false, error: 'act_unknown' };
      }
    }
    case 'market':
      if (typeof msg.open !== 'boolean') return { ok: false, error: 'market_open' };
      return { ok: true, value: { t: 'market', open: msg.open } };
    case 'invest':
      if (typeof msg.open !== 'boolean') return { ok: false, error: 'invest_open' };
      return { ok: true, value: { t: 'invest', open: msg.open } };
    case 'staff':
      if (typeof msg.open !== 'boolean') return { ok: false, error: 'staff_open' };
      return { ok: true, value: { t: 'staff', open: msg.open } };
    case 'rank':
      return { ok: true, value: { t: 'rank' } };
    case 'stall':
      if (msg.uid !== null && (typeof msg.uid !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(msg.uid))) return { ok: false, error: 'stall_uid' };
      return { ok: true, value: { t: 'stall', uid: msg.uid as string | null } };
    default:
      return { ok: false, error: 'unknown_type' };
  }
}

/** Parse pesan dari server di client (longgar: hanya memastikan bentuk dasar). */
export function parseServerMessage(raw: unknown): ServerMessage | null {
  if (typeof raw !== 'string') return null;
  try {
    const data = JSON.parse(raw) as { t?: unknown };
    if (!data || typeof data !== 'object' || typeof data.t !== 'string') return null;
    if (!['welcome', 'player', 'pong', 'clock', 'error', 'world', 'plot', 'building', 'wallet', 'result', 'stall', 'inv', 'market', 'invest', 'rank', 'events', 'buildingGone', 'staff'].includes(data.t)) return null;
    return data as ServerMessage;
  } catch {
    return null;
  }
}
