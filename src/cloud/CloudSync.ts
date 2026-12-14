import { GAME_CONFIG } from '../config/gameConfig';
import type { GameContext } from '../core/GameContext';
import { MemoryStorage, SaveSystem, sealIntact, type StorageLike } from '../systems/SaveSystem';
import type { UIManager } from '../ui/UIManager';
import { formatRupiah } from '../utils/formatting';
import { cloudConfigured } from './config';
import { cloudSeal } from '../systems/saveSeal';
import type { CloudSaveDoc, CloudUser } from './firebase';
import { CLOUD_BACKUP_KEY, SYNC_META_KEY, RevisionConflict, emptyMeta, parseMeta, planLogin, revOf, statusWhenBlocked, type SyncMeta, type SyncStatus } from './syncState';
import { newRunId } from '../core/GameState';
import { deviceLabel, lockStateOf, shouldKick, type LockState } from './sessionLock';
import { clearAccountData, LOGIN_FLAG_KEY } from './accountData';
import { locale, tr } from '../i18n/i18n';

type Fb = typeof import('./firebase');

/** Pilihan untuk tes: modul Firebase tiruan & paksa "Firebase diatur". */
export interface CloudSyncOptions {
  backend?: () => Promise<Fb>;
  configured?: boolean;
  /** Penyimpanan perangkat (bawaan: LocalStorage). */
  storage?: StorageLike;
}

/** Pernah login di perangkat ini → muat Firebase saat start supaya sesi langsung pulih. */
const FLAG = LOGIN_FLAG_KEY;
/** Unggah paling cepat sekali per interval ini selama bermain. */
const UPLOAD_EVERY_MS = 30_000;
const USERNAME_COOLDOWN_MS = 30 * 86_400_000;

/** Kata yang tidak boleh ada di username (saringan sederhana, huruf kecil). */
const BLOCKED = ['anjing', 'bangsat', 'babi', 'kontol', 'memek', 'ngentot', 'goblok', 'tolol', 'jancok', 'asu', 'admin', 'moderator', 'fuck', 'shit'];

/** Rekor leaderboard dari teks save; null jika save ditandai diubah di luar game. */
export function scoreFromSave(text: string): Omit<import('./firebase').ScoreDoc, 'username'> | null {
  try {
    const st = (JSON.parse(text) as { state?: { tampered?: boolean; calendar?: { day: number }; player?: { money: number }; stats?: { bestDayRevenue?: number; bestDayProfit?: number; worstDayLoss?: number; peakMoney?: number }; history?: { revenue: number; money: number; netProfit: number }[] } }).state;
    if (!st?.calendar || st.tampered || !sealIntact(text)) return null;
    const hist = st.history ?? [];
    return {
      longestDay: Math.max(1, Math.round(st.calendar.day)),
      bestDayRevenue: Math.round(st.stats?.bestDayRevenue ?? Math.max(0, ...hist.map((h) => h.revenue))),
      bestDayProfit: Math.round(Math.max(0, st.stats?.bestDayProfit ?? Math.max(0, ...hist.map((h) => h.netProfit)))),
      worstDayLoss: Math.round(Math.max(0, st.stats?.worstDayLoss ?? Math.max(0, ...hist.map((h) => -h.netProfit)))),
      peakMoney: Math.round(Math.max(st.stats?.peakMoney ?? 0, st.player?.money ?? 0, ...hist.map((h) => h.money))),
    };
  } catch {
    return null;
  }
}

/** Alasan username ditolak, atau null jika boleh. */
export function usernameProblem(name: string): string | null {
  if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) return tr('Username 3–16 karakter: huruf, angka, atau garis bawah (_).');
  const lower = name.toLowerCase();
  if (BLOCKED.some((w) => lower.includes(w))) return tr('Username mengandung kata yang tidak diizinkan.');
  return null;
}

export type { SyncStatus } from './syncState';

/** ID acak perangkat ini (sama dengan yang dipakai server pembayaran; bukan data pribadi). */
const DEVICE_KEY = 'juragan-angkringan:device';

/**
 * Akun & cloud save (0.27.0).
 *
 * - Tanpa akun: save hanya di LocalStorage, seperti biasa. Pemain tidak pernah dipaksa membuat akun.
 * - Menautkan akun: jika akun belum punya save → progres perangkat diunggah (Kondisi A). Jika akun sudah punya
 *   save berbeda → pemain memilih LANJUTKAN (pakai save akun, save perangkat dicadangkan) atau BATALKAN
 *   (batal menautkan, keluar akun, progres perangkat tetap) (Kondisi B).
 * - Setelah tertaut: akun adalah sumber kebenaran. Setiap penyimpanan menandai "belum terunggah"; unggahan
 *   dikumpulkan (paling cepat 30 detik sekali, langsung saat tab ditutup/kembali ke menu).
 * - Satu akun = satu perangkat aktif (0.29.0, src/cloud/sessionLock.ts): hanya pemegang `sessions/{uid}` yang
 *   mengunggah. Save yang dipakai selalu yang terakhir terunggah ke server (tidak ada dialog konflik).
 * - Offline: status "Menunggu koneksi"; tanda "belum terunggah" tersimpan di perangkat dan dikirim saat koneksi
 *   kembali atau saat game dibuka lagi.
 */
