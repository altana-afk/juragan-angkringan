/**
 * Kehidupan di area angkringan Multiplayer (tampilan saja): pelanggan NPC yang datang-duduk-makan-pergi,
 * penjual yang bergerak di gerobak, dan Si Belang (kucing) yang berkeliaran.
 *
 * Memakai ULANG simulasi & lapisan visual Single-player (SalesSimulation, CustomerLayer, LifeLayer) dengan
 * state tiruan yang dibangun dari data angkringan server (lokasi, upgrade, popularitas, stok porsi).
 * Hasil pesanan di sini TIDAK mengubah apa pun: penjualan sungguhan tetap dihitung server per jam game.
 * Pelanggan hanya terlihat "dilayani" bila angkringan memang punya porsi; kalau stok kosong mereka pulang kecewa.
 */
import type * as Phaser from 'phaser';
import { createInitialState, type GameState } from '../../core/GameState';
import { CATALOG } from '../../data/catalog';
import { CUSTOMER_TYPES } from '../../data/customers';
import { GAME_CONFIG } from '../../config/gameConfig';
import { resolveOrder } from '../../systems/SalesSystem';
import { SalesSimulation, SIM_CONFIG, type SimEvent } from '../../systems/SalesSimulation';
import { totalEffects } from '../../systems/UpgradeSystem';
import { CustomerLayer } from '../../world/CustomerLayer';
import { LifeLayer } from '../../world/LifeLayer';
import { activeAnchors, type MapData } from '../../world/MapData';
import type { StallMsg } from '../shared/protocol';

export class MpStallLife {
  private readonly layer: CustomerLayer;
  private readonly life: LifeLayer;
  private sim: SalesSimulation | null = null;
  private round = 0;
  private state: GameState;
  private lastMsg: StallMsg | null = null;

  constructor(
    scene: Phaser.Scene,
    private readonly map: MapData,
    private readonly upgrades: readonly string[],
    private readonly stall: () => StallMsg | null,
    private readonly worldMinute: () => number,
  ) {
    this.state = this.buildState();
    this.layer = new CustomerLayer(scene, map, null, () => this.upgrades);
    this.life = new LifeLayer(scene, map, upgrades, totalEffects([...upgrades]).variants, `mp-${map.id}`);
    this.life.syncPet(true);
    this.startSim();
  }

  /** State Single-player tiruan: hanya bagian yang dibaca simulasi pelanggan & resolveOrder. */
  private buildState(): GameState {
    const s = createInitialState();
    const msg = this.stall();
    s.mapId = this.map.id;
    s.upgrades = [...this.upgrades];
    s.phase = 'berjualan';
    if (msg) {
      s.player.popularity = msg.stall.popularity;
      const products: GameState['inventory']['products'] = {};
      // Porsi tersedia di server → stok tiruan (hanya resep bawaan yang dikenal katalog Single-player).
      for (const m of msg.stall.menu) {
        if (!m.available || !CATALOG.hasRecipe(m.recipe)) continue;
        const qty = msg.own?.stock.filter((x) => x.recipe === m.recipe).reduce((a, x) => a + x.qty, 0) ?? 99;
        products[m.recipe] = [{ qty, expiresDay: null, unitCost: 0 }];
        s.prices[m.recipe] = m.price;
      }
      s.inventory.products = products;
      s.unlockedRecipes = Object.keys(products);
    }
    return s;
  }

  private startSim(): void {
    if (!this.map.customers) return;
    this.round++;
    this.sim = new SalesSimulation(
      activeAnchors(this.map.customers, [...this.upgrades]),
      CATALOG,
      CUSTOMER_TYPES,
      {
        getState: () => this.state,
        order: (plan, waited, rng) => resolveOrder(this.state, CATALOG, plan, rng, waited),
        walkAway: () => undefined,
        setClock: (minutes) => (this.state.calendar.clockMinutes = minutes),
      },
      { seed: `mp-${this.map.id}-${this.round}`, startMinutes: GAME_CONFIG.dayCycle.openMinutes },
    );
  }

  update(deltaMs: number): void {
    // Stok & popularitas terbaru dari server: bangun ulang state tiruan hanya bila pesan angkringan berganti.
    const msg = this.stall();
    if (msg !== this.lastMsg) {
      this.lastMsg = msg;
      const clock = this.state.calendar.clockMinutes;
      this.state = this.buildState();
      this.state.calendar.clockMinutes = clock;
    }
    const sim = this.sim;
    if (sim) {
      const events = sim.advance((Math.min(deltaMs, 100) / 1000) * SIM_CONFIG.minutesPerSecond);
      this.layer.handleEvents(events);
      for (const e of events) this.lifeEvent(e);
      // Satu "putaran" selesai → mulai lagi: angkringan Multiplayer buka sepanjang hari.
      if (sim.isEnded) this.startSim();
    }
    const groups = this.sim?.groups ?? [];
    const busy = groups.some((g) => g.state === 'queueing' || g.state === 'seating' || g.state === 'ordering');
    const taken = new Set(groups.flatMap((g) => g.members.map((m) => m.seat?.id).filter(Boolean)));
    const emptySeats = (this.map.customers ? activeAnchors(this.map.customers, [...this.upgrades]).seats : []).filter((s) => !taken.has(s.id));
    this.life.update(deltaMs, { busy, clock: this.worldMinute(), emptySeats });
    this.layer.sync(groups, deltaMs);
  }

  private lifeEvent(e: SimEvent): void {
    if (e.type === 'arrive') {
      const m = e.group.members[0];
      if (m) this.life.onArrival({ x: m.x, y: m.y });
    } else if (e.type === 'order' && e.outcome.kind !== 'left-empty') {
      const m = e.group.members[0];
      const at = m?.seat ?? m ?? null;
      if (!at) return;
      const drink = e.outcome.sold.some((l) => CATALOG.hasRecipe(l.recipeId) && CATALOG.recipe(l.recipeId).category === 'minuman');
      this.life.onOrder({ x: at.x, y: at.y }, drink);
    }
  }

  destroy(): void {
    this.layer.clear();
    this.life.destroy();
    this.sim = null;
  }
}
