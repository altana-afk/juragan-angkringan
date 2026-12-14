import { BOOSTER_PASS_KINDS, ITEM_IDS, REAL_DAY_MS, THEMES, type BoosterPassKind, type ItemId } from '../../../src/config/premiumConfig';
import { OFFER_ARTS, OFFER_ID_RE, OFFER_LIMITS, themeProductId, validateOfferInput } from '../../../src/premium/offers';
import { offerFromRow, offerWrite } from './offers';
import { MAIL_ID_RE, MAIL_LIMITS, validateMailInput } from '../../../src/premium/mail';
import { mailFromRow } from './mail';
import { normalizeCode, randomCode, REDEEM_LIMITS, validateRedeemInput } from '../../../src/premium/redeem';
import type { RedeemCodeRow } from './types';
import { SEASON_PLANS } from '../../../src/config/monthlySeasons';
import type { MpReward } from '../../../src/config/monthlyPassConfig';
import { seasonAt, seasonInfo, seasonTracks } from '../../../src/premium/monthly';
import { creditDiamonds, debitDiamonds } from '../../../src/premium/profile';
import { parseState, type AccountState } from './account';
import { SERVER_PRODUCTS } from './catalog';
import { D1Repo, type D1Like } from './repo';
import { PaymentError } from './service';
import type { AccountRow } from './types';

/**
 * HALAMAN ADMIN (0.27.1): alat pemilik game untuk mengurus akun pemain tanpa menulis SQL.
 *
 * - Hanya bisa dipakai dengan token admin (`wrangler secret put ADMIN_TOKEN`). Tanpa token, rute admin tidak ada.
 * - Perubahan dompet memakai nomor versi yang sama dengan game, jadi tidak menimpa transaksi pemain yang sedang jalan.
 * - Setiap perubahan dicatat di tabel admin_log (waktu, tindakan, akun, detail, IP).
 * - Catatan pembayaran (payment_orders, diamond_grants, payment_events) tidak pernah diubah dari sini, kecuali
 *   lewat konsol SQL yang memang memberi akses penuh.
 */

const UID_RE = /^[A-Za-z0-9_-]{6,128}$/;
const MAX_ATTEMPTS = 5;

export interface AdminContext {
  ip: string | null;
}

function needUid(v: unknown): string {
  const uid = typeof v === 'string' ? v.trim() : '';
  if (!UID_RE.test(uid)) throw new PaymentError('bad_uid', 400, 'UID tidak valid.');
  return uid;
}

function needInt(v: unknown, name: string, min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER): number {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isInteger(n) || n < min || n > max) throw new PaymentError('bad_number', 400, `${name} harus bilangan bulat ${min} sampai ${max}.`);
  return n;
}

function isProductId(id: string): boolean {
  return SERVER_PRODUCTS.some((p) => p.id === id && (p.kind === 'pass' || p.kind === 'theme' || p.kind === 'perm_booster')) || /^monthly_pass:[1-9]\d{0,4}$/.test(id);
}

export class AdminService {
  private readonly repo: D1Repo;

  constructor(
    private readonly db: D1Like,
    private readonly ctx: AdminContext,
    private readonly now: () => number = () => Date.now(),
  ) {
    this.repo = new D1Repo(db);
  }

  private async log(action: string, uid: string | null, detail: unknown): Promise<void> {
    await this.db
      .prepare('INSERT INTO admin_log (at, action, uid, detail, ip) VALUES (?, ?, ?, ?, ?)')
      .bind(this.now(), action, uid, JSON.stringify(detail ?? {}), this.ctx.ip)
      .run();
  }

  /** Ubah dompet akun dengan aman (versi diperiksa; bentrok dengan game → baca ulang & ulangi). */
  private async editWallet(uid: string, action: string, detail: unknown, fn: (s: AccountState, now: number) => void): Promise<void> {
    for (let i = 0; i < MAX_ATTEMPTS; i++) {
      const row = await this.repo.loadAccount(uid);
      const state = parseState(row);
      const now = this.now();
      fn(state, now);
      const ok = await this.repo.commitAccount({ uid, prevVersion: row?.version ?? null, state: JSON.stringify(state), at: now, creditedGrants: [] });
      if (ok) {
        await this.log(action, uid, detail);
        return;
      }
    }
    throw new PaymentError('account_busy', 409, 'Akun sedang dipakai. Coba lagi.');
  }

