import Phaser from 'phaser';
import { ANIMAL_ART, ANIMAL_PPU } from '../data/animals';
import { ANIM } from '../graphics/animations';
import { TEX } from '../graphics/keys';
import { addShadow } from '../graphics/shadow';

const CLAY = ANIMAL_ART.paloma;
const CLAY_ANIM = { peck: 'paloma-picotea', fly: 'paloma-vuela' } as const;
const SHADOW_ALPHA = 0.22;

/** ¿Ya bajó la paloma de plastilina de los niveles? La primera vez, arma sus dos animaciones. */
function hasClayPigeon(scene: Phaser.Scene): boolean {
  if (!scene.textures.exists(CLAY.key)) return false;
  if (!scene.anims.exists(CLAY_ANIM.peck)) {
    const { quieto, picotear, volar } = CLAY.anims;
    const make = (key: string, frames: string[], frameRate: number) =>
      scene.anims.create({ key, frames: frames.map((frame) => ({ key: CLAY.key, frame })), frameRate, repeat: -1 });
    // Dos picotazos y vuelve a mirar.
    make(CLAY_ANIM.peck, [...picotear.frames, ...picotear.frames.slice(1), ...quieto.frames], picotear.fps);
    make(CLAY_ANIM.fly, volar.frames, volar.fps);
  }
  return true;
}

/**
 * Paloma decorativa: picotea y sale volando cuando alguien se acerca. Es la de la vereda del menú,
 * con el dibujo de plastilina de los niveles (donde las palomas las maneja AnimalSystem); si no bajó, la provisional.
 */
export class Pigeon {
  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow?: Phaser.GameObjects.Image;
  private readonly clay: boolean;
  private flying = false;
  private z = 0;
  private vx = 0;
  private vz = 0;
  private time = 0;
  alive = true;

  constructor(
    scene: Phaser.Scene,
    private x: number,
    private readonly y: number,
  ) {
    this.clay = hasClayPigeon(scene);
    if (this.clay) {
      const { anchor, canvas } = CLAY;
      this.shadow = addShadow(scene, x, y, 0.66, 0.7).setAlpha(SHADOW_ALPHA);
      this.sprite = scene.add.sprite(x, y, CLAY.key, CLAY.anims.quieto.frames[0]).setOrigin(anchor.x / canvas.w, anchor.y / canvas.h).setScale(1 / ANIMAL_PPU);
      this.sprite.play({ key: CLAY_ANIM.peck, delay: Phaser.Math.Between(0, 2200), repeatDelay: Phaser.Math.Between(900, 2600) });
    } else {
      this.sprite = scene.add.sprite(x, y, TEX.pigeon, 'peck0').setOrigin(0.5, 1);
      this.sprite.play({ key: ANIM.pigeonPeck, startFrame: Phaser.Math.Between(0, 7) });
    }
    this.sprite.setDepth(y);
    this.sprite.setFlipX(Math.random() < 0.5);
  }

  /** Sale volando, alejándose de x (un auto que pasa como una flecha, un dinosaurio...). Devuelve si se espantó. */
  scare(fromX: number): boolean {
    if (!this.alive || this.flying) return false;
    this.flying = true;
    const away = this.x >= fromX ? 1 : -1;
    this.vx = away * Phaser.Math.Between(55, 85);
    this.vz = Phaser.Math.Between(60, 90);
    this.sprite.setFlipX(away < 0);
    this.sprite.play(this.clay ? CLAY_ANIM.fly : ANIM.pigeonFly);
    return true;
  }

  /** Devuelve true si en este cuadro se espantó (para el sonido de aleteo). */
  update(dt: number, threatX: number, threatY: number): boolean {
    if (!this.alive) return false;
    let scared = false;
    if (!this.flying) {
      if (Math.abs(threatX - this.x) < 46 && Math.abs(threatY - this.y) < 30) scared = this.scare(threatX);
    } else {
      this.time += dt;
      this.x += this.vx * dt;
      this.vz += 30 * dt;
      this.z += this.vz * dt;
      if (this.time > 1.2) this.sprite.setAlpha(Math.max(0, 1 - (this.time - 1.2) / 0.6));
      if (this.time > 1.8) {
        this.destroy();
        return scared;
      }
    }
    if (this.clay) this.sprite.setPosition(this.x, this.y - this.z);
    else this.sprite.setPosition(Math.round(this.x), Math.round(this.y - this.z));
    // La sombra queda en el piso y se borra a medida que sube.
    this.shadow?.setPosition(this.x, this.y).setAlpha(SHADOW_ALPHA * Math.max(0, 1 - this.z / 60));
    return scared;
  }

  setVisible(v: boolean): void {
    if (!this.alive) return;
    this.sprite.setVisible(v);
    this.shadow?.setVisible(v);
  }

  get posX(): number {
    return this.x;
  }

  destroy(): void {
    if (this.alive) {
      this.sprite.destroy();
      this.shadow?.destroy();
    }
    this.alive = false;
  }

  setTint(tint: number): void {
    this.sprite.setTint(tint);
  }
}
