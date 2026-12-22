import { describe, expect, it, vi } from 'vitest';
import { demoBackend } from '../src/cloud/demoBackend';
import { RevisionConflict } from '../src/cloud/syncState';

type Fb = typeof import('../src/cloud/firebase');

function setup() {
  const forbidden = ['downloadSave', 'commitSave', 'claimSession', 'readSession', 'watchSession', 'releaseSession', 'getScore', 'submitScore', 'getProfile', 'claimUsername', 'deleteUserData', 'deleteAuthUser'];
  const real = Object.fromEntries(forbidden.map((n) => [n, vi.fn()])) as Record<string, ReturnType<typeof vi.fn>>;
  const signInEmail = vi.fn();
  const map = new Map<string, string>();
  const store = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) };
  return { real, signInEmail, fb: demoBackend({ ...real, signInEmail } as unknown as Fb, store) };
}

const save = { text: 'x', day: 1, money: 2, savedAt: '', version: '', sig: '' };

describe('versi demo', () => {
  it('tidak pernah menulis atau menghapus data akun game utama', async () => {
    const { fb, real } = setup();
    expect(await fb.downloadSave('u')).toBeNull();
    expect(await fb.commitSave('u', save, 0)).toBe(1);
    expect((await fb.downloadSave('u'))?.rev).toBe(1);
    await expect(fb.commitSave('u', save, 0)).rejects.toBeInstanceOf(RevisionConflict);
    await fb.claimSession('u', 'd', 'l');
    expect(await fb.readSession('u')).toEqual({ deviceId: 'd', label: 'l' });
    fb.watchSession('u', () => undefined)();
    await fb.releaseSession('u', 'd');
    await fb.submitScore('u', { username: 'a', longestDay: 1, bestDayRevenue: 1, bestDayProfit: 1, worstDayLoss: 1, peakMoney: 1 });
    await fb.claimUsername('u', 'a', null);
    await fb.getProfile('u');
    await expect(fb.deleteUserData('u', null)).rejects.toThrow();
    await expect(fb.deleteAuthUser()).rejects.toThrow();
    for (const fn of Object.values(real)) expect(fn).not.toHaveBeenCalled();
  });

  it('login tetap lewat Firebase asli', async () => {
    const { fb, signInEmail } = setup();
    await fb.signInEmail('a@b.c', 'x');
    expect(signInEmail).toHaveBeenCalledOnce();
  });
});
