import { AuthError, FirebaseVerifier } from '../../multiplayer/src/auth/identity';
import { AccountService } from './account';
import { MonthlyService } from './monthly';
import { SERVER_PRODUCTS } from './catalog';
import { MidtransClient } from './midtrans';
import { D1Repo, type D1Like } from './repo';
import { AdminService } from './admin';
import { ADMIN_PAGE } from './adminPage';
import { PaymentError, PaymentService } from './service';
import { publicOffers } from './offers';
import { MailService } from './mail';
import { RedeemService } from './redeem';
import type { OffersResponse } from '../../../src/premium/offers';
import type { PaymentMode } from './types';

/**
 * Cloudflare Worker server pembayaran QRIS. Rute:
 *   GET  /v1/time                         waktu server (dipakai hadiah harian)
 *   GET  /v1/catalog                      katalog harga server + mode (sandbox/production)
 *   GET  /v1/offers           (opsional login) penawaran Toko Dinamis yang sedang dijual (+ jumlah dibeli akun, 0.28.0)
 *   POST /v1/orders           (login)     { productId, idempotencyKey } → pesanan + QR (productId 'offer:<id>' = penawaran)
 *   GET  /v1/orders           (login)     riwayat pesanan
 *   GET  /v1/orders/:id       (login)     status pesanan (dicek ulang ke Midtrans jika pending)
 *   GET  /v1/entitlements     (login)     produk dimiliki + hibah diamond (riwayat)
 *   GET  /v1/account          (login)     dompet akun: diamond, item, hadiah harian, Pass/tema (0.26.1)
 *   POST /v1/account/ops      (login)     { idempotencyKey, op } pakai diamond/item, klaim hadiah harian/tutorial
 *   GET  /v1/account/ops/:key (login)     hasil operasi dengan kunci itu (pemulihan setelah koneksi putus)
 *   POST /v1/account/ops/:key/refund      kembalikan operasi yang efeknya gagal diterapkan di game
 *   POST /v1/account/import   (login)     { deviceId, diamonds, items } pindahkan dompet tamu (sekali, dibatasi)
 *   POST /v1/grants/:id/claim (login)     410: diganti dompet akun (game lama)
 *   DELETE /v1/account        (login)     { confirm: "HAPUS" } hapus data akun (catatan pembayaran tetap disimpan)
 *   GET  /v1/monthly          (login)     status Monthly Pass (season berjalan + season lalu selama masa klaim)
 *   POST /v1/monthly/settle   (login)     { id, day, revenue, netProfit, satisfaction, tampered } penutupan hari game
 *   GET  /v1/mail             (login)     Kotak Surat: surat admin/redeem + surat sistem season, jumlah belum dibaca (0.29.0)
 *   POST /v1/mail/:id/read    (login)     tandai dibaca
 *   POST /v1/mail/:id/delete  (login)     sembunyikan (pengumuman / hadiah sudah diklaim); klaim hadiah = op mail_claim
 *   POST /v1/redeem           (login)     { code } tukar kode redeem → hadiah dikirim ke Kotak Surat (0.29.0)
 *   POST /v1/notify/midtrans              webhook Midtrans (tanpa login; diverifikasi tanda tangan)
 * Login = token ID Firebase akun game (Authorization: Bearer …), diverifikasi dengan kunci publik Google.
 * Semua rute login dibatasi RATE_LIMITS per akun per menit (0.27.0); lewat batas → 429 rate_limited.
 */

/** Batas permintaan per akun per menit. Ubah di sini bila perlu. */
export const RATE_LIMITS = {
  /** Semua rute yang butuh login. */
  perAccountPerMinute: 60,
  /** Membuat pesanan QRIS baru. */
  ordersPerMinute: 6,
  /** Menghapus akun. */
  deletesPerMinute: 3,
  /** Daftar penawaran (GET /v1/offers) per IP. */
  offersPerMinute: 30,
  /** Beli penawaran dengan diamond (op offer_buy) per akun. */
  offerBuysPerMinute: 10,
  /** Kotak Surat: tandai dibaca/hapus per akun. */
  mailWritesPerMinute: 30,
  /** Permintaan halaman admin per IP. */
  adminPerMinute: 120,
  /** Token admin salah per IP sebelum dikunci sampai menit berikutnya. */
  adminFailsPerMinute: 5,
} as const;

