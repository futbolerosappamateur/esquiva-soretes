import type Phaser from 'phaser';
import { DEPTH, GAME_WIDTH } from '../config/constants';
import { displayScaleOf } from '../graphics/renderScale';
import { inPuddle, type PuddlePlacement } from '../world/rain';

/** Lo que los charcos necesitan de quien juega. */
export interface PuddleWalker {
  x: number;
  y: number;
  vx: number;
  vy: number;
  onGround: boolean;
  slip: (seconds: number, decel: number) => void;
}

/** Los charcos del nivel, de agua o congelados: se dibujan los que se ven y hacen patinar a quien los pisa. */
export class Puddles {
  /** Los que se ven ahora. */
  near: PuddlePlacement[] = [];
  private readonly all: { img: Phaser.GameObjects.Image; at: PuddlePlacement }[];
  private inside: PuddlePlacement | null = null;
  private stepIn = 0;

  constructor(
    scene: Phaser.Scene,
    texture: string,
    puddles: readonly PuddlePlacement[],
    private readonly slide: { time: number; decel: number },
    /** Cada cuánto salta algo mientras se camina adentro (s). */
    private readonly every: number,
  ) {
    const unit = displayScaleOf(scene.textures.get(texture));
    this.all = puddles.map((at) => ({ at, img: scene.add.image(at.x, at.y, texture, `charco${at.kind}`).setScale(unit).setFlipX(at.flip).setDepth(DEPTH.groundDecal - 1).setVisible(false) }));
  }

  /** ¿Hay un charco a menos de `range` u por delante? */
  ahead(x: number, range: number): boolean {
    return this.all.some(({ at }) => at.x > x && at.x < x + range);
  }

  /** Devuelve si en este cuadro corresponde una salpicadura (al entrar y cada tanto, si se mueve). */
  update(dt: number, left: number, w: PuddleWalker, immune: boolean): boolean {
    this.near = [];
    for (const { img, at } of this.all) {
      const seen = at.x > left - 40 && at.x < left + GAME_WIDTH + 40;
      img.setVisible(seen);
      if (seen) this.near.push(at);
    }
    const at = w.onGround ? (this.near.find((p) => inPuddle(p, w.x, w.y)) ?? null) : null;
    this.stepIn -= dt;
    if (at && !immune) w.slip(this.slide.time, this.slide.decel);
    if (at && at !== this.inside) this.stepIn = 0;
    this.inside = at;
    if (!at || this.stepIn > 0 || Math.hypot(w.vx, w.vy) <= 12) return false;
    this.stepIn = this.every;
    return true;
  }

  destroy(): void {
    for (const { img } of this.all) img.destroy();
  }
}