export class CloudSync {
  user: CloudUser | null = null;
  /** Profil publik (username). null = belum diambil; `{username:''}` = belum punya username. */
  profile: { username: string; changedAt: number | null } | null = null;
  status: SyncStatus = 'off';
  lastError: string | null = null;
  /** Hapus data akun di server pembayaran (diisi main.ts bila server pembayaran aktif). */
  serverAccountDelete: (() => Promise<void>) | null = null;
  /** Tukar kode redeem (diisi main.ts bila server pembayaran aktif; dipakai panel Akun). */
  redeemCode: ((code: string) => Promise<{ ok: boolean; message: string }>) | null = null;
  /** Buka Kotak Surat dari panel Akun (diisi main.ts). */
  openMail: (() => void) | null = null;
  private meta: SyncMeta;
  private fb: Fb | null = null;
  private loading: Promise<Fb> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private uploading: Promise<boolean> | null = null;
  /** Bertambah setiap save tersimpan; dipakai untuk tahu ada perubahan baru selama unggahan berjalan. */
  private edits = 0;
  private hold = false;
  private dialogOpen = false;
  private readonly listeners = new Set<() => void>();
  /** Kunci "satu perangkat aktif" (lihat src/cloud/sessionLock.ts). */
  lock: LockState = 'unknown';
  /** Nama perangkat lain yang memegang akun (untuk pesan). */
  lockLabel = '';
  private offLock: (() => void) | null = null;
  /** Game dibuka dengan login yang diingat → login pertama adalah pemulihan sesi, bukan login baru. */
  private restoring: boolean;
  private readonly configured: boolean;
  private readonly backend: () => Promise<Fb>;
  private readonly ls: StorageLike;

