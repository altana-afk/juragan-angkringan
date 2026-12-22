import type { CloudSaveDoc, ScoreDoc, SessionDoc } from './firebase';
import { RevisionConflict, revOf } from './syncState';

/**
 * Versi DEMO (VITE_DEMO=1): login tetap memakai Firebase asli karena server pembayaran sandbox memeriksanya,
 * tetapi save, kunci sesi, skor & username TIDAK ditulis ke Firestore. Item sandbox gratis (dibayar lewat
 * simulator), jadi tidak boleh ikut terbawa ke save akun di game utama.
 */
export const IS_DEMO = import.meta.env.VITE_DEMO === '1';

type Fb = typeof import('./firebase');
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** Bungkus backend Firebase: semua data permainan disimpan di browser ini saja. */
export function demoBackend(fb: Fb, store: Store): Fb {
  const key = (kind: string, uid: string): string => `juragan-angkringan:demo:${kind}:${uid}`;
  const read = <T>(k: string): T | null => {
    try {
      return JSON.parse(store.getItem(k) ?? 'null') as T | null;
    } catch {
      return null;
    }
  };
  return {
    ...fb,
    downloadSave: async (uid) => read<CloudSaveDoc>(key('save', uid)),
    commitSave: async (uid, data, baseRev) => {
      const current = read<CloudSaveDoc>(key('save', uid));
      const rev = current ? revOf(current) : 0;
      if (rev !== baseRev) throw new RevisionConflict(rev);
      store.setItem(key('save', uid), JSON.stringify({ ...data, rev: rev + 1 }));
      return rev + 1;
    },
    // Beberapa penguji boleh memakai akun uji yang sama bersamaan: kunci sesi hanya berlaku di browser ini.
    claimSession: async (uid, deviceId, label) => store.setItem(key('session', uid), JSON.stringify({ deviceId, label })),
    readSession: async (uid) => read<SessionDoc>(key('session', uid)),
    watchSession: () => () => undefined,
    releaseSession: async (uid) => store.removeItem(key('session', uid)),
    getScore: async (uid) => read<ScoreDoc>(key('score', uid)),
    submitScore: async (uid, score) => store.setItem(key('score', uid), JSON.stringify(score)),
    getProfile: async () => ({ username: 'Penguji', changedAt: null }),
    claimUsername: async () => undefined,
    // Akun login dipakai bersama game utama: demo tidak boleh menghapusnya.
    deleteUserData: async () => {
      throw new Error('Hapus akun dinonaktifkan di versi demo.');
    },
    deleteAuthUser: async () => {
      throw new Error('Hapus akun dinonaktifkan di versi demo.');
    },
  };
}