  // ------------------------------------------------------------ baca

  async overview(): Promise<Record<string, unknown>> {
    const one = async (sql: string): Promise<number> => Number((await this.db.prepare(sql).first<{ n: number }>())?.n ?? 0);
    const now = this.now();
    const season = seasonAt(now);
    const [accounts, paidOrders, revenue, pendingOrders, recent, ents, logs] = await Promise.all([
      one('SELECT COUNT(*) AS n FROM premium_accounts'),
      one("SELECT COUNT(*) AS n FROM payment_orders WHERE status = 'paid'"),
      one("SELECT COALESCE(SUM(amount), 0) AS n FROM payment_orders WHERE status = 'paid'"),
      one("SELECT COUNT(*) AS n FROM payment_orders WHERE status = 'pending'"),
      this.db.prepare("SELECT uid, updated_at, json_extract(state, '$.wallet.diamonds') AS diamonds FROM premium_accounts ORDER BY updated_at DESC LIMIT 30").all(),
      this.db.prepare('SELECT product_id, COUNT(*) AS n FROM entitlements GROUP BY product_id ORDER BY n DESC').all(),
      this.logs(15),
    ]);
    return {
      now,
      season: season >= 1 ? seasonInfo(season) : null,
      stats: { accounts, paidOrders, revenue, pendingOrders },
      entitlements: ents.results,
      recentAccounts: recent.results,
      logs,
      catalog: {
        items: ITEM_IDS,
        boosters: BOOSTER_PASS_KINDS,
        products: SERVER_PRODUCTS.filter((p) => p.kind === 'pass' || p.kind === 'theme' || p.kind === 'perm_booster').map((p) => ({ id: p.id, name: p.name })),
      },
    };
  }

  async search(q: unknown): Promise<{ results: { uid: string; where: string }[] }> {
    const s = typeof q === 'string' ? q.trim() : '';
    if (s.length < 3) throw new PaymentError('bad_query', 400, 'Ketik minimal 3 huruf dari UID atau ID pesanan.');
    const like = `${s.replace(/[%_]/g, '')}%`;
    const rows = await this.db
      .prepare(
        `SELECT uid, 'dompet' AS "where" FROM premium_accounts WHERE uid LIKE ?
         UNION SELECT uid, 'pesanan ' || order_id FROM payment_orders WHERE uid LIKE ? OR order_id LIKE ?
         UNION SELECT uid, 'monthly pass' FROM mp_progress WHERE uid LIKE ?
         LIMIT 30`,
      )
      .bind(like, like, like, like)
      .all<{ uid: string; where: string }>();
    return { results: rows.results };
  }

  async account(uidRaw: unknown): Promise<Record<string, unknown>> {
    const uid = needUid(uidRaw);
    const row = await this.db.prepare('SELECT uid, state, version, updated_at FROM premium_accounts WHERE uid = ?').bind(uid).first<AccountRow>();
    let state: AccountState | null = null;
    let corrupt = false;
    try {
      state = row ? parseState(row) : null;
    } catch {
      corrupt = true;
    }
    const q = (sql: string) => this.db.prepare(sql).bind(uid).all();
    const [ents, orders, grants, progress, claims, ops, logs] = await Promise.all([
      q('SELECT product_id, order_id, granted_at FROM entitlements WHERE uid = ? ORDER BY granted_at DESC'),
      q('SELECT order_id, product_id, amount, status, mode, created_at, paid_at FROM payment_orders WHERE uid = ? ORDER BY created_at DESC LIMIT 50'),
      q('SELECT grant_id, product_id, diamonds, granted_at, claimed_at FROM diamond_grants WHERE uid = ? ORDER BY granted_at DESC LIMIT 50'),
      q('SELECT season, points, updated_at FROM mp_progress WHERE uid = ? ORDER BY season DESC'),
      q('SELECT season, level, track, at FROM mp_claims WHERE uid = ? ORDER BY season DESC, level'),
      q('SELECT idem_key, op, at FROM account_ops WHERE uid = ? ORDER BY at DESC LIMIT 20'),
      this.db.prepare('SELECT id, at, action, uid, detail FROM admin_log WHERE uid = ? ORDER BY id DESC LIMIT 20').bind(uid).all(),
    ]);
    return {
      uid,
      exists: Boolean(row),
      corrupt,
      version: row?.version ?? null,
      updatedAt: row?.updated_at ?? null,
      wallet: state
        ? {
            diamonds: state.wallet.diamonds,
            items: state.items,
            boosters: state.boosters.until,
            ledger: state.wallet.ledger.slice(-30).reverse(),
            daily: state.daily,
          }
        : null,
      entitlements: ents.results,
      orders: orders.results,
      grants: grants.results,
      monthly: { progress: progress.results, claims: claims.results },
      ops: ops.results,
      logs: logs.results,
    };
  }

