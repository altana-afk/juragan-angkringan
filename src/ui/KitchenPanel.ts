import type { GameContext } from '../core/GameContext';
import type { GameState } from '../core/GameState';
import type { RecipeDef } from '../data/catalog';
import { maxPortionsPerOrder } from '../systems/CookingSystem';
import { PRICE_RULES, priceBounds, priceVerdict, salePriceOf } from '../systems/PricingSystem';
import { nearestExpiry, totalQty } from '../systems/InventorySystem';
import { aggregateRequirements, describeUnlock, estimatedPortionCost, findShortages, isDrink, maxPortions, sortRecipesForMenu, type CookOrder } from '../systems/RecipeSystem';
import { formatRupiah } from '../utils/formatting';
import { el, keepScroll, setText } from './dom';
import { UI_SETTINGS } from '../config/uiSettings';
import { itemIcon, stepper } from './itemIcon';
import { expiryText } from './ShopPanel';
import type { ModalHandle, UIManager } from './UIManager';
import { tr } from '../i18n/i18n';
import { ProductSearch } from './ProductSearch';

export const CATEGORY_LABEL: Record<RecipeDef['category'], string> = {
  makanan: tr('Makanan'),
  gorengan: tr('Gorengan'),
  sate: tr('Sate & bakaran'),
  minuman: tr('Minuman'),
};

/**
 * Panel Persiapan (dapur): pilih produk, tentukan porsi, lihat kebutuhan bahan & yang kurang,
 * lalu masak. Daftar persiapan tetap tersimpan selama sesi meskipun panel ditutup.
 */
/** Daftar persiapan (resep → porsi), dibagi dengan Belanja untuk filter "Untuk daftar persiapan". */
export const PREP_PLAN = new Map<string, number>();

export class KitchenPanel {
  /** Daftar persiapan: id resep → porsi (urutan sesuai saat ditambahkan). */
  private readonly plan = PREP_PLAN;
  private modal: ModalHandle | null = null;
  private offState: (() => void) | null = null;
  private readonly menuEl = el('div', { className: 'recipe-grid' });
  private menuFilter: 'semua' | 'makanan' | 'minuman' = 'semua';
  private readonly filterEl = el('div', { className: 'menu-filter', attrs: { role: 'group', 'aria-label': tr('Saring menu') } });
  private readonly search = new ProductSearch();
  private readonly planEl = el('div', { className: 'plan-list' });
  private readonly stockEl = el('div', { className: 'product-stock' });
  private readonly summaryEl = el('div', { className: 'panel-note' });
  private readonly warning = el('p', { className: 'panel-warning', attrs: { role: 'alert' } });
  private readonly cookAllBtn = el('button', { className: 'btn btn-primary', text: tr('Masak semua'), attrs: { type: 'button' } });
  private readonly clearBtn = el('button', { className: 'btn btn-secondary', text: tr('Kosongkan daftar'), attrs: { type: 'button' } });

  constructor(
    private readonly ctx: GameContext,
    private readonly ui: UIManager,
  ) {
    this.cookAllBtn.addEventListener('click', () => this.cook([...this.plan.entries()].map(([recipeId, portions]) => ({ recipeId, portions }))));
    this.clearBtn.addEventListener('click', () => {
      this.plan.clear();
      this.render();
    });
  }

  isOpen(): boolean {
    return this.modal !== null;
  }

  open(): void {
    if (this.modal) return;
    const body = el('div', {
      className: 'kitchen-body',
      children: [
        el('h3', { className: 'section-title', text: tr('Daftar persiapan') }),
        this.planEl,
        el('div', { className: 'menu-head', children: [el('h3', { className: 'section-title', text: tr('Menu') }), this.search.root, this.filterEl] }),
        el('button', { className: 'link-btn lab-link', text: tr('Racik resep sendiri di Food Lab'), attrs: { type: 'button' }, onClick: () => this.ctx.bus.emit('ui:open-panel', { panel: 'foodlab' }) }),
        this.menuEl,
        el('h3', { className: 'section-title', text: tr('Siap dijual') }),
        this.stockEl,
      ],
    });
    const footer = el('div', {
      className: 'panel-footer',
      children: [this.summaryEl, this.warning, el('div', { className: 'panel-buttons', children: [this.clearBtn, this.cookAllBtn] })],
    });
    this.modal = this.ui.openModal({
      title: tr('Persiapan Dapur'),
      className: 'sheet sheet-kitchen',
      closeButton: true,
      body,
      footer,
      actions: [],
      onClose: () => {
        this.modal = null;
        this.offState?.();
        this.offState = null;
        this.ctx.bus.emit('ui:panel-closed', { panel: 'kitchen' });
      },
    });
    this.offState = this.ctx.bus.on('state:changed', () => this.render());
    this.render();
  }

