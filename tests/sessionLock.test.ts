import { describe, expect, it } from 'vitest';
import { deviceLabel, lockStateOf, shouldKick } from '../src/cloud/sessionLock';
import { CLOUD_BACKUP_KEY, SYNC_META_KEY } from '../src/cloud/syncState';
import { ACCOUNT_DATA_KEYS, clearAccountData } from '../src/cloud/accountData';
import { MemoryStorage, SAVE_KEY } from '../src/systems/SaveSystem';
import { device, FakeCloud, settle } from './helpers/fakeCloud';

/**
 * 0.29.0 — Satu akun = satu perangkat aktif (kunci `sessions/{uid}`).
 * CloudSync diuji dengan Firebase tiruan (tests/helpers/fakeCloud.ts) yang meniru aturan Firestore.
 */

describe('aturan kunci (fungsi murni)', () => {
  it('status kunci dari dokumen sesi', () => {
    expect(lockStateOf(null, 'A')).toBe('free');
    expect(lockStateOf({ deviceId: 'A' }, 'A')).toBe('mine');
    expect(lockStateOf({ deviceId: 'B' }, 'A')).toBe('taken');
  });

  it('perangkat ditendang hanya bila tadinya pemegang atau sedang bermain', () => {
    expect(shouldKick('mine', 'taken', false)).toBe(true);
    expect(shouldKick('unknown', 'taken', true)).toBe(true);
    expect(shouldKick('unknown', 'taken', false)).toBe(false);
    expect(shouldKick('mine', 'free', true)).toBe(false);
  });

  it('nama perangkat ringkas', () => {
    expect(deviceLabel('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36')).toBe('Chrome · Windows');
    expect(deviceLabel('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36')).toBe('Chrome · Android');
    expect(deviceLabel('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1')).toBe('Safari · iOS');
    expect(deviceLabel('')).toBe('Browser');
  });
});

describe('CloudSync dengan kunci sesi', () => {
  it('login baru mengambil kunci akun lalu mengunggah progres perangkat', async () => {
    const server = new FakeCloud();
    const a = await device(server);
    a.ctx.startNewGame();
    a.fb.__signIn('u1');
    await settle();
    expect(server.sessions.get('u1')?.deviceId).toBe(a.cloud.device);
    expect(a.cloud.lock).toBe('mine');
    expect(server.saves.get('u1')?.device).toBe(a.cloud.device);
  });

  it('perangkat lain mengambil akun → autosave & unggahan berhenti, kembali ke menu, progres dicadangkan', async () => {
    const server = new FakeCloud();
    const a = await device(server);
    a.ctx.startNewGame();
    a.fb.__signIn('u1');
    await settle();
    let backToMenu = 0;
    a.ctx.bus.on('game:return-to-menu', () => backToMenu++);
    a.ctx.saveNow(); // perubahan baru yang belum terunggah
    expect(a.cloud.pending).toBe(true);
    server.setSession('u1', { deviceId: 'perangkat-lain', label: 'Firefox · Android' });
    expect(a.cloud.lock).toBe('taken');
    expect(a.cloud.status).toBe('taken');
    expect(a.cloud.lockLabel).toBe('Firefox · Android');
    expect(backToMenu).toBe(1);
    expect(a.storage.getItem(CLOUD_BACKUP_KEY)).toBe(a.ctx.saves.exportText());
    const before = server.uploads;
    expect(await a.cloud.upload(true)).toBe(false);
    expect(server.uploads).toBe(before);
  });

  it('game dibuka dengan login lama saat akun dipegang perangkat lain → tidak merebut akun', async () => {
    const server = new FakeCloud();
    const storage = (await device(server)).storage;
    storage.setItem('juragan-angkringan:akun', '1');
    storage.setItem('juragan-angkringan:sinkron', JSON.stringify({ uid: 'u1', baseRev: 0, dirty: false, lastSync: null }));
    server.setSession('u1', { deviceId: 'perangkat-lain', label: 'Chrome · Windows' });
    const a = await device(server, storage, 'u1');
    await settle();
    expect(server.sessions.get('u1')?.deviceId).toBe('perangkat-lain');
    expect(a.cloud.lock).toBe('taken');
    expect(a.cloud.status).toBe('taken');
  });

  it('unggahan ditolak aturan (bukan pemegang) → kunci dicek ulang dan status "taken"', async () => {
    const server = new FakeCloud();
    const a = await device(server);
    a.ctx.startNewGame();
    a.fb.__signIn('u1');
    await settle();
    // Kunci berpindah tanpa sempat terdengar listener (mis. offline): dokumen diganti diam-diam.
    server.sessions.set('u1', { deviceId: 'perangkat-lain', label: 'Edge · Windows' });
    a.ctx.saveNow();
    expect(await a.cloud.upload()).toBe(false);
    expect(a.cloud.lock).toBe('taken');
    expect(a.cloud.status).toBe('taken');
  });

  it('Lanjutkan saat akun dipegang perangkat lain → ditolak; "Main di perangkat ini" → kunci kembali + save terbaru', async () => {
    const server = new FakeCloud();
    const a = await device(server);
    a.ctx.startNewGame();
    a.fb.__signIn('u1');
    await settle();
    a.ctx.leaveToTitle();
    // Perangkat B mengambil akun dan mengunggah progres baru (hari 7).
    const b = await device(server);
    b.fb.__signIn('u1');
    await settle();
    expect(a.cloud.lock).toBe('taken');
    b.ctx.continueGame();
    b.ctx.store.update('uji', (d) => {
      d.calendar.day = 7;
    });
    b.ctx.saveNow();
    expect(await b.cloud.upload()).toBe(true);
    expect(await a.cloud.prepareToPlay()).toBe('taken');
    expect(await a.cloud.takeOver()).toBe(true);
    expect(server.sessions.get('u1')?.deviceId).toBe(a.cloud.device);
    expect(a.cloud.lock).toBe('mine');
    expect(a.ctx.saves.load()!.calendar.day).toBe(7);
    // B gantian ditendang.
    expect(b.cloud.lock).toBe('taken');
    expect(await a.cloud.prepareToPlay()).toBe('ok');
  });

  it('bermain offline lalu akun diambil perangkat lain → progres offline tidak diunggah tetapi dicadangkan', async () => {
    const server = new FakeCloud();
    const a = await device(server);
    a.ctx.startNewGame();
    a.fb.__signIn('u1');
    await settle();
    const rev = server.saves.get('u1')!.rev;
    server.online = false;
    a.ctx.store.update('uji', (d) => {
      d.calendar.day = 5;
    });
    a.ctx.saveNow();
    expect(await a.cloud.upload()).toBe(false);
    const offlineText = a.ctx.saves.exportText();
    // Selama offline, perangkat lain mengambil akun; saat online lagi listener melapor.
    server.online = true;
    server.setSession('u1', { deviceId: 'perangkat-lain', label: 'Safari · iOS' });
    expect(await a.cloud.upload(true)).toBe(false);
    expect(server.saves.get('u1')!.rev).toBe(rev);
    expect(a.storage.getItem(CLOUD_BACKUP_KEY)).toBe(offlineText);
  });
});