export interface Env {
  DB: D1Like;
  /** Rahasia: `wrangler secret put MIDTRANS_SERVER_KEY`. Tidak pernah ada di kode game. */
  MIDTRANS_SERVER_KEY: string;
  /**
   * Rahasia: Signature Secret Key (Midtrans → Settings → Access Keys), pemeriksa tanda tangan notifikasi.
   * Kosong = pakai Server Key (hanya cocok untuk akun yang kedua kuncinya masih sama).
   */
  MIDTRANS_SIGNATURE_KEY?: string;
  PAYMENT_MODE: string;
  FIREBASE_PROJECT_ID: string;
  ALLOWED_ORIGINS: string;
  NOTIFY_URL?: string;
  /** "false" = pembelian QRIS ditutup sementara; Worker berjalan tanpa MIDTRANS_SERVER_KEY. */
  PURCHASES_ENABLED?: string;
  /** Rahasia halaman admin (`wrangler secret put ADMIN_TOKEN`, minimal 32 karakter). Kosong = admin mati. */
  ADMIN_TOKEN?: string;
}

const ADMIN_MIN_TOKEN = 32;

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

/** Bandingkan token tanpa membocorkan panjang/isi lewat waktu respons. */
async function tokenMatches(given: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([sha256(given), sha256(expected)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!;
  return diff === 0;
}

const ADMIN_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store',
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

async function handleAdmin(req: Request, env: Env, path: string, url: URL, m: PaymentMode): Promise<Response> {
  if (!env.ADMIN_TOKEN || env.ADMIN_TOKEN.length < ADMIN_MIN_TOKEN) return json({ error: 'admin_disabled' }, 404, ADMIN_HEADERS);
  if (req.method === 'GET' && path === '/admin') {
    return new Response(ADMIN_PAGE, {
      status: 200,
      headers: {
        ...ADMIN_HEADERS,
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; form-action 'none'; frame-ancestors 'none'; base-uri 'none'",
      },
    });
  }
  const repo = new D1Repo(env.DB);
  const ip = req.headers.get('CF-Connecting-IP');
  const win = Math.floor(Date.now() / 60_000);
  const ipKey = ip ?? 'unknown';
  if ((await repo.hitRateLimit(`admin:${ipKey}`, win)) > RATE_LIMITS.adminPerMinute) throw new PaymentError('rate_limited', 429);
  const auth = req.headers.get('Authorization') ?? '';
  const given = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!given || !(await tokenMatches(given, env.ADMIN_TOKEN))) {
    // Token salah berkali-kali dari IP yang sama → dikunci sampai menit berikutnya.
    if ((await repo.hitRateLimit(`adminfail:${ipKey}`, win)) > RATE_LIMITS.adminFailsPerMinute) throw new PaymentError('rate_limited', 429);
    throw new PaymentError('admin_unauthorized', 401, 'Token admin salah.');
  }
  const admin = new AdminService(env.DB, { ip });
  const H = ADMIN_HEADERS;
  if (req.method === 'GET') {
    if (path === '/v1/admin/overview') return json({ mode: m, ...(await admin.overview()) }, 200, H);
    if (path === '/v1/admin/search') return json(await admin.search(url.searchParams.get('q')), 200, H);
    if (path === '/v1/admin/account') return json(await admin.account(url.searchParams.get('uid')), 200, H);
    if (path === '/v1/admin/logs') return json({ logs: await admin.logs(100) }, 200, H);
    if (path === '/v1/admin/seasons') return json(admin.seasons(), 200, H);
    if (path === '/v1/admin/offers') return json(await admin.offers(), 200, H);
    if (path === '/v1/admin/mail') return json(await admin.mail(), 200, H);
    const mailTargets = /^\/v1\/admin\/mail\/([^/]+)\/targets$/.exec(path);
    if (mailTargets) return json(await admin.mailTargets(decodeURIComponent(mailTargets[1]!)), 200, H);
    if (path === '/v1/admin/redeem') return json(await admin.redeem(), 200, H);
    const redeemUses = /^\/v1\/admin\/redeem\/([^/]+)\/uses$/.exec(path);
    if (redeemUses) return json(await admin.redeemUses(decodeURIComponent(redeemUses[1]!)), 200, H);
    const buyers = /^\/v1\/admin\/offers\/([^/]+)\/buyers$/.exec(path);
    if (buyers) return json(await admin.offerBuyers(decodeURIComponent(buyers[1]!)), 200, H);
  }
  if (req.method === 'POST') {
    const b = await body(req, 262_144);
    if (path === '/v1/admin/diamonds') return json(await admin.diamonds(b), 200, H);
    if (path === '/v1/admin/item') return json(await admin.setItem(b), 200, H);
    if (path === '/v1/admin/booster') return json(await admin.booster(b), 200, H);
    if (path === '/v1/admin/entitlement') return json(await admin.entitlement(b), 200, H);
    if (path === '/v1/admin/monthly/points') return json(await admin.monthlyPoints(b), 200, H);
    if (path === '/v1/admin/monthly/reset-claims') return json(await admin.monthlyResetClaims(b), 200, H);
    if (path === '/v1/admin/account/delete') return json(await admin.deleteAccount(b), 200, H);
    if (path === '/v1/admin/sql') return json(await admin.sql(b), 200, H);
    if (path === '/v1/admin/offers') return json(await admin.saveOffer(b), 200, H);
    if (path === '/v1/admin/mail') return json(await admin.sendMail(b), 200, H);
    if (path === '/v1/admin/redeem') return json(await admin.createRedeem(b), 200, H);
    const redeemAct = /^\/v1\/admin\/redeem\/([^/]+)\/active$/.exec(path);
    if (redeemAct) return json(await admin.setRedeemActive(decodeURIComponent(redeemAct[1]!), b), 200, H);
    const mailRevoke = /^\/v1\/admin\/mail\/([^/]+)\/revoke$/.exec(path);
    if (mailRevoke) return json(await admin.revokeMail(decodeURIComponent(mailRevoke[1]!)), 200, H);
    const offerAct = /^\/v1\/admin\/offers\/([^/]+)\/(active|delete)$/.exec(path);
    if (offerAct) {
      const id = decodeURIComponent(offerAct[1]!);
      return json(offerAct[2] === 'active' ? await admin.setOfferActive(id, b) : await admin.deleteOffer(id), 200, H);
    }
  }
  return json({ error: 'not_found' }, 404, H);
}

/** Gateway pengganti saat pembelian ditutup: tidak pernah menghubungi Midtrans. */
function closedGateway(m: PaymentMode): Pick<MidtransClient, 'chargeQris' | 'status' | 'mode'> {
  const fail = (): never => {
    throw new PaymentError('purchases_closed', 503);
  };
  return { mode: m, chargeQris: fail, status: fail };
}

let verifier: FirebaseVerifier | null = null;

function cors(env: Env, req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') ?? '';
  const allowed = env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);
  if (!origin || !allowed.includes(origin)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

function json(data: unknown, status: number, headers: Record<string, string>): Response {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers } });
}

