import { MOTION } from '../config/motionSettings';
import { customerSkin, worldSkinVersion } from './seasonSkin';
import { popIn } from './popIn';
import * as Phaser from 'phaser';
import { BUBBLE_KEY, customerTextureKey, emoteKey, productIconKey } from '../graphics/art/customers';
import { addArtImage, addArtSprite, setArt } from '../graphics/TextureFactory';
import { CharacterAnimator, characterPrefix } from './CharacterAnimator';
import { residentArtKey, residentArtPrefix } from '../graphics/residentArt';
import { facingFromDelta, type Facing } from './facing';
import { cartCenter, seatFacing } from './seating';
import { tileToWorld } from '../iso/IsoMath';
import type { Group, Member, SimEvent } from '../systems/SalesSimulation';
import { formatRupiah } from '../utils/formatting';
import { DEPTH, entityDepth, objectDepth } from './depth';
import { objectType } from './objectTypes';
import { activeObjects, terrainAt, type MapData, type SeatAnchor } from './MapData';
import { tr } from '../i18n/i18n';

/** Tinggi dudukan bangku (px dunia): pinggul pelanggan duduk sejajar papan bangku. */
const SEAT_LIFT_PX = 6;

interface MemberView {
  sprite: Phaser.GameObjects.Sprite;
  typeId: string;
  palette: number;
  frame: number;
  /** Animasi pixel art baru (4 arah); null = sprite lama 1 arah. */
  animator: CharacterAnimator | null;
  lastX: number;
  lastY: number;
  /** Versi tema season terakhir yang diterapkan ke sprite ini. */
  skin: number;
  /** Sudah selesai muncul (tween masuk). */
  shown: boolean;
}

interface BubbleView {
  bubble: Phaser.GameObjects.Image;
  icon: Phaser.GameObjects.Image;
  key: string | null;
}

/** Gelembung obrolan pelanggan bernama: 'news' = ada kabar (berkedip), 'chat' = obrolan ringan. */
export type TalkMark = 'news' | 'chat' | null;

export interface TalkHooks {
  /** Jenis gelembung "..." untuk rombongan ini (null = tidak ada). */
  mark(group: Group): TalkMark;
  /** Pemain mengetuk gelembung. */
  onTap(group: Group): void;
  /** Nama di bawah kaki (pelanggan bernama: selalu; warga acak: hanya saat gelembung tampil). */
  label?(group: Group): string | null;
  /** Id warga yang punya gambar sendiri bila pemimpin rombongan ini adalah warga itu (null = tampilan pelanggan biasa). */
  residentArt?(group: Group): string | null;
}

interface TalkView {
  bubble: Phaser.GameObjects.Image;
  dots: Phaser.GameObjects.Image;
  name: Phaser.GameObjects.Text;
  mark: TalkMark;
}

