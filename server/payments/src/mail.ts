import { claimableSeasons, seasonAt } from '../../../src/premium/monthly';
import { MAIL_ID_RE, MAIL_LIMITS, SYSTEM_MAIL_RE, mailDeletable, systemMail, unreadCount, type MailResponse, type MailView } from '../../../src/premium/mail';
import { parseContents, type LocalText, type OfferContent } from '../../../src/premium/offers';
import { MonthlyService } from './monthly';
import { localText } from './offers';
import type { PaymentRepo } from './repo';
import { PaymentError } from './service';
import type { MailRow, MailStateRow } from './types';

/**
 * KOTAK SURAT di server (0.29.0). Daftar surat untuk akun = surat admin/redeem dari database + surat sistem
 * (dihitung dari jadwal season, src/premium/mail.ts). Hadiah surat admin/redeem diklaim lewat operasi akun
 * `mail_claim` (server/payments/src/account.ts); hadiah season lalu lewat `mp_claim`.
 */

/** Surat admin/redeem dari baris database. null = data rusak (tidak ditampilkan & tidak bisa diklaim). */
export function mailFromRow(r: MailRow): { title: LocalText; body: LocalText; contents: OfferContent[] } | null {
  const title = localText(r.title);
  const body = localText(r.body);
  let contents: OfferContent[] | null = [];
  try {
    const raw = JSON.parse(r.contents) as unknown;
    contents = Array.isArray(raw) && raw.length === 0 ? [] : parseContents(raw);
  } catch {
    contents = null;
  }
  if (!title || !body || !contents) return null;
  return { title, body, contents };
}

export class MailService {
  private readonly now: () => number;
  private readonly monthly: MonthlyService;

  constructor(
    private readonly repo: PaymentRepo,
    now: () => number = Date.now,
  ) {
    this.now = now;
    this.monthly = new MonthlyService(repo, now);
  }

  /** Semua surat yang berlaku untuk akun (terbaru dulu) + jumlah belum dibaca. */
  async list(uid: string): Promise<MailResponse> {
    const now = this.now();
    const mail = await this.views(uid, now);
    return { mail, unread: unreadCount(mail), serverNow: now };
  }

  private async views(uid: string, now: number): Promise<MailView[]> {
    const cur = seasonAt(now);
    const prev = cur - 1;
    const [rows, states, prevState] = await Promise.all([
      this.repo.mailFor(uid, now, MAIL_LIMITS.list),
      this.repo.mailStates(uid),
      prev >= 1 && claimableSeasons(now).includes(prev) ? this.monthly.seasonState(uid, prev) : Promise.resolve(null),
    ]);
    const state = new Map<string, MailStateRow>(states.map((s) => [s.mail_id, s]));
    const out: MailView[] = [];
    for (const r of rows) {
      const m = mailFromRow(r);
      if (!m) continue;
      const st = state.get(r.id);
      out.push({ id: r.id, system: null, title: m.title, body: m.body, contents: m.contents, seasonRewards: [], startsAt: r.starts_at, expiresAt: r.expires_at, read: !!st?.read_at, claimed: !!st?.claimed_at });
    }
    for (const s of systemMail(now, prevState)) {
      const st = state.get(s.id);
      if (st?.deleted_at) continue;
      out.push({ ...s, read: !!st?.read_at, claimed: false });
    }
    return out.sort((a, b) => b.startsAt - a.startsAt || a.id.localeCompare(b.id)).slice(0, MAIL_LIMITS.list);
  }

  /** Surat milik akun yang sedang berlaku. Tidak ada → 404. */
  private async find(uid: string, id: string, now: number): Promise<MailView> {
    if (!MAIL_ID_RE.test(id) && !SYSTEM_MAIL_RE.test(id)) throw new PaymentError('bad_mail', 400);
    const m = (await this.views(uid, now)).find((x) => x.id === id);
    if (!m) throw new PaymentError('not_found', 404);
    return m;
  }

  async read(uid: string, id: string): Promise<MailResponse> {
    const now = this.now();
    const m = await this.find(uid, id, now);
    if (!m.read) await this.repo.markMail(uid, id, 'read', now);
    return this.list(uid);
  }

  /** Sembunyikan surat: hanya pengumuman, atau surat yang hadiahnya sudah diklaim. */
  async remove(uid: string, id: string): Promise<MailResponse> {
    const now = this.now();
    const m = await this.find(uid, id, now);
    if (!mailDeletable(m)) throw new PaymentError('mail_has_reward', 409, 'Klaim hadiahnya dulu sebelum menghapus surat.');
    await this.repo.markMail(uid, id, 'deleted', now);
    return this.list(uid);
  }

  /** Data klaim untuk op mail_claim: surat berlaku untuk akun, berisi hadiah, belum diklaim. */
  async claimable(uid: string, id: string, now: number): Promise<{ mailId: string; title: LocalText; contents: OfferContent[] }> {
    if (!MAIL_ID_RE.test(id)) throw new PaymentError('bad_mail', 400);
    const m = await this.find(uid, id, now);
    if (m.claimed) throw new PaymentError('mail_claimed', 409, 'Hadiah surat ini sudah diklaim.');
    if (!m.contents.length || !m.title) throw new PaymentError('mail_empty', 409, 'Surat ini tidak berisi hadiah.');
    return { mailId: m.id, title: m.title, contents: m.contents };
  }
}
