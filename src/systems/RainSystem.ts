import type Phaser from 'phaser';
import { audio } from '../audio/AudioManager';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, LAYOUT } from '../config/constants';
import { TEX } from '../graphics/keys';
import { displayScaleOf } from '../graphics/renderScale';
import { DROP_LAYERS, dropAt, inPuddle, RAIN, type DropLayer, type PuddlePlacement } from '../world/rain';

/** Lo que la lluvia necesita de quien juega. */
export interface RainWalker {
  x: number;
  y: number;
  vx: number;
  vy: number;
  onGround: boolean;
  slip: (seconds: number, decel: number) => void;
}

interface Splash {
  img: Phaser.GameObjects.Image;
  t: number;
  life: number;
  frame: 'salpica' | 'onda' | 'chapuzon';
}

const SPLASHES = 34;
const STEPS = 6;
const SPLASH_FRAMES = 4;

/**
 * La lluvia del nivel: las gotas en tres capas, las salpicaduras, los charcos (que hacen patinar) y,
 * cada tanto, un refusilo suave con su trueno. Todo es ambiente menos los charcos, que vienen en el
 * nivel (world/rain.ts).
 */
export class RainSystem {
  private clock = 0;
  private readonly drops: { img: Phaser.GameObjects.Image; layer: DropLayer; i: number }[] = [];
  private readonly splashes: Splash[] = [];
  private readonly steps: Splash[] = [];
  private readonly puddles: { img: Phaser.GameObjects.Image; at: PuddlePlacement }[];
  private readonly flash: Phaser.GameObjects.Rectangle;
  private flashAt: number = RAIN.thunder.first;
  private thunderAt = Infinity;
  private wet: PuddlePlacement | null = null;
  private stepIn = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    puddles: readonly PuddlePlacement[],
  ) {
    const unit = displayScaleOf(scene.textures.get(TEX.rain));
    const add = (frame: string) => scene.add.image(0, 0, TEX.rain, frame).setScale(unit);
    for (const layer of DROP_LAYERS) {
      for (let i = 0; i < layer.count; i++) {
        const img = add('gota').setScale(unit * layer.scale).setAlpha(layer.alpha).setScrollFactor(0);
        img.setRotation(-Math.atan(RAIN.slant)).setDepth(layer.front ? DEPTH.foreground + 50 : DEPTH.facadeDecor + 1);
        this.drops.push({ img, layer, i });
      }
    }
    this.puddles = puddles.map((at) => ({ at, img: add(`charco${at.kind}`).setPosition(at.x, at.y).setFlipX(at.flip).setDepth(DEPTH.groundDecal - 1).setVisible(false) }));
    for (let i = 0; i < SPLASHES; i++) this.splashes.push({ img: add('salpica0').setVisible(false), t: -i * 0.03, life: 0, frame: 'salpica' });
    for (let i = 0; i < STEPS; i++) this.steps.push({ img: add('chapuzon0').setVisible(false), t: 1, life: 0, frame: 'chapuzon' });
    // El refusilo se ve en el cielo, detrás de las casas: aclara despacio, sin destellos.
    this.flash = scene.add.rectangle(0, 0, GAME_WIDTH, LAYOUT.facadeBaseY, 0xf2f6ff).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.skyline + 1).setAlpha(0);
    audio.setRain(true);
  }

  update(dt: number, left: number, walker: RainWalker, immune: boolean): void {
    this.clock += dt;
    for (const { img, layer, i } of this.drops) {
      const { x, y } = dropAt(layer, i, this.clock, left);
      img.setPosition(x, y);
    }
    const near: PuddlePlacement[] = [];
    for (const { img, at } of this.puddles) {
      const seen = at.x > left - 40 && at.x < left + GAME_WIDTH + 40;
      img.setVisible(seen);
      if (seen) near.push(at);
    }
    this.splashes.forEach((s, i) => {
      if (this.play(s, dt)) return;
      // La mitad cae adentro de los charcos que se ven, y hace ondas.
      const p = i % 2 && near.length > 0 ? near[Math.floor(Math.random() * near.length)] : null;
      const { rx, ry } = p ? RAIN.sizes[p.kind] : { rx: 0, ry: 0 };
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 0.6;
      if (p) this.start(s, 'onda', p.x + rx * r * Math.cos(a), p.y + ry * r * Math.sin(a), 0.5);
      else this.start(s, 'salpica', left + Math.random() * GAME_WIDTH, LAYOUT.sidewalkTop + 4 + Math.random() * (GAME_HEIGHT - LAYOUT.sidewalkTop - 8), 0.28);
      s.img.setDepth(DEPTH.groundDecal + 5);
    });
    for (const s of this.steps) this.play(s, dt);
    this.wade(dt, near, walker, immune);
    this.storm();
  }

  /** ¿Hay un charco a menos de `range` u por delante? */
  puddleAhead(x: number, range: number): boolean {
    return this.puddles.some(({ at }) => at.x > x && at.x < x + range);
  }

  /** Pasar por un charco: salpica y, sin botas, patina. */
  private wade(dt: number, near: readonly PuddlePlacement[], w: RainWalker, immune: boolean): void {
    const at = w.onGround ? (near.find((p) => inPuddle(p, w.x, w.y)) ?? null) : null;
    this.stepIn -= dt;
    if (at) {
      if (!immune) w.slip(RAIN.slipTime, RAIN.slipDecel);
      if (at !== this.wet) this.stepIn = 0;
      if (this.stepIn <= 0 && Math.hypot(w.vx, w.vy) > 12) {
        this.stepIn = 0.24;
        const s = this.steps.find((k) => k.t >= k.life) ?? this.steps[0];
        this.start(s, 'chapuzon', w.x, w.y + 1, 0.34);
        s.img.setDepth(w.y + 0.5);
        audio.play('splash');
      }
    }
    this.wet = at;
  }

  private storm(): void {
    if (this.clock >= this.flashAt) {
      const [min, max] = RAIN.thunder.every;
      this.thunderAt = this.flashAt + RAIN.thunder.delay;
      this.flashAt = this.clock + min + Math.random() * (max - min);
      this.flash.setAlpha(0.01);
      this.scene.tweens.add({ targets: this.flash, alpha: 0.4, duration: 160, yoyo: true, hold: 60, ease: 'Sine.easeInOut', onComplete: () => this.flash.setAlpha(0) });
    }
    if (this.clock >= this.thunderAt) {
      this.thunderAt = Infinity;
      audio.play('thunder');
    }
  }

  private start(s: Splash, frame: Splash['frame'], x: number, y: number, life: number): void {
    Object.assign(s, { t: 0, life, frame });
    s.img.setPosition(x, y).setFrame(`${frame}0`).setVisible(true);
  }

  /** Avanza una salpicadura. Devuelve si sigue (o si todavía no le toca). */
  private play(s: Splash, dt: number): boolean {
    s.t += dt;
    if (s.t < 0) return true;
    if (s.t >= s.life) {
      s.img.setVisible(false);
      return false;
    }
    s.img.setFrame(`${s.frame}${Math.min(SPLASH_FRAMES - 1, Math.floor((s.t / s.life) * SPLASH_FRAMES))}`);
    return true;
  }

  destroy(): void {
    audio.setRain(false);
    for (const { img } of [...this.drops, ...this.splashes, ...this.steps, ...this.puddles]) img.destroy();
    this.flash.destroy();
  }
}
