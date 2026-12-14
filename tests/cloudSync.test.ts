import { describe, expect, it } from 'vitest';
import { emptyMeta, parseMeta, planLogin, revOf, statusWhenBlocked, type SyncMeta } from '../src/cloud/syncState';
import { createInitialState, newRunId, sanitizeRunId } from '../src/core/GameState';
import { MemoryStorage, migrateSave, SAVE_KEY, SAVE_VERSION, SaveError, SaveSystem } from '../src/systems/SaveSystem';

/**
 * 0.27.0 — Akun & cloud save berrevisi.
 * Aturan keputusan sinkron (src/cloud/syncState.ts) diuji tanpa Firebase, plus penggantian save yang atomik
 * dan ID permainan (save v17).
 */

const meta = (p: Partial<SyncMeta> = {}): SyncMeta => ({ ...emptyMeta(), ...p });

describe('rencana sinkron saat login (planLogin)', () => {
  it('Kondisi A: akun belum punya save → progres perangkat diunggah', () => {
    expect(planLogin({ uid: 'u1', meta: meta(), localText: 'L', cloud: null }).kind).toBe('link-upload');
  });

  it('akun & perangkat sama-sama kosong → cukup ditautkan', () => {
    expect(planLogin({ uid: 'u1', meta: meta(), localText: null, cloud: null }).kind).toBe('link-empty');
  });

  it('perangkat kosong atau sama persis dengan akun → pakai save akun tanpa bertanya', () => {
    expect(planLogin({ uid: 'u1', meta: meta(), localText: null, cloud: { text: 'C', rev: 3 } }).kind).toBe('link-use-cloud');
    expect(planLogin({ uid: 'u1', meta: meta(), localText: 'C', cloud: { text: 'C', rev: 3 } }).kind).toBe('link-use-cloud');
  });

  it('Kondisi B: akun & perangkat punya progres berbeda → pemain ditanya (tidak pernah menimpa diam-diam)', () => {
    expect(planLogin({ uid: 'u1', meta: meta(), localText: 'L', cloud: { text: 'C', rev: 3 } }).kind).toBe('link-ask');
    // Perangkat pernah tertaut ke akun LAIN → tetap dianggap menautkan baru.
    expect(planLogin({ uid: 'u2', meta: meta({ uid: 'u1', baseRev: 5, dirty: true }), localText: 'L', cloud: { text: 'C', rev: 1 } }).kind).toBe('link-ask');
  });

  it('sudah tertaut tanpa perubahan → in-sync', () => {
    expect(planLogin({ uid: 'u1', meta: meta({ uid: 'u1', baseRev: 4 }), localText: 'C', cloud: { text: 'C', rev: 4 } }).kind).toBe('in-sync');
  });

  it('perubahan offline di perangkat, akun tidak berubah → unggah', () => {
    expect(planLogin({ uid: 'u1', meta: meta({ uid: 'u1', baseRev: 4, dirty: true }), localText: 'L2', cloud: { text: 'C', rev: 4 } }).kind).toBe('push');
  });

  it('akun diubah perangkat lain, perangkat ini tidak berubah → muat save akun', () => {
    expect(planLogin({ uid: 'u1', meta: meta({ uid: 'u1', baseRev: 4 }), localText: 'C', cloud: { text: 'C2', rev: 6 } })).toEqual({ kind: 'pull', backup: false });
    // "dirty" tetapi teksnya sama dengan akun = tidak ada perubahan nyata.
    expect(planLogin({ uid: 'u1', meta: meta({ uid: 'u1', baseRev: 4, dirty: true }), localText: 'C2', cloud: { text: 'C2', rev: 6 } }).kind).toBe('in-sync');
  });

  it('0.29: dua perangkat sama-sama berubah → TIDAK ada konflik: save server dipakai, progres perangkat dicadangkan', () => {
    expect(planLogin({ uid: 'u1', meta: meta({ uid: 'u1', baseRev: 4, dirty: true }), localText: 'L2', cloud: { text: 'C2', rev: 5 } })).toEqual({ kind: 'pull', backup: true });
  });

  it('0.29: akun sempat dipegang perangkat lain → progres offline tidak diunggah walau revisi akun sama', () => {
    const input = { uid: 'u1', meta: meta({ uid: 'u1', baseRev: 4, dirty: true }), localText: 'L2', cloud: { text: 'C', rev: 4 } };
    expect(planLogin({ ...input, holder: 'taken' })).toEqual({ kind: 'pull', backup: true });
    // Pemegang tetap perangkat ini / akun lama tanpa pemegang → progres offline diunggah.
    expect(planLogin({ ...input, holder: 'mine' }).kind).toBe('push');
    expect(planLogin({ ...input, holder: 'free' }).kind).toBe('push');
  });

  it('save akun hilang padahal sudah tertaut → progres perangkat diunggah lagi', () => {
    expect(planLogin({ uid: 'u1', meta: meta({ uid: 'u1', baseRev: 4 }), localText: 'L', cloud: null }).kind).toBe('push');
    expect(planLogin({ uid: 'u1', meta: meta({ uid: 'u1', baseRev: 4 }), localText: null, cloud: null }).kind).toBe('in-sync');
  });

  it('timestamp perangkat tidak dipakai sama sekali: hanya revisi & tanda perubahan', () => {
    const a = planLogin({ uid: 'u1', meta: meta({ uid: 'u1', baseRev: 2, dirty: true }), localText: '{"savedAt":"2099-01-01"}', cloud: { text: '{"savedAt":"2000-01-01"}', rev: 3 } });
    expect(a).toEqual({ kind: 'pull', backup: true });
  });
});