  /** Jadwal & hadiah season: season lalu, berjalan, dan 4 berikutnya (untuk memeriksa rencana hadiah). */
  seasons(): Record<string, unknown> {
    const now = this.now();
    const cur = Math.max(1, seasonAt(now));
    const label = (r: MpReward): string => {
      switch (r.kind) {
        case 'cash':
          return `Kas Rp${r.amount.toLocaleString('id-ID')}`;
        case 'diamonds':
          return `${r.amount} diamond`;
        case 'item':
          return `${r.qty}× ${r.item}`;
        case 'theme':
          return `Tema ${r.themeId}`;
        case 'badge':
          return 'Lencana Juragan Bulanan';
      }
    };
    const list = [];
    for (let id = Math.max(1, cur - 1); id <= cur + 4; id++) {
      const info = seasonInfo(id);
      const plan = SEASON_PLANS[id];
      const tracks = seasonTracks(id);
      const special = (['free', 'paid'] as const).flatMap((track) =>
        Object.keys(plan?.[track] ?? {}).map((lv) => ({ track, level: Number(lv), reward: label(tracks[track][Number(lv) - 1]!) })),
      );
      list.push({
        ...info,
        status: now < info.startsAt ? 'akan datang' : now < info.endsAt ? 'berjalan' : 'selesai',
        title: plan?.title.id ?? null,
        planned: Boolean(plan),
        special,
        free: tracks.free.map(label),
        paid: tracks.paid.map(label),
      });
    }
    return { now, current: seasonAt(now), seasons: list };
  }

  async logs(limit = 100): Promise<unknown[]> {
    const n = Math.max(1, Math.min(500, Math.floor(limit)));
    return (await this.db.prepare(`SELECT id, at, action, uid, detail, ip FROM admin_log ORDER BY id DESC LIMIT ${n}`).all()).results;
  }

  // ------------------------------------------------------------ ubah

  async diamonds(b: Record<string, unknown>): Promise<{ ok: true }> {
    const uid = needUid(b.uid);
    const amount = needInt(b.amount, 'Jumlah', -10_000_000, 10_000_000);
    if (amount === 0) throw new PaymentError('bad_number', 400, 'Jumlah tidak boleh 0.');
    const reason = String(b.reason ?? '').slice(0, 200);
    await this.editWallet(uid, 'diamonds', { amount, reason }, (s, now) => {
      if (amount > 0) creditDiamonds(s, amount, 'admin', now, reason || undefined);
      else {
        const take = Math.min(-amount, s.wallet.diamonds);
        if (take > 0) debitDiamonds(s, take, 'admin', now, reason || undefined);
      }
    });
    return { ok: true };
  }

  async setItem(b: Record<string, unknown>): Promise<{ ok: true }> {
    const uid = needUid(b.uid);
    const item = String(b.item ?? '') as ItemId;
    if (!ITEM_IDS.includes(item)) throw new PaymentError('bad_item', 400, 'Item tidak dikenal.');
    const qty = needInt(b.qty, 'Jumlah item', 0, 100_000);
    await this.editWallet(uid, 'item', { item, qty }, (s) => {
      s.items[item] = qty;
    });
    return { ok: true };
  }

