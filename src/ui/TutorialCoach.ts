import type { GameContext } from '../core/GameContext';
import { TUTORIAL_DONE } from '../systems/TutorialSystem';
import { el, setText, type UIComponent } from './dom';
import { tr } from '../i18n/i18n';

/**
 * Petunjuk sekali (cerita, pesanan online, tombol Usaha, cabang) berupa kartu kecil di atas bilah aksi.
 * Tutorial langkah demi langkah ada di TutorialGuide (0.26.0); selama tutorial berjalan petunjuk ini
 * menunggu supaya pemain tidak melihat dua kartu sekaligus (petunjuknya tidak hilang, tampil nanti).
 */
type HintKind = 'bubble' | 'order' | 'bar' | 'branch';

/** Petunjuk sekali yang tampil di atas tutorial biasa. */
const HINTS: Record<HintKind, { icon: string; title: string; text: string }> = {
  bubble: { icon: '💬', title: tr('Ada yang mau bercerita'), text: tr('Ketuk gelembung "..." di atas pelanggan bernama untuk mendengar kabar kampung. Waktu berhenti selama kalian mengobrol.') },
  order: { icon: '📱', title: tr('Pesanan online masuk!'), text: tr('Ketuk tombol Pesanan di bawah untuk menerima atau menolak. Pesanan memakai stok yang sama dengan pembeli di tempat. Kalau stok habis, pesanan batal.') },
  branch: { icon: '🏪', title: tr('Cabang pertamamu!'), text: tr('Cabang berjualan sendiri selama jam jualan. Rekrut karyawan dan kirim produk siap jual dari panel Cabang setiap persiapan. Cabang yang buka tetap membayar sewa dan gaji, jadi tutup kalau tidak dipakai.') },
  bar: { icon: '💼', title: tr('Tombol baru: Usaha'), text: tr('Upgrade, Promosi, Statistik, dan Bank kini ada di tombol Usaha. Bank juga bisa dibuka dengan mengetuk kas di kiri atas.') },
};

function hintSeen(s: Readonly<import('../core/GameState').GameState>, kind: HintKind): boolean {
  if (kind === 'bubble') return s.story.flags.bubbleHint;
  if (kind === 'order') return s.online.flags.orderHint;
  if (kind === 'branch') return s.branches.flags.hint;
  return s.online.flags.barHint;
}

export class TutorialCoach implements UIComponent {
  readonly root: HTMLElement;
  private readonly title = el('strong', { className: 'coach-title' });
  private readonly text = el('p', { className: 'coach-text' });
  private readonly counter = el('span', { className: 'coach-counter' });
  private readonly off: () => void;
  private storyHint: HintKind | null = null;
  private readonly offHint: () => void;

  constructor(private readonly ctx: GameContext, parent: HTMLElement) {
    this.root = el('aside', {
      className: 'tutorial-coach',
      attrs: { role: 'status', 'aria-live': 'polite' },
      children: [
        el('div', { className: 'coach-head', children: [this.counter, this.title] }),
        this.text,
        el('button', {
          className: 'link-btn coach-skip',
          text: tr('Mengerti'),
          attrs: { type: 'button' },
          onClick: () => this.hideStoryHint(),
        }),
      ],
    });
    this.offHint = ctx.bus.on('story:hint', ({ show, kind = 'bubble' }) => {
      if (show && !hintSeen(this.ctx.store.get(), kind)) {
        // Petunjuk yang sedang tampil tidak diganti sebelum ditutup.
        if (this.storyHint && this.storyHint !== kind) return;
        this.storyHint = kind;
        this.render();
      } else if (!show && this.storyHint === kind) this.hideStoryHint();
    });
    parent.append(this.root);
    this.off = ctx.bus.on('state:changed', () => queueMicrotask(() => this.render()));
    queueMicrotask(() => this.render());
  }

  private hideStoryHint(): void {
    const kind = this.storyHint;
    this.storyHint = null;
    if (kind === 'bubble' && !this.ctx.store.get().story.flags.bubbleHint) this.ctx.actions.markStoryFlag('bubbleHint');
    if (kind === 'order') this.ctx.actions.markOnlineFlag('orderHint');
    if (kind === 'bar') this.ctx.actions.markOnlineFlag('barHint');
    if (kind === 'branch') this.ctx.actions.markBranchHint();
    this.render();
  }

  private render(): void {
    const s = this.ctx.store.get();
    const tutorialRunning = s.tutorial < TUTORIAL_DONE && !s.bankrupt;
    if (!this.storyHint || tutorialRunning) {
      this.root.classList.remove('is-visible', 'is-story');
      return;
    }
    const h = HINTS[this.storyHint];
    this.root.classList.add('is-visible', 'is-story');
    setText(this.counter, h.icon);
    setText(this.title, h.title);
    setText(this.text, h.text);
  }

  destroy(): void {
    this.off();
    this.offHint();
    this.root.remove();
  }
}
