/**
 * Firebase tiruan untuk menguji CloudSync tanpa jaringan. Satu `FakeCloud` = satu "server" yang bisa dipakai
 * beberapa perangkat (masing-masing CloudSync dengan penyimpanan sendiri), meniru aturan Firestore yang penting:
 * revisi +1 dan "hanya pemegang sessions/{uid} yang boleh menulis save".
 */
import { RevisionConflict, revOf } from '../../src/cloud/syncState';
import type { CloudSaveDoc, CloudUser, SessionDoc } from '../../src/cloud/firebase';
import { CloudSync } from '../../src/cloud/CloudSync';
import { GameContext } from '../../src/core/GameContext';
import { MemoryStorage } from '../../src/systems/SaveSystem';

type Fb = typeof import('../../src/cloud/firebase');

export class FakeCloud {
  saves = new Map<string, CloudSaveDoc>();
  sessions = new Map<string, SessionDoc>();
  online = true;
  uploads = 0;
  private sessionWatchers = new Set<{ uid: string; cb: (s: SessionDoc | null) => void }>();

  setSession(uid: string, s: SessionDoc | null): void {
    if (s) this.sessions.set(uid, s);
    else this.sessions.delete(uid);
    for (const w of this.sessionWatchers) if (w.uid === uid) w.cb(s);
  }

  /** Modul Firebase tiruan untuk satu perangkat. */
  /** `restoredUid`: login yang diingat browser (watchUser langsung melapor akun ini, seperti Firebase asli). */
  backend(restoredUid: string | null = null): Fb {
    const userCbs = new Set<(u: CloudUser | null) => void>();
    let user: CloudUser | null = restoredUid ? { uid: restoredUid, email: null, name: null, provider: 'email' } : null;
    const offline = (): void => {
      if (!this.online) throw Object.assign(new Error('offline'), { code: 'unavailable' });
    };
    const api = {
      watchUser: (cb: (u: CloudUser | null) => void) => {
        userCbs.add(cb);
        cb(user);
        return () => userCbs.delete(cb);
      },
      /** Khusus tes: masuk sebagai uid. */
      __signIn: (uid: string) => {
        user = { uid, email: `${uid}@contoh.id`, name: null, provider: 'email' };
        for (const cb of userCbs) cb(user);
      },
      logOut: async () => {
        user = null;
        for (const cb of userCbs) cb(null);
      },
      authErrorMessage: (e: unknown) => (e as { code?: string }).code ?? 'galat',
      getProfile: async () => ({ username: '', changedAt: null }),
      getScore: async () => null,
      submitScore: async () => undefined,
      idToken: async () => 'token',
      readSession: async (uid: string) => {
        offline();
        return this.sessions.get(uid) ?? null;
      },
      claimSession: async (uid: string, deviceId: string, label: string) => {
        offline();
        this.setSession(uid, { deviceId, label });
      },
      releaseSession: async (uid: string, deviceId: string) => {
        offline();
        if (this.sessions.get(uid)?.deviceId === deviceId) this.setSession(uid, null);
      },
      watchSession: (uid: string, cb: (s: SessionDoc | null) => void) => {
        const w = { uid, cb };
        this.sessionWatchers.add(w);
        cb(this.sessions.get(uid) ?? null);
        return () => this.sessionWatchers.delete(w);
      },
      downloadSave: async (uid: string) => {
        offline();
        return this.saves.get(uid) ?? null;
      },
      commitSave: async (uid: string, data: Omit<CloudSaveDoc, 'rev'>, baseRev: number) => {
        offline();
        const holder = this.sessions.get(uid);
        if (holder && holder.deviceId !== data.device) throw Object.assign(new Error('denied'), { code: 'permission-denied' });
        const current = revOf(this.saves.get(uid) ?? null);
        if (current !== baseRev) throw new RevisionConflict(current);
        this.saves.set(uid, { ...data, rev: baseRev + 1 });
        this.uploads++;
        return baseRev + 1;
      },
    };
    return api as unknown as Fb;
  }
}

export interface Device {
  ctx: GameContext;
  cloud: CloudSync;
  storage: MemoryStorage;
  fb: Fb & { __signIn(uid: string): void };
}

/** Satu perangkat: GameContext + CloudSync dengan penyimpanan sendiri. */
export async function device(server: FakeCloud, storage = new MemoryStorage(), restoredUid: string | null = null): Promise<Device> {
  const ctx = new GameContext({ storage });
  const fb = server.backend(restoredUid) as Device['fb'];
  const cloud = new CloudSync(ctx, null, { backend: async () => fb, configured: true, storage });
  ctx.cloud = cloud;
  await cloud.load();
  return { ctx, cloud, storage, fb };
}

/** Tunggu semua janji (promise) yang sedang antre selesai. */
export async function settle(): Promise<void> {
  for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0));
}
