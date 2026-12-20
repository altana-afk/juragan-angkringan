import { tr } from '../i18n/i18n';
import type { StorageLike } from '../systems/SaveSystem';
import { MAIL_CACHE_KEY } from '../cloud/accountData';
import { codeShapeOk, normalizeCode } from './redeem';
import { mailHasReward, unreadCount, type MailResponse, type MailView } from './mail';
import type { PremiumResult, PremiumService } from './PremiumService';
import type { MpReward } from '../config/monthlyPassConfig';
import type { OfferContent } from './offers';

/** Panggilan server yang dipakai Kotak Surat (PaymentClient; tiruan di tes). */
export interface MailApi {
  mail(): Promise<MailResponse>;
  readMail(id: string): Promise<unknown>;
  deleteMail(id: string): Promise<unknown>;
  redeem(code: string): Promise<{ ok: true; mailId: string }>;
}

interface MailCache {
  uid: string;
  mail: MailView[];
}

/**
 * KOTAK SURAT di game (0.29.0). Daftar surat selalu dari server; salinan terakhir disimpan di perangkat
 * (`MAIL_CACHE_KEY`, dihapus saat keluar akun) supaya lencana HUD langsung tampil saat game dibuka.
 * Hadiah diputuskan server: surat admin/redeem lewat operasi akun `mail_claim`, hadiah season lalu lewat `mp_claim`.
 */
export class MailBox {
  list: MailView[] = [];
  loading = false;
  error: string | null = null;
  serverNow = 0;
  private loadedFor: string | null = null;
  private listeners = new Set<() => void>();
  private pending: Promise<void> | null = null;

  constructor(
    private readonly premium: PremiumService,
    private readonly api: MailApi | null,
    private readonly errorText: (e: unknown) => string,
    private readonly storage: StorageLike | null = typeof localStorage === 'undefined' ? null : localStorage,
  ) {
    this.restoreCache();
  }

  get available(): boolean {
    return this.api !== null;
  }

  get unread(): number {
    return this.premium.uid ? unreadCount(this.list) : 0;
  }

  onChange(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    for (const fn of this.listeners) fn();
  }

  private restoreCache(): void {
    try {
      const raw = this.storage?.getItem(MAIL_CACHE_KEY);
      if (!raw) return;
      const c = JSON.parse(raw) as MailCache;
      if (c && typeof c.uid === 'string' && Array.isArray(c.mail)) {
        this.list = c.mail;
        this.loadedFor = c.uid;
      }
    } catch {
      /* salinan rusak: diabaikan, dimuat ulang dari server */
    }
  }

  private saveCache(uid: string): void {
    try {
      this.storage?.setItem(MAIL_CACHE_KEY, JSON.stringify({ uid, mail: this.list } satisfies MailCache));
    } catch {
      /* penyimpanan penuh: tidak apa-apa */
    }
  }

  /** Akun berganti (masuk/keluar): kosongkan daftar akun lain. */
  reset(): void {
    const uid = this.premium.uid;
    if (this.loadedFor !== uid) {
      this.list = [];
      this.error = null;
      this.loadedFor = uid;
    }
    this.emit();
  }

  /** Muat ulang dari server. */
  load(): Promise<void> {
    this.pending ??= this.doLoad().finally(() => {
      this.pending = null;
    });
    return this.pending;
  }

  private async doLoad(): Promise<void> {
    const uid = this.premium.uid;
    if (!uid || !this.api) {
      this.list = [];
      this.emit();
      return;
    }
    if (this.loadedFor !== uid) this.list = [];
    this.loadedFor = uid;
    this.loading = true;
    this.emit();
    try {
      const res = await this.api.mail();
      if (this.premium.uid !== uid) return;
      this.list = Array.isArray(res?.mail) ? res.mail : [];
      this.serverNow = res.serverNow ?? 0;
      this.error = null;
      this.saveCache(uid);
    } catch (e) {
      this.error = this.errorText(e);
    } finally {
      this.loading = false;
      this.emit();
    }
  }

  /** Tandai dibaca (tampilan langsung berubah; server dicoba di belakang). */
  markRead(id: string): void {
    const m = this.list.find((x) => x.id === id);
    if (!m || m.read || !this.api || !this.premium.uid) return;
    m.read = true;
    this.saveCache(this.premium.uid);
    this.emit();
    void this.api.readMail(id).catch(() => undefined);
  }

  async remove(id: string): Promise<PremiumResult<boolean>> {
    if (!this.api || !this.premium.uid) return { ok: false, code: 'login', message: tr('Kotak Surat butuh akun. Masuk ke akun dulu.') };
    try {
      await this.api.deleteMail(id);
    } catch (e) {
      return { ok: false, code: 'delete', message: this.errorText(e) };
    }
    this.list = this.list.filter((m) => m.id !== id);
    this.saveCache(this.premium.uid);
    this.emit();
    return { ok: true, value: true, message: tr('Surat dihapus.') };
  }

  /** Tukar kode redeem. Berhasil → hadiah dikirim ke Kotak Surat (daftar dimuat ulang). */
  async redeem(raw: string): Promise<PremiumResult<string>> {
    if (!this.api || !this.premium.uid) return { ok: false, code: 'login', message: tr('Masuk ke akun dulu untuk menukar kode.') };
    const code = normalizeCode(raw);
    if (!code) return { ok: false, code: 'empty', message: tr('Ketik kodenya dulu.') };
    // Bentuk salah: tidak perlu dikirim (pesannya sama dengan kode yang tidak ada).
    if (!codeShapeOk(code)) return { ok: false, code: 'redeem_invalid', message: tr('Kode tidak valid atau sudah tidak berlaku.') };
    let mailId: string;
    try {
      mailId = (await this.api.redeem(code)).mailId;
    } catch (e) {
      return { ok: false, code: 'redeem', message: this.errorText(e) };
    }
    await this.load();
    return { ok: true, value: mailId, message: tr('Kode berhasil! Hadiah dikirim ke Kotak Surat.') };
  }

  /** Klaim hadiah satu surat. Mengembalikan hadiah yang diterima (untuk layar buka hadiah). */
  async claim(m: MailView): Promise<{ claimed: number; rewards: MailReward[]; error: string | null }> {
    let out: { claimed: number; rewards: MailReward[]; error: string | null };
    if (m.seasonRewards.length && m.system) {
      if (!this.premium.monthlySeason(m.system.season)) await this.premium.refreshMonthly();
      out = await this.premium.claimAllMonthly(m.system.season);
    } else {
      const res = await this.premium.claimMail(m);
      out = res.ok ? { claimed: 1, rewards: [...(res.value.mail?.contents ?? m.contents)], error: null } : { claimed: 0, rewards: [], error: res.message };
    }
    if (out.claimed || out.error) await this.load();
    return out;
  }

  /** Klaim semua surat berhadiah, berhenti di kegagalan pertama. */
  async claimAll(): Promise<{ claimed: number; rewards: MailReward[]; error: string | null }> {
    let claimed = 0;
    const rewards: MailReward[] = [];
    for (const m of [...this.list]) {
      if (!mailHasReward(m)) continue;
      const r = await this.claim(m);
      claimed += r.claimed;
      rewards.push(...r.rewards);
      if (r.error) return { claimed, rewards, error: r.error };
    }
    return { claimed, rewards, error: null };
  }
}

/** Hadiah yang diterima dari surat: isi surat admin/redeem atau hadiah season lalu. */
export type MailReward = MpReward | OfferContent;
