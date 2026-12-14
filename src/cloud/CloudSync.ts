import { GAME_CONFIG } from '../config/gameConfig';
import type { GameContext } from '../core/GameContext';
import { SaveSystem, sealIntact } from '../systems/SaveSystem';
import type { UIManager } from '../ui/UIManager';
import { formatRupiah } from '../utils/formatting';
import { cloudConfigured } from './config';
import { cloudSeal } from '../systems/saveSeal';
import type { CloudSaveDoc, CloudUser } from './firebase';
import { CLOUD_BACKUP_KEY, SYNC_META_KEY, RevisionConflict, emptyMeta, parseMeta, planLogin, revOf, statusWhenBlocked, type SyncMeta, type SyncStatus } from './syncState';
import { newRunId } from '../core/GameState';
import { locale, tr } from '../i18n/i18n';

type Fb = typeof import('./firebase');

/** Pernah login di perangkat ini → muat Firebase saat start supaya sesi langsung pulih. */
const FLAG = 'juragan-angkringan:akun';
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
 *   dikumpulkan (paling cepat 30 detik sekali, langsung saat tab ditutup/kembali ke menu). Setiap unggahan
 *   membawa nomor revisi; jika perangkat lain menulis lebih dulu, unggahan ditolak lalu pemain memilih.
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

  constructor(
    private readonly ctx: GameContext,
    private ui: UIManager | null = null,
  ) {
    this.meta = parseMeta(safeGet(SYNC_META_KEY));
    if (!cloudConfigured()) return;
    if (localStorage.getItem(FLAG) === '1') void this.load();
    ctx.bus.on('save:completed', () => this.onLocalSave());
    ctx.bus.on('game:return-to-menu', () => void this.upload());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') void this.upload();
    });
    window.addEventListener('online', () => {
      if (this.user && this.meta.dirty) void this.upload();
    });
    window.addEventListener('offline', () => {
      if (this.user && this.status !== 'conflict') this.setStatus('waiting');
    });
  }

  get available(): boolean {
    return cloudConfigured();
  }

  /** Perangkat ini masih login dari sesi sebelumnya (status akun dimuat sesaat setelah game dibuka). */
  get rememberedLogin(): boolean {
    try {
      return cloudConfigured() && localStorage.getItem(FLAG) === '1';
    } catch {
      return false;
    }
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
      localStorage.setItem(SYNC_META_KEY, JSON.stringify(this.meta));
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
    this.loading ??= import('./firebase').then((fb) => {
      this.fb = fb;
      fb.watchUser((u) => {
        const was = this.user?.uid;
        this.user = u;
        if (u) localStorage.setItem(FLAG, '1');
        else localStorage.removeItem(FLAG);
        this.status = u ? 'syncing' : 'off';
        this.emit();
        if (u && u.uid !== was) {
          void this.reconcile();
          void this.loadProfile();
        }
        if (!u) {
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
  async signOut(): Promise<void> {
    if (this.linked) await this.upload();
    await (await this.load()).logOut();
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
    if (!this.user || !this.fb || this.hold || !this.linked || this.status === 'conflict') return false;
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
          device: deviceId(),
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
      if (e instanceof RevisionConflict) {
        void this.reconcile();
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
    if (!this.user || !this.fb || !this.profile?.username) return;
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
  async reconcile(): Promise<void> {
    if (!this.user || !this.fb || this.dialogOpen) return;
    const uid = this.user.uid;
    if (!this.online()) {
      this.setStatus('waiting');
      return;
    }
    this.setStatus('syncing');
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
    const plan = planLogin({ uid, meta: this.meta, localText, cloud });
    switch (plan.kind) {
      case 'link-empty':
        this.saveMeta({ uid, baseRev: 0, dirty: false, lastSync: new Date().toISOString() });
        this.setStatus('synced');
        return;
      case 'link-upload':
        // Kondisi A: akun belum punya save → progres perangkat disimpan ke akun.
        this.saveMeta({ uid, baseRev: cloud?.rev ?? 0, dirty: true });
        this.ctx.notify(tr('Akun belum punya data permainan. Progres di perangkat ini disimpan ke akun.'), 'info', 6000);
        if (await this.upload(true)) this.ctx.notify(tr('Progres berhasil disimpan ke akun.'), 'success');
        return;
      case 'link-use-cloud':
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
        this.pull(uid, cloud!);
        return;
      case 'conflict':
        this.askConflict(uid, doc!, cloud!);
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
    this.setStatus('conflict');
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
            this.useCloud(uid, cloud);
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

  /** Tampilkan lagi pilihan konflik / coba sinkron ulang (tombol di panel Akun). */
  retry(): Promise<void> {
    if (this.status === 'conflict') this.status = 'syncing';
    return this.reconcile();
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

  /** Perangkat ini dan perangkat lain sama-sama mengubah save sejak sinkron terakhir. */
  private askConflict(uid: string, doc: CloudSaveDoc, cloud: { text: string; rev: number }): void {
    if (!this.ui) return;
    this.dialogOpen = true;
    this.setStatus('conflict');
    const inGame = this.ctx.autosaveRunning;
    const local = SaveSystem.summarize(this.ctx.saves.exportText() ?? '');
    const resolve = (): void => {
      this.dialogOpen = false;
      this.status = 'syncing';
    };
    this.ui.openModal({
      title: tr('Progres berbeda di dua perangkat'),
      body: tr('Save di akun diubah dari perangkat lain, sementara perangkat ini juga punya progres yang belum terunggah.\n\nAkun: {cloud}\nPerangkat ini: {local}\n\nPilih progres yang dipakai. Yang tidak dipilih disimpan sebagai cadangan di perangkat ini.{2}', {
        cloud: this.line({ day: doc.day, money: doc.money, savedAt: doc.savedAt }),
        local: this.line(local),
        2: inGame ? tr('\n\nMemakai progres akun akan membawamu kembali ke menu utama.') : '',
      }),
      actions: [
        {
          label: tr('Pakai perangkat ini'),
          onClick: () => {
            resolve();
            safeSet(CLOUD_BACKUP_KEY, cloud.text);
            this.saveMeta({ baseRev: cloud.rev, dirty: true });
            void this.upload(true);
          },
        },
        {
          label: tr('Pakai akun'),
          variant: 'primary',
          onClick: () => {
            resolve();
            this.useCloud(uid, cloud);
          },
        },
      ],
      onClose: () => {
        // Ditutup tanpa memilih: tidak ada yang ditimpa; ditanyakan lagi pada sinkron berikutnya.
        if (!this.dialogOpen) return;
        this.dialogOpen = false;
        this.lastError = tr('Pilih progres yang dipakai untuk melanjutkan sinkron.');
        this.setStatus('conflict');
      },
    });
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

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* penuh: cadangan dilewati */
  }
}

function deviceId(): string {
  let id = safeGet(DEVICE_KEY);
  if (!id || !/^[A-Za-z0-9_-]{6,40}$/.test(id)) {
    id = newRunId();
    safeSet(DEVICE_KEY, id);
  }
  return id;
}
