import Phaser from 'phaser';
import { NPC_ANIM, TEX } from '../graphics/keys';
import { drawLeash, LEASH_COLORS, paceWalk, personMeta, spotOf, standUp } from '../graphics/people';
import { addShadow } from '../graphics/shadow';
import type { Player } from './Player';

interface Companion {
  sprite: Phaser.GameObjects.Sprite;
  shadow?: Phaser.GameObjects.Image;
  kind: number;
  x: number;
  y: number;
  /** Su lugar, detrás del jugador. */
  ox: number;
  oy: number;
}

/**
 * Perros que acompañan al paseador. Son sólo visuales: siguen al jugador
 * con un poco de retraso, atados con correas. Cuando se enredan, se cruzan.
 */
export class CompanionDogs {
  private readonly dogs: Companion[] = [];
  private readonly leash: Phaser.GameObjects.Graphics;
  /** Son de plastilina (si no, quedaron los pixelados). */
  private readonly clay: boolean;
  private clock = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly player: Player,
    count: number,
  ) {
    this.leash = scene.add.graphics();
    this.clay = personMeta(scene.textures.get(TEX.npcDog(0))) !== null;
    for (let i = 0; i < count; i++) {
      const kind = i % 4;
      const sprite = standUp(scene.add.sprite(player.x, player.y, TEX.npcDog(kind), 'walk0'), { x: 0.5, y: 1 });
      sprite.play({ key: NPC_ANIM.dog(kind), startFrame: i % 2 });
      // Los de plastilina son del tamaño que tiene un perro al lado del jugador: van más separados.
      const ox = this.clay ? -23 - i * 17 : -18 - i * 12;
      const oy = i ? 6 : -4;
      this.dogs.push({ sprite, kind, x: player.x + ox, y: player.y + oy, ox, oy, shadow: this.clay ? addShadow(scene, player.x, player.y, 1, 0.8) : undefined });
    }
  }

  update(dt: number, tangled: boolean, tint: number): void {
    this.clock += dt;
    const p = this.player;
    const dir = p.facing;
    const follow = Math.min(1, dt * 6);
    const speed = Math.hypot(p.vx, p.vy);
    this.leash.clear();
    this.leash.setDepth(p.y + 0.4);
    this.dogs.forEach((d, i) => {
      // Enredados: los perros se cruzan y dan vueltas alrededor del paseador.
      const wobble = tangled ? Math.sin(this.clock * 9 + i * 2) * 10 : 0;
      const tx = p.x + d.ox * dir + wobble;
      const ty = p.y + d.oy + (tangled ? Math.cos(this.clock * 9 + i * 2) * 4 : 0);
      d.x += (tx - d.x) * follow;
      d.y += (ty - d.y) * follow;
      d.sprite.setPosition(Math.round(d.x), Math.round(d.y)).setDepth(d.y).setFlipX(dir < 0).setTint(tint);
      d.shadow?.setPosition(Math.round(d.x), Math.round(d.y));
      this.animate(d, speed);
      const collar = spotOf(d.sprite, 'collar') ?? { x: d.x + 3 * dir, y: d.y - 7 };
      const hand = spotOf(p.sprite, 'hand') ?? { x: p.x - 4 * dir, y: p.y - p.z - 20 };
      drawLeash(this.leash, hand, collar, tangled ? 0xff5a4e : this.clay ? LEASH_COLORS[d.kind] : 0x3a2a20, this.clay ? 0.8 : 1, this.clay && !tangled ? 2 : 0);
    });
  }

  private animate(d: Companion, speed: number): void {
    const moving = speed > 10;
    const anims = d.sprite.anims;
    if (this.clay) {
      anims.play(moving ? NPC_ANIM.dog(d.kind) : NPC_ANIM.dogWag(d.kind), true);
      if (moving) paceWalk(d.sprite, speed);
      else anims.timeScale = 1;
      return;
    }
    if (moving && !anims.isPlaying) anims.resume();
    if (!moving && anims.isPlaying) anims.pause();
  }

  destroy(): void {
    this.dogs.forEach((d) => {
      d.sprite.destroy();
      d.shadow?.destroy();
    });
    this.leash.destroy();
  }
}
