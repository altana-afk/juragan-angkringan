/**
 * Template persona bot (docs/multiplayer/BOT.md). Dipilih admin saat menambahkan bot.
 *
 * Template hanya menimpa sebagian sifat persona; sisanya (dan variasi kecil) tetap dari seed bot,
 * jadi dua bot dengan template yang sama tetap berbeda sedikit. Nilai harus di dalam
 * `PERSONA_LIMITS` (server/multiplayer/src/bot/persona.ts) — dicek di tes.
 *
 * Minat (`interests`, 0–1): upgrade, move (pindah lokasi), recipe (resep sendiri & lisensi), land (tanah
 * & bangunan), market (pasar & kontrak), shares (saham), group (kelompok usaha), staff (pegawai).
 */
export type BotTemplateInterest = 'upgrade' | 'move' | 'recipe' | 'land' | 'market' | 'shares' | 'group' | 'staff';

export interface BotTemplatePatch {
  markup?: number;
  favorites?: string[];
  restockBelow?: number;
  batch?: number;
  wakeHour?: number;
  sessionsPerDay?: number;
  sessionMinutes?: number;
  tickMinutes?: number;
  ambition?: number;
  risk?: number;
  interests?: Partial<Record<BotTemplateInterest, number>>;
  maxPlots?: number;
  maxOwnRecipes?: number;
  maxLicenses?: number;
  sleepHour?: number;
  skipDayChance?: number;
  weekendSessions?: number;
  idleChance?: number;
  tickJitter?: number;
  priceJitter?: number;
  spendShare?: number;
}

export interface BotTemplate {
  id: string;
  /** Nama singkat untuk daftar pilihan. */
  name: string;
  /** Kelompok tampilan di panel admin. */
  group: 'Pedagang' | 'Pengusaha' | 'Investor' | 'Jadwal' | 'Gaya main' | 'Kehidupan sehari-hari';
  description: string;
  patch: BotTemplatePatch;
}

/** Minat yang sama untuk semua bidang, lalu ditimpa sebagian. */
const all = (v: number, over: Partial<Record<BotTemplateInterest, number>> = {}): Partial<Record<BotTemplateInterest, number>> => ({
  upgrade: v,
  move: v,
  recipe: v,
  land: v,
  market: v,
  shares: v,
  group: v,
  staff: v,
  ...over,
});