  close(): void {
    this.modal?.close();
  }

  private orders(): CookOrder[] {
    return [...this.plan.entries()].filter(([, p]) => p > 0).map(([recipeId, portions]) => ({ recipeId, portions }));
  }

  /** Render ulang dengan posisi gulir dijaga (perbaikan "scroll reset" di ponsel). */
  private render(anchor: string | null = null): void {
    if (!this.modal) return;
    keepScroll(this.planEl.parentElement ?? this.planEl, () => this.renderNow(), anchor);
  }

  private renderNow(): void {
    const state = this.ctx.store.get();
    // Hapus resep yang (karena data lama) tidak lagi terbuka.
    for (const id of this.plan.keys()) if (!state.unlockedRecipes.includes(id)) this.plan.delete(id);
    this.renderMenu(state);
    this.renderPlan(state);
    this.renderStock(state);
  }

  private renderMenu(state: Readonly<GameState>): void {
    const day = state.calendar.day;
    // Terbuka di atas, terkunci di bawah; makanan dulu baru minuman.
    const sorted = sortRecipesForMenu(this.ctx.catalog.recipes, state.unlockedRecipes);
    const card = (recipe: RecipeDef): HTMLElement => {
      const unlocked = state.unlockedRecipes.includes(recipe.id);
      const cost = estimatedPortionCost(this.ctx.catalog, recipe, day);
      const price = salePriceOf(state, recipe);
      const margin = Math.round(((price - cost) / price) * 100);
      const inPlan = this.plan.has(recipe.id);
      const can = unlocked ? maxPortions(state, recipe) : 0;
      const button = el('button', {
        className: 'btn btn-secondary btn-sm',
        text: inPlan ? tr('Di daftar ✓') : tr('+ Tambah'),
        attrs: { type: 'button', 'aria-label': tr('Tambah {name} ke daftar persiapan', { name: recipe.name }) },
        onClick: () => {
          if (!this.plan.has(recipe.id)) this.plan.set(recipe.id, Math.max(1, Math.min(can, 10)) || 1);
          // Bawaan: tetap di posisi kartu yang diketuk. Jika "Gulir otomatis" aktif, pindah ke daftar persiapan.
          this.render(`menu-${recipe.id}`);
          if (UI_SETTINGS.autoScroll) this.planEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        },
      });
      button.disabled = !unlocked || inPlan;
      return el('div', {
        className: `recipe-card${unlocked ? '' : ' is-locked'}`,
        attrs: { 'data-anchor': `menu-${recipe.id}` },
        children: [
          itemIcon(recipe.icon),
          el('div', {
            className: 'recipe-info',
            children: [
              el('div', { className: 'item-name', text: recipe.name }),
              el('div', { className: 'item-meta', text: CATEGORY_LABEL[recipe.category] }),
              unlocked
                ? el('div', { className: 'item-meta', text: tr('Biaya bahan ±{cost} · untung {margin}%', { cost: formatRupiah(cost), margin }) })
                : el('div', { className: 'item-meta lock-text', text: tr('🔒 {unlock}', { unlock: describeUnlock(recipe.unlock) }) }),
              unlocked ? el('div', { className: `item-meta ${can === 0 ? 'is-bad' : ''}`, text: can > 0 ? tr('Bahan cukup untuk {can} porsi', { can }) : tr('Bahan belum ada') }) : null,
              unlocked ? this.priceControl(state, recipe) : null,
            ],
          }),
          button,
        ],
      });
    };
    this.renderFilter();
    const shown = sorted.filter((r) => this.menuFilter === 'semua' || (this.menuFilter === 'minuman') === isDrink(r));
    const open = shown.filter((r) => state.unlockedRecipes.includes(r.id));
    const locked = shown.filter((r) => !state.unlockedRecipes.includes(r.id));
    const group = (title: string, list: RecipeDef[], extra = ''): HTMLElement[] =>
      list.length ? [el('div', { className: `recipe-group-title${extra}`, text: tr('{title} · {length}', { title, length: list.length }) }), ...list.map(card)] : [];
    this.menuEl.replaceChildren(
      ...group(tr('Makanan'), open.filter((r) => !isDrink(r))),
      ...group(tr('Minuman'), open.filter(isDrink)),
      ...group(tr('🔒 Masih terkunci'), locked, ' is-locked'),
    );
    this.search.apply(this.menuEl);
  }

