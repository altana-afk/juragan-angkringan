import { MAIL_ID_RE } from '../../../src/premium/mail';
import { codeShapeOk, normalizeCode, REDEEM_LIMITS } from '../../../src/premium/redeem';
import { mailFromRow } from './mail';
import type { PaymentRepo } from './repo';
import { PaymentError } from './service';
import type { MailRow } from './types';

/** Pesan seragam untuk semua kegagalan selain "sudah kamu pakai" (anti tebak: tidak membocorkan kode mana yang ada). */
export const REDEEM_INVALID = 'Kode tidak valid atau sudah tidak berlaku.';
export const REDEEM_USED = 'Kode ini sudah kamu pakai.';
export const REDEEM_OK = 'Kode berhasil! Hadiah dikirim ke Kotak Surat.';

function hex(n: number): string {
  return [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * TUKAR KODE REDEEM di server (0.29.0): POST /v1/redeem { code }.
 * Lolos → pemakaian dicatat & surat pribadi `R-…` berisi hadiah kode dibuat dalam SATU transaksi (repo.redeemCode).
 * Anti tebak: per akun 5 percobaan gagal / 10 menit, per IP 20 percobaan / 10 menit.
 */
export class RedeemService {
  constructor(
    private readonly repo: PaymentRepo,
    private readonly now: () => number = Date.now,
    private readonly newMailId: () => string = () => `R-${hex(8)}`,
  ) {}

  async redeem(uid: string, raw: unknown, ip: string | null): Promise<{ ok: true; message: string; mailId: string }> {
    const now = this.now();
    const win = Math.floor(now / REDEEM_LIMITS.windowMs);
    if ((await this.repo.hitRateLimit(`redeem-ip:${ip ?? 'unknown'}`, win)) > REDEEM_LIMITS.triesPerIp) throw new PaymentError('rate_limited', 429, 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.');
    if ((await this.repo.peekRateLimit(`redeem:${uid}`, win)) >= REDEEM_LIMITS.failsPerUid) throw new PaymentError('rate_limited', 429, 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.');
    const fail = async (code: 'redeem_invalid' | 'redeem_used'): Promise<never> => {
      await this.repo.hitRateLimit(`redeem:${uid}`, win);
      throw new PaymentError(code, 409, code === 'redeem_used' ? REDEEM_USED : REDEEM_INVALID);
    };
    const code = normalizeCode(raw);
    if (!codeShapeOk(code)) return fail('redeem_invalid');
    const row = await this.repo.getRedeemCode(code);
    if (!row) return fail('redeem_invalid');
    const parsed = mailFromRow({ id: 'R-check', audience: 'uids', title: row.title, body: row.title, contents: row.contents, starts_at: 0, expires_at: null, new_accounts: 1, created_at: 0, revoked_at: null });
    if (!parsed || !parsed.contents.length) return fail('redeem_invalid');
    const id = this.newMailId();
    if (!MAIL_ID_RE.test(id)) throw new Error('mail id');
    const mail: MailRow = {
      id,
      audience: 'uids',
      title: row.title,
      body: JSON.stringify({ id: `Hadiah dari kode ${code}. Tekan Klaim untuk menerimanya.`, en: `Reward from code ${code}. Press Claim to receive it.` }),
      contents: row.contents,
      starts_at: now,
      expires_at: null,
      new_accounts: 1,
      created_at: now,
      revoked_at: null,
    };
    const res = await this.repo.redeemCode(uid, code, mail, now);
    if (res === 'used') return fail('redeem_used');
    if (res === 'invalid') return fail('redeem_invalid');
    return { ok: true, message: REDEEM_OK, mailId: id };
  }
}