  /** days > 0: tambah waktu setelah masa aktif (tanpa batas 30 hari); days = 0: hentikan sekarang. */
  async booster(b: Record<string, unknown>): Promise<{ ok: true }> {
    const uid = needUid(b.uid);
    const kind = String(b.kind ?? '') as BoosterPassKind;
    if (!BOOSTER_PASS_KINDS.includes(kind)) throw new PaymentError('bad_booster', 400, 'Booster tidak dikenal.');
    const days = needInt(b.days, 'Hari', 0, 365);
    await this.editWallet(uid, 'booster', { kind, days }, (s, now) => {
      s.boosters.until[kind] = days === 0 ? 0 : Math.max(now, s.boosters.until[kind] ?? 0) + days * REAL_DAY_MS;
    });
    return { ok: true };
  }

  async entitlement(b: Record<string, unknown>): Promise<{ ok: true }> {
    const uid = needUid(b.uid);
    const productId = String(b.productId ?? '').trim();
    if (!isProductId(productId)) throw new PaymentError('bad_product', 400, 'Produk tidak dikenal (Pass, tema, booster permanen, atau monthly_pass:<season>).');
    if (b.action === 'revoke') {
      await this.db.prepare('DELETE FROM entitlements WHERE uid = ? AND product_id = ?').bind(uid, productId).run();
      await this.log('entitlement_revoke', uid, { productId });
    } else {
      await this.db
        .prepare('INSERT OR IGNORE INTO entitlements (uid, product_id, order_id, granted_at) VALUES (?, ?, ?, ?)')
        .bind(uid, productId, `ADMIN-${uid}-${productId}`, this.now())
        .run();
      await this.log('entitlement_grant', uid, { productId });
    }
    return { ok: true };
  }

  async monthlyPoints(b: Record<string, unknown>): Promise<{ ok: true }> {
    const uid = needUid(b.uid);
    const season = needInt(b.season, 'Season', 1, 99_999);
    const points = needInt(b.points, 'Poin', 0, 10_000_000);
    await this.db
      .prepare('INSERT INTO mp_progress (uid, season, points, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(uid, season) DO UPDATE SET points = excluded.points, updated_at = excluded.updated_at')
      .bind(uid, season, points, this.now())
      .run();
    await this.log('monthly_points', uid, { season, points });
    return { ok: true };
  }

  /** Hapus catatan klaim (hadiah bisa diklaim lagi). Tema yang sudah didapat tidak dicabut. */
  async monthlyResetClaims(b: Record<string, unknown>): Promise<{ removed: number }> {
    const uid = needUid(b.uid);
    const season = needInt(b.season, 'Season', 1, 99_999);
    const r = await this.db.prepare('DELETE FROM mp_claims WHERE uid = ? AND season = ?').bind(uid, season).run();
    await this.log('monthly_reset_claims', uid, { season, removed: r.meta.changes });
    return { removed: r.meta.changes };
  }

  // ------------------------------------------------------------ Toko Dinamis (0.28.0)

  /** Semua penawaran (juga yang nonaktif/rusak) + penjualan, dan daftar pilihan untuk formulir. */
  async offers(): Promise<Record<string, unknown>> {
    const [rows, stats] = await Promise.all([this.repo.listOffers(), this.repo.offerStats()]);
    const by = new Map(stats.map((s) => [s.offer_id, s]));
    return {
      now: this.now(),
      offers: rows.map((r) => {
        const def = offerFromRow(r);
        const st = by.get(r.id);
        return {
          id: r.id,
          broken: def === null,
          def,
          raw: def ? null : r,
          active: r.active === 1,
          version: r.version,
          updatedAt: r.updated_at,
          sold: st?.sold ?? 0,
          buyers: st?.buyers ?? 0,
          revenue: st?.revenue ?? 0,
        };
      }),
      catalog: {
        items: ITEM_IDS,
        boosters: BOOSTER_PASS_KINDS,
        themes: THEMES.filter((t) => !t.free && themeProductId(t.id)).map((t) => ({ id: t.id, name: t.name, category: t.category ?? 'tampilan' })),
        arts: OFFER_ARTS,
        limits: OFFER_LIMITS,
      },
    };
  }