/** Menampilkan rombongan pelanggan dari SalesSimulation: sprite, animasi, gelembung, efek. */
export class CustomerLayer {
  private readonly members = new Map<string, MemberView>();
  private readonly bubbles = new Map<number, BubbleView>();
  private readonly talks = new Map<number, TalkView>();
  private elapsed = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly map: MapData,
    private readonly talkHooks: TalkHooks | null = null,
    /** Upgrade yang dimiliki (meja/kursi upgrade ikut menentukan arah duduk). */
    private readonly owned: () => readonly string[] = () => [],
    /** Id resep yang tekstur ikonnya dipakai (resep kustom meminjam ikon resep bawaan). */
    private readonly iconIdOf: (recipeId: string) => string = (id) => id,
  ) {}

  private readonly facingCache = new Map<string, Facing>();

  /** Arah duduk: menghadap angkringan / meja di depannya (lihat world/seating.ts). */
  private sitFacing(seat: SeatAnchor): Facing {
    const key = `${seat.id}|${this.owned().length}`;
    let f = this.facingCache.get(key);
    if (!f) {
      const objects = activeObjects(this.map.objects, this.owned());
      f = seatFacing(seat, objects, cartCenter(objects));
      this.facingCache.set(key, f);
    }
    return f;
  }

  private worldPos(x: number, y: number): { x: number; y: number } {
    const elev = terrainAt(this.map, Math.floor(x), Math.floor(y))?.elevation ?? 0;
    const p = tileToWorld(x, y, elev);
    return { x: Math.round(p.x), y: Math.round(p.y) };
  }

  /** Samakan tampilan dengan state simulasi (dipanggil tiap frame). */
  sync(groups: readonly Group[], deltaMs: number): void {
    this.elapsed += deltaMs;
    const alive = new Set<string>();
    const aliveGroups = new Set<number>();
    for (const group of groups) {
      aliveGroups.add(group.id);
      for (const m of group.members) {
        if (m.gone) continue;
        alive.add(m.id);
        this.syncMember(group, m);
      }
      this.syncBubble(group);
      this.syncTalk(group);
    }
    for (const [id, view] of this.members) {
      if (!alive.has(id)) {
        view.sprite.destroy();
        this.members.delete(id);
      }
    }
    for (const [id, view] of this.bubbles) {
      if (!aliveGroups.has(id)) {
        view.bubble.destroy();
        view.icon.destroy();
        this.bubbles.delete(id);
      }
    }
    for (const [id, view] of this.talks) {
      if (!aliveGroups.has(id)) this.destroyTalk(id, view);
    }
    this.syncChatter(groups, deltaMs);
  }

  // ---------- obrolan kosmetik antar-pelanggan yang duduk (0.23.0) ----------

  private chatter: { groupId: number; icon: Phaser.GameObjects.Image; left: number; turn: number } | null = null;
  private chatterWait = 6000;

  /**
   * Sesekali rombongan yang sedang makan (≥ 2 orang) terlihat mengobrol: ikon "…" kecil bergantian di atas
   * kepala anggotanya. Hanya satu rombongan sekaligus; mati di pengaturan "Kurangi gerak". Tanpa efek permainan.
   */
  private syncChatter(groups: readonly Group[], deltaMs: number): void {
    const c = this.chatter;
    if (c) {
      const g = groups.find((x) => x.id === c.groupId);
      c.left -= deltaMs;
      if (!g || g.state !== 'eating' || c.left <= 0 || !MOTION.profile.bob) {
        c.icon.destroy();
        this.chatter = null;
        this.chatterWait = 7000 + Math.random() * 9000;
        return;
      }
      const speakers = g.members.filter((m) => !m.gone && m.sitting);
      const who = speakers[Math.floor((c.left / 1400) % Math.max(1, speakers.length))] ?? speakers[0];
      if (!who) return;
      const p = this.worldPos(who.x, who.y);
      const lift = who.seat ? (this.seatSupport(who.seat)?.lift ?? 0) : 0;
      c.icon.setPosition(p.x - 9, p.y - lift - 26).setDepth(DEPTH.cables - 11);
      return;
    }
    if (deltaMs <= 0 || !MOTION.profile.bob) return;
    this.chatterWait -= deltaMs;
    if (this.chatterWait > 0) return;
    const candidates = groups.filter((g) => g.state === 'eating' && g.members.filter((m) => !m.gone && m.sitting).length >= 2 && !this.talks.get(g.id)?.bubble.visible);
    this.chatterWait = 4000;
    if (candidates.length === 0) return;
    const g = candidates[Math.floor(Math.random() * candidates.length)] as Group;
    const icon = addArtImage(this.scene, 0, 0, emoteKey('talk'));
    icon.setScale(icon.scaleX * 0.75);
    this.chatter = { groupId: g.id, icon, left: 5600, turn: 0 };
  }

  /** Gelembung "..." + label nama di atas pelanggan bernama; bisa diketuk. */
  private syncTalk(group: Group): void {
    if (!this.talkHooks) return;
    const leader = group.members.find((m) => !m.gone);
    const mark = leader && group.state !== 'leaving' ? this.talkHooks.mark(group) : null;
    let view = this.talks.get(group.id);
    // Warga acak: gelembung & nama dibuat hanya saat ada yang bisa diobrolkan.
    if (!view && !group.named && !mark) return;
    if (!view) {
      const bubble = addArtImage(this.scene, 0, 0, BUBBLE_KEY);
      const dots = addArtImage(this.scene, 0, 0, emoteKey('talk'));
      const name = this.scene.add
        .text(0, 0, this.talkHooks.label?.(group) ?? group.plan.name, { fontFamily: 'system-ui, sans-serif', fontSize: '7px', fontStyle: 'bold', color: '#8fe8ff', stroke: '#1b1220', strokeThickness: 3, resolution: 4 })
        .setOrigin(0.5, 0);
      // Area ketuk lebih besar dari gambarnya supaya mudah di layar sentuh.
      bubble.setInteractive(new Phaser.Geom.Rectangle(-6, -6, 36, 36), Phaser.Geom.Rectangle.Contains);
      if (bubble.input) bubble.input.cursor = 'pointer';
      bubble.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, (pointer: Phaser.Input.Pointer) => {
        if (pointer.getDistance() < 12 && view?.mark) this.talkHooks?.onTap(group);
      });
      view = { bubble, dots, name, mark: null };
      this.talks.set(group.id, view);
    }
    if (view.mark !== mark) {
      view.mark = mark;
      if (mark) {
        popIn(this.scene, [view.bubble, view.dots], 240, MOTION.profile.bob);
      }
    }
    if (!leader) return;
    const p = this.worldPos(leader.x, leader.y);
    const lift = leader.sitting && leader.seat ? (this.seatSupport(leader.seat)?.lift ?? 0) : 0;
    const head = p.y - lift - (leader.sitting ? 20 : 23);
    // Nama di bawah kaki agar tidak tertutup gelembung.
    view.name.setPosition(p.x, p.y - lift + 1).setDepth(DEPTH.cables - 8).setVisible(!!group.named || mark !== null);
    const visible = mark !== null;
    // Kabar baru: berkedip. Obrolan ringan: diam.
    const blink = mark === 'news' && MOTION.profile.bob ? 0.55 + 0.45 * Math.abs(Math.sin(this.elapsed / 260)) : 1;
    // Kalau gelembung pesanan tampil, gelembung obrolan digeser ke samping supaya tidak menumpuk.
    const orderShown = this.bubbles.get(group.id)?.bubble.visible ?? false;
    const bx = p.x + (orderShown ? 24 : 12);
    const by = head - 2 + (MOTION.profile.bob ? Math.round(Math.sin(this.elapsed / 320 + group.id) * 0.8) : 0);
    view.bubble.setVisible(visible).setPosition(bx, by).setAlpha(blink).setDepth(DEPTH.cables - 7);
    view.dots.setVisible(visible).setPosition(bx, by - 12).setAlpha(blink).setDepth(DEPTH.cables - 6);
    if (view.bubble.input) view.bubble.input.enabled = visible;
  }

  private destroyTalk(id: number, view: TalkView): void {
    view.bubble.destroy();
    view.dots.destroy();
    view.name.destroy();
    this.talks.delete(id);
  }

  /** Posisi layar (piksel kanvas) gelembung obrolan, untuk uji & petunjuk. */
  talkScreenPositions(): { groupId: number; x: number; y: number }[] {
    const cam = this.scene.cameras.main;
    return [...this.talks.entries()]
      .filter(([, v]) => v.bubble.visible)
      .map(([groupId, v]) => ({ groupId, x: (v.bubble.x - cam.worldView.x) * cam.zoom, y: (v.bubble.y - 12 - cam.worldView.y) * cam.zoom }));
  }

  private syncMember(group: Group, m: Member): void {
    let view = this.members.get(m.id);
    if (!view) {
      // Pemimpin rombongan yang adalah warga bergambar sendiri memakai gambar warga itu.
      const art = m.index === 0 ? (this.talkHooks?.residentArt?.(group) ?? null) : null;
      const key = art ? residentArtKey(art) : customerTextureKey(group.plan.typeId, group.plan.paletteIndex, 0);
      const sprite = addArtSprite(this.scene, 0, 0, key);
      const prefix = art ? residentArtPrefix(art) : characterPrefix(this.scene.anims, group.plan.typeId, group.plan.paletteIndex);
      const animator = prefix ? new CharacterAnimator(sprite, prefix, m.index + group.id) : null;
      view = { sprite, typeId: group.plan.typeId, palette: group.plan.paletteIndex, frame: -1, animator, lastX: m.x, lastY: m.y, skin: -1, shown: false };
      this.members.set(m.id, view);
      // Muncul perlahan agar tidak "meletup" di ujung jalan.
      sprite.setAlpha(0);
      const v = view;
      this.scene.tweens.add({ targets: sprite, alpha: customerSkin().alpha, duration: 350, ease: 'Sine.easeOut', onComplete: () => (v.shown = true) });
    }
    const support = m.sitting && m.seat ? this.seatSupport(m.seat) : null;
    let stepLift = 0;
    if (view.animator) {
      const facing = facingFromDelta(m.x - view.lastX, m.y - view.lastY, view.animator.dir);
      view.animator.set(m.sitting ? 'sit' : m.moving ? 'walk' : 'idle', m.sitting && m.seat ? this.sitFacing(m.seat) : facing);
    } else {
      let frame = 0;
      if (m.sitting) frame = 3;
      else if (m.moving) frame = Math.floor((this.elapsed + m.index * 90) / 170) % 2 === 0 ? 1 : 2;
      // Hanya ganti tekstur/depth jika berubah: setDepth selalu memicu pengurutan ulang seluruh display list.
      if (view.frame !== frame) {
        setArt(view.sprite, customerTextureKey(view.typeId, view.palette, frame));
        view.frame = frame;
      }
      // Langkah: badan naik 1 px di setiap langkah (animasi jalan lebih hidup).
      stepLift = frame === 1 ? 1 : 0;
      view.sprite.setFlipX(m.facingLeft);
    }
    view.lastX = m.x;
    view.lastY = m.y;
    const p = this.worldPos(m.x, m.y);
    // Tema season: pelanggan "hantu" (tembus pandang, pucat, melayang pelan).
    const skin = customerSkin();
    if (view.skin !== worldSkinVersion()) {
      view.skin = worldSkinVersion();
      if (skin.tint !== null) view.sprite.setTint(skin.tint);
      else view.sprite.clearTint();
      if (view.shown) view.sprite.setAlpha(skin.alpha);
    }
    let float = 0;
    if (skin.ghost) {
      const t = this.elapsed * 0.003 + m.index * 1.7 + group.id;
      float = MOTION.profile.bob ? 2 + Math.sin(t) * 1.5 : 2;
      if (view.shown) view.sprite.setAlpha(skin.alpha * (0.85 + 0.15 * Math.sin(t * 1.3)));
    }
    view.sprite.setPosition(p.x, p.y - stepLift - (support?.lift ?? 0) - float);
    // Duduk di bangku: selalu digambar tepat di atas bangkunya (bukan terpotong oleh dudukan).
    const depth = support ? support.depth : m.sitting ? entityDepth(m.x, m.y + 0.5) : entityDepth(m.x, m.y);
    if (view.sprite.depth !== depth) view.sprite.setDepth(depth);
  }

  private syncBubble(group: Group): void {
    const leader = group.members.find((m) => !m.gone);
    const key = group.showing ? productIconKey(this.iconIdOf(group.showing)) : group.emote ? emoteKey(group.emote) : null;
    let view = this.bubbles.get(group.id);
    if (!key || !leader) {
      if (view) {
        view.bubble.setVisible(false);
        view.icon.setVisible(false);
      }
      return;
    }
    if (!view) {
      const bubble = addArtImage(this.scene, 0, 0, BUBBLE_KEY);
      const icon = addArtImage(this.scene, 0, 0, key);
      view = { bubble, icon, key: null };
      this.bubbles.set(group.id, view);
    }
    if (view.key !== key) {
      setArt(view.icon, key);
      view.key = key;
      // Gelembung "pop" saat isinya berganti.
      // setArt baru saja mengatur skala ikon sesuai gambarnya; lupakan skala lama.
      view.icon.setData('baseScale', undefined);
      popIn(this.scene, [view.bubble, view.icon], 220, MOTION.profile.bob);
    }
    const p = this.worldPos(leader.x, leader.y);
    const lift = leader.sitting && leader.seat ? (this.seatSupport(leader.seat)?.lift ?? 0) : 0;
    const top = p.y - lift - (leader.sitting ? 20 : 23);
    const bob = MOTION.profile.bob ? Math.round(Math.sin(this.elapsed / 300 + group.id) * 0.8) : 0;
    view.bubble.setVisible(true).setPosition(p.x, top + bob);
    view.icon.setVisible(true).setPosition(p.x, top + bob - 12);
    if (view.bubble.depth !== DEPTH.cables - 10) {
      view.bubble.setDepth(DEPTH.cables - 10);
      view.icon.setDepth(DEPTH.cables - 9);
    }
  }

  /** Efek sesaat untuk event simulasi (uang masuk, stok habis, tempat penuh). */
  handleEvents(events: readonly SimEvent[]): void {
    for (const e of events) {
      if (e.type === 'pay' && e.amount > 0) {
        this.floatText(e.group, tr('+{amount}', { amount: formatRupiah(e.amount) }), '#ffe08a');
        this.coinBurst(e.group, Math.min(5, 1 + Math.floor(e.amount / 10_000)));
      }
      else if (e.type === 'order' && e.outcome.kind === 'left-empty') this.floatText(e.group, tr('Habis!'), '#ff8a7a');
      else if (e.type === 'walk-away' && e.reason === 'full') this.floatText(e.group, tr('Penuh!'), '#ff8a7a');
      else if (e.type === 'walk-away' && e.reason === 'impatient') this.floatText(e.group, tr('Kelamaan…'), '#ff8a7a');
      else if (e.type === 'walk-away' && e.reason === 'scared') this.floatText(e.group, tr('Takut…'), '#ff8a7a');
    }
  }

  private floatText(group: Group, text: string, color: string): void {
    const m = group.members[0];
    if (!m) return;
    const p = this.worldPos(m.x, m.y);
    const label = this.scene.add
      .text(p.x, p.y - 30, text, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '9px',
        fontStyle: 'bold',
        color,
        stroke: '#1b1220',
        strokeThickness: 3,
        resolution: 4,
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.glow + 10);
    this.scene.tweens.add({ targets: label, y: p.y - 46, alpha: 0, duration: 1400, ease: 'Sine.easeOut', onComplete: () => label.destroy() });
  }

  /** Tempat duduk di bawah kursi (jika ada): tinggi dudukan & depth tepat di atasnya. Lesehan → null. */
  private seatSupport(seat: SeatAnchor): { lift: number; depth: number } | null {
    if (this.supportCache.has(seat.id)) return this.supportCache.get(seat.id) ?? null;
    let result: { lift: number; depth: number } | null = null;
    for (const o of this.map.objects) {
      const def = objectType(o.type);
      // Bangku bawaan & objek kustom yang ditandai "bisa jadi tempat duduk".
      if (!def.seat) continue;
      const w = def.footprint.w / 16;
      const d = def.footprint.d / 16;
      const pad = 0.2;
      if (seat.x >= o.x - pad && seat.x <= o.x + w + pad && seat.y >= o.y - pad && seat.y <= o.y + d + pad) {
        result = { lift: def.seat.lift ?? SEAT_LIFT_PX, depth: objectDepth(def, o.x, o.y) + 1 };
        break;
      }
    }
    this.supportCache.set(seat.id, result);
    return result;
  }

  private readonly supportCache = new Map<string, { lift: number; depth: number } | null>();

  /** Koin kecil memantul ke atas lalu hilang saat pelanggan membayar. */
  private coinBurst(group: Group, count: number): void {
    const m = group.members[0];
    if (!m) return;
    ensureCoinTexture(this.scene);
    const p = this.worldPos(m.x, m.y);
    for (let i = 0; i < count; i++) {
      const coin = this.scene.add.image(p.x, p.y - 14, COIN_KEY).setDepth(DEPTH.glow + 9);
      const dx = (i - (count - 1) / 2) * 5 + (Math.random() - 0.5) * 3;
      this.scene.tweens.add({ targets: coin, x: p.x + dx, duration: 650, ease: 'Linear' });
      this.scene.tweens.add({
        targets: coin,
        y: p.y - 30 - Math.random() * 6,
        duration: 320,
        ease: 'Quad.easeOut',
        yoyo: true,
        delay: i * 40,
        onComplete: () => this.scene.tweens.add({ targets: coin, alpha: 0, duration: 200, onComplete: () => coin.destroy() }),
      });
    }
  }

  clear(): void {
    this.chatter?.icon.destroy();
    this.chatter = null;
    for (const v of this.members.values()) v.sprite.destroy();
    for (const v of this.bubbles.values()) {
      v.bubble.destroy();
      v.icon.destroy();
    }
    this.members.clear();
    this.bubbles.clear();
    for (const [id, v] of [...this.talks]) this.destroyTalk(id, v);
  }
}

const COIN_KEY = 'fx_coin';

/** Tekstur koin 5×5 piksel (dibuat sekali). */
function ensureCoinTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(COIN_KEY)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  g.fillStyle(0x8a5a10, 1).fillRect(1, 0, 3, 5).fillRect(0, 1, 5, 3);
  g.fillStyle(0xf6c453, 1).fillRect(1, 1, 3, 3);
  g.fillStyle(0xfff2b0, 1).fillRect(1, 1, 1, 1);
  g.generateTexture(COIN_KEY, 5, 5);
  g.destroy();
}