function mode(env: Env): PaymentMode {
  if (env.PAYMENT_MODE === 'production') return 'production';
  if (env.PAYMENT_MODE === 'sandbox') return 'sandbox';
  throw new Error('PAYMENT_MODE harus "sandbox" atau "production"');
}

async function userOf(env: Env, req: Request): Promise<string> {
  const auth = req.headers.get('Authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) throw new PaymentError('login_required', 401);
  verifier ??= new FirebaseVerifier(env.FIREBASE_PROJECT_ID);
  try {
    return (await verifier.verify(token)).uid;
  } catch (e) {
    throw new PaymentError(e instanceof AuthError ? `auth_${e.reason}` : 'auth_failed', 401);
  }
}

/** `max` lebih besar untuk admin (daftar UID penerima surat bisa panjang). */
async function body(req: Request, max = 16_384): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (text.length > max) throw new PaymentError('body_too_large', 413);
  try {
    const v = JSON.parse(text) as unknown;
    if (typeof v !== 'object' || v === null) throw new Error();
    return v as Record<string, unknown>;
  } catch {
    throw new PaymentError('bad_json', 400);
  }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const headers = cors(env, req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '');
    try {
      const m = mode(env);
      const purchasesOpen = (env.PURCHASES_ENABLED ?? 'true').trim().toLowerCase() !== 'false';
      const service = new PaymentService({
        repo: new D1Repo(env.DB),
        gateway: purchasesOpen ? new MidtransClient(env.MIDTRANS_SERVER_KEY, m) : closedGateway(m),
        // Notifikasi ditandatangani dengan Signature Secret Key (terpisah dari Server Key sejak akhir Okt 2026).
        signatureKey: purchasesOpen ? env.MIDTRANS_SIGNATURE_KEY?.trim() || env.MIDTRANS_SERVER_KEY : '',
        notifyUrl: env.NOTIFY_URL || undefined,
        purchasesOpen,
      });

      if (path === '/admin' || path.startsWith('/v1/admin/')) return await handleAdmin(req, env, path, url, m);

      if (req.method === 'GET' && path === '/v1/time') return json({ now: Date.now(), purchasesOpen }, 200, headers);
      if (req.method === 'GET' && path === '/v1/catalog') return json({ mode: m, purchasesOpen, products: SERVER_PRODUCTS }, 200, headers);
      if (req.method === 'GET' && path === '/v1/offers') {
        const repo = new D1Repo(env.DB);
        const win = Math.floor(Date.now() / 60_000);
        if ((await repo.hitRateLimit(`offers:${req.headers.get('CF-Connecting-IP') ?? 'unknown'}`, win)) > RATE_LIMITS.offersPerMinute) throw new PaymentError('rate_limited', 429);
        // Login opsional: token salah/kedaluwarsa = tampil sebagai tamu (tanpa jumlah pembelian).
        const uid = req.headers.get('Authorization') ? await userOf(env, req).catch(() => null) : null;
        const now = Date.now();
        const res: OffersResponse = { offers: await publicOffers(repo, uid, now), purchasesOpen, serverNow: now };
        return json(res, 200, headers);
      }

      if (req.method === 'POST' && path === '/v1/notify/midtrans') {
        const result = await service.handleNotification(await body(req));
        // 200 untuk notifikasi yang terbaca; tanda tangan salah dibalas 403 dan tidak memberi apa pun.
        return json(result, result.reason === 'invalid_signature' ? 403 : 200, {});
      }

      const uid = await userOf(env, req);
      const repo = new D1Repo(env.DB);
      const win = Math.floor(Date.now() / 60_000);
      if ((await repo.hitRateLimit(`uid:${uid}`, win)) > RATE_LIMITS.perAccountPerMinute) throw new PaymentError('rate_limited', 429);
      if (req.method === 'POST' && path === '/v1/orders' && (await repo.hitRateLimit(`order:${uid}`, win)) > RATE_LIMITS.ordersPerMinute) throw new PaymentError('rate_limited', 429);
      if (req.method === 'POST' && path === '/v1/orders') {
        const b = await body(req);
        return json(await service.createOrder(uid, String(b.productId ?? ''), String(b.idempotencyKey ?? '')), 200, headers);
      }
      if (req.method === 'GET' && path === '/v1/orders') return json({ orders: await service.listOrders(uid) }, 200, headers);
      const orderMatch = /^\/v1\/orders\/([^/]+)$/.exec(path);
      if (req.method === 'GET' && orderMatch) return json(await service.getOrder(uid, decodeURIComponent(orderMatch[1]!)), 200, headers);
      if (req.method === 'GET' && path === '/v1/entitlements') return json(await service.entitlements(uid), 200, headers);
      if (req.method === 'POST' && /^\/v1\/grants\/[^/]+\/claim$/.test(path)) return json(await service.claimGrant(), 200, headers);

      if (req.method === 'DELETE' && path === '/v1/account') {
        if ((await repo.hitRateLimit(`delete:${uid}`, win)) > RATE_LIMITS.deletesPerMinute) throw new PaymentError('rate_limited', 429);
        const b = await body(req);
        if (b.confirm !== 'HAPUS') throw new PaymentError('confirm_required', 400);
        await repo.deleteAccountData(uid, Date.now());
        return json({ deleted: true }, 200, headers);
      }
      if (req.method === 'GET' && path === '/v1/monthly') return json(await new MonthlyService(repo).view(uid), 200, headers);
      if (req.method === 'POST' && path === '/v1/monthly/settle') return json(await new MonthlyService(repo).settle(uid, await body(req)), 200, headers);
      if (req.method === 'GET' && path === '/v1/mail') return json(await new MailService(repo).list(uid), 200, headers);
      const mailAct = /^\/v1\/mail\/([^/]+)\/(read|delete)$/.exec(path);
      if (req.method === 'POST' && mailAct) {
        if ((await repo.hitRateLimit(`mail:${uid}`, win)) > RATE_LIMITS.mailWritesPerMinute) throw new PaymentError('rate_limited', 429);
        const mail = new MailService(repo);
        const id = decodeURIComponent(mailAct[1]!);
        return json(mailAct[2] === 'read' ? await mail.read(uid, id) : await mail.remove(uid, id), 200, headers);
      }
      if (req.method === 'POST' && path === '/v1/redeem') {
        const b = await body(req);
        return json(await new RedeemService(repo).redeem(uid, b.code, req.headers.get('CF-Connecting-IP')), 200, headers);
      }
      const account = new AccountService(repo);
      if (req.method === 'GET' && path === '/v1/account') return json(await account.snapshot(uid), 200, headers);
      if (req.method === 'POST' && path === '/v1/account/ops') {
        const b = await body(req);
        const opType = (b.op as { type?: unknown } | null)?.type;
        if (opType === 'offer_buy' && (await repo.hitRateLimit(`offerbuy:${uid}`, win)) > RATE_LIMITS.offerBuysPerMinute) throw new PaymentError('rate_limited', 429);
        return json(await account.run(uid, String(b.idempotencyKey ?? ''), b.op), 200, headers);
      }
      const opMatch = /^\/v1\/account\/ops\/([^/]+)$/.exec(path);
      if (req.method === 'GET' && opMatch) return json(await account.opStatus(uid, decodeURIComponent(opMatch[1]!)), 200, headers);
      const refundMatch = /^\/v1\/account\/ops\/([^/]+)\/refund$/.exec(path);
      if (req.method === 'POST' && refundMatch) return json({ account: await account.refund(uid, decodeURIComponent(refundMatch[1]!)) }, 200, headers);
      if (req.method === 'POST' && path === '/v1/account/import') {
        const b = await body(req);
        return json(await account.importGuest(uid, String(b.deviceId ?? ''), b.diamonds, b.items), 200, headers);
      }
      return json({ error: 'not_found' }, 404, headers);
    } catch (e) {
      if (e instanceof PaymentError) return json({ error: e.code, ...(e.detailMessage ? { message: e.detailMessage } : {}), ...(e.details !== undefined ? { details: e.details } : {}) }, e.httpStatus, headers);
      console.error(e);
      return json({ error: 'server_error' }, 500, headers);
    }
  },
};