  private needOfferId(v: unknown): string {
    const id = typeof v === 'string' ? v.trim() : '';
    if (!OFFER_ID_RE.test(id)) throw new PaymentError('bad_offer_id', 400, 'ID penawaran tidak valid.');
    return id;
  }

  /**
   * Buat (`mode: 'create'`) atau ubah (`mode: 'update'`) penawaran. Isi & harga diperiksa validateOfferInput;
   * semua masalah dikembalikan dalam satu pesan. Mengubah penawaran menaikkan versinya; pesanan & pembelian lama
   * tetap memakai isi saat dibeli.
   */
  async saveOffer(b: Record<string, unknown>): Promise<{ id: string; version: number; created: boolean }> {
    const { value, problems } = validateOfferInput(b);
    if (!value) throw new PaymentError('bad_offer', 400, problems.join(' '), { problems });
    const exists = (await this.repo.getOffer(value.id)) !== null;
    if (b.mode === 'create' && exists) throw new PaymentError('offer_exists', 409, `ID "${value.id}" sudah dipakai penawaran lain.`);
    if (b.mode === 'update' && !exists) throw new PaymentError('offer_missing', 404, 'Penawaran tidak ditemukan.');
    const res = await this.repo.saveOffer(offerWrite(value), this.now());
    await this.log('offer_save', null, { id: value.id, version: res.version, created: res.created, priceKind: value.priceKind, price: value.price, contents: value.contents, limit: value.limitPerAccount });
    return { id: value.id, ...res };
  }

  async setOfferActive(idRaw: unknown, b: Record<string, unknown>): Promise<{ id: string; active: boolean }> {
    const id = this.needOfferId(idRaw);
    if (typeof b.active !== 'boolean') throw new PaymentError('bad_active', 400, 'Status aktif harus true/false.');
    const row = await this.repo.getOffer(id);
    if (!row) throw new PaymentError('offer_missing', 404, 'Penawaran tidak ditemukan.');
    if (b.active && !offerFromRow(row)) throw new PaymentError('offer_broken', 409, 'Data penawaran rusak. Simpan ulang lewat formulir sebelum menyalakannya.');
    await this.repo.setOfferActive(id, b.active, this.now());
    await this.log(b.active ? 'offer_on' : 'offer_off', null, { id, version: row.version });
    return { id, active: b.active };
  }

  /** Pembeli penawaran (200 terbaru), dengan tanda pembelian yang melewati batas per akun. */
  async offerBuyers(idRaw: unknown): Promise<Record<string, unknown>> {
    const id = this.needOfferId(idRaw);
    const row = await this.repo.getOffer(id);
    if (!row) throw new PaymentError('offer_missing', 404, 'Penawaran tidak ditemukan.');
    const [list, over] = await Promise.all([
      this.repo.offerPurchases(id, 200),
      this.db
        .prepare("SELECT e.order_id, e.received_at, e.note FROM payment_events e JOIN payment_orders o ON o.order_id = e.order_id WHERE e.status = 'offer_over_limit' AND o.product_id = ? ORDER BY e.id DESC LIMIT 50")
        .bind(`offer:${id}`)
        .all(),
    ]);
    const perUid = new Map<string, number>();
    for (const p of list) perUid.set(p.uid, (perUid.get(p.uid) ?? 0) + 1);
    const limit = row.limit_per_account;
    return {
      id,
      limit,
      buyers: list.map((p) => ({ ...p, overLimit: limit !== null && (perUid.get(p.uid) ?? 0) > limit })),
      overLimitEvents: over.results,
    };
  }

