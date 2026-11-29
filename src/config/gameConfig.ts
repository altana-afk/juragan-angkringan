/**
 * Konfigurasi umum game: identitas, tampilan, kalender, kamera.
 * Semua angka yang memengaruhi gameplay ada di file config, bukan di UI/scene.
 */
import { tr } from '../i18n/i18n';

export const GAME_CONFIG = {
  /** Nama sementara proyek — cukup ubah di sini untuk mengganti judul di seluruh game. */
  title: 'Juragan Angkringan',
  subtitle: 'Simulator',
  version: '0.24.0',
  stage: tr('Pemeriksaan akhir redesign'),
  backgroundColor: '#140f1f',

  /** Tanggal kalender untuk Hari 1 (bulan 1–12). 6 Juli 2026 jatuh pada hari Senin. */
  calendarStart: { year: 2026, month: 7, day: 6 },

  /** Jam buka & tutup dalam menit sejak 00.00 hari itu (02.00 dini hari = 26 × 60). */
  dayCycle: {
    openMinutes: 17 * 60,
    closeMinutes: 26 * 60,
  },

  /** Peta yang dimuat saat bermain. */
  world: {
    mapId: 'main-street',
  },

  camera: {
    /**
     * Zoom kamera dalam unit dunia (1 ubin = 32x16). Pixel art baru digambar 2x (density 2), jadi zoom 2 =
     * 1 piksel seni per piksel layar. Hanya kelipatan 2 yang dipakai agar setiap piksel tampil sama besar
     * (zoom pecahan membuat lebar piksel tidak rata dan berkedip saat kamera digeser).
     */
    minZoom: 2,
    maxZoom: 8,
    /** Tingkat zoom untuk tombol +/−, roda mouse, dan akhir cubit dua jari. */
    zoomSteps: [2, 4, 6, 8],
    /** Lebar dunia (px) yang ingin terlihat saat zoom default. */
    targetViewWidthWide: 460,
    targetViewWidthNarrow: 250,
    /** Lebar layar (px CSS) di bawah ini dianggap layar sempit / ponsel. */
    narrowBreakpoint: 700,
    defaultZoomMin: 2,
    defaultZoomMax: 4,
    /** Jumlah gulir roda mouse (delta piksel) untuk naik/turun satu tingkat zoom. */
    wheelStep: 90,
    /** Kecepatan geser kamera via keyboard (px layar per detik). */
    keyboardPanSpeed: 520,
    /** Jarak minimal (px) sebelum sentuhan dianggap menggeser kamera. */
    dragThreshold: 6,
    /** Margin ekstra di sekitar peta (px dunia). */
    boundsPadding: 96,
  },

  /** Jam pratinjau suasana malam di menu utama. */
  mainMenuPreviewMinutes: 21 * 60 + 15,
} as const;

export type GameConfig = typeof GAME_CONFIG;

/** Mode debug aktif jika URL berisi ?debug */
export function isDebugMode(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has('debug');
}
