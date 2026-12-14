import { MONTHLY_SEASON, type MpReward, type MpTrack } from '../config/monthlyPassConfig';
import { REAL_DAY_MS } from '../config/premiumConfig';
import { availableRewards, rewardAt, seasonAt, seasonInfo, type MonthlyState } from './monthly';
import type { LocalText, OfferContent } from './offers';

/**
 * KOTAK SURAT (0.29.0) — kontrak bersama game, server pembayaran, dan halaman admin.
 *
 * Jenis surat:
 * - surat admin (`M-…`): pengumuman dan/atau hadiah, untuk semua akun atau daftar UID;
 * - surat kode redeem (`R-…`): surat pribadi berisi hadiah kode yang ditukar;
 * - surat sistem (`S-…`): dihitung server dari jadwal season, tidak disimpan di database:
 *   "Season N berakhir 3 hari lagi", "Season N dimulai", dan "Hadiah Season N yang belum diklaim" (D2).
 *
 * Semua hadiah diputuskan server. Hadiah surat admin/redeem diklaim lewat operasi akun `mail_claim`; hadiah
 * season lalu tetap lewat `mp_claim` (satu jalur hadiah per level, tidak disalin ke tabel surat).
 * Teks surat selalu ditampilkan sebagai TEKS (bukan HTML).
 */

/** Id surat admin/redeem. */
export const MAIL_ID_RE = /^[MR]-[A-Za-z0-9_-]{4,60}$/;
/** Id surat sistem. */
export const SYSTEM_MAIL_RE = /^S-(end|start|rewards)-[1-9][0-9]{0,5}$/;

export const MAIL_LIMITS = {
  /** Panjang maksimum judul (per bahasa). */
  title: 80,
  /** Panjang maksimum isi (per bahasa). */
  body: 2000,
  /** Surat yang dikirim ke game paling banyak (terbaru dulu). */
  list: 100,
  /** Penerima surat 'uids' paling banyak per kiriman. */
  targets: 5000,
  /** Lama tampil surat "season berakhir" sebelum season berakhir. */
  endNoticeDays: 3,
  /** Lama tampil surat "season dimulai". */
  startNoticeDays: 7,
} as const;

export type SystemMailKind = 'end' | 'start' | 'rewards';

/** Satu hadiah season lalu yang masih bisa diklaim lewat surat (klaim = operasi mp_claim). */
export interface MailSeasonReward {
  level: number;
  track: MpTrack;
  reward: MpReward;
}

/** Surat seperti yang dikirim server ke game (GET /v1/mail). */
export interface MailView {
  id: string;
  /** Surat sistem: jenis & season; teksnya disusun game (dua bahasa) dari data ini. */
  system: { kind: SystemMailKind; season: number } | null;
  /** Surat admin/redeem: judul & isi dua bahasa. Kosong untuk surat sistem. */
  title: LocalText | null;
  body: LocalText | null;
  /** Hadiah surat admin/redeem (kosong = pengumuman). */
  contents: OfferContent[];
  /** Surat hadiah season lalu: hadiah yang masih bisa diklaim. */
  seasonRewards: MailSeasonReward[];
  startsAt: number;
  /** null = tidak kedaluwarsa. */
  expiresAt: number | null;
  read: boolean;
  claimed: boolean;
}

export interface MailResponse {
  mail: MailView[];
  unread: number;
  serverNow: number;
}

/** Ada hadiah yang belum diklaim di surat ini. */
export function mailHasReward(m: Pick<MailView, 'contents' | 'seasonRewards' | 'claimed'>): boolean {
  return m.seasonRewards.length > 0 || (m.contents.length > 0 && !m.claimed);
}

/** Pemain boleh menghapus surat ini (pengumuman, atau hadiahnya sudah diklaim). */
export function mailDeletable(m: Pick<MailView, 'contents' | 'seasonRewards' | 'claimed'>): boolean {
  return !mailHasReward(m);
}

/** Jumlah surat yang belum dibaca. */
export function unreadCount(list: readonly Pick<MailView, 'read'>[]): number {
  return list.filter((m) => !m.read).length;
}

/** Surat sistem yang berlaku pada `now` (tanpa status akun). `prevState` = status season lalu (untuk hadiah). */
export function systemMail(now: number, prevState: MonthlyState | null): Omit<MailView, 'read' | 'claimed'>[] {
  const cur = seasonAt(now);
  if (cur < 1) return [];
  const out: Omit<MailView, 'read' | 'claimed'>[] = [];
  const base = { title: null, body: null, contents: [] as OfferContent[], seasonRewards: [] as MailSeasonReward[] };
  const info = seasonInfo(cur);
  const prev = cur - 1;
  // Hadiah season lalu yang belum diklaim (D2): sejak season berakhir sampai +30 hari.
  if (prev >= 1 && prevState && prevState.season === prev && now < seasonInfo(prev).claimUntil) {
    const rewards = availableRewards(prevState).map(({ level, track }) => ({ level, track, reward: rewardAt(level, track, prev)! }));
    if (rewards.length) out.push({ ...base, id: `S-rewards-${prev}`, system: { kind: 'rewards', season: prev }, seasonRewards: rewards, startsAt: seasonInfo(prev).endsAt, expiresAt: seasonInfo(prev).claimUntil });
  }
  const endFrom = info.endsAt - MAIL_LIMITS.endNoticeDays * REAL_DAY_MS;
  if (now >= endFrom) out.push({ ...base, id: `S-end-${cur}`, system: { kind: 'end', season: cur }, startsAt: endFrom, expiresAt: info.endsAt });
  const startUntil = info.startsAt + MAIL_LIMITS.startNoticeDays * REAL_DAY_MS;
  if (now < startUntil) out.push({ ...base, id: `S-start-${cur}`, system: { kind: 'start', season: cur }, startsAt: info.startsAt, expiresAt: startUntil });
  return out;
}

/** Masa klaim hadiah season lalu lewat Kotak Surat (hari). */
export const SEASON_REWARD_MAIL_DAYS = MONTHLY_SEASON.claimGraceDays;