  /** Hapus penawaran yang belum pernah dibeli/dipesan. Yang sudah pernah dibeli cukup dinonaktifkan. */
  async deleteOffer(idRaw: unknown): Promise<{ deleted: true }> {
    const id = this.needOfferId(idRaw);
    const r = await this.repo.deleteOffer(id);
    if (r === 'missing') throw new PaymentError('offer_missing', 404, 'Penawaran tidak ditemukan.');
    if (r === 'has_purchases') throw new PaymentError('offer_has_purchases', 409, 'Penawaran ini sudah pernah dipesan/dibeli, jadi tidak bisa dihapus. Nonaktifkan saja.');
    await this.log('offer_delete', null, { id });
    return { deleted: true };
  }

  // ---------------- Kotak Surat (0.29.0)

  /** Pilihan formulir isi hadiah (sama dengan Penawaran). */
  private contentCatalog(): Record<string, unknown> {
    return {
      items: ITEM_IDS,
      boosters: BOOSTER_PASS_KINDS,
      themes: THEMES.filter((t) => !t.free && themeProductId(t.id)).map((t) => ({ id: t.id, name: t.name, category: t.category ?? 'tampilan' })),
      arts: OFFER_ARTS,
      limits: OFFER_LIMITS,
      mail: MAIL_LIMITS,
    };
  }

  /** Surat terbaru (200) + statistik terkirim/dibaca/diklaim. */
  async mail(): Promise<Record<string, unknown>> {
    const rows = await this.repo.listMail(200);
    const stats = new Map((await this.repo.mailStats(rows.map((r) => r.id))).map((s) => [s.mail_id, s]));
    return {
      now: this.now(),
      mail: rows.map((r) => {
        const m = mailFromRow(r);
        const st = stats.get(r.id);
        return {
          id: r.id,
          broken: m === null,
          audience: r.audience,
          title: m?.title ?? null,
          body: m?.body ?? null,
          contents: m?.contents ?? [],
          startsAt: r.starts_at,
          expiresAt: r.expires_at,
          newAccounts: r.new_accounts === 1,
          createdAt: r.created_at,
          revokedAt: r.revoked_at,
          targets: st?.targets ?? null,
          read: st?.read ?? 0,
          claimed: st?.claimed ?? 0,
        };
      }),
      catalog: this.contentCatalog(),
    };
  }

