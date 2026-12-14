// Uji aturan Firestore untuk cloud save berrevisi & hapus akun (0.27.0).
// Jalankan: cd tools/firestore-rules && npm install && npm test   (butuh Java untuk emulator)
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { after, before, beforeEach, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';

let env;
const sig = (text) => createHash('sha256').update('juragan-angkringan:segel:v1' + text).digest('hex');
const save = (text, extra = {}) => ({ text, day: 3, money: 500000, savedAt: '2026-12-13T00:00:00.000Z', version: '0.27.0', sig: sig(text), updatedAt: serverTimestamp(), ...extra });

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-juragan', firestore: { rules: readFileSync('../../firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 } });
});
after(async () => env?.cleanup());
beforeEach(async () => env.clearFirestore());

test('revisi pertama = 1, berikutnya wajib +1', async () => {
  const db = env.authenticatedContext('u1').firestore();
  await assertFails(setDoc(doc(db, 'saves/u1'), save('a', { rev: 2 })));
  await assertSucceeds(setDoc(doc(db, 'saves/u1'), save('a', { rev: 1 })));
  await assertSucceeds(setDoc(doc(db, 'saves/u1'), save('b', { rev: 2 })));
  // Perangkat lain yang masih memegang revisi 1 → ditolak (tidak bisa menimpa).
  await assertFails(setDoc(doc(db, 'saves/u1'), save('c', { rev: 2 })));
  await assertFails(setDoc(doc(db, 'saves/u1'), save('c', { rev: 1 })));
  await assertSucceeds(setDoc(doc(db, 'saves/u1'), save('c', { rev: 3 })));
});

test('game versi lama (tanpa rev) hanya boleh menulis dokumen yang juga belum punya rev', async () => {
  const db = env.authenticatedContext('u1').firestore();
  await assertSucceeds(setDoc(doc(db, 'saves/u1'), save('lama')));
  await assertSucceeds(setDoc(doc(db, 'saves/u1'), save('lama2')));
  await assertSucceeds(setDoc(doc(db, 'saves/u1'), save('baru', { rev: 1 })));
  await assertFails(setDoc(doc(db, 'saves/u1'), save('lama3')));
});

test('segel salah & akun lain ditolak', async () => {
  const db = env.authenticatedContext('u1').firestore();
  await assertFails(setDoc(doc(db, 'saves/u1'), { ...save('a', { rev: 1 }), sig: 'palsu' }));
  const other = env.authenticatedContext('u2').firestore();
  await assertFails(setDoc(doc(other, 'saves/u1'), save('a', { rev: 1 })));
});

test('hapus akun: pemilik boleh menghapus save, profil, rekor, dan username sekaligus', async () => {
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'saves/u1'), save('a', { rev: 1 }));
    await setDoc(doc(db, 'users/u1'), { username: 'Juragan', usernameLower: 'juragan', changedAt: new Date(0) });
    await setDoc(doc(db, 'usernames/juragan'), { uid: 'u1' });
    await setDoc(doc(db, 'scores/u1'), { username: 'Juragan', longestDay: 3, bestDayRevenue: 1, bestDayProfit: 1, worstDayLoss: 0, peakMoney: 1, updatedAt: new Date(0) });
  });
  const other = env.authenticatedContext('u2').firestore();
  await assertFails(deleteDoc(doc(other, 'saves/u1')));
  const db = env.authenticatedContext('u1').firestore();
  // Rekor tidak bisa dihapus sendirian (mencegah "reset" untuk mengakali batas naik).
  await assertFails(deleteDoc(doc(db, 'scores/u1')));
  const batch = writeBatch(db);
  for (const p of ['saves/u1', 'scores/u1', 'users/u1', 'usernames/juragan']) batch.delete(doc(db, p));
  await assertSucceeds(batch.commit());
});
