import { quickSeal } from '../systems/saveSeal';
import type { StorageLike } from '../systems/SaveSystem';
import { createProfile, sanitizeProfile, validateProfile, type ProfileData } from './profile';

export const PROFILE_KEY = 'juragan-angkringan:profile';

/**
 * Penyimpanan profil premium (diamond, item, hadiah harian, kepemilikan, riwayat pembayaran) di LocalStorage,
 * terpisah dari save permainan. Format: {"seal":"…","profile":{…}}. Segel tidak cocok → profil ditandai
 * `tampered` (tetap bisa dipakai, tapi efek premiumnya membuat save ikut ditandai & keluar dari leaderboard).
 *
 * Semua perubahan lewat update(): salinan → ubah → validasi → simpan. Error di tengah jalan membatalkan perubahan.
 */
export class ProfileStore {
  private data: ProfileData;
  private readonly listeners = new Set<(p: Readonly<ProfileData>, reason: string) => void>();
  /** False jika penyimpanan terakhir gagal (penuh/diblokir). */
  persisted = true;

  constructor(private readonly storage: StorageLike) {
    this.data = this.read();
  }

  private read(): ProfileData {
    let text: string | null = null;
    try {
      text = this.storage.getItem(PROFILE_KEY);
    } catch {
      return createProfile();
    }
    if (!text) return createProfile();
    try {
      const raw = JSON.parse(text) as { seal?: string; profile?: unknown };
      const profile = sanitizeProfile(raw.profile);
      const body = JSON.stringify(raw.profile ?? null);
      if (raw.seal !== quickSeal(body)) profile.tampered = true;
      return profile;
    } catch {
      // Profil rusak: simpan salinan, mulai dari profil kosong yang ditandai.
      try {
        this.storage.setItem(`${PROFILE_KEY}:rusak`, text);
      } catch {
        /* abaikan */
      }
      return { ...createProfile(), tampered: true };
    }
  }

  get(): Readonly<ProfileData> {
    return this.data;
  }

  snapshot(): ProfileData {
    return structuredClone(this.data);
  }

  /** Ubah profil secara atomik. Mengembalikan nilai dari `mutate`. */
  update<T>(reason: string, mutate: (draft: ProfileData) => T): T {
    const draft = structuredClone(this.data);
    const value = mutate(draft);
    validateProfile(draft);
    this.commit(draft, reason);
    return value;
  }

  /** Pasang profil yang sudah divalidasi (dipakai transaksi gabungan PremiumService). */
  commit(next: ProfileData, reason: string): void {
    validateProfile(next);
    this.data = next;
    this.persist();
    for (const fn of this.listeners) fn(this.data, reason);
  }

  onChange(fn: (p: Readonly<ProfileData>, reason: string) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private persist(): void {
    const body = JSON.stringify(this.data);
    try {
      this.storage.setItem(PROFILE_KEY, `{"seal":${JSON.stringify(quickSeal(body))},"profile":${body}}`);
      this.persisted = true;
    } catch {
      this.persisted = false;
    }
  }
}