  /**
   * Kirim surat (atau `preview: true` = periksa saja tanpa menyimpan). Penerima: semua akun, atau daftar UID
   * yang ditempel (dipisah spasi/baris/koma). Semua masalah dikembalikan sekaligus.
   */
  async sendMail(b: Record<string, unknown>): Promise<Record<string, unknown>> {
    const { value, problems } = validateMailInput(b);
    if (!value) throw new PaymentError('bad_mail', 400, problems.join(' '), { problems });
    const now = this.now();
    const summary = { audience: value.audience, targets: value.audience === 'uids' ? value.uids.length : null, title: value.title, contents: value.contents, startsAt: value.startsAt ?? now, expiresAt: value.expiresAt, newAccounts: value.newAccounts };
    if (b.preview === true) return { preview: true, ...summary, body: value.body };
    const id = `M-${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
    await this.repo.insertMail(
      {
        id,
        audience: value.audience,
        title: JSON.stringify(value.title),
        body: JSON.stringify(value.body),
        contents: JSON.stringify(value.contents),
        starts_at: value.startsAt ?? now,
        expires_at: value.expiresAt,
        new_accounts: value.newAccounts ? 1 : 0,
        created_at: now,
        revoked_at: null,
      },
      value.uids,
    );
    await this.log('mail_send', value.audience === 'uids' && value.uids.length === 1 ? value.uids[0]! : null, { id, ...summary });
    return { id, ...summary };
  }

  private needMailId(v: unknown): string {
    const id = typeof v === 'string' ? v.trim() : '';
    if (!MAIL_ID_RE.test(id)) throw new PaymentError('bad_mail_id', 400, 'ID surat tidak valid.');
    return id;
  }

  /** Tarik surat: hilang dari kotak surat pemain; hadiah yang sudah diklaim tetap. */
  async revokeMail(idRaw: unknown): Promise<{ id: string; revoked: true }> {
    const id = this.needMailId(idRaw);
    if (!(await this.repo.getMail(id))) throw new PaymentError('mail_missing', 404, 'Surat tidak ditemukan.');
    if (!(await this.repo.revokeMail(id, this.now()))) throw new PaymentError('mail_revoked', 409, 'Surat sudah ditarik.');
    await this.log('mail_revoke', null, { id });
    return { id, revoked: true };
  }

  /** Penerima surat 'uids' (500 pertama). */
  async mailTargets(idRaw: unknown): Promise<{ id: string; uids: string[] }> {
    const id = this.needMailId(idRaw);
    if (!(await this.repo.getMail(id))) throw new PaymentError('mail_missing', 404, 'Surat tidak ditemukan.');
    return { id, uids: await this.repo.mailTargets(id, 500) };
  }

  // ---------------- Kode Redeem (0.29.0)

  /**
   * Daftar kode: kode bersama satu per baris, kode unik dikelompokkan per batch. Kunci baris (`key`) = kode
   * bersama atau id batch; dipakai untuk aktif/nonaktif & daftar pemakai.
   */
  async redeem(): Promise<Record<string, unknown>> {
    const rows = await this.repo.listRedeemCodes(5000);
    const uses = new Map((await this.repo.redeemUseCounts(rows.map((r) => r.code))).map((u) => [u.code, u.uses]));
    const groups = new Map<string, { rows: RedeemCodeRow[]; uses: number }>();
    for (const r of rows) {
      const key = r.kind === 'single' && r.batch_id ? r.batch_id : r.code;
      const g = groups.get(key) ?? { rows: [], uses: 0 };
      g.rows.push(r);
      g.uses += uses.get(r.code) ?? 0;
      groups.set(key, g);
    }
    return {
      now: this.now(),
      codes: [...groups.entries()].map(([key, g]) => {
        const r = g.rows[0]!;
        const m = mailFromRow({ id: 'R-view', audience: 'uids', title: r.title, body: r.title, contents: r.contents, starts_at: 0, expires_at: null, new_accounts: 1, created_at: 0, revoked_at: null });
        return {
          key,
          kind: r.kind,
          code: r.kind === 'shared' ? r.code : null,
          count: g.rows.length,
          broken: m === null,
          title: m?.title ?? null,
          contents: m?.contents ?? [],
          maxUses: r.kind === 'shared' ? r.max_uses : g.rows.length,
          uses: g.uses,
          startsAt: r.starts_at,
          expiresAt: r.expires_at,
          active: g.rows.some((x) => x.active === 1),
          createdAt: r.created_at,
        };
      }),
      catalog: this.contentCatalog(),
      limits: REDEEM_LIMITS,
    };
  }

  /**
   * Buat kode bersama (diketik admin) atau N kode unik acak (`preview: true` = periksa saja). Kode unik
   * dikembalikan semua supaya bisa diunduh sebagai CSV; setelah itu hanya bisa dilihat lewat Konsol SQL.
   */
  async createRedeem(b: Record<string, unknown>): Promise<Record<string, unknown>> {
    const { value, problems } = validateRedeemInput(b);
    if (!value) throw new PaymentError('bad_redeem', 400, problems.join(' '), { problems });
    const now = this.now();
    const summary = { kind: value.kind, title: value.title, contents: value.contents, maxUses: value.maxUses, startsAt: value.startsAt, expiresAt: value.expiresAt };
    if (b.preview === true) return { preview: true, ...summary, code: value.kind === 'shared' ? value.code : null, count: value.kind === 'single' ? value.count : 1 };
    const base = { contents: JSON.stringify(value.contents), title: JSON.stringify(value.title), starts_at: value.startsAt, expires_at: value.expiresAt, active: 1, created_at: now };
    if (value.kind === 'shared') {
      const ok = await this.repo.insertRedeemCodes([{ ...base, code: value.code, batch_id: null, kind: 'shared', max_uses: value.maxUses }]);
      if (!ok) throw new PaymentError('redeem_exists', 409, 'Kode itu sudah ada.');
      await this.log('redeem_create', null, { ...summary, code: value.code });
      return { key: value.code, codes: [value.code], ...summary };
    }
    const batch = `B-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    // Tabrakan kode acak sangat jarang (32^12); bila terjadi, buat ulang seluruh batch.
    for (let attempt = 0; attempt < 3; attempt++) {
      const codes = new Set<string>();
      while (codes.size < value.count) codes.add(randomCode());
      const list = [...codes];
      if (await this.repo.insertRedeemCodes(list.map((code) => ({ ...base, code, batch_id: batch, kind: 'single' as const, max_uses: 1 })))) {
        await this.log('redeem_create', null, { ...summary, batch, count: list.length });
        return { key: batch, codes: list, ...summary };
      }
    }
    throw new PaymentError('redeem_collision', 500, 'Gagal membuat kode unik. Coba lagi.');
  }