  constructor(
    private readonly ctx: GameContext,
    private ui: UIManager | null = null,
    options: CloudSyncOptions = {},
  ) {
    this.ls = options.storage ?? browserStorage();
    this.meta = parseMeta(safeGet(this.ls, SYNC_META_KEY));
    this.configured = options.configured ?? cloudConfigured();
    this.backend = options.backend ?? (() => import('./firebase'));
    this.restoring = safeGet(this.ls, FLAG) === '1';
    if (!this.configured) return;
    if (this.restoring) void this.load();
    ctx.bus.on('save:completed', () => this.onLocalSave());
    ctx.bus.on('game:return-to-menu', () => void this.upload());
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') void this.upload();
      });
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        if (this.user && this.meta.dirty) void this.upload();
      });
      window.addEventListener('offline', () => {
        if (this.user && this.status !== 'taken') this.setStatus('waiting');
      });
    }
  }

  get available(): boolean {
    return this.configured;
  }

  /** Perangkat ini masih login dari sesi sebelumnya (status akun dimuat sesaat setelah game dibuka). */
  get rememberedLogin(): boolean {
    return this.configured && safeGet(this.ls, FLAG) === '1';
  }

  /** ID acak perangkat ini. */
  get device(): string {
    return deviceId(this.ls);
  }

  /** Waktu sinkron terakhir yang berhasil (ISO). */
  get lastSync(): string | null {
    return this.meta.lastSync;
  }

  /** Ada perubahan di perangkat yang belum terunggah ke akun. */
  get pending(): boolean {
    return this.meta.dirty;
  }

  /** Akun yang sedang masuk sudah tertaut dengan save perangkat ini. */
  get linked(): boolean {
    return Boolean(this.user && this.meta.uid === this.user.uid);
  }

  setUI(ui: UIManager): void {
    this.ui = ui;
  }

  onChange(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private emit(): void {
    for (const cb of this.listeners) cb();
  }

  private setStatus(s: SyncStatus): void {
    this.status = s;
    this.emit();
  }

  private saveMeta(patch: Partial<SyncMeta>): void {
    this.meta = { ...this.meta, ...patch };
    try {
      this.ls.setItem(SYNC_META_KEY, JSON.stringify(this.meta));
    } catch {
      /* penyimpanan penuh: meta tetap di memori sampai berhasil */
    }
  }

  private online(): boolean {
    return typeof navigator === 'undefined' || navigator.onLine !== false;
  }

  /** Save perangkat berubah. Perangkat yang pernah tertaut menandai "belum terunggah" (juga saat sedang keluar akun). */
  private onLocalSave(): void {
    this.edits++;
    if (!this.meta.uid) return;
    if (!this.meta.dirty) this.saveMeta({ dirty: true });
    if (this.linked) this.schedule();
  }

  /** Muat modul Firebase (sekali). */
  load(): Promise<Fb> {
    if (this.fb) return Promise.resolve(this.fb);
    this.loading ??= this.backend().then((fb) => {
      this.fb = fb;
      fb.watchUser((u) => {
        const was = this.user?.uid;
        this.user = u;
        if (u) safeSet(this.ls, FLAG, '1');
        else safeRemove(this.ls, FLAG);
        this.status = u ? 'syncing' : 'off';
        this.emit();
        if (u && u.uid !== was) {
          // Login yang dipulihkan saat game dibuka tidak merebut akun dari perangkat lain.
          const fresh = !this.restoring;
          this.restoring = false;
          this.watchLock(u.uid);
          void this.reconcile(fresh);
          void this.loadProfile();
        }
        if (!u) {
          this.restoring = false;
          this.stopLock();
          this.profile = null;
          this.bestScore = undefined;
        }
      });
      return fb;
    });
    return this.loading;
  }

  async signInGoogle(): Promise<void> {
    await (await this.load()).signInGoogle();
  }
  async signInEmail(email: string, password: string, create: boolean): Promise<void> {
    const fb = await this.load();
    await (create ? fb.signUpEmail(email, password) : fb.signInEmail(email, password));
  }
  /** Token login untuk server Multiplayer & pembayaran (null jika belum masuk). */
  async idToken(forceRefresh = false): Promise<string | null> {
    if (!this.user) return null;
    return (await this.load()).idToken(forceRefresh);
  }
  async resetPassword(email: string): Promise<void> {
    await (await this.load()).resetPassword(email);
  }
  /**
   * Keluar akun (0.29.0, keputusan D4):
   * 1. progres diunggah dulu; bila gagal/offline → pemain diminta konfirmasi (progres itu akan hilang);
   * 2. data akun dihapus dari perangkat (`clearAccountData`, pengaturan tetap);
   * 3. bila perangkat ini pemegang akun, kunci sesi dilepas;
   * 4. logout Firebase → perangkat jadi tamu dengan permainan kosong.
   * Mengembalikan false bila pemain membatalkan.
   */
  async signOut(confirmUnsent: (since: string | null) => Promise<boolean> = (since) => this.confirmUnsent(since)): Promise<boolean> {
    const fb = await this.load();
    const uid = this.user?.uid ?? null;
    if (this.ctx.autosaveRunning) {
      // Simpan permainan yang sedang berjalan & kembali ke menu dulu, supaya tidak tersimpan lagi setelah dihapus.
      this.ctx.bus.emit('game:return-to-menu');
    }
    if (this.linked) {
      await this.upload();
      // Simpanan terakhir saat kembali ke menu bisa datang setelah unggahan pertama dimulai.
      if (this.meta.dirty) await this.upload();
      if (this.meta.dirty && this.ctx.saves.exportText() && !(await confirmUnsent(this.meta.lastSync))) return false;
    }
    if (uid && this.lock === 'mine') {
      try {
        await fb.releaseSession(uid, deviceId(this.ls));
      } catch {
        /* offline: kunci tetap tercatat; perangkat lain cukup menekan "Main di perangkat ini" */
      }
    }
    this.stopLock();
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    clearAccountData(this.ls, this.ctx.premium);
    this.meta = emptyMeta();
    this.bestScore = undefined;
    await fb.logOut();
    this.ctx.bus.emit('cloud:save-replaced');
    return true;
  }

  /** Dialog "progres belum tersimpan ke akun, tetap keluar?". */
  private confirmUnsent(since: string | null): Promise<boolean> {
    if (!this.ui) return Promise.resolve(false);
    const ui = this.ui;
    return new Promise((resolve) => {
      let answered = false;
      ui.openModal({
        title: tr('Progres belum tersimpan'),
        body: tr('Progres sejak {time} belum tersimpan ke akun. Tetap keluar? Progres itu akan hilang dari perangkat ini.', { time: since ? this.when(since) : tr('awal permainan') }),
        actions: [
          { label: tr('Batal'), onClick: () => void ((answered = true), resolve(false)) },
          { label: tr('Tetap keluar'), variant: 'danger', onClick: () => void ((answered = true), resolve(true)) },
        ],
        onClose: () => {
          if (!answered) resolve(false);
        },
      });
    });
  }
  errorText(e: unknown): string {
    if ((e as { code?: string }).code === 'username/invalid') return (e as Error).message;
    return this.fb ? this.fb.authErrorMessage(e) : (e as Error).message;
  }

  private async loadProfile(): Promise<void> {
    if (!this.user || !this.fb) return;
    try {
      this.profile = (await this.fb.getProfile(this.user.uid)) ?? { username: '', changedAt: null };
    } catch {
      this.profile = null;
    }
    this.emit();
  }

  /** Belum punya username → wajib memilih sebelum tampil di leaderboard. */
  get needsUsername(): boolean {
    return Boolean(this.user && this.profile && !this.profile.username);
  }

  /** Hari tersisa sebelum boleh ganti username lagi (0 = boleh). */
  get usernameCooldownDays(): number {
    const at = this.profile?.changedAt;
    if (!at) return 0;
    return Math.max(0, Math.ceil((at + USERNAME_COOLDOWN_MS - Date.now()) / 86_400_000));
  }

  async setUsername(name: string): Promise<void> {
    const problem = usernameProblem(name);
    if (problem) throw Object.assign(new Error(problem), { code: 'username/invalid', message: problem });
    if (!this.user) throw new Error(tr('Belum masuk akun.'));
    const fb = await this.load();
    await fb.claimUsername(this.user.uid, name, this.profile?.username || null);
    this.profile = { username: name, changedAt: Date.now() };
    this.emit();
    // Perbarui nama di leaderboard.
    this.bestScore = undefined;
    const text = this.ctx.saves.exportText();
    if (text) void this.submitScore(text);
  }

  private schedule(): void {
    if (!this.user || this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.upload();
    }, UPLOAD_EVERY_MS);
  }

  /**
   * Unggah save perangkat ke akun bila ada perubahan (atau `force`). Hanya untuk perangkat yang sudah tertaut.
   * Revisi dicek di server: jika akun ditulis perangkat lain lebih dulu, pemain diminta memilih (tidak menimpa).
   */
  upload(force = false): Promise<boolean> {
    if (this.uploading) return this.uploading;
    this.uploading = this.doUpload(force).finally(() => {
      this.uploading = null;
    });
    return this.uploading;
  }

  private async doUpload(force: boolean): Promise<boolean> {
    if (!this.user || !this.fb || this.hold || !this.linked) return false;
    // Hanya pemegang akun yang mengunggah (aturan Firestore juga menolak perangkat lain).
    if (this.lock !== 'mine') return false;
    const text = this.ctx.saves.exportText();
    if (!text) return true;
    if (!force && !this.meta.dirty) return true;
    if (!this.online()) {
      this.setStatus('waiting');
      return false;
    }
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    const editsAtStart = this.edits;
    const sum = SaveSystem.summarize(text);
    this.setStatus('syncing');
    try {
      const rev = await this.fb.commitSave(
        this.user.uid,
        {
          text,
          day: Math.max(1, Math.round(sum?.day ?? 1)),
          money: sum?.money ?? 0,
          savedAt: sum?.savedAt ?? new Date().toISOString(),
          version: GAME_CONFIG.version,
          sig: await cloudSeal(text),
          device: deviceId(this.ls),
        },
        this.meta.baseRev,
      );
      // Ada penyimpanan baru selama unggahan berjalan → tetap "belum terunggah" dan dijadwalkan lagi.
      const changedMeanwhile = this.edits !== editsAtStart || this.ctx.saves.exportText() !== text;
      this.saveMeta({ baseRev: rev, dirty: changedMeanwhile, lastSync: new Date().toISOString() });
      this.lastError = null;
      this.setStatus('synced');
      if (changedMeanwhile) this.schedule();
      void this.submitScore(text);
      return true;
    } catch (e) {
      // Revisi bentrok / ditolak aturan = kemungkinan akun diambil perangkat lain → cek kuncinya.
      if (e instanceof RevisionConflict || (e as { code?: string }).code === 'permission-denied') {
        if (await this.checkLock()) {
          if (e instanceof RevisionConflict) void this.reconcile();
          else {
            this.lastError = this.fb.authErrorMessage(e);
            this.setStatus('error');
          }
        }
        return false;
      }
      this.lastError = this.fb.authErrorMessage(e);
      this.setStatus(statusWhenBlocked(this.online()));
      return false;
    }
  }

  /** Skor terakhir di leaderboard (rekor terbaik akun, tidak pernah turun). */
  private bestScore: import('./firebase').ScoreDoc | null | undefined;

  /**
   * Kirim rekor ke leaderboard dari save terbaru. Dilewati jika belum punya username
   * atau save pernah diubah di luar game. Nilai yang dikirim = maksimum dengan rekor sebelumnya.
   */
  private async submitScore(text: string): Promise<void> {
    // Rekor hanya dikirim oleh pemegang akun (perangkat aktif).
    if (!this.user || !this.fb || !this.profile?.username || this.lock !== 'mine') return;
    const m = scoreFromSave(text);
    if (!m) return;
    try {
      if (this.bestScore === undefined) this.bestScore = await this.fb.getScore(this.user.uid);
      const prev = this.bestScore;
      const next = {
        username: this.profile.username,
        longestDay: Math.max(prev?.longestDay ?? 1, m.longestDay),
        bestDayRevenue: Math.max(prev?.bestDayRevenue ?? 0, m.bestDayRevenue),
        bestDayProfit: Math.max(prev?.bestDayProfit ?? 0, m.bestDayProfit),
        worstDayLoss: Math.max(prev?.worstDayLoss ?? 0, m.worstDayLoss),
        peakMoney: Math.max(prev?.peakMoney ?? 0, m.peakMoney),
      };
      if (prev && prev.username === next.username && prev.longestDay === next.longestDay && prev.bestDayRevenue === next.bestDayRevenue && prev.bestDayProfit === next.bestDayProfit && prev.worstDayLoss === next.worstDayLoss && prev.peakMoney === next.peakMoney) return;
      await this.fb.submitScore(this.user.uid, next);
      this.bestScore = next;
    } catch {
      /* skor gagal terkirim (mis. ditolak aturan) — coba lagi di unggahan berikutnya */
      this.bestScore = undefined;
    }
  }

  // ---------- Leaderboard ----------
  async leaderboard(field: import('./firebase').ScoreField): Promise<{ rows: import('./firebase').ScoreRow[]; mine: import('./firebase').ScoreDoc | null; myRank: number | null }> {
    const fb = await this.load();
    const rows = await fb.topScores(field, 50);
    let mine: import('./firebase').ScoreDoc | null = null;
    let myRank: number | null = null;
    if (this.user) {
      mine = rows.find((r) => r.uid === this.user!.uid) ?? (await fb.getScore(this.user.uid));
      if (mine) myRank = await fb.rankOf(field, mine[field]);
    }
    return { rows, mine, myRank };
  }

  /** Save di perangkat sedang ditandai diubah di luar game (tidak bisa masuk leaderboard). */
  localTampered(): boolean {
    const text = this.ctx.saves.exportText();
    return Boolean(text) && scoreFromSave(text!) === null;
  }

  /**
   * Samakan save perangkat & akun (setelah login, saat game dibuka dengan akun yang masih masuk, dan saat
   * unggahan ditolak karena revisi). Langkahnya ditentukan `planLogin` (src/cloud/syncState.ts).
   */
  async reconcile(fresh = false): Promise<void> {
    if (!this.user || !this.fb || this.dialogOpen) return;
    const uid = this.user.uid;
    if (!this.online()) {
      this.setStatus('waiting');
      return;
    }
    this.setStatus('syncing');
    // Kunci sesi: login baru selalu mengambil akun; pemulihan sesi saat game dibuka hanya mengambil kunci yang
    // bebas — bila dipegang perangkat lain, tunggu pemain menekan Lanjutkan / "Main di perangkat ini".
    let holder: LockState;
    try {
      holder = lockStateOf(await this.fb.readSession(uid), deviceId(this.ls));
      if (this.user?.uid !== uid) return;
      if (holder === 'taken' && !fresh) {
        this.setLock('taken');
        this.setStatus('taken');
        return;
      }
      if (holder !== 'mine' && this.meta.uid === uid) await this.takeLock(uid);
      else if (holder === 'mine') this.setLock('mine');
    } catch (e) {
      this.lastError = this.fb.authErrorMessage(e);
      this.setStatus(statusWhenBlocked(this.online()));
      return;
    }
    let doc: CloudSaveDoc | null;
    try {
      doc = await this.fb.downloadSave(uid);
    } catch (e) {
      this.lastError = this.fb.authErrorMessage(e);
      this.setStatus(statusWhenBlocked(this.online()));
      return;
    }
    if (this.user?.uid !== uid) return;
    // Segel tidak cocok = dokumen diubah di luar game → save akun tidak dipakai (tetap ada di akun).
    if (doc && doc.sig !== (await cloudSeal(doc.text))) {
      this.ctx.notify(tr('Save di akun tidak valid (diubah di luar game) dan tidak dipakai.'), 'error', 6000);
      if (!this.linked) {
        this.lastError = tr('Save di akun tidak valid.');
        this.setStatus('error');
        return;
      }
    }
    const cloud = doc ? { text: doc.text, rev: revOf(doc) } : null;
    const localText = this.ctx.saves.exportText();
    const plan = planLogin({ uid, meta: this.meta, localText, cloud, holder: holder === 'unknown' ? 'mine' : holder });
    switch (plan.kind) {
      case 'link-empty':
        if (!(await this.ensureLock(uid))) return;
        this.saveMeta({ uid, baseRev: 0, dirty: false, lastSync: new Date().toISOString() });
        this.setStatus('synced');
        return;
      case 'link-upload':
        // Kondisi A: akun belum punya save → progres perangkat disimpan ke akun.
        if (!(await this.ensureLock(uid))) return;
        this.saveMeta({ uid, baseRev: cloud?.rev ?? 0, dirty: true });
        this.ctx.notify(tr('Akun belum punya data permainan. Progres di perangkat ini disimpan ke akun.'), 'info', 6000);
        if (await this.upload(true)) this.ctx.notify(tr('Progres berhasil disimpan ke akun.'), 'success');
        return;
      case 'link-use-cloud':
        if (!(await this.ensureLock(uid))) return;
        if (localText !== cloud!.text) this.useCloud(uid, cloud!);
        else this.saveMeta({ uid, baseRev: cloud!.rev, dirty: false, lastSync: new Date().toISOString() });
        this.setStatus('synced');
        return;
      case 'link-ask':
        this.askLink(uid, doc!, cloud!);
        return;
      case 'in-sync':
        this.saveMeta({ lastSync: new Date().toISOString() });
        this.setStatus('synced');
        return;
      case 'push':
        if (!cloud) this.saveMeta({ baseRev: 0 });
        await this.upload(true);
        return;
      case 'pull':
        if (plan.backup && localText) {
          safeSet(this.ls, CLOUD_BACKUP_KEY, localText);
          this.ctx.notify(tr('Progres di perangkat ini yang belum terunggah disimpan sebagai cadangan. Progres terakhir di akun yang dipakai.'), 'info', 7000);
        }
        this.pull(uid, cloud!);
        return;
    }
  }

  /** Pakai save akun di perangkat ini (atomik; save perangkat dicadangkan dulu). */
  private useCloud(uid: string, cloud: { text: string; rev: number }): boolean {
    const inGame = this.ctx.autosaveRunning;
    // Jangan unggah progres perangkat saat kembali ke menu — progres akun yang dipakai.
    this.hold = true;
    try {
      if (inGame) this.ctx.bus.emit('game:return-to-menu');
      this.ctx.saves.importText(cloud.text);
      this.saveMeta({ uid, baseRev: cloud.rev, dirty: false, lastSync: new Date().toISOString() });
      this.ctx.notify(tr('Progres dari akun dimuat ke perangkat ini.'), 'success');
      this.ctx.bus.emit('cloud:save-replaced');
      this.setStatus('synced');
      return true;
    } catch (e) {
      this.lastError = (e as Error).message;
      this.ctx.notify(tr('Save di akun tidak bisa dimuat: {message}', { message: (e as Error).message }), 'error', 6000);
      this.setStatus('error');
      return false;
    } finally {
      this.hold = false;
    }
  }

  private when(iso: string): string {
    return iso ? new Date(iso).toLocaleString(locale(), { dateStyle: 'medium', timeStyle: 'short' }) : '—';
  }

  private line(s: { day: number; money: number; savedAt: string } | null): string {
    return s ? tr('Hari {day} · {money} · disimpan {savedAt}', { day: s.day, money: formatRupiah(s.money), savedAt: this.when(s.savedAt) }) : '—';
  }

  /** Kondisi B: akun yang dimasuki sudah punya progres berbeda. */
  private askLink(uid: string, doc: CloudSaveDoc, cloud: { text: string; rev: number }): void {
    if (!this.ui) return;
    this.dialogOpen = true;
    this.setStatus('syncing');
    const inGame = this.ctx.autosaveRunning;
    const local = SaveSystem.summarize(this.ctx.saves.exportText() ?? '');
    this.ui.openModal({
      title: tr('AKUN SUDAH MEMILIKI DATA PERMAINAN'),
      body: tr(
        'Akun yang kamu masuki sudah memiliki save progress sebelumnya.\n\nJika kamu melanjutkan:\n• Save progress lokal yang sedang dimainkan akan digantikan.\n• Save progress dari akun akan dimuat ke perangkat ini.\n• Progres lokal yang belum tersimpan di akun tidak akan digunakan (salinan cadangannya tetap disimpan di perangkat).\n\nSave di akun: {cloud}\nTerakhir disimpan ke akun: {at} · versi game {version} · revisi {rev}\nSave di perangkat ini: {local}{2}',
        { cloud: this.line({ day: doc.day, money: doc.money, savedAt: doc.savedAt }), at: this.when(doc.savedAt), version: doc.version || '—', rev: cloud.rev, local: this.line(local), 2: inGame ? tr('\n\nMemakai progres akun akan membawamu kembali ke menu utama.') : '' },
      ),
      actions: [
        {
          label: tr('BATALKAN'),
          onClick: () => {
            // Batal menautkan: keluar akun, progres perangkat tidak disentuh.
            this.dialogOpen = false;
            this.status = 'off';
            void this.fb?.logOut();
            this.ctx.notify(tr('Penautan dibatalkan. Progres di perangkat ini tetap dipakai.'), 'info', 5000);
          },
        },
        {
          label: tr('LANJUTKAN'),
          variant: 'primary',
          onClick: () => {
            this.dialogOpen = false;
            // Ambil akun dulu, lalu muat save terbaru dari server.
            void this.ensureLock(uid).then(async (ok) => {
              if (!ok || !this.fb) return;
              const latest = await this.fb.downloadSave(uid).catch(() => null);
              this.useCloud(uid, latest ? { text: latest.text, rev: revOf(latest) } : cloud);
            });
          },
        },
      ],
      onClose: () => {
        // Ditutup tanpa memilih = BATALKAN (tidak ada yang ditimpa).
        if (!this.dialogOpen) return;
        this.dialogOpen = false;
        this.status = 'off';
        void this.fb?.logOut();
      },
    });
  }

  /** Coba sinkron ulang (tombol di panel Akun). */
  retry(): Promise<void> {
    return this.reconcile();
  }

  /**
   * Dipanggil sebelum Lanjutkan / Mulai Baru (0.29.0). Perangkat yang tertaut harus memegang akun dulu:
   * - `ok`: boleh bermain (tamu, belum tertaut, sudah pemegang, kunci bebas lalu diambil, atau offline);
   * - `taken`: akun dipegang perangkat lain → tampilkan dialog "Main di perangkat ini" / "Keluar akun".
   */
  async prepareToPlay(): Promise<'ok' | 'taken'> {
    if (!this.user || !this.fb || this.meta.uid !== this.user.uid) return 'ok';
    if (this.lock === 'mine') return 'ok';
    if (this.lock === 'taken') return 'taken';
    if (!this.online()) return 'ok';
    try {
      const s = await this.fb.readSession(this.user.uid);
      const state = lockStateOf(s, deviceId(this.ls));
      if (state === 'taken') {
        this.onLock(state, s?.label ?? '');
        return 'taken';
      }
    } catch {
      return 'ok';
    }
    await this.reconcile(true);
    return 'ok';
  }

  /**
   * "Main di perangkat ini": ambil akun dari perangkat lain (perangkat itu gantian kembali ke menu), lalu muat
   * save terbaru dari server. false = gagal (mis. offline).
   */
  async takeOver(): Promise<boolean> {
    if (!this.user || !this.fb) return false;
    if (!this.online()) {
      this.ctx.notify(tr('Butuh koneksi internet untuk mengambil akun dari perangkat lain.'), 'warning', 5000);
      return false;
    }
    await this.reconcile(true);
    return this.lock === 'mine';
  }

  /** Akun lebih baru (diubah perangkat lain) dan perangkat ini tidak punya perubahan → muat save akun. */
  private pull(uid: string, cloud: { text: string; rev: number }): void {
    if (!this.ctx.autosaveRunning || !this.ui) {
      this.useCloud(uid, cloud);
      return;
    }
    this.dialogOpen = true;
    this.ui.openModal({
      title: tr('Ada progres lebih baru di akun'),
      body: tr('Progres di akun sudah diperbarui dari perangkat lain. Progres itu akan dimuat dan kamu kembali ke menu utama.'),
      actions: [
        {
          label: tr('Muat progres akun'),
          variant: 'primary',
          onClick: () => {
            this.dialogOpen = false;
            this.useCloud(uid, cloud);
          },
        },
      ],
      onClose: () => {
        if (!this.dialogOpen) return;
        this.dialogOpen = false;
        this.useCloud(uid, cloud);
      },
    });
  }

  // ---------- Kunci sesi (satu perangkat aktif) ----------

  private setLock(next: LockState, label = this.lockLabel): void {
    this.lock = next;
    this.lockLabel = label;
    this.emit();
  }

  private watchLock(uid: string): void {
    this.stopLock();
    if (!this.fb) return;
    this.offLock = this.fb.watchSession(uid, (s) => {
      if (this.user?.uid !== uid) return;
      this.onLock(lockStateOf(s, deviceId(this.ls)), s?.label ?? '');
    });
  }

  private stopLock(): void {
    this.offLock?.();
    this.offLock = null;
    this.lock = 'unknown';
    this.lockLabel = '';
  }

  /** Dokumen sesi berubah (listener) atau dicek ulang setelah unggahan ditolak. */
  private onLock(next: LockState, label: string): void {
    const prev = this.lock;
    if (next === 'unknown') return;
    const kick = shouldKick(prev, next, this.ctx.autosaveRunning);
    this.setLock(next, label);
    if (next === 'taken') {
      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = null;
      }
      this.setStatus('taken');
      if (kick) this.kicked(label);
    } else if (next === 'free' && this.status === 'taken') {
      // Pemegang lain sudah keluar akun; perangkat ini mengambil akun saat pemain menekan Lanjutkan.
      this.setStatus('off');
    }
  }

  /** Cek kunci langsung ke server. true = perangkat ini masih pemegang akun. */
  private async checkLock(): Promise<boolean> {
    if (!this.user || !this.fb) return false;
    try {
      const s = await this.fb.readSession(this.user.uid);
      this.onLock(lockStateOf(s, deviceId(this.ls)), s?.label ?? '');
    } catch {
      /* tidak bisa dicek sekarang: biarkan status apa adanya */
    }
    return this.lock === 'mine';
  }

  /** Jadikan perangkat ini pemegang akun. */
  private async takeLock(uid: string): Promise<void> {
    await this.fb!.claimSession(uid, deviceId(this.ls), deviceLabel(typeof navigator === 'undefined' ? '' : navigator.userAgent ?? ''));
    this.setLock('mine', '');
  }

  /** Ambil akun bila belum dipegang perangkat ini. false = gagal (status error sudah diatur). */
  private async ensureLock(uid: string): Promise<boolean> {
    if (this.lock === 'mine') return true;
    try {
      await this.takeLock(uid);
      return true;
    } catch (e) {
      this.lastError = this.fb?.authErrorMessage(e) ?? (e as Error).message;
      this.setStatus(statusWhenBlocked(this.online()));
      return false;
    }
  }

  /**
   * Akun diambil perangkat lain: unggahan sudah berhenti. Progres yang belum terunggah disimpan sebagai cadangan
   * lokal (tidak diam-diam hilang), permainan kembali ke menu utama, lalu pemain diberi tahu.
   */
  private kicked(label: string): void {
    const text = this.ctx.saves.exportText();
    const unsent = this.meta.dirty && Boolean(text);
    if (unsent) safeSet(this.ls, CLOUD_BACKUP_KEY, text!);
    if (this.ctx.autosaveRunning) {
      this.hold = true;
      try {
        this.ctx.bus.emit('game:return-to-menu');
      } finally {
        this.hold = false;
      }
    }
    const message =
      tr('Akunmu sedang dipakai di perangkat lain ({label}). Progres di perangkat ini tidak disimpan ke akun.', { label: label || tr('perangkat lain') }) +
      (unsent ? tr('\n\nProgres yang belum terunggah disimpan sebagai cadangan di perangkat ini.') : '');
    if (this.ui) this.ui.openModal({ title: tr('Akun dipakai di perangkat lain'), body: message, actions: [{ label: tr('Mengerti'), variant: 'primary' }] });
    else this.ctx.notify(message, 'warning', 8000);
  }

  /**
   * Hapus akun: data akun di server pembayaran (dompet, item, kepemilikan), save akun, rekor leaderboard,
   * username, lalu akun login. Catatan transaksi pembayaran TIDAK dihapus (wajib disimpan). Save di perangkat
   * ini tidak dihapus: permainan bisa dilanjutkan tanpa akun.
   */
  async deleteAccount(): Promise<void> {
    if (!this.user) throw new Error(tr('Belum masuk akun.'));
    const fb = await this.load();
    const uid = this.user.uid;
    if (this.serverAccountDelete) await this.serverAccountDelete();
    await fb.deleteUserData(uid, this.profile?.username || null);
    this.saveMeta(emptyMeta());
    this.bestScore = undefined;
    await fb.deleteAuthUser();
  }
}

/** LocalStorage bila ada (browser), selain itu memori. */
function browserStorage(): StorageLike {
  try {
    if (globalThis.localStorage) return globalThis.localStorage;
  } catch {
    /* diblokir browser */
  }
  return new MemoryStorage();
}

function safeGet(ls: StorageLike, key: string): string | null {
  try {
    return ls.getItem(key);
  } catch {
    return null;
  }
}

function safeRemove(ls: StorageLike, key: string): void {
  try {
    ls.removeItem(key);
  } catch {
    /* abaikan */
  }
}

function safeSet(ls: StorageLike, key: string, value: string): void {
  try {
    ls.setItem(key, value);
  } catch {
    /* penuh: cadangan dilewati */
  }
}

function deviceId(ls: StorageLike): string {
  let id = safeGet(ls, DEVICE_KEY);
  if (!id || !/^[A-Za-z0-9_-]{6,40}$/.test(id)) {
    id = newRunId();
    safeSet(ls, DEVICE_KEY, id);
  }
  return id;
}