  /** Tombol saring Semua / Makanan / Minuman agar pemain ponsel tidak perlu menggulir jauh. */
  private renderFilter(): void {
    const opts = [['semua', tr('Semua')], ['makanan', tr('Makanan')], ['minuman', tr('Minuman')]] as const;
    this.filterEl.replaceChildren(
      ...opts.map(([id, label]) =>
        el('button', {
          className: `filter-btn${this.menuFilter === id ? ' is-active' : ''}`,
          text: label,
          attrs: { type: 'button', 'aria-pressed': String(this.menuFilter === id) },
          onClick: () => {
            if (this.menuFilter === id) return;
            this.menuFilter = id;
            this.render();
            this.filterEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          },
        }),
      ),
    );
  }

  /** Pengatur harga jual: ±Rp500, batas 50–200% harga wajar, dengan penilaian harga. */
  private priceControl(state: Readonly<GameState>, recipe: RecipeDef): HTMLElement {
    const price = salePriceOf(state, recipe);
    const { min, max } = priceBounds(recipe);
    const verdict = priceVerdict(price / recipe.salePrice);
    const change = (next: number): void => {
      const res = this.ctx.actions.setPrice(recipe.id, next);
      if (!res.ok) this.ctx.notify(res.message, 'error');
      this.render();
    };
    const minus = el('button', { className: 'step-btn', text: '−', attrs: { type: 'button', 'aria-label': tr('Turunkan harga {name}', { name: recipe.name }) }, onClick: () => change(price - PRICE_RULES.step) });
    const plus = el('button', { className: 'step-btn', text: '+', attrs: { type: 'button', 'aria-label': tr('Naikkan harga {name}', { name: recipe.name }) }, onClick: () => change(price + PRICE_RULES.step) });
    minus.disabled = price <= min;
    plus.disabled = price >= max;
    const reset = el('button', { className: 'link-btn', text: tr('Wajar'), attrs: { type: 'button', title: tr('Kembalikan ke {salePrice}', { salePrice: formatRupiah(recipe.salePrice) }) }, onClick: () => change(recipe.salePrice) });
    reset.hidden = price === recipe.salePrice;
    return el('div', {
      className: 'price-control',
      children: [
        el('span', { className: 'item-meta', text: tr('Harga') }),
        minus,
        el('strong', { className: 'price-value', text: formatRupiah(price) }),
        plus,
        reset,
        el('span', { className: `price-verdict tone-${verdict.tone}`, text: verdict.label }),
      ],
    });
  }

