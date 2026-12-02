/**
 * Username Multiplayer = username akun yang sudah ada (Firestore `users/{uid}`, dibuat lewat
 * panel Akun di game). Worker membacanya lewat REST publik Firestore (aturan `users` boleh dibaca
 * siapa pun), jadi nama yang tampil di room tidak bisa dipalsukan client.
 */

export type UsernameFetcher = (uid: string) => Promise<string | null>;

export function firestoreUsernameFetcher(projectId: string): UsernameFetcher {
  return async (uid) => {
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid)) return null;
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/users/${encodeURIComponent(uid)}`;
    const res = await fetch(url);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`firestore_${res.status}`);
    const doc = (await res.json()) as { fields?: { username?: { stringValue?: string } } };
    const name = doc.fields?.username?.stringValue ?? '';
    return /^[A-Za-z0-9_]{3,16}$/.test(name) ? name : null;
  };
}

/** Username dianggap segar selama 1 jam; setelah itu dicek ulang ke Firestore. */
export const USERNAME_TTL_MS = 60 * 60_000;
