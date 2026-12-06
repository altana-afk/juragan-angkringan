/**
 * Scene Phaser area angkringan pribadi (pemilik & pengunjung).
 *
 * Memakai ULANG sistem visual Single-player tanpa mengubahnya: buildWorld (peta isometrik, objek, upgrade
 * berwujud, penjual), LightingSystem (cahaya sesuai jam), CameraController (geser/cubit/zoom).
 * Data yang ditampilkan (lokasi & upgrade) datang dari server. Scene ini tidak menjalankan simulasi
 * penjualan dan tidak bisa mengubah data apa pun — itu tugas server.
 */
import * as Phaser from 'phaser';
import { GAME_CONFIG } from '../../config/gameConfig';
import { CameraController } from '../../world/CameraController';
import { LightingSystem } from '../../world/LightingSystem';
import { getMap } from '../../world/maps';
import { buildWorld, type WorldView } from '../../world/WorldBuilder';
import { MS_PER_GAME_DAY, MS_PER_GAME_MINUTE } from '../shared/worldClock';
import type { StallMsg } from '../shared/protocol';
import { MpStallLife } from './MpStallLife';

export const MP_STALL_SCENE = 'MpStallScene';

export interface MpStallSceneData {
  mapId: string;
  upgrades: readonly string[];
  /** Waktu dunia (ms game) menurut jam server, untuk pencahayaan siang/malam. */
  worldNow: () => number | null;
  /** Data angkringan terbaru dari server (untuk pelanggan NPC tiruan: stok & popularitas). */
  stall: () => StallMsg | null;
}

export class MpStallScene extends Phaser.Scene {
  private world!: WorldView;
  private lighting!: LightingSystem;
  private camera!: CameraController;
  private cfg!: MpStallSceneData;
  private key = '';
  private life: MpStallLife | null = null;

  constructor() {
    super(MP_STALL_SCENE);
  }

  create(data: MpStallSceneData): void {
    this.cfg = data;
    this.key = `${data.mapId}|${[...data.upgrades].sort().join(',')}`;
    const map = getMap(data.mapId);
    // Penjual digerakkan MpStallLife (bukan gambar diam dari peta).
    this.world = buildWorld(this, map, data.upgrades, { liveSeller: true });
    this.life = new MpStallLife(this, map, data.upgrades, data.stall, () => {
      const now = data.worldNow();
      return now === null ? GAME_CONFIG.dayCycle.openMinutes : Math.floor((now % MS_PER_GAME_DAY) / MS_PER_GAME_MINUTE);
    });
    this.lighting = new LightingSystem(this, this.world.lights, { minZoom: GAME_CONFIG.camera.minZoom });
    this.camera = new CameraController(this, { bounds: this.world.bounds, home: this.world.home });
    this.applyTime();
    this.time.addEvent({ delay: 5000, loop: true, callback: () => this.applyTime() });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.camera.destroy();
      this.lighting.destroy();
      this.life?.destroy();
      this.life = null;
    });
  }

  private applyTime(): void {
    const now = this.cfg.worldNow();
    if (now === null) return;
    this.lighting.setTimeOfDay(Math.floor((now % MS_PER_GAME_DAY) / MS_PER_GAME_MINUTE));
  }

  /** Data angkringan berubah (upgrade baru / pindah lokasi) → bangun ulang hanya jika tampilannya berubah. */
  show(mapId: string, upgrades: readonly string[]): void {
    const key = `${mapId}|${[...upgrades].sort().join(',')}`;
    if (key === this.key) return;
    this.scene.restart({ ...this.cfg, mapId, upgrades });
  }

  override update(time: number, delta: number): void {
    this.camera?.update(delta);
    this.life?.update(delta);
    this.lighting?.update(time);
  }
}
