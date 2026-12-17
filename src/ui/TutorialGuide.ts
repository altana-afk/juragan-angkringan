import type { GameContext } from '../core/GameContext';
import { TUTORIAL_REWARD } from '../config/premiumConfig';
import {
  advanceTutorial,
  planNeeds,
  STAGES,
  stageNumber,
  stepAt,
  stepStatus,
  TUTORIAL_DONE,
  TUTORIAL_STEPS,
  type TutorialProbe,
  type TutorialStep,
} from '../systems/TutorialSystem';
import { formatRupiah } from '../utils/formatting';
import { el, setText, type UIComponent } from './dom';
import { PREP_PLAN } from './KitchenPanel';
import type { UIManager } from './UIManager';
import { tr } from '../i18n/i18n';
import type { PremiumResult } from '../premium/PremiumService';

/** Elemen tampil di layar (bukan tersembunyi / di luar dokumen). */
function shown(node: Element | null): node is HTMLElement {
  if (!(node instanceof HTMLElement)) return false;
  if (node.closest('[hidden]')) return false;
  const r = node.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

/**
 * Mentor tutorial interaktif (0.26.0) di atas semua lapisan UI:
 * - kartu instruksi (tahap X/8, judul, instruksi, penjelasan, daftar bahan yang kurang);
 * - sorotan berdenyut + penunjuk pada tombol/elemen yang harus dipakai;
 * - mendeteksi tindakan pemain (panel terbuka, menu dipilih, bahan dibeli, ...) lewat TutorialProbe;
 * - Lanjut untuk langkah penjelasan, ‹ untuk membaca langkah sebelumnya, Jeda, dan Lewati;
 * - selama langkah tertentu, tombol bilah aksi lain diredupkan (bisa dibebaskan dengan Jeda).
 * Progres disimpan di save (`state.tutorial`), jadi bisa dilanjutkan setelah game dimuat ulang.
 */
export class TutorialGuide implements UIComponent {
  readonly root: HTMLElement;
  private readonly ring = el('div', { className: 'tut-ring', attrs: { 'aria-hidden': 'true' } });
  private readonly arrow = el('div', { className: 'tut-arrow', attrs: { 'aria-hidden': 'true' }, text: '▼' });
  private readonly stage = el('span', { className: 'tut-stage' });
  private readonly dots = el('div', { className: 'tut-dots', attrs: { 'aria-hidden': 'true' } });
  private readonly title = el('strong', { className: 'tut-title' });
  private readonly text = el('p', { className: 'tut-text' });
  private readonly detail = el('p', { className: 'tut-detail' });
  private readonly extra = el('div', { className: 'tut-extra' });
  private readonly backBtn: HTMLButtonElement;
  private readonly nextBtn: HTMLButtonElement;
  private readonly pauseBtn: HTMLButtonElement;
  private readonly skipBtn: HTMLButtonElement;
  private readonly resume: HTMLButtonElement;
  private readonly card: HTMLElement;
  private readonly offs: (() => void)[] = [];
  private readonly timer: number;
  /** Jeda berlaku sepanjang sesi (juga setelah adegan dibangun ulang), sampai pemain menekan Lanjut panduan. */
  private static sessionPaused = false;
  private get paused(): boolean {
    return TutorialGuide.sessionPaused;
  }
  private collapsed = false;
  /** Sedang membaca langkah sebelumnya (indeks) atau null = langkah aktif. */
  private viewing: number | null = null;
  private lastStep = -1;
  private targetEl: HTMLElement | null = null;
  private finishing = false;

  constructor(
    private readonly ctx: GameContext,
    private readonly ui: UIManager,
  ) {
    this.backBtn = el('button', { className: 'tut-btn tut-back', text: '‹', attrs: { type: 'button', 'aria-label': tr('Baca langkah sebelumnya'), title: tr('Baca langkah sebelumnya') }, onClick: () => this.back() });
    this.nextBtn = el('button', { className: 'btn btn-primary btn-sm tut-next', text: tr('Lanjut'), attrs: { type: 'button' }, onClick: () => this.next() });
    this.pauseBtn = el('button', { className: 'link-btn tut-link', text: tr('Jeda'), attrs: { type: 'button', title: tr('Sembunyikan panduan sementara dan bebaskan semua tombol') }, onClick: () => this.setPaused(true) });
    this.skipBtn = el('button', { className: 'link-btn tut-link', text: tr('Lewati tutorial'), attrs: { type: 'button' }, onClick: () => this.confirmSkip() });
    this.resume = el('button', { className: 'tut-resume', attrs: { type: 'button' }, text: tr('📘 Lanjut panduan'), onClick: () => this.setPaused(false) });
    const collapse = el('button', { className: 'tut-btn tut-collapse', text: '–', attrs: { type: 'button', 'aria-label': tr('Perkecil panduan') }, onClick: () => {
      this.collapsed = !this.collapsed;
      this.card.classList.toggle('is-collapsed', this.collapsed);
      collapse.textContent = this.collapsed ? '+' : '–';
    } });
    this.card = el('div', {
      className: 'tut-card panel',
      attrs: { role: 'dialog', 'aria-live': 'polite', 'aria-label': tr('Panduan') },
      children: [
        el('div', { className: 'tut-head', children: [el('span', { className: 'tut-mentor', text: '👵', attrs: { 'aria-hidden': 'true' } }), el('div', { className: 'tut-head-text', children: [this.stage, this.dots] }), collapse] }),
        this.title,
        this.text,
        this.detail,
        this.extra,
        el('div', { className: 'tut-actions', children: [this.backBtn, this.pauseBtn, this.skipBtn, this.nextBtn] }),
      ],
    });
    this.root = el('div', { className: 'tut-layer', children: [this.ring, this.arrow, this.card, this.resume] });
    ui.root.append(this.root);
    this.offs.push(ctx.bus.on('state:changed', () => queueMicrotask(() => this.tick())));
    window.addEventListener('resize', this.onResize);
    // Panel dibuka/ditutup & daftar persiapan berubah tidak selalu mengubah state → periksa berkala (ringan).
    this.timer = window.setInterval(() => this.tick(), 400);
    queueMicrotask(() => this.tick());
  }

  private probe(): TutorialProbe {
    return {
      state: this.ctx.store.get(),
      catalog: this.ctx.catalog,
      plan: PREP_PLAN,
      visible: (selector) => [...document.querySelectorAll(selector)].some((n) => shown(n)),
    };
  }

  private get active(): boolean {
    const s = this.ctx.store.get();
    return s.tutorial < TUTORIAL_DONE && !s.bankrupt && this.ctx.autosaveRunning;
  }

  private readonly onResize = (): void => this.placeRing();

  /** Periksa kondisi langkah aktif, majukan jika terpenuhi, lalu gambar ulang. */
  private tick(): void {
    if (!this.active) {
      this.hide();
      return;
    }
    const s = this.ctx.store.get();
    const p = this.probe();
    const next = advanceTutorial(s.tutorial, p);
    if (next !== s.tutorial) {
      this.ctx.actions.setTutorialStep(next);
      return; // state:changed memanggil tick lagi
    }
    this.render(p);
  }

  private hide(): void {
    this.root.classList.remove('is-visible');
    document.body.classList.remove('tut-focus');
    this.setTarget(null);
  }

  private render(p: TutorialProbe): void {
    const s = p.state;
    const current = s.tutorial;
    const step = stepAt(current);
    if (!step) return;
    if (current !== this.lastStep) {
      this.lastStep = current;
      this.viewing = null;
      this.collapsed = false;
      this.card.classList.remove('is-collapsed');
    }
    this.root.classList.add('is-visible');
    this.root.classList.toggle('is-paused', this.paused);
    const waiting = step.wait?.(p) ?? null;
    const viewStep = this.viewing !== null ? (stepAt(this.viewing) as TutorialStep) : step;
    const { n, total } = stageNumber(viewStep.stage);
    setText(this.stage, viewStep.stage === 'selesai' ? tr('Selesai') : tr('Tahap {n}/{total} · {label}', { n, total, label: STAGES.find((x) => x.id === viewStep.stage)?.label ?? '' }));
    this.dots.replaceChildren(
      ...STAGES.slice(0, -1).map((st, i) => {
        const first = TUTORIAL_STEPS.findIndex((x) => x.stage === st.id);
        const status = stepStatus(current, first);
        return el('i', { className: `tut-dot is-${i + 1 < n || status === 'selesai' ? 'done' : i + 1 === n ? 'now' : 'next'}` });
      }),
    );
    setText(this.title, viewStep.title);
    setText(this.text, waiting && this.viewing === null ? waiting : viewStep.instruction(p));
    const detail = this.viewing === null && waiting ? '' : (viewStep.detail?.(p) ?? '');
    setText(this.detail, detail);
    this.detail.hidden = !detail;
    this.renderExtra(step, p, waiting !== null);
    const explain = !step.done;
    this.nextBtn.hidden = this.viewing === null ? !explain || waiting !== null : false;
    setText(this.nextBtn, this.viewing !== null ? tr('Kembali ke langkah sekarang') : step.id === 'finish' ? tr('Selesai & ambil hadiah') : tr('Lanjut'));
    this.backBtn.disabled = (this.viewing ?? current) <= 0;
    this.card.classList.toggle('is-waiting', waiting !== null && this.viewing === null);
    this.card.classList.toggle('is-review', this.viewing !== null);
    // Pembatasan tombol hanya saat langkah aktif butuh fokus dan panduan tidak dijeda.
    document.body.classList.toggle('tut-focus', !this.paused && !waiting && step.focus === true && this.viewing === null);
    this.setTarget(this.paused || waiting || this.viewing !== null ? null : this.findTarget(step));
    this.placeCard();
  }

  /** Daftar bahan untuk daftar persiapan (✓ cukup / ✗ kurang) di langkah belanja & masak. */
  private renderExtra(step: TutorialStep, p: TutorialProbe, waiting: boolean): void {
    if (waiting || this.viewing !== null || (step.id !== 'shop.buy' && step.id !== 'shop.open' && step.id !== 'menu.read')) {
      this.extra.replaceChildren();
      return;
    }
    const needs = planNeeds(p);
    if (!needs.length) {
      this.extra.replaceChildren();
      return;
    }
    this.extra.replaceChildren(
      el('div', {
        className: 'tut-needs',
        children: needs.map((n) => {
          const ing = this.ctx.catalog.ingredient(n.ingredientId);
          const ok = n.have >= n.need;
          return el('span', { className: `tut-need ${ok ? 'is-ok' : 'is-short'}`, text: `${ok ? '✓' : '✗'} ${tr('{name} {have}/{need} {unit}', { name: ing.name, have: n.have, need: n.need, unit: ing.unit })}` });
        }),
      }),
    );
  }

  /** Elemen bisa diketuk sekarang (tidak tertutup panel/modal lain). Kartu panduan sendiri tidak dihitung menutupi. */
  private reachable(node: HTMLElement): boolean {
    // Di dalam panel: bisa dipakai jika panelnya yang paling atas (elemen di luar layar akan digulir ke tampilan).
    const backdrop = node.closest('.modal-backdrop');
    if (backdrop) return backdrop === [...document.querySelectorAll('.modal-backdrop')].pop();
    const r = node.getBoundingClientRect();
    const x = Math.min(window.innerWidth - 1, Math.max(0, r.left + r.width / 2));
    const y = Math.min(window.innerHeight - 1, Math.max(0, r.top + Math.min(r.height / 2, 20)));
    const hit = document.elementFromPoint(x, y);
    return !hit || node.contains(hit) || hit.contains(node) || this.root.contains(hit);
  }

  private findTarget(step: TutorialStep): HTMLElement | null {
    for (const sel of step.target ?? []) {
      const node = [...document.querySelectorAll<HTMLElement>(sel)].find((n) => shown(n) && this.reachable(n));
      if (node) return node;
    }
    return null;
  }

  private setTarget(node: HTMLElement | null): void {
    if (this.targetEl !== node) {
      this.targetEl?.classList.remove('tut-target');
      this.targetEl = node;
      if (node) {
        node.classList.add('tut-target');
        // Elemen di dalam panel yang digulir: bawa ke layar sekali saat langkah dimulai.
        if (node.closest('.modal-content')) node.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
    this.placeRing();
  }

  private placeRing(): void {
    const node = this.targetEl;
    const on = Boolean(node && node.isConnected && shown(node));
    this.ring.classList.toggle('is-on', on);
    this.arrow.classList.toggle('is-on', on);
    if (!on || !node) return;
    const r = node.getBoundingClientRect();
    const pad = 4;
    Object.assign(this.ring.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
    // Penunjuk di atas elemen; jika terlalu dekat tepi atas, di bawahnya (menunjuk ke atas).
    const above = r.top > 60;
    this.arrow.textContent = above ? '▼' : '▲';
    Object.assign(this.arrow.style, { left: `${r.left + r.width / 2 - 10}px`, top: above ? `${r.top - 30}px` : `${r.bottom + 6}px` });
  }

  /** Kartu di bawah (di atas bilah aksi), atau di atas jika sasaran berada di separuh bawah layar. */
  private placeCard(): void {
    const node = this.targetEl;
    const sheetOpen = Boolean(document.querySelector('.modal-backdrop .sheet'));
    let top = sheetOpen;
    if (node) {
      const r = node.getBoundingClientRect();
      top = r.top + r.height / 2 > window.innerHeight * 0.5;
    }
    this.card.classList.toggle('is-top', top);
    // Desktop lebar dengan panel terbuka: kartu lebih ramping di samping panel supaya tidak menutupi isinya.
    this.card.classList.toggle('beside-sheet', sheetOpen && window.innerWidth >= 900);
    // Di atas: jangan menutupi judul & tombol × panel yang sedang terbuka.
    const header = top ? [...document.querySelectorAll<HTMLElement>('.modal-backdrop .modal-header')].pop() : undefined;
    const r = header?.getBoundingClientRect();
    this.card.style.top = top && r && r.bottom < window.innerHeight * 0.4 ? `${Math.round(r.bottom + 6)}px` : '';
  }

  private next(): void {
    if (this.viewing !== null) {
      this.viewing = null;
      this.tick();
      return;
    }
    const s = this.ctx.store.get();
    const step = stepAt(s.tutorial);
    if (!step || step.done) return;
    if (step.id === 'finish') {
      this.finish();
      return;
    }
    this.ctx.actions.setTutorialStep(advanceTutorial(s.tutorial, this.probe(), true));
  }

  private back(): void {
    const from = this.viewing ?? this.ctx.store.get().tutorial;
    if (from <= 0) return;
    this.viewing = from - 1;
    this.tick();
  }

  private setPaused(paused: boolean): void {
    TutorialGuide.sessionPaused = paused;
    this.tick();
  }

  private confirmSkip(): void {
    this.ui.openModal({
      title: tr('Lewati tutorial?'),
      body: tr('Panduan bisa diulang kapan saja dari Menu → Ulangi tutorial. Hadiah tutorial hanya diberikan jika tutorial diselesaikan.'),
      actions: [{ label: tr('Batal') }, { label: tr('Lewati'), variant: 'danger', onClick: () => this.ctx.actions.updateTutorial(true) }],
    });
  }

  /** Langkah terakhir: tutorial selesai, hadiah (sekali per profil), dan rangkuman siklus usaha. */
  private finish(): void {
    if (this.finishing) return;
    this.finishing = true;
    this.ctx.actions.setTutorialStep(TUTORIAL_DONE);
    void this.ctx.premium.grantTutorialReward().then((res) => this.showSummary(res));
  }

  private showSummary(res: PremiumResult<boolean>): void {
    const rewarded = res.ok && res.value;
    // Dompet akun offline: hadiah dicatat sebagai terutang di save dan diberikan saat terhubung lagi.
    const later = !res.ok && res.code !== 'claimed';
    if (later) this.ctx.store.update('premium:tutorial-due', (d) => void (d.premium.tutorialRewardDue = true));
    this.ui.openModal({
      title: tr('Selamat, Juragan!'),
      className: 'tut-done',
      body: el('div', {
        children: [
          el('p', { className: 'modal-body', text: tr('Kamu sudah menguasai siklus angkringan:') }),
          el('ol', {
            className: 'tut-cycle',
            children: [
              tr('Pilih menu & jumlah porsi'),
              tr('Belanja bahan sesuai kebutuhan'),
              tr('Masak, lalu buka angkringan'),
              tr('Layani pelanggan sampai tutup'),
              tr('Baca laporan: laba adalah pendapatan dikurangi biaya'),
              tr('Kembangkan usaha: upgrade, promosi, bank, online, cabang'),
            ].map((t) => el('li', { text: t })),
          }),
          el('p', {
            className: rewarded ? 'tut-reward' : 'modal-body muted',
            text: rewarded
              ? tr('🎁 Hadiah: {cash} masuk kas dan {d} diamond.', { cash: formatRupiah(TUTORIAL_REWARD.cash), d: TUTORIAL_REWARD.diamonds })
              : later
                ? tr('🎁 Hadiah tutorial akan masuk otomatis saat game terhubung ke akunmu lagi.')
                : tr('Hadiah tutorial sudah pernah kamu terima sebelumnya.'),
          }),
        ],
      }),
      actions: [{ label: tr('Mulai berjualan'), variant: 'primary' }],
      onClose: () => {
        this.finishing = false;
      },
    });
  }

  destroy(): void {
    for (const off of this.offs) off();
    window.clearInterval(this.timer);
    window.removeEventListener('resize', this.onResize);
    document.body.classList.remove('tut-focus');
    this.setTarget(null);
    this.root.remove();
  }
}
