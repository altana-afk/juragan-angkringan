import type { GameContext } from '../core/GameContext';
import type { CustomRecipe, CustomRecipeStatus, GameState } from '../core/GameState';
import type { FlavorAxis, IngredientDef, IngredientRole } from '../data/catalog';
import { FLAVOR_AXES } from '../data/catalog';
import { CUSTOMER_TYPES } from '../data/customers';
import { labRecipes, LAB_RULES, namedReactions, type SampleReaction, type SampleResult } from '../systems/FoodLabSystem';
import { nearestExpiry, totalQty } from '../systems/InventorySystem';
import { salePriceOf } from '../systems/PricingSystem';
import { closestBuiltin, dominantFlavors, fairPrice, FLAVOR_MAX, flavorProfile, inferCategory, recipeQuality, sameComposition, type QualityFactor, type QualityFactorId } from '../systems/RecipeAnalysis';
import { estimatedPortionCost, findShortages } from '../systems/RecipeSystem';
import { matchTaste, personTaste, type TasteMatch } from '../systems/TasteSystem';
import { formatRupiah } from '../utils/formatting';
import { el, keepScroll, setText } from './dom';
import { itemIcon, stepper } from './itemIcon';
import { CATEGORY_LABEL } from './KitchenPanel';
import { ProductSearch } from './ProductSearch';
import { expiryText } from './ShopPanel';
import type { ModalHandle, UIManager } from './UIManager';
import { tr } from '../i18n/i18n';

export const AXIS_LABEL: Record<FlavorAxis, string> = {
  pedas: tr('Pedas'),
  manis: tr('Manis'),
  asin: tr('Asin'),
  asam: tr('Asam'),
  gurih: tr('Gurih'),
  pahit: tr('Pahit'),
  aroma: tr('Aroma'),
  tekstur: tr('Tekstur'),
};

const ROLE_LABEL: Record<IngredientRole, string> = {
  pokok: tr('Karbohidrat'),
  tusuk: tr('Lauk sate'),
  isian: tr('Lauk & camilan'),
  cair: tr('Air & es'),
  minuman: tr('Perasa minuman'),
  bumbu: tr('Bumbu'),
  masak: tr('Minyak & arang'),
};
const ROLE_ORDER: readonly IngredientRole[] = ['pokok', 'isian', 'tusuk', 'bumbu', 'masak', 'cair', 'minuman'];

const STATUS_LABEL: Record<CustomRecipeStatus, string> = {
  draft: tr('Belum diuji'),
  teruji: tr('Teruji, belum dijual'),
  menu: tr('Ada di menu'),
  arsip: '',
};

const FACTOR_LABEL: Record<QualityFactorId, string> = {
  rasa: tr('Keseimbangan rasa'),
  takaran: tr('Takaran'),
  padu: tr('Kecocokan bahan'),
  dominasi: tr('Tidak ada yang berlebihan'),
};

const axisList = (axes: readonly FlavorAxis[]): string => axes.map((a) => AXIS_LABEL[a].toLowerCase()).join(', ');

type Tone = 'good' | 'warn' | 'bad';
const toneOf = (score: number): Tone => (score >= 70 ? 'good' : score >= 45 ? 'warn' : 'bad');

/** Komentar satu orang; menyebut batas rasa terpisah dari kesukaan. */
export function matchComment(m: TasteMatch): string {
  if (m.over.length) return tr('Terlalu {rasa} buatnya', { rasa: axisList(m.over.slice(0, 2)) });
  if (m.score >= 60 && m.likes.length) return tr('Suka rasa {rasa}', { rasa: axisList(m.likes.slice(0, 2)) });
  if (m.score < 45 && m.dislikes.length) return tr('Kurang suka rasa {rasa}', { rasa: axisList(m.dislikes.slice(0, 2)) });
  return tr('Biasa saja');
}

interface Work {
  id: string | null;
  name: string;
  ingredients: Record<string, number>;
}

