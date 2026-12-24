import { describe, expect, it } from 'vitest';
import worker, { type Env } from '../server/payments/src/worker';
import { midtransSignature } from '../server/payments/src/midtrans';

const SERVER = 'SB-Mid-server-uji';
const SIGN = 'kunci-tanda-tangan-uji';

/** D1 kosong: tidak ada pesanan, tulisan diabaikan. */
const stmt = { bind: () => stmt, run: async () => ({}), first: async () => null, all: async () => ({ results: [] }) };
const DB = { prepare: () => stmt, batch: async () => [] };

async function notify(signedWith: string, signatureKey?: string): Promise<number> {
  const order_id = 'JA-uji-webhook-1';
  const body = { order_id, status_code: '200', gross_amount: '15000.00', transaction_status: 'settlement', signature_key: await midtransSignature(order_id, '200', '15000.00', signedWith) };
  const env = { DB, PAYMENT_MODE: 'sandbox', PURCHASES_ENABLED: 'true', FIREBASE_PROJECT_ID: 'x', ALLOWED_ORIGINS: '', NOTIFY_URL: '', MIDTRANS_SERVER_KEY: SERVER, MIDTRANS_SIGNATURE_KEY: signatureKey } as unknown as Env;
  const res = await worker.fetch(new Request('https://x.test/v1/notify/midtrans', { method: 'POST', body: JSON.stringify(body) }), env);
  return res.status;
}

describe('webhook Midtrans: Signature Secret Key', () => {
  it('kunci tanda tangan terpasang: hanya tanda tangan dari kunci itu yang diterima', async () => {
    expect(await notify(SIGN, SIGN)).toBe(200);
    expect(await notify(SIGN, ` ${SIGN}\n`)).toBe(200);
    expect(await notify(SERVER, SIGN)).toBe(403);
  });
  it('belum terpasang: Server Key dipakai, tanda tangan kunci baru ditolak 403 (penyebab email error Midtrans)', async () => {
    expect(await notify(SERVER)).toBe(200);
    expect(await notify(SIGN)).toBe(403);
  });
});