describe('meta sinkron & revisi', () => {
  it('meta rusak / kosong → dianggap belum tertaut', () => {
    expect(parseMeta(null)).toEqual(emptyMeta());
    expect(parseMeta('bukan json')).toEqual(emptyMeta());
    expect(parseMeta('{"uid":5,"baseRev":-2,"dirty":"ya"}')).toEqual(emptyMeta());
    expect(parseMeta('{"uid":"u1","baseRev":7,"dirty":true,"lastSync":"2026-12-13T00:00:00.000Z"}')).toEqual({ uid: 'u1', baseRev: 7, dirty: true, lastSync: '2026-12-13T00:00:00.000Z' });
  });

  it('dokumen akun lama tanpa revisi = revisi 0', () => {
    expect(revOf(null)).toBe(0);
    expect(revOf({})).toBe(0);
    expect(revOf({ rev: 'x' })).toBe(0);
    expect(revOf({ rev: 9 })).toBe(9);
  });

  it('status saat unggahan tertahan: offline → menunggu koneksi, online → gagal', () => {
    expect(statusWhenBlocked(false)).toBe('waiting');
    expect(statusWhenBlocked(true)).toBe('error');
  });
});

describe('penggantian save atomik (importText)', () => {
  const fresh = (): { storage: MemoryStorage; saves: SaveSystem } => {
    const storage = new MemoryStorage();
    return { storage, saves: new SaveSystem(storage) };
  };

  it('save akun valid menggantikan save perangkat; save lama dicadangkan', () => {
    const { storage, saves } = fresh();
    const local = createInitialState();
    local.player.money = 111_000;
    saves.save(local);
    const before = saves.exportText()!;
    const cloudState = createInitialState();
    cloudState.player.money = 999_000;
    const cloudText = saves.serialize(cloudState);
    saves.importText(cloudText);
    expect(saves.load()!.player.money).toBe(999_000);
    expect(saves.backupText()).toBe(before);
    expect(storage.getItem(`${SAVE_KEY}:cadangan`)).toBe(before);
  });

  it('save akun rusak ditolak SEBELUM menyentuh save perangkat', () => {
    const { saves } = fresh();
    const local = createInitialState();
    saves.save(local);
    const before = saves.exportText();
    expect(() => saves.importText('{rusak')).toThrow(SaveError);
    expect(() => saves.importText(JSON.stringify({ version: SAVE_VERSION, state: { player: { money: 1.5 } } }))).toThrow();
    expect(saves.exportText()).toBe(before);
  });

  it('jika penyimpanan perangkat gagal di tengah jalan, save lama dikembalikan', () => {
    const { storage, saves } = fresh();
    saves.save(createInitialState());
    const before = saves.exportText()!;
    const cloudText = saves.serialize(createInitialState());
    // Penyimpanan "menerima" tulisan tetapi menyimpan isi lain (mis. kuota penuh / terpotong).
    const realSet = storage.setItem.bind(storage);
    let first = true;
    storage.setItem = (k: string, v: string) => {
      if (k === SAVE_KEY && first) {
        first = false;
        realSet(k, v.slice(0, 50));
        return;
      }
      realSet(k, v);
    };
    expect(() => saves.importText(cloudText)).toThrow(SaveError);
    expect(storage.getItem(SAVE_KEY)).toBe(before);
  });
});

describe('ID permainan (save v17)', () => {
  it('permainan baru punya runId acak yang berbeda-beda', () => {
    const a = createInitialState().runId;
    const b = createInitialState().runId;
    expect(a).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(a).not.toBe(b);
    expect(newRunId()).toMatch(/^[A-Za-z0-9_-]{22}$/);
  });

  it('save v16 dimigrasi: runId ditambahkan, data lain tidak berubah', () => {
    const st = createInitialState() as unknown as Record<string, unknown>;
    delete st.runId;
    (st.player as { money: number }).money = 777_000;
    const migrated = migrateSave({ version: 16, savedAt: '', state: st });
    expect(migrated.runId).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(migrated.player.money).toBe(777_000);
  });

  it('runId yang valid dipertahankan saat dimuat ulang; yang rusak diganti', () => {
    const storage = new MemoryStorage();
    const saves = new SaveSystem(storage);
    const st = createInitialState();
    saves.save(st);
    expect(saves.load()!.runId).toBe(st.runId);
    expect(sanitizeRunId('abc')).not.toBe('abc');
    expect(sanitizeRunId('ID_valid-12345')).toBe('ID_valid-12345');
  });
});