  private renderPlan(state: Readonly<GameState>): void {
    const orders = this.orders();
    const catalog = this.ctx.catalog;
    const total = aggregateRequirements(catalog, orders);
    const shortages = findShortages(state, total);
    const shortIds = new Set(shortages.map((s) => s.ingredientId));

    if (this.plan.size === 0) {
      this.planEl.replaceChildren(el('p', { className: 'panel-note muted', text: tr('Belum ada. Pilih menu di bawah dengan tombol "+ Tambah".') }));
    } else {
      const rows = [...this.plan.entries()].map(([recipeId, portions]) => {
        const recipe = catalog.recipe(recipeId);
        const max = maxPortions(state, recipe);
        const step = stepper(recipe.name, portions, (next) => {
          this.plan.set(recipeId, next);
          this.render(`plan-${recipeId}`);
        }, maxPortionsPerOrder(this.ctx.store.get()));
        const chips = Object.entries(recipe.ingredients).map(([ingId, per]) => {
          const ing = catalog.ingredient(ingId);
          const need = per * portions;
          const have = totalQty(state.inventory.ingredients[ingId]);
          const short = have < need || shortIds.has(ingId);
          return el('span', {
            className: `req-chip${short ? ' is-short' : ''}`,
            attrs: { title: tr('{name}: butuh {need} {unit}, ada {have}', { name: ing.name, need, unit: ing.unit, have }) },
            children: [itemIcon(ing.icon, 'chip-icon'), el('span', { text: tr('{name} {need}/{have}', { name: ing.name, need, have }) })],
          });
        });
        const cookOne = el('button', {
          className: 'btn btn-primary btn-sm',
          text: tr('Masak'),
          attrs: { type: 'button' },
          onClick: () => this.cook([{ recipeId, portions: this.plan.get(recipeId) ?? 0 }], recipeId),
        });
        cookOne.disabled = portions <= 0 || portions > max;
        return el('div', {
          className: 'plan-row',
          attrs: { 'data-anchor': `plan-${recipeId}` },
          children: [
            el('div', {
              className: 'plan-head',
              children: [
                itemIcon(recipe.icon),
                el('div', { className: 'item-name', text: recipe.name }),
                el('button', {
                  className: 'link-btn',
                  text: tr('Maks ({max})', { max }),
                  attrs: { type: 'button' },
                  onClick: () => {
                    this.plan.set(recipeId, Math.min(max, maxPortionsPerOrder(this.ctx.store.get())));
                    this.render(`plan-${recipeId}`);
                  },
                }),
                el('button', {
                  className: 'icon-btn',
                  text: '×',
                  attrs: { type: 'button', 'aria-label': tr('Hapus {name} dari daftar', { name: recipe.name }), title: tr('Hapus dari daftar') },
                  onClick: () => {
                    this.plan.delete(recipeId);
                    this.render();
                  },
                }),
              ],
            }),
            el('div', { className: 'plan-controls', children: [step.root, el('span', { className: 'item-meta', text: tr('porsi') }), cookOne] }),
            el('div', { className: 'req-chips', children: chips }),
          ],
        });
      });
      this.planEl.replaceChildren(...rows);
    }

    const portions = orders.reduce((s, o) => s + o.portions, 0);
    const cost = orders.reduce((s, o) => s + estimatedPortionCost(catalog, catalog.recipe(o.recipeId), state.calendar.day) * o.portions, 0);
    const revenue = orders.reduce((s, o) => s + salePriceOf(state, catalog.recipe(o.recipeId)) * o.portions, 0);
    setText(this.summaryEl, portions > 0 ? tr('Total {portions} porsi · biaya bahan ±{cost} · bisa terjual {revenue}', { portions, cost: formatRupiah(cost), revenue: formatRupiah(revenue) }) : tr('Daftar persiapan kosong.'));
    setText(
      this.warning,
      shortages.length
        ? tr('Bahan kurang: {0}. Belanja dulu atau kurangi porsi.', { 0: shortages.map((s) => tr('{name} {missing} {unit}', { name: catalog.ingredient(s.ingredientId).name, missing: s.missing, unit: catalog.ingredient(s.ingredientId).unit })).join(', ') })
        : '',
    );
    this.cookAllBtn.disabled = portions === 0 || shortages.length > 0;
    this.clearBtn.disabled = this.plan.size === 0;
  }

  private renderStock(state: Readonly<GameState>): void {
    const entries = Object.entries(state.inventory.products).filter(([, b]) => totalQty(b) > 0);
    if (entries.length === 0) {
      this.stockEl.replaceChildren(el('p', { className: 'panel-note muted', text: tr('Belum ada produk matang.') }));
      return;
    }
    this.stockEl.replaceChildren(
      ...entries.map(([id, batches]) => {
        const recipe = this.ctx.catalog.recipe(id);
        return el('div', {
          className: 'stock-chip',
          attrs: { title: tr('{name}: {1}', { name: recipe.name, 1: expiryText(nearestExpiry(batches), state.calendar.day) }) },
          children: [
            itemIcon(recipe.icon, 'chip-icon'),
            el('span', { className: 'item-name', text: tr('{name} × {batches}', { name: recipe.name, batches: totalQty(batches) }) }),
            el('span', { className: 'item-meta', text: expiryText(nearestExpiry(batches), state.calendar.day) }),
          ],
        });
      }),
    );
  }

  private cook(orders: CookOrder[], onlyRecipe?: string): void {
    const result = this.ctx.actions.prepare(orders.filter((o) => o.portions > 0));
    if (result.ok) {
      // Menu tetap di Daftar persiapan supaya bisa langsung dimasak lagi (hapus manual lewat ×/Kosongkan).
      this.ctx.notify(tr('{message} Modal {totalCost}.', { message: result.message, totalCost: formatRupiah(result.value.totalCost) }), 'success');
    } else {
      this.ctx.notify(result.message, 'error', 5000);
    }
    this.render(onlyRecipe ? `plan-${onlyRecipe}` : null);
  }
}
