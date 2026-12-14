import { textField, timeField } from './mail';
import { parseContents, validateContents, type LocalText, type OfferContent } from './offers';

/**
 * KODE REDEEM (0.29.0) — aturan bersama game, server pembayaran, dan halaman admin.
 * Pemain mengetik kode → server memeriksa & mengirim hadiahnya sebagai SURAT PRIBADI di Kotak Surat
 * (hadiah lalu diklaim lewat surat: satu jalur hadiah). Semua keputusan di server.
 */

export const REDEEM_LIMITS = {
  /** Panjang kode setelah dinormalkan. */
  minLength: 4,
  maxLength: 32,
  /** Panjang kode unik buatan admin (≥ 10 supaya tidak bisa ditebak). */
  uniqueLength: 12,
  /** Kode unik paling banyak per pembuatan. */
  uniquePerBatch: 1000,
  /** Percobaan GAGAL per akun per jendela. */
  failsPerUid: 5,
  /** Percobaan per IP per jendela. */
  triesPerIp: 20,
  /** Panjang jendela rate limit. */
  windowMs: 10 * 60_000,
} as const;

/** Alfabet kode unik: tanpa huruf/angka yang mirip (O/0, I/1). */
export const REDEEM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Huruf besar, buang spasi & tanda strip. Tidak memeriksa panjang. */
export function normalizeCode(raw: unknown): string {
  return typeof raw === 'string' ? raw.toUpperCase().replace(/[\s-]+/g, '') : '';
}

/** Kode yang bentuknya sah (setelah dinormalkan). */
export function codeShapeOk(code: string): boolean {
  return code.length >= REDEEM_LIMITS.minLength && code.length <= REDEEM_LIMITS.maxLength && /^[A-Z0-9]+$/.test(code);
}

/** Satu kode unik acak (crypto.getRandomValues, tanpa bias modulo karena alfabet 32 huruf). */
export function randomCode(length: number = REDEEM_LIMITS.uniqueLength, rand: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  const bytes = rand(length);
  let out = '';
  for (let i = 0; i < length; i++) out += REDEEM_ALPHABET[bytes[i]! % REDEEM_ALPHABET.length];
  return out;
}

/** Data kode dari formulir admin (sudah diperiksa). */
export interface RedeemInput {
  kind: 'shared' | 'single';
  /** Kode bersama (kind 'shared'). */
  code: string;
  /** Jumlah kode unik (kind 'single'). */
  count: number;
  title: LocalText;
  contents: OfferContent[];
  /** Batas total pemakaian kode bersama (null = tanpa batas). */
  maxUses: number | null;
  startsAt: number | null;
  expiresAt: number | null;
}

/** Periksa formulir kode redeem. Semua masalah dikembalikan sekaligus (bahasa Indonesia, untuk admin). */
export function validateRedeemInput(raw: unknown): { value: RedeemInput | null; problems: string[] } {
  const b = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const problems: string[] = [];
  const kind = b.kind === 'shared' || b.kind === 'single' ? b.kind : null;
  if (!kind) problems.push('Jenis kode harus "bersama" atau "unik".');
  let code = '';
  let count = 0;
  let maxUses: number | null = null;
  if (kind === 'shared') {
    code = normalizeCode(b.code);
    if (!codeShapeOk(code)) problems.push(`Kode harus ${REDEEM_LIMITS.minLength}–${REDEEM_LIMITS.maxLength} huruf/angka (spasi & strip dibuang).`);
    if (b.maxUses !== null && b.maxUses !== undefined && b.maxUses !== '') {
      const n = Number(b.maxUses);
      if (!Number.isInteger(n) || n < 1 || n > 10_000_000) problems.push('Batas pemakaian harus angka bulat ≥ 1 (kosong = tanpa batas).');
      else maxUses = n;
    }
  }
  if (kind === 'single') {
    count = Number(b.count);
    if (!Number.isInteger(count) || count < 1 || count > REDEEM_LIMITS.uniquePerBatch) problems.push(`Jumlah kode unik harus 1–${REDEEM_LIMITS.uniquePerBatch}.`);
    maxUses = 1;
  }
  const title = textField(b.title, 'Judul surat hadiah', 80, true, problems);
  let contents: OfferContent[] = [];
  if (!Array.isArray(b.contents) || !b.contents.length) problems.push('Isi hadiah wajib diisi.');
  else {
    const c = validateContents(b.contents);
    if (c.length) problems.push(...c);
    else contents = parseContents(b.contents)!;
  }
  const startsAt = timeField(b.startsAt, 'Waktu mulai', problems);
  const expiresAt = timeField(b.expiresAt, 'Waktu kedaluwarsa', problems);
  if (startsAt !== null && expiresAt !== null && expiresAt <= startsAt) problems.push('Waktu kedaluwarsa harus setelah waktu mulai.');
  if (problems.length || !kind) return { value: null, problems };
  return { value: { kind, code, count, title, contents, maxUses, startsAt, expiresAt }, problems };
}