  private needRedeemKey(v: unknown): string {
    const raw = typeof v === 'string' ? v.trim() : '';
    if (/^B-[0-9a-f]{12}$/.test(raw)) return raw;
    const code = normalizeCode(raw);
    if (!/^[A-Z0-9]{4,32}$/.test(code)) throw new PaymentError('bad_redeem_key', 400, 'Kode/batch tidak valid.');
    return code;
  }

  async setRedeemActive(keyRaw: unknown, b: Record<string, unknown>): Promise<{ key: string; active: boolean; changed: number }> {
    const key = this.needRedeemKey(keyRaw);
    if (typeof b.active !== 'boolean') throw new PaymentError('bad_request', 400, 'active harus true/false.');
    const changed = await this.repo.setRedeemActive(key, b.active);
    await this.log(b.active ? 'redeem_on' : 'redeem_off', null, { key, changed });
    return { key, active: b.active, changed };
  }

  /** Pemakai kode / batch (500 terbaru). */
  async redeemUses(keyRaw: unknown): Promise<{ key: string; uses: { code: string; uid: string; usedAt: number; mailId: string }[] }> {
    const key = this.needRedeemKey(keyRaw);
    const rows = await this.repo.redeemUses(key, 500);
    return { key, uses: rows.map((u) => ({ code: u.code, uid: u.uid, usedAt: u.used_at, mailId: u.mail_id })) };
  }

  async deleteAccount(b: Record<string, unknown>): Promise<{ deleted: true }> {
    const uid = needUid(b.uid);
    if (b.confirm !== 'HAPUS') throw new PaymentError('confirm_required', 400, 'Ketik HAPUS untuk konfirmasi.');
    await this.repo.deleteAccountData(uid, this.now());
    await this.log('account_delete', uid, {});
    return { deleted: true };
  }

  /**
   * Konsol SQL: akses penuh ke database. SELECT/PRAGMA/WITH/EXPLAIN langsung dijalankan;
   * perintah lain (UPDATE, DELETE, INSERT, ALTER, ...) butuh `write: true` dan tercatat di log.
   */
  async sql(b: Record<string, unknown>): Promise<Record<string, unknown>> {
    const sql = String(b.sql ?? '').trim().replace(/;\s*$/, '');
    if (!sql) throw new PaymentError('bad_sql', 400, 'Perintah SQL kosong.');
    if (sql.length > 20_000) throw new PaymentError('bad_sql', 400, 'Perintah SQL terlalu panjang.');
    const read = /^(select|pragma|with|explain)\b/i.test(sql);
    try {
      if (read) {
        const r = await this.db.prepare(sql).all();
        await this.log('sql_read', null, { sql: sql.slice(0, 500) });
        return { rows: r.results.slice(0, 1000), truncated: r.results.length > 1000 };
      }
      if (b.write !== true) throw new PaymentError('write_confirm', 400, 'Perintah ini mengubah data. Centang "izinkan mengubah data" untuk menjalankannya.');
      const r = await this.db.prepare(sql).run();
      await this.log('sql_write', null, { sql: sql.slice(0, 2000), changes: r.meta.changes });
      return { changes: r.meta.changes };
    } catch (e) {
      if (e instanceof PaymentError) throw e;
      throw new PaymentError('sql_error', 400, `SQL gagal: ${(e as Error).message ?? e}`);
    }
  }
}