const EMPTY = (): Work => ({ id: null, name: '', ingredients: {} });

/**
 * Panel Food Lab: buku racikan dan meja racik. Analisis dihitung ulang setiap bahan berubah;
 * semua aksi (simpan, uji, jual, hapus) lewat GameActions.
 */
export class FoodLabPanel {
  private modal: ModalHandle | null = null;
  private off: (() => void) | null = null;
  /** Racikan yang sedang dikerjakan; tetap ada walau panel ditutup, supaya perubahan tidak hilang. */
  private work: Work | null = null;
  private crowd = CUSTOMER_TYPES[0]!.id;

  private readonly view = el('div', { className: 'lab' });
  private readonly summary = el('div', { className: 'panel-note lab-summary' });
  private readonly warning = el('p', { className: 'panel-warning', attrs: { role: 'alert' } });
  private readonly buttons = el('div', { className: 'panel-buttons' });

  private readonly nameInput = el('input', {
    className: 'lab-name-input',
    attrs: { type: 'text', maxlength: String(LAB_RULES.maxName), autocomplete: 'off', spellcheck: 'false', id: 'lab-name', placeholder: tr('Contoh: Nasi tempe pedas') },
  });
  private readonly partsEl = el('div', { className: 'lab-parts' });
  private readonly pickerEl = el('div', { className: 'lab-picker' });
  private readonly analysisEl = el('div', { className: 'lab-analysis' });
  private readonly search = new ProductSearch({ placeholder: tr('Cari bahan…') });
  private readonly bench = el('div', {
    className: 'lab-bench',
    children: [
      el('div', {
        className: 'lab-compose',
        children: [
          el('label', { className: 'section-title', text: tr('Nama racikan'), attrs: { for: 'lab-name' } }),
          this.nameInput,
          el('h3', { className: 'section-title', text: tr('Takaran untuk 1 porsi') }),
          this.partsEl,
          el('h3', { className: 'section-title', text: tr('Tambah bahan') }),
          this.search.root,
          this.pickerEl,
        ],
      }),
      this.analysisEl,
    ],
  });

