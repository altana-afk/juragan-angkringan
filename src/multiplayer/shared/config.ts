/**
 * Konfigurasi Multiplayer yang dipakai bersama oleh client (browser) dan server (Cloudflare Worker).
 *
 * File ini TIDAK boleh mengimpor modul game Single-player, Phaser, DOM, atau API Cloudflare,
 * supaya bisa dijalankan di kedua sisi dan di test Vitest (Node).
 *
 * Angka di sini adalah nilai awal; server bisa menimpa skala waktu per room (lihat worldClock.ts).
 */
export const MP_CONFIG = {
  /** Versi protokol WebSocket/HTTP. Naikkan jika format pesan berubah tidak kompatibel. */
  protocolVersion: 1,

  room: {
    /** Batas pemain (anggota tetap) per room. */
    maxCapacity: 25,
    minCapacity: 2,
    defaultCapacity: 25,
    nameMin: 3,
    nameMax: 32,
    passwordMin: 4,
    passwordMax: 64,
    /** Room aktif paling banyak yang boleh dibuat satu akun. */
    maxOwnedPerUser: 3,
  },

  time: {
    /**
     * Rasio waktu dunia: 1 jam nyata = 4 hari game → 96 jam game per jam nyata.
     * Artinya 1 hari game = 15 menit nyata.
     */
    defaultScale: 96,
    minScale: 1,
    maxScale: 1440,
    /** Jam game saat room baru dibuat (06:00 hari ke-1). */
    startHour: 6,
    /** Jam pembagian keuntungan investasi (dipakai mulai M6). */
    profitShareHour: 17,
  },

  net: {
    /** Batas ukuran satu pesan WebSocket dari client (byte). */
    maxClientMessageBytes: 4096,
    /** Batas ukuran body JSON HTTP (byte). */
    maxHttpBodyBytes: 8192,
    /** Pesan heartbeat yang dijawab otomatis oleh Cloudflare tanpa membangunkan Durable Object. */
    heartbeatRequest: '{"t":"hb"}',
    heartbeatResponse: '{"t":"hb_ok"}',
    heartbeatIntervalMs: 25_000,
    /** Sinkronisasi jam (ping/pong) — jarang, karena setiap ping membangunkan room. */
    clockSyncIntervalMs: 5 * 60_000,
    /** Batas pesan per detik per koneksi (token bucket). */
    rateLimitPerSecond: 8,
    rateLimitBurst: 16,
    /** Pergerakan avatar maksimal 4 kali per detik (hanya titik tujuan, bukan per frame). */
    moveMinIntervalMs: 250,
    /** Masa berlaku tiket masuk room (detik). */
    ticketTtlSeconds: 60,
  },

  /** Ukuran area dunia bersama (ubin). Posisi avatar dibatasi ke kotak ini. */
  world: {
    width: 64,
    height: 64,
  },
} as const;

/** Status pemain yang boleh dikirim client (daftar tetap, bukan teks bebas). */
export const PLAYER_STATUSES = ['idle', 'stall', 'market', 'kitchen', 'production', 'away'] as const;
export type PlayerStatus = (typeof PLAYER_STATUSES)[number];