describe('keluar akun bersih (A3)', () => {
  const SETTINGS = ['juragan-angkringan:lang', 'juragan-angkringan:audio', 'juragan-angkringan:graphics', 'juragan-angkringan:motion', 'juragan-angkringan:ui', 'juragan-angkringan:analytics', 'juragan-angkringan:device'];

  it('clearAccountData menghapus data akun tetapi tidak menyentuh pengaturan', () => {
    const storage = new MemoryStorage();
    for (const k of [...ACCOUNT_DATA_KEYS, ...SETTINGS]) storage.setItem(k, 'x');
    let premiumCleared = false;
    clearAccountData(storage, { setAccount: () => void (premiumCleared = true) });
    for (const k of ACCOUNT_DATA_KEYS) expect(storage.getItem(k)).toBeNull();
    for (const k of SETTINGS) expect(storage.getItem(k)).toBe('x');
    expect(premiumCleared).toBe(true);
  });

  it('keluar akun: progres diunggah, data akun lokal dihapus, kunci dilepas, pengaturan tetap', async () => {
    const server = new FakeCloud();
    const a = await device(server);
    a.storage.setItem('juragan-angkringan:lang', 'en');
    a.ctx.startNewGame();
    a.fb.__signIn('u1');
    await settle();
    a.ctx.store.update('uji', (d) => {
      d.calendar.day = 9;
    });
    a.ctx.saveNow();
    let asked = false;
    expect(await a.cloud.signOut(async () => (asked = true))).toBe(true);
    expect(asked).toBe(false);
    expect(JSON.parse(server.saves.get('u1')!.text).state.calendar.day).toBe(9);
    expect(a.storage.getItem(SAVE_KEY)).toBeNull();
    expect(a.storage.getItem(SYNC_META_KEY)).toBeNull();
    expect(a.storage.getItem('juragan-angkringan:lang')).toBe('en');
    expect(a.storage.getItem('juragan-angkringan:device')).toBe(a.cloud.device);
    expect(server.sessions.has('u1')).toBe(false);
    expect(a.cloud.user).toBeNull();
    expect(a.ctx.premium.data.account).toBeNull();
  });

  it('keluar akun saat offline butuh konfirmasi; dibatalkan → tidak ada yang dihapus', async () => {
    const server = new FakeCloud();
    const a = await device(server);
    a.ctx.startNewGame();
    a.fb.__signIn('u1');
    await settle();
    a.ctx.leaveToTitle();
    server.online = false;
    a.ctx.store.update('uji', (d) => {
      d.calendar.day = 4;
    });
    a.ctx.saveNow();
    let asked = 0;
    expect(await a.cloud.signOut(async () => (asked++, false))).toBe(false);
    expect(asked).toBe(1);
    expect(a.storage.getItem(SAVE_KEY)).not.toBeNull();
    expect(a.cloud.user).not.toBeNull();
    // Tetap keluar → data akun dihapus walau progres terakhir tidak terunggah.
    expect(await a.cloud.signOut(async () => true)).toBe(true);
    expect(a.storage.getItem(SAVE_KEY)).toBeNull();
    expect(a.cloud.user).toBeNull();
  });
});