export const BOT_TEMPLATES: readonly BotTemplate[] = [
  // ------------------------------------------------------------------ pedagang (fokus jualan)
  { id: 'pemula_hemat', name: 'Pemula hemat', group: 'Pedagang', description: 'Baru buka, harga murah, belanja sedikit, jarang mengambil risiko.', patch: { markup: 0.9, batch: 4, restockBelow: 3, ambition: 0.15, risk: 0.15, interests: all(0.2, { upgrade: 0.6 }), maxPlots: 0, maxOwnRecipes: 0, maxLicenses: 0 } },
  { id: 'gorengan_murah', name: 'Raja gorengan murah', group: 'Pedagang', description: 'Tahu & tempe goreng harga miring, masak banyak sekaligus.', patch: { favorites: ['tahu_goreng', 'tempe_goreng', 'pisang_goreng'], markup: 0.85, batch: 12, restockBelow: 6, ambition: 0.25, interests: all(0.3, { upgrade: 0.7 }) } },
  { id: 'warung_minuman', name: 'Warung minuman', group: 'Pedagang', description: 'Es teh, teh hangat, kopi; menambah menu minuman saat terbuka.', patch: { favorites: ['es_teh', 'teh_hangat', 'kopi_panas', 'es_jeruk'], markup: 1.0, batch: 10, interests: all(0.3, { recipe: 0.7, upgrade: 0.6 }) } },
  { id: 'nasi_goreng_mantap', name: 'Spesialis nasi goreng', group: 'Pedagang', description: 'Nasi goreng & mi; harga sedikit di atas pasar.', patch: { favorites: ['nasi_goreng', 'mi_goreng', 'bihun_goreng'], markup: 1.1, batch: 6, interests: all(0.35, { upgrade: 0.7, recipe: 0.5 }) } },
  { id: 'sate_bakar', name: 'Juragan sate', group: 'Pedagang', description: 'Mengejar menu sate (usus, ati ampela, sosis) setelah populer.', patch: { favorites: ['sate_usus', 'sosis_bakar', 'sate_ati_ampela', 'tahu_goreng'], markup: 1.05, batch: 8, interests: all(0.35, { upgrade: 0.8 }) } },
  { id: 'kopi_joss', name: 'Pecinta kopi', group: 'Pedagang', description: 'Kopi panas sampai kopi joss; naik level demi menu kopi.', patch: { favorites: ['kopi_panas', 'kopi_susu', 'kopi_joss', 'es_teh'], markup: 1.15, batch: 8, interests: all(0.3, { upgrade: 0.9 }) } },
  { id: 'angkringan_klasik', name: 'Angkringan klasik', group: 'Pedagang', description: 'Nasi kucing, wedang jahe, gorengan. Santai dan konsisten.', patch: { favorites: ['tahu_goreng', 'teh_hangat', 'nasi_kucing', 'wedang_jahe'], markup: 1.0, batch: 6, ambition: 0.25, interests: all(0.3, { upgrade: 0.6 }) } },
  { id: 'harga_premium', name: 'Harga premium', group: 'Pedagang', description: 'Jual mahal, stok kecil, rajin upgrade kenyamanan.', patch: { markup: 1.45, batch: 4, restockBelow: 2, interests: all(0.3, { upgrade: 1, move: 0.5 }) } },
  { id: 'banting_harga', name: 'Banting harga', group: 'Pedagang', description: 'Harga paling murah, menang di jumlah pembeli.', patch: { markup: 0.75, batch: 14, restockBelow: 8, interests: all(0.3, { move: 0.6 }) } },
  { id: 'stok_penuh', name: 'Stok selalu penuh', group: 'Pedagang', description: 'Masak ulang lebih awal dan dalam jumlah besar.', patch: { restockBelow: 12, batch: 20, risk: 0.35 } },
  { id: 'koki_kreatif', name: 'Koki kreatif', group: 'Pedagang', description: 'Membuat banyak resep sendiri dan membagikannya.', patch: { markup: 1.1, ambition: 0.5, interests: all(0.25, { recipe: 1 }), maxOwnRecipes: 4, maxLicenses: 0 } },
  { id: 'pemburu_resep', name: 'Pemburu resep', group: 'Pedagang', description: 'Memakai resep berlisensi pemain lain yang laris.', patch: { ambition: 0.45, interests: all(0.25, { recipe: 1 }), maxOwnRecipes: 0, maxLicenses: 3 } },
  { id: 'menu_lengkap', name: 'Menu lengkap', group: 'Pedagang', description: 'Empat menu favorit sekaligus, campuran makanan & minuman.', patch: { favorites: ['nasi_goreng', 'tahu_goreng', 'es_teh', 'teh_hangat'], batch: 6, interests: all(0.35) } },

  // ------------------------------------------------------------------ pengusaha (produksi & pegawai)
  { id: 'petani_sawah', name: 'Petani sawah', group: 'Pengusaha', description: 'Membeli lahan pertanian dan menjual hasil panen di pasar.', patch: { ambition: 0.5, risk: 0.45, interests: all(0.2, { land: 1, market: 0.8 }), maxPlots: 2 } },
  { id: 'peternak', name: 'Peternak ayam', group: 'Pengusaha', description: 'Fokus peternakan, menjual telur & ayam lewat etalase dan kontrak.', patch: { ambition: 0.5, risk: 0.45, interests: all(0.2, { land: 1, market: 0.9 }), maxPlots: 2 } },
  { id: 'industrialis', name: 'Industrialis', group: 'Pengusaha', description: 'Banyak bangunan, rajin naik level, merekrut Asisten Produksi.', patch: { ambition: 0.55, risk: 0.5, interests: all(0.25, { land: 1, staff: 0.8, market: 0.6 }), maxPlots: 3 } },
  { id: 'tuan_tanah', name: 'Tuan tanah', group: 'Pengusaha', description: 'Mengoleksi plot dan memperjualbelikan lahan.', patch: { ambition: 0.5, risk: 0.6, interests: all(0.15, { land: 1, shares: 0.5 }), maxPlots: 3 } },
  { id: 'bos_pegawai', name: 'Bos banyak pegawai', group: 'Pengusaha', description: 'Cepat merekrut asisten angkringan, promosi, dan produksi.', patch: { ambition: 0.5, risk: 0.45, interests: all(0.2, { staff: 1, upgrade: 0.6 }), maxPlots: 1 } },
  { id: 'pedagang_grosir', name: 'Pedagang grosir', group: 'Pengusaha', description: 'Aktif di pasar: beli murah, pajang barang, ambil kontrak.', patch: { ambition: 0.55, interests: all(0.2, { market: 1, land: 0.5 }), maxPlots: 1 } },
  { id: 'pemasok_kontrak', name: 'Pemasok kontrak', group: 'Pengusaha', description: 'Memproduksi lalu memenuhi kontrak pasokan pemain lain.', patch: { ambition: 0.5, risk: 0.4, interests: all(0.2, { market: 1, land: 0.9 }), maxPlots: 2 } },
  { id: 'ekspansi_agresif', name: 'Ekspansi agresif', group: 'Pengusaha', description: 'Semua bidang dikejar dengan modal besar.', patch: { ambition: 0.8, risk: 0.7, interests: all(0.8), maxPlots: 3, maxOwnRecipes: 2, maxLicenses: 1 } },

  // ------------------------------------------------------------------ investor (saham & kelompok)
  { id: 'investor_saham', name: 'Investor saham', group: 'Investor', description: 'Membeli saham angkringan lain dan menawarkan saham sendiri.', patch: { ambition: 0.5, risk: 0.5, interests: all(0.15, { shares: 1, upgrade: 0.5 }) } },
  { id: 'pemodal_hati_hati', name: 'Pemodal hati-hati', group: 'Investor', description: 'Investasi kecil dan jarang, menjaga saldo tetap aman.', patch: { ambition: 0.25, risk: 0.15, interests: all(0.15, { shares: 0.8, group: 0.5 }) } },
  { id: 'ketua_paguyuban', name: 'Ketua paguyuban', group: 'Investor', description: 'Membentuk kelompok usaha, menyetor dan membagikan kas.', patch: { ambition: 0.5, interests: all(0.2, { group: 1, shares: 0.6 }) } },
  { id: 'anggota_setia', name: 'Anggota setia', group: 'Investor', description: 'Cepat bergabung ke kelompok dan rutin menyetor kas.', patch: { ambition: 0.4, interests: all(0.2, { group: 1 }) } },
  { id: 'konglomerat', name: 'Konglomerat', group: 'Investor', description: 'Saham, lahan, pegawai, dan kelompok — dengan modal besar.', patch: { ambition: 0.7, risk: 0.6, interests: all(0.4, { shares: 1, land: 0.9, group: 0.8, staff: 0.8 }), maxPlots: 3 } },

  // ------------------------------------------------------------------ jadwal online
  { id: 'pagi_hari', name: 'Orang pagi', group: 'Jadwal', description: 'Bangun pukul 04.00, beberapa sesi pendek, tidur pukul 21.00.', patch: { wakeHour: 4, sleepHour: 21, sessionsPerDay: 3, sessionMinutes: 30 } },
  { id: 'kalong', name: 'Kalong malam', group: 'Jadwal', description: 'Bangun siang (12.00), sesi panjang sampai malam.', patch: { wakeHour: 12, sessionsPerDay: 2, sessionMinutes: 120 } },
  { id: 'sepanjang_hari', name: 'Online sepanjang hari', group: 'Jadwal', description: 'Bangun tengah malam, 6 sesi panjang; sering terlihat online.', patch: { wakeHour: 0, sessionsPerDay: 6, sessionMinutes: 150 } },
  { id: 'jarang_online', name: 'Jarang online', group: 'Jadwal', description: 'Sekali sehari, sesi singkat, kadang absen beberapa hari.', patch: { sessionsPerDay: 1, weekendSessions: 1, sessionMinutes: 30, tickMinutes: 5, skipDayChance: 0.35 } },
  { id: 'pekerja_kantoran', name: 'Pekerja kantoran', group: 'Jadwal', description: 'Online sebelum kerja, istirahat siang, dan malam hari; akhir pekan lebih lama.', patch: { wakeHour: 5, sleepHour: 23, sessionsPerDay: 3, weekendSessions: 4, sessionMinutes: 40, idleChance: 0.15 } },
  { id: 'gesit', name: 'Gesit', group: 'Jadwal', description: 'Bertindak tiap 1–2 menit selama online, jarang diam.', patch: { tickMinutes: 1, sessionsPerDay: 3, sessionMinutes: 45, idleChance: 0.03, tickJitter: 0.3 } },
  { id: 'santai', name: 'Santai', group: 'Jadwal', description: 'Bertindak tiap 8 menit, sesi panjang.', patch: { tickMinutes: 8, sessionsPerDay: 2, sessionMinutes: 90 } },

  // ------------------------------------------------------------------ gaya main
  { id: 'nomaden', name: 'Pedagang keliling', group: 'Gaya main', description: 'Sering pindah lokasi mencari tempat yang sepi pesaing.', patch: { ambition: 0.5, interests: all(0.2, { move: 1 }) } },
  { id: 'setia_lokasi', name: 'Setia satu lokasi', group: 'Gaya main', description: 'Tidak pernah pindah, fokus upgrade tempat.', patch: { interests: all(0.35, { move: 0, upgrade: 0.9 }) } },
  { id: 'penjudi', name: 'Pengambil risiko', group: 'Gaya main', description: 'Langkah besar, modal hampir habis dipakai.', patch: { ambition: 0.7, risk: 0.85, interests: all(0.6) } },
  { id: 'penabung', name: 'Penabung', group: 'Gaya main', description: 'Hampir tidak berinvestasi; saldo terus menumpuk.', patch: { ambition: 0.1, risk: 0.1, interests: all(0.1, { upgrade: 0.4 }), maxPlots: 0 } },
  { id: 'seimbang', name: 'Seimbang', group: 'Gaya main', description: 'Semua bidang dengan minat sedang.', patch: { ambition: 0.4, risk: 0.35, interests: all(0.5), maxPlots: 1, maxOwnRecipes: 1, maxLicenses: 1 } },
  { id: 'perfeksionis', name: 'Perfeksionis', group: 'Gaya main', description: 'Stok kecil tapi selalu segar, upgrade semua yang bisa.', patch: { batch: 3, restockBelow: 2, markup: 1.25, interests: all(0.2, { upgrade: 1 }) } },
  { id: 'sosialita', name: 'Sosialita', group: 'Gaya main', description: 'Senang berkelompok dan berbagi resep.', patch: { ambition: 0.45, interests: all(0.2, { group: 0.9, recipe: 0.8 }), maxOwnRecipes: 2 } },
  { id: 'meniru_pasar', name: 'Pengikut tren', group: 'Gaya main', description: 'Melisensi resep orang lain dan berpindah ke lokasi ramai.', patch: { ambition: 0.45, interests: all(0.2, { recipe: 0.9, move: 0.7 }), maxOwnRecipes: 0, maxLicenses: 2 } },
  // ------------------------------------------------------------------ kehidupan sehari-hari (kebiasaan manusia)
  { id: 'mahasiswa', name: 'Mahasiswa', group: 'Kehidupan sehari-hari', description: 'Bangun siang, main sampai larut, kadang bolos main karena tugas. Harga suka berubah-ubah.', patch: { wakeHour: 9, sleepHour: 24, sessionsPerDay: 3, weekendSessions: 4, sessionMinutes: 60, skipDayChance: 0.15, idleChance: 0.25, tickJitter: 0.6, priceJitter: 0.08, markup: 0.95, spendShare: 0.25 } },
  { id: 'pelajar_sekolah', name: 'Pelajar sekolah', group: 'Kehidupan sehari-hari', description: 'Hari sekolah main sore & malam saja; akhir pekan main seharian.', patch: { wakeHour: 14, sleepHour: 22, sessionsPerDay: 2, weekendSessions: 5, sessionMinutes: 45, idleChance: 0.2, tickJitter: 0.5, ambition: 0.3, risk: 0.3 } },
  { id: 'ibu_rumah_tangga', name: 'Ibu rumah tangga', group: 'Kehidupan sehari-hari', description: 'Main di sela pekerjaan rumah: pagi, siang, sore. Belanja hemat, harga teliti.', patch: { wakeHour: 6, sleepHour: 21, sessionsPerDay: 4, weekendSessions: 2, sessionMinutes: 25, idleChance: 0.3, tickJitter: 0.5, spendShare: 0.2, markup: 1.0, risk: 0.2 } },
  { id: 'pensiunan', name: 'Pensiunan', group: 'Kehidupan sehari-hari', description: 'Online pagi sampai sore dengan tenang, sangat rutin, jarang berinvestasi besar.', patch: { wakeHour: 5, sleepHour: 20, sessionsPerDay: 3, weekendSessions: 3, sessionMinutes: 90, tickMinutes: 6, skipDayChance: 0.03, idleChance: 0.15, tickJitter: 0.25, priceJitter: 0, ambition: 0.2, risk: 0.15 } },
  { id: 'karyawan_shift_malam', name: 'Karyawan shift malam', group: 'Kehidupan sehari-hari', description: 'Tidur siang, bangun sore, main panjang sampai tengah malam.', patch: { wakeHour: 16, sleepHour: 24, sessionsPerDay: 2, weekendSessions: 2, sessionMinutes: 120, idleChance: 0.12, tickJitter: 0.4 } },
  { id: 'akhir_pekan', name: 'Pemain akhir pekan', group: 'Kehidupan sehari-hari', description: 'Hampir tidak main hari kerja; Sabtu–Minggu main lama dan belanja besar.', patch: { sessionsPerDay: 0, weekendSessions: 5, wakeHour: 8, sleepHour: 24, sessionMinutes: 90, spendShare: 0.5, ambition: 0.5, risk: 0.5 } },
  { id: 'cek_sebentar', name: 'Cek sebentar', group: 'Kehidupan sehari-hari', description: 'Buka game berkali-kali sebentar untuk masak ulang, lalu tutup lagi.', patch: { sessionsPerDay: 8, weekendSessions: 8, sessionMinutes: 8, tickMinutes: 2, sleepHour: 23, idleChance: 0.05, tickJitter: 0.3, ambition: 0.2 } },
  { id: 'kecanduan', name: 'Pemain ketagihan', group: 'Kehidupan sehari-hari', description: 'Hampir selalu online dari pagi sampai larut, jarang diam, rajin mengembangkan usaha.', patch: { wakeHour: 6, sleepHour: 24, sessionsPerDay: 8, weekendSessions: 10, sessionMinutes: 100, tickMinutes: 2, idleChance: 0.04, ambition: 0.6, risk: 0.5, skipDayChance: 0 } },
  { id: 'sering_afk', name: 'Sering ditinggal', group: 'Kehidupan sehari-hari', description: 'Game dibiarkan terbuka lama tapi jarang disentuh (status online, sedikit tindakan).', patch: { sessionsPerDay: 2, weekendSessions: 2, sessionMinutes: 240, tickMinutes: 6, idleChance: 0.6, tickJitter: 0.8 } },
  { id: 'musiman', name: 'Pemain musiman', group: 'Kehidupan sehari-hari', description: 'Sering menghilang beberapa hari, lalu kembali main panjang.', patch: { sessionsPerDay: 3, weekendSessions: 4, sessionMinutes: 70, skipDayChance: 0.55, spendShare: 0.45, ambition: 0.45 } },
  { id: 'pedagang_pasar_subuh', name: 'Pedagang pasar subuh', group: 'Kehidupan sehari-hari', description: 'Aktif dini hari untuk belanja & masak banyak, siang istirahat, tidur sore.', patch: { wakeHour: 2, sleepHour: 19, sessionsPerDay: 3, weekendSessions: 3, sessionMinutes: 60, batch: 20, restockBelow: 10, spendShare: 0.55, interests: all(0.3, { market: 0.9 }) } },
  { id: 'harga_moody', name: 'Harga sesuai mood', group: 'Kehidupan sehari-hari', description: 'Harga jual naik turun tiap hari tanpa pola; kadang lupa masak ulang.', patch: { priceJitter: 0.25, idleChance: 0.3, restockBelow: 1, tickJitter: 0.7 } },
  { id: 'teliti_hitung', name: 'Teliti berhitung', group: 'Kehidupan sehari-hari', description: 'Jadwal dan harga sangat konsisten, belanja terukur, tidak pernah AFK.', patch: { priceJitter: 0, idleChance: 0, tickJitter: 0.1, skipDayChance: 0, spendShare: 0.3, markup: 1.05 } },
  { id: 'boros_belanja', name: 'Boros belanja', group: 'Kehidupan sehari-hari', description: 'Menghabiskan sebagian besar saldo untuk stok dan langkah besar.', patch: { spendShare: 0.8, batch: 25, restockBelow: 15, risk: 0.8, ambition: 0.6 } },
  { id: 'begadang_akhir_pekan', name: 'Begadang akhir pekan', group: 'Kehidupan sehari-hari', description: 'Hari kerja sesi malam singkat; Sabtu–Minggu begadang sampai tengah malam.', patch: { wakeHour: 7, sleepHour: 24, sessionsPerDay: 1, weekendSessions: 6, sessionMinutes: 75, idleChance: 0.15 } },
  { id: 'warung_keluarga', name: 'Warung keluarga', group: 'Kehidupan sehari-hari', description: 'Dijaga bergantian: sesi banyak dengan gaya berbeda-beda, harga dan jeda tidak seragam.', patch: { sessionsPerDay: 5, weekendSessions: 6, sessionMinutes: 50, tickJitter: 0.8, priceJitter: 0.1, idleChance: 0.2, interests: all(0.35, { staff: 0.8, upgrade: 0.7 }) } },

  { id: 'acak', name: 'Acak (dari seed)', group: 'Gaya main', description: 'Tanpa template: seluruh sifat dari seed bot.', patch: {} },
];

export const BOT_TEMPLATE_BY_ID: ReadonlyMap<string, BotTemplate> = new Map(BOT_TEMPLATES.map((t) => [t.id, t]));