  constructor(
    private readonly ctx: GameContext,
    private readonly ui: UIManager,
  ) {
    this.nameInput.addEventListener('input', () => {
      if (this.work) this.work.name = this.nameInput.value;
      this.renderFooter();
    });
    // Pintasan papan ketik game tidak boleh aktif saat mengetik nama.
    this.nameInput.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') e.stopPropagation();
      if (e.key === 'Enter') this.nameInput.blur();
    });
  }

  open(): void {
    if (this.modal) return;
    this.modal = this.ui.openModal({
      title: tr('Food Lab'),
      className: 'sheet sheet-lab',
      closeButton: true,
      body: this.view,
      footer: el('div', { className: 'panel-footer', children: [this.summary, this.warning, this.buttons] }),
      actions: [],
      onClose: () => {
        this.modal = null;
        this.off?.();
        this.off = null;
      },
    });
    this.off = this.ctx.bus.on('state:changed', () => this.render());
    if (this.work) this.edit(this.work);
    else this.render();
  }

  private get state(): Readonly<GameState> {
    return this.ctx.store.get();
  }

  private saved(): CustomRecipe | null {
    const id = this.work?.id;
    return id ? (labRecipes(this.state).find((r) => r.id === id) ?? null) : null;
  }

  private dirty(): boolean {
    if (!this.work) return false;
    const saved = this.saved();
    if (!saved) return this.work.name.trim() !== '' || Object.keys(this.work.ingredients).length > 0;
    return saved.name !== this.work.name.trim() || !sameComposition(saved.ingredients, this.work.ingredients);
  }

  private edit(work: Work): void {
    this.work = work;
    this.nameInput.value = work.name;
    this.view.replaceChildren(this.bench);
    this.render();
  }

  private render(anchor: string | null = null): void {
    if (!this.modal) return;
    keepScroll(this.view, () => {
      if (!this.work) this.renderBook();
      else {
        this.renderParts(this.work);
        this.renderPicker(this.work);
        this.renderAnalysis(this.work);
      }
    }, anchor);
    this.renderFooter();
  }

  // ---------- buku racikan ----------

  private renderBook(): void {
    const list = labRecipes(this.state);
    if (list.length === 0) {
      this.view.replaceChildren(
        el('div', {
          className: 'lab-empty',
          children: [
            el('p', { text: tr('Belum ada racikan. Pilih bahan, lihat rasanya, lalu masak satu porsi untuk dicicipi. Racikan yang sudah diuji bisa dijual di menu.') }),
            el('p', { className: 'muted', text: tr('Setiap uji memakai bahan dari gudangmu.') }),
          ],
        }),
      );
      return;
    }
    this.view.replaceChildren(el('div', { className: 'recipe-grid', children: list.map((r) => this.bookCard(r)) }));
  }

  private bookCard(r: CustomRecipe): HTMLElement {
    const s = this.state;
    const def = this.ctx.catalog.recipe(r.id);
    const quality = def.custom?.quality ?? 0;
    const stock = s.inventory.products[r.id];
    const button = (text: string, onClick: () => void, className = 'btn btn-secondary btn-sm'): HTMLElement => el('button', { className, text, attrs: { type: 'button', 'aria-label': `${text}: ${r.name}` }, onClick });
    return el('div', {
      className: 'recipe-card lab-card',
      attrs: { 'data-anchor': `lab-${r.id}` },
      children: [
        itemIcon(def.icon),
        el('div', {
          className: 'recipe-info',
          children: [
            el('div', { className: 'item-name', text: r.name }),
            el('div', { className: `item-meta lab-status is-${r.status}`, text: STATUS_LABEL[r.status] }),
            el('div', { className: 'item-meta', text: tr('{category} · mutu {quality} · harga {price}', { category: CATEGORY_LABEL[def.category], quality, price: formatRupiah(salePriceOf(s, def)) }) }),
            totalQty(stock) > 0 ? el('div', { className: 'item-meta', text: tr('{n} porsi siap jual, {expiry}', { n: totalQty(stock), expiry: expiryText(nearestExpiry(stock), s.calendar.day) }) }) : null,
            el('div', {
              className: 'lab-card-actions',
              children: [
                button(tr('Ubah'), () => this.edit({ id: r.id, name: r.name, ingredients: { ...r.ingredients } })),
                r.status === 'draft' ? button(tr('Uji 1 porsi'), () => this.test(r.id), 'btn btn-primary btn-sm') : null,
                r.status === 'teruji' ? button(tr('Jadikan menu'), () => this.publish(r.id), 'btn btn-primary btn-sm') : null,
                r.status === 'menu' ? button(tr('Turunkan'), () => this.withdraw(r)) : null,
                button(tr('Hapus'), () => this.confirmDelete(r), 'link-btn lab-delete'),
              ],
            }),
          ],
        }),
      ],
    });
  }

  // ---------- meja racik ----------

  private setQty(id: string, qty: number, anchor: string): void {
    if (!this.work) return;
    if (qty <= 0) delete this.work.ingredients[id];
    else this.work.ingredients[id] = Math.min(LAB_RULES.maxQty, qty);
    this.render(anchor);
  }

  private renderParts(work: Work): void {
    const parts = Object.entries(work.ingredients);
    if (parts.length === 0) {
      this.partsEl.replaceChildren(el('p', { className: 'panel-note muted', text: tr('Belum ada bahan. Ketuk bahan di bawah untuk menambahkannya.') }));
      return;
    }
    this.partsEl.replaceChildren(
      ...parts.map(([id, qty]) => {
        const def = this.ctx.catalog.ingredient(id);
        const have = totalQty(this.state.inventory.ingredients[id]);
        return el('div', {
          className: 'item-row lab-part',
          attrs: { 'data-anchor': `part-${id}` },
          children: [
            itemIcon(def.icon),
            el('div', {
              className: 'item-info',
              children: [
                el('div', { className: 'item-name', text: def.name }),
                el('div', { className: `item-meta${have < qty ? ' is-bad' : ''}`, text: tr('{qty} {unit} · di gudang {have}', { qty, unit: def.unit, have }) }),
              ],
            }),
            stepper(def.name, qty, (n) => this.setQty(id, n, `part-${id}`), LAB_RULES.maxQty).root,
            el('button', { className: 'icon-btn', text: '×', attrs: { type: 'button', 'aria-label': tr('Hapus {name} dari racikan', { name: def.name }) }, onClick: () => this.setQty(id, 0, `part-${id}`) }),
          ],
        });
      }),
    );
  }

  private renderPicker(work: Work): void {
    const chip = (def: IngredientDef): HTMLElement => {
      const used = def.id in work.ingredients;
      const have = totalQty(this.state.inventory.ingredients[def.id]);
      const taste = FLAVOR_AXES.filter((a) => (def.flavor[a] ?? 0) >= 2);
      return el('button', {
        className: `lab-chip${used ? ' is-used' : ''}`,
        attrs: { type: 'button', 'data-search': def.name, 'aria-pressed': String(used), 'aria-label': used ? tr('Hapus {name} dari racikan', { name: def.name }) : tr('Tambah {name} ke racikan', { name: def.name }) },
        children: [
          itemIcon(def.icon, 'chip-icon'),
          el('span', {
            className: 'lab-chip-text',
            children: [el('strong', { text: def.name }), el('small', { text: taste.length ? tr('{rasa} · stok {have}', { rasa: axisList(taste), have }) : tr('stok {have}', { have }) })],
          }),
        ],
        onClick: () => this.setQty(def.id, used ? 0 : 1, `part-${def.id}`),
      });
    };
    this.pickerEl.replaceChildren(
      ...ROLE_ORDER.flatMap((role) => {
        const defs = this.ctx.catalog.ingredients.filter((d) => d.role === role);
        return defs.length ? [el('div', { className: 'recipe-group-title', text: ROLE_LABEL[role] }), ...defs.map(chip)] : [];
      }),
    );
    this.search.apply(this.pickerEl);
  }

  // ---------- analisis ----------

  private factorText(f: QualityFactor): string {
    const names = f.ingredients.map((id) => this.ctx.catalog.ingredient(id).name.toLowerCase());
    const axis = f.axis ? AXIS_LABEL[f.axis].toLowerCase() : '';
    switch (f.reason) {
      case 'hambar': return tr('Rasanya terlalu tipis.');
      case 'satu-rasa': return tr('Hampir semuanya {axis}. Tambah rasa lain sebagai penyeimbang.', { axis });
      case 'seimbang': return tr('Beberapa rasa saling mengisi.');
      case 'tanpa-badan': return tr('Hanya bumbu. Butuh lauk, karbohidrat, atau air.');
      case 'kurang-bumbu': return tr('Bumbunya kurang untuk porsi sebanyak ini.');
      case 'terlalu-banyak-bumbu': return tr('Bumbunya terlalu banyak untuk satu porsi.');
      case 'porsi-besar': return tr('Terlalu banyak isi untuk satu porsi.');
      case 'takaran-pas': return tr('Bumbu dan isi seimbang.');
      case 'bahan-tunggal': return tr('Baru satu bahan, belum ada pasangannya.');
      case 'bentrok': return tr('{a} dan {b} tidak cocok dimasak bersama.', { a: this.ctx.catalog.ingredient(f.ingredients[0]!).name, b: names[1] });
      case 'padu': return tr('Bahannya biasa dimasak bersama.');
      case 'cukup-padu': return tr('Paduan baru, belum lazim tapi tidak bentrok.');
      case 'rasa-ekstrem': return tr('Rasa {axis} terlalu kuat.', { axis });
      case 'bahan-dominan': return tr('Terlalu banyak {name}.', { name: names[0] });
      case 'tidak-dominan': return tr('Tidak ada bahan yang menutupi yang lain.');
    }
  }

  private meter(label: string, value: number, max: number, text: string, tone: Tone | 'flavor', note = ''): HTMLElement {
    const fill = el('span', { className: `lab-fill tone-${tone}` });
    fill.style.width = `${Math.round((value / max) * 100)}%`;
    return el('div', {
      className: 'lab-meter',
      children: [
        el('span', { className: 'lab-meter-label', text: label }),
        el('span', { className: 'lab-bar', attrs: { 'aria-hidden': 'true' }, children: [fill] }),
        el('span', { className: 'lab-meter-value', text }),
        note ? el('span', { className: 'lab-meter-note', text: note }) : null,
      ],
    });
  }

  private reaction(name: string, m: TasteMatch): HTMLElement {
    return this.meter(name, m.score, 100, String(m.score), toneOf(m.score), matchComment(m));
  }

  private renderAnalysis(work: Work): void {
    const catalog = this.ctx.catalog;
    const comp = work.ingredients;
    if (Object.keys(comp).length === 0) {
      this.analysisEl.replaceChildren(el('p', { className: 'panel-note muted', text: tr('Rasa, mutu, dan perkiraan harga muncul di sini setelah kamu memilih bahan.') }));
      return;
    }
    const s = this.state;
    const profile = flavorProfile(catalog, comp);
    const quality = recipeQuality(catalog, comp);
    const strong = dominantFlavors(profile, 2);
    const cost = estimatedPortionCost(catalog, { ...closestBuiltin(catalog, comp), ingredients: comp }, s.calendar.day);
    const fair = fairPrice(catalog, comp);
    const crowd = CUSTOMER_TYPES.find((t) => t.id === this.crowd) ?? CUSTOMER_TYPES[0]!;
    const people = crowd.names.map((n) => ({ name: n, match: matchTaste(profile, personTaste(crowd.id, n)) })).sort((a, b) => b.match.score - a.match.score);

    const select = el('select', { className: 'lab-select', attrs: { 'aria-label': tr('Pilih kelompok pelanggan') }, children: CUSTOMER_TYPES.map((t) => el('option', { text: t.name, attrs: { value: t.id } })) });
    select.value = crowd.id;
    select.addEventListener('change', () => {
      this.crowd = select.value;
      this.render('lab-crowd');
    });
    const fact = (label: string, value: string, bad = false): HTMLElement => el('div', { className: 'sum', children: [el('span', { text: label }), el('strong', { className: `sum-value${bad ? ' is-bad' : ''}`, text: value })] });

    this.analysisEl.replaceChildren(
      el('h3', { className: 'section-title', text: tr('Profil rasa') }),
      el('p', { className: 'panel-note', text: strong.length ? tr('Yang paling terasa: {rasa}.', { rasa: axisList(strong) }) : tr('Nyaris tanpa rasa.') }),
      ...FLAVOR_AXES.filter((a) => profile[a] > 0).map((a) => this.meter(AXIS_LABEL[a], profile[a], FLAVOR_MAX, String(Math.round(profile[a])), 'flavor')),
      el('h3', { className: 'section-title', text: tr('Mutu racikan: {score}/100', { score: quality.score }) }),
      el('p', { className: 'panel-note', text: tr('Menilai komposisinya saja, bukan selera siapa pun.') }),
      ...quality.factors.map((f) => this.meter(FACTOR_LABEL[f.id], f.score, 100, String(f.score), toneOf(f.score), this.factorText(f))),
      el('h3', { className: 'section-title', text: tr('Cocok untuk siapa') }),
      el('p', { className: 'panel-note', text: tr('Perkiraan selera tiap orang. Harga, uang yang dibawa, dan stok tetap menentukan jadi beli atau tidak.') }),
      ...namedReactions(s, catalog, comp).map((r) => this.reaction(r.name, r.match)),
      el('div', { className: 'lab-crowd', attrs: { 'data-anchor': 'lab-crowd' }, children: [el('span', { className: 'item-meta', text: tr('Pelanggan umum') }), select] }),
      ...people.map((p) => this.reaction(p.name, p.match)),
      el('h3', { className: 'section-title', text: tr('Biaya & harga per porsi') }),
      el('div', {
        className: 'lab-facts',
        children: [
          fact(tr('Biaya bahan'), formatRupiah(Math.round(cost))),
          fact(tr('Harga wajar'), formatRupiah(fair)),
          fact(tr('Untung per porsi'), formatRupiah(Math.round(fair - cost)), fair < cost),
        ],
      }),
      el('p', { className: 'panel-note', text: tr('Dijual sebagai {category}. Biaya memakai harga bahan hari ini; harga jual bisa diatur di Persiapan setelah masuk menu.', { category: CATEGORY_LABEL[inferCategory(catalog, comp)].toLowerCase() }) }),
    );
  }

  // ---------- tombol bawah ----------

  private renderFooter(): void {
    const button = (text: string, variant: 'primary' | 'secondary', onClick: () => void, disabled = false): HTMLButtonElement => {
      const b = el('button', { className: `btn btn-${variant}`, text, attrs: { type: 'button' }, onClick });
      b.disabled = disabled;
      return b;
    };
    const work = this.work;
    if (!work) {
      const count = labRecipes(this.state).length;
      setText(this.summary, count ? tr('{count} dari {max} racikan tersimpan', { count, max: LAB_RULES.maxRecipes }) : '');
      setText(this.warning, '');
      this.buttons.replaceChildren(button(tr('Racik baru'), 'primary', () => this.edit(EMPTY()), count >= LAB_RULES.maxRecipes));
      return;
    }
    const empty = Object.keys(work.ingredients).length === 0;
    const saved = this.saved();
    const dirty = this.dirty();
    const short = findShortages(this.state, work.ingredients);
    setText(this.summary, dirty ? (saved ? tr('Ada perubahan yang belum disimpan') : tr('Racikan baru, belum disimpan')) : saved ? STATUS_LABEL[saved.status] : '');
    setText(this.warning, short.length ? tr('Untuk uji, bahan masih kurang: {names}.', { names: short.map((x) => `${this.ctx.catalog.ingredient(x.ingredientId).name} ${x.missing}`).join(', ') }) : '');
    const canShop = short.length > 0 && this.state.phase === 'persiapan';
    const sellable = saved?.status === 'teruji' && !dirty;
    this.buttons.replaceChildren(
      button(tr('Kembali'), 'secondary', () => this.back()),
      button(saved ? tr('Perbarui') : tr('Simpan draft'), 'secondary', () => this.save(), empty || !dirty),
      canShop ? button(tr('Belanja bahan'), 'primary', () => this.shop()) : button(tr('Uji 1 porsi'), sellable ? 'secondary' : 'primary', () => this.testWork(), empty || short.length > 0),
      ...(sellable && saved ? [button(tr('Jadikan menu'), 'primary', () => this.publish(saved.id))] : []),
    );
  }

  private back(): void {
    const leave = (): void => {
      this.work = null;
      this.render();
    };
    if (!this.dirty()) {
      leave();
      return;
    }
    this.ui.openModal({
      title: tr('Buang perubahan?'),
      body: tr('Racikan ini belum disimpan.'),
      actions: [{ label: tr('Lanjut meracik') }, { label: tr('Buang'), variant: 'danger', onClick: leave }],
    });
  }

  /** Simpan racikan yang sedang dikerjakan. Mengembalikan id-nya, atau null jika ditolak. */
  private save(quiet = false): string | null {
    const work = this.work;
    if (!work) return null;
    if (work.id && !this.dirty()) return work.id;
    const wasOnMenu = this.saved()?.status === 'menu';
    const res = this.ctx.actions.saveLabRecipe(work);
    if (!res.ok) {
      this.ctx.notify(res.message, 'error', 5000);
      if (res.code === 'lab-name') this.nameInput.focus();
      return null;
    }
    this.work = { id: res.value.id, name: res.value.name, ingredients: { ...res.value.ingredients } };
    this.nameInput.value = res.value.name;
    if (wasOnMenu && res.value.status === 'draft') this.ctx.notify(tr('{name} turun dari menu karena bahannya berubah. Uji lagi untuk menjualnya.', { name: res.value.name }), 'info', 5000);
    else if (!quiet) this.ctx.notify(res.message, 'success');
    this.render();
    return res.value.id;
  }

  private testWork(): void {
    const id = this.save(true);
    if (id) this.test(id);
  }

  private test(id: string): void {
    const res = this.ctx.actions.testLabRecipe(id);
    if (!res.ok) {
      this.ctx.notify(res.message, 'error', 5000);
      return;
    }
    this.showResult(res.value);
  }

  private showResult(r: SampleResult): void {
    const quality = this.ctx.catalog.recipe(r.recipe.id).custom?.quality ?? 0;
    const rows = r.reactions.map((x: SampleReaction) => this.reaction(x.name, x.match));
    const onMenu = r.recipe.status === 'menu';
    this.ui.openModal({
      title: tr('Hasil uji: {name}', { name: r.recipe.name }),
      className: 'lab-result',
      body: el('div', { children: [el('p', { className: 'panel-note', text: tr('Satu porsi habis dicicipi, bahan terpakai {cost}. Mutu racikan {quality}/100.', { cost: formatRupiah(r.cost), quality }) }), ...rows] }),
      actions: onMenu ? [{ label: tr('Tutup') }] : [{ label: tr('Racik lagi') }, { label: tr('Jadikan menu'), variant: 'primary', onClick: () => this.publish(r.recipe.id) }],
    });
  }

  private publish(id: string): void {
    const res = this.ctx.actions.publishLabRecipe(id);
    this.ctx.notify(res.message, res.ok ? 'success' : 'error', 5000);
    if (res.ok) this.work = null;
    this.render();
  }

  private withdraw(r: CustomRecipe): void {
    const go = (): void => {
      const res = this.ctx.actions.withdrawLabRecipe(r.id);
      this.ctx.notify(res.message, res.ok ? 'info' : 'error');
    };
    const left = totalQty(this.state.inventory.products[r.id]);
    if (left === 0) {
      go();
      return;
    }
    this.ui.openModal({
      title: tr('Turunkan {name}?', { name: r.name }),
      body: tr('Masih ada {left} porsi matang. Selama tidak di menu, porsi itu tidak bisa dijual ke pelanggan.', { left }),
      actions: [{ label: tr('Batal') }, { label: tr('Turunkan'), variant: 'danger', onClick: go }],
    });
  }

  private confirmDelete(r: CustomRecipe): void {
    const left = totalQty(this.state.inventory.products[r.id]);
    this.ui.openModal({
      title: tr('Hapus {name}?', { name: r.name }),
      body: left > 0 ? tr('Racikan ini hilang dari Food Lab dan menu, dan {left} porsi matangnya tidak bisa dijual lagi.', { left }) : tr('Racikan ini hilang dari Food Lab dan menu. Takarannya tidak bisa dikembalikan.'),
      actions: [
        { label: tr('Batal') },
        {
          label: tr('Ya, hapus'),
          variant: 'danger',
          onClick: () => {
            const res = this.ctx.actions.deleteLabRecipe(r.id);
            this.ctx.notify(res.message, res.ok ? 'info' : 'error');
          },
        },
      ],
    });
  }

  /** Belanja hanya menampilkan bahan yang dipakai menu atau racikan tersimpan, jadi simpan dulu. */
  private shop(): void {
    if (!this.save(true)) return;
    this.ui.closeAllModals();
    this.ctx.bus.emit('ui:open-panel', { panel: 'shop' });
  }
}
