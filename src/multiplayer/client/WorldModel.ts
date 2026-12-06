/**
 * Salinan TAMPILAN dunia produksi di client. Diisi hanya dari pesan server (world/plot/building/wallet);
 * client tidak pernah mengubahnya sendiri, sehingga tidak bisa berbeda dari data server.
 */
import type { BuildingState, PlotState, WorldMsg } from '../shared/protocol';

export type WorldChange = 'snapshot' | 'plot' | 'building' | 'wallet';

export class WorldModel {
  readonly plots = new Map<string, PlotState>();
  /** Bangunan per ID plot. */
  readonly buildings = new Map<string, BuildingState>();
  wallet: number | null = null;
  ready = false;
  private readonly listeners = new Set<(change: WorldChange, id?: string) => void>();

  constructor(
    /** uid pemain ini. */
    public you: () => string,
    /** Waktu dunia sekarang (ms game) menurut jam server. */
    readonly worldNow: () => number | null,
  ) {}

  onChange(fn: (change: WorldChange, id?: string) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(change: WorldChange, id?: string): void {
    for (const fn of this.listeners) fn(change, id);
  }

  applySnapshot(msg: WorldMsg): void {
    this.plots.clear();
    this.buildings.clear();
    for (const p of msg.plots) this.plots.set(p.id, p);
    for (const b of msg.buildings) this.buildings.set(b.plotId, b);
    this.wallet = msg.wallet;
    this.ready = true;
    this.emit('snapshot');
  }

  applyPlot(p: PlotState): void {
    this.plots.set(p.id, p);
    this.emit('plot', p.id);
  }

  applyBuilding(b: BuildingState): void {
    this.buildings.set(b.plotId, b);
    this.emit('building', b.plotId);
  }

  /** Bangunan dihancurkan (M12): plot kembali kosong, pemilik plot tidak berubah. */
  removeBuilding(plotId: string, buildingId: string): void {
    const cur = this.buildings.get(plotId);
    if (!cur || cur.id !== buildingId) return;
    this.buildings.delete(plotId);
    this.emit('building', plotId);
  }

  applyWallet(balance: number): void {
    this.wallet = balance;
    this.emit('wallet');
  }

  myPlotCount(): number {
    let n = 0;
    for (const p of this.plots.values()) if (p.ownerUid === this.you()) n++;
    return n;
  }

  freePlotCount(): number {
    let n = 0;
    for (const p of this.plots.values()) if (!p.ownerUid) n++;
    return n;
  }

  /** Bangunan masih dalam konstruksi? (dihitung dari jam dunia server) */
  underConstruction(b: BuildingState): boolean {
    const now = this.worldNow();
    return now === null ? true : now < b.readyGameMs;
  }
}
