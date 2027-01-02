import type Phaser from 'phaser';
import { audio } from '../audio/AudioManager';
import { DEPTH, GAME_WIDTH } from '../config/constants';
import { TEX } from '../graphics/keys';
import { displayScaleOf } from '../graphics/renderScale';
import type { PuddlePlacement } from '../world/rain';
import { flakeAt, WINTER } from '../world/winter';
import { Puddles, type PuddleWalker } from './Puddles';

/** La boca de alguien, para el vaho: se pregunta en cada cuadro, así la nubecita lo acompaña. */
export type Breather = () => Mouth;
export interface Mouth {
  x: number;
  y: number;
  dir: number;
  depth: number;
}

const FRAMES = 4;

/** El invierno del nivel: los charcos congelados (que hacen patinar más que el agua), el vaho y, en algunos barrios, la nevada. */
export class WinterSystem {
  private clock = 0;
  private readonly unit: number;
  private readonly puddles: Puddles;
  private readonly flakes: Phaser.GameObjects.Image[] = [];
  private readonly puffs: { img: Phaser.GameObjects.Image; t: number; from: Breather | null }[] = [];
  private breathIn = 1;

  constructor(scene: Phaser.Scene, puddles: readonly PuddlePlacement[], snow: boolean) {
    this.unit = displayScaleOf(scene.textures.get(TEX.winter));
    this.puddles = new Puddles(scene, TEX.winter, puddles, WINTER.slide, 0.5);
    for (let i = 0; i < WINTER.breath.pool; i++) this.puffs.push({ img: scene.add.image(0, 0, TEX.winter, 'vaho0').setScale(this.unit).setVisible(false), t: WINTER.breath.life, from: null });
    if (snow) for (let i = 0; i < WINTER.flakes; i++) this.flakes.push(scene.add.image(0, 0, TEX.winter, 'copo').setScrollFactor(0).setDepth(DEPTH.foreground + 50).setAlpha(0.9));
  }

  puddleAhead(x: number, range: number): boolean {
    return this.puddles.ahead(x, range);
  }

  /** `mouths`: la de quien juega y las de la gente que se ve. */
  update(dt: number, left: number, walker: PuddleWalker, immune: boolean, mouths: () => Breather[]): void {
    this.clock += dt;
    if (this.puddles.update(dt, left, walker, immune)) audio.play('ice');
    this.flakes.forEach((img, i) => {
      const { x, y, size } = flakeAt(i, this.clock, left);
      img.setPosition(x, y).setScale(this.unit * size);
    });
    this.breathe(dt, left, mouths);
  }

  private breathe(dt: number, left: number, mouths: () => Breather[]): void {
    const { every, life } = WINTER.breath;
    this.breathIn -= dt;
    if (this.breathIn <= 0) {
      this.breathIn = every;
      const free = this.puffs.filter((p) => p.t >= life);
      mouths()
        .filter((m) => m().x > left && m().x < left + GAME_WIDTH)
        .forEach((m, i) => {
          const p = free[i];
          if (!p) return;
          // No respiran todos a la vez.
          p.t = -i * 0.27;
          p.from = m;
        });
    }
    for (const p of this.puffs) {
      if (p.t >= life) continue;
      p.t += dt;
      p.img.setVisible(p.t >= 0 && p.t < life);
      if (p.t < 0 || !p.from) continue;
      const m = p.from();
      p.img.setPosition(m.x + m.dir * 9 * p.t, m.y - 5 * p.t).setDepth(m.depth + 0.02).setFlipX(m.dir < 0);
      p.img.setFrame(`vaho${Math.min(FRAMES - 1, Math.floor((p.t / life) * FRAMES))}`);
    }
  }

  destroy(): void {
    this.puddles.destroy();
    for (const img of this.flakes) img.destroy();
    for (const { img } of this.puffs) img.destroy();
  }
}
