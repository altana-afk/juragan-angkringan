import { el } from './dom';
import { tr } from '../i18n/i18n';

export function normalizeQuery(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Kotak cari produk matang yang dipakai ulang di banyak panel. Elemen tetap (tidak dibuat ulang saat
 * panel di-render), jadi teks & fokus tidak hilang. Penyaringan hanya menyembunyikan kartu
 * (`.recipe-card`, `.board-row`, atau `[data-search]`) yang namanya tidak cocok.
 */
export class ProductSearch {
  readonly root: HTMLElement;
  private readonly input: HTMLInputElement;
  private readonly clear: HTMLButtonElement;
  private query = '';
  private target: HTMLElement | null = null;

  constructor(opts: { placeholder?: string; compact?: boolean } = {}) {
    this.input = el('input', {
      className: 'shop-search-input',
      attrs: { type: 'search', placeholder: opts.placeholder ?? tr('Cari menu…'), 'aria-label': tr('Cari nama menu'), autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'search' },
    }) as HTMLInputElement;
    this.clear = el('button', {
      className: 'shop-search-clear',
      text: '×',
      attrs: { type: 'button', 'aria-label': tr('Hapus pencarian') },
      onClick: () => {
        this.set('');
        this.input.focus();
      },
    }) as HTMLButtonElement;
    this.clear.hidden = true;
    this.root = el('div', {
      className: `shop-search product-search${opts.compact ? ' is-compact' : ''}`,
      children: [el('span', { className: 'shop-search-icon', text: '⌕', attrs: { 'aria-hidden': 'true' } }), this.input, this.clear],
    });
    this.input.addEventListener('input', () => this.set(this.input.value));
    this.input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape' && this.query) {
        e.preventDefault();
        this.set('');
      } else if (e.key === 'Enter') this.input.blur();
    });
  }

  /** Kontainer yang disaring; panggil lagi setiap kali isi kontainer di-render ulang. */
  apply(target: HTMLElement): void {
    this.target = target;
    const q = normalizeQuery(this.query);
    const cards = target.querySelectorAll<HTMLElement>('.recipe-card, .board-row, [data-search]');
    let shown = 0;
    for (const card of cards) {
      const name = card.dataset.search ?? card.querySelector('.item-name, .board-name')?.textContent ?? '';
      const ok = !q || normalizeQuery(name).includes(q);
      card.classList.toggle('is-search-hidden', !ok);
      if (ok) shown++;
    }
    // Judul grup tanpa kartu yang terlihat ikut disembunyikan.
    for (const title of target.querySelectorAll<HTMLElement>('.recipe-group-title, .board-heading')) {
      let any = false;
      for (let n = title.nextElementSibling; n && !n.matches('.recipe-group-title, .board-heading'); n = n.nextElementSibling) {
        if (!n.classList.contains('is-search-hidden')) any = true;
      }
      title.classList.toggle('is-search-hidden', q !== '' && !any);
    }
    let empty = target.querySelector<HTMLElement>(':scope > .search-empty');
    if (q && shown === 0 && cards.length > 0) {
      if (!empty) {
        empty = el('p', { className: 'muted search-empty' });
        target.append(empty);
      }
      empty.textContent = tr('Tidak ada menu yang cocok dengan "{q}".', { q: this.query.trim() });
    } else empty?.remove();
  }

  get active(): boolean {
    return normalizeQuery(this.query) !== '';
  }

  private set(q: string): void {
    this.query = q;
    if (this.input.value !== q) this.input.value = q;
    this.clear.hidden = q === '';
    if (this.target) this.apply(this.target);
  }
}
