import Phaser from 'phaser';
import { LAYOUT } from '../config/constants';
import type { WalkerLook } from '../data/people';
import { NPC_ANIM, TEX } from '../graphics/keys';
import { drawLeash, LEASH_COLORS, paceWalk, personMeta, spotOf, standUp } from '../graphics/people';
import { addShadow } from '../graphics/shadow';
import { NPC_FRAME, WALKER_HAND } from '../graphics/textures/npcTextures';
import type { NpcPlacement } from '../world/LevelLayout';

const SPEEDS = { walker: 22, lady: 13, tourist: 17 } as const;

/** Cuánto ocupa a lo largo cada perro de plastilina (u), en el orden de DOG_KINDS: van uno detrás del otro. */
const DOG_ROOM = [13, 18, 22, 22];

interface Dog {
  sprite: Phaser.GameObjects.Sprite;
  shadow?: Phaser.GameObjects.Image;
  kind: number;
  /** A qué distancia del paseador va. */
  ahead: number;
}

/**
 * Peatón decorativo que camina por detrás de la zona jugable
 * (el paseador lleva a sus perros con correa).
 */
export class Npc {
  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow?: Phaser.GameObjects.Image;
  private readonly dogs: Dog[] = [];
  private readonly leash?: Phaser.GameObjects.Graphics;
  /** Es de plastilina (si no, quedó el pixelado). */
  private readonly clay: boolean;
  private x: number;
  private dir: 1 | -1;
  private readonly speed: number;
  private visible = true;

  constructor(
    scene: Phaser.Scene,
    private readonly placement: NpcPlacement,
    /** Quién es (world/crowdLooks). Si no llegó su dibujo de plastilina, el pixelado de su tipo. */
    wanted: WalkerLook = placement.kind,
  ) {
    const look = scene.textures.exists(TEX.npc(wanted)) ? wanted : placement.kind;
    this.x = placement.x;
    this.dir = placement.dir;
    this.speed = SPEEDS[placement.kind];
    const y = LAYOUT.npcLaneY;
    this.sprite = standUp(scene.add.sprite(this.x, y, TEX.npc(look), 'walk0'), { x: 0.5, y: (NPC_FRAME.groundY + 1) / NPC_FRAME.h }).setDepth(y);
    this.clay = personMeta(this.sprite.texture) !== null;
    this.sprite.play({ key: NPC_ANIM.walk(look), startFrame: Phaser.Math.Between(0, 1) });
    paceWalk(this.sprite, this.speed);
    this.sprite.setFlipX(this.dir < 0);
    if (this.clay) this.shadow = addShadow(scene, this.x, y);

    if (placement.kind === 'walker') {
      this.leash = scene.add.graphics().setDepth(y + 1);
      let ahead = 22;
      placement.dogs.forEach((kind, i) => {
        const dogY = y + 1 + (i % 3);
        const dog = standUp(scene.add.sprite(this.x, dogY, TEX.npcDog(kind), 'walk0'), { x: 0.5, y: 1 }).setDepth(dogY);
        dog.play({ key: NPC_ANIM.dog(kind), startFrame: i % 2 });
        paceWalk(dog, this.speed);
        dog.setFlipX(this.dir < 0);
        // Se superponen un poco: van al lado, no en fila india.
        const room = DOG_ROOM[kind];
        ahead += room * 0.45;
        this.dogs.push({ sprite: dog, kind, ahead: this.clay ? ahead : 16 + i * 9, shadow: this.clay ? addShadow(scene, this.x, dogY, (room + 3) / 18, 0.8) : undefined });
        ahead += room * 0.32;
      });
    }
  }

  /** Camina por su cuadra y da la vuelta en las esquinas (nunca cruza la calle). */
  update(dt: number): void {
    this.x += this.dir * this.speed * dt;
    if (this.x < this.placement.minX && this.dir < 0) this.turn(1);
    else if (this.x > this.placement.maxX && this.dir > 0) this.turn(-1);
    const rx = Math.round(this.x);
    this.sprite.x = rx;
    this.shadow?.setX(rx);
    if (this.dogs.length > 0 && this.leash) {
      this.leash.clear();
      if (!this.visible) return;
      const hand = spotOf(this.sprite, 'hand') ?? {
        x: rx + (WALKER_HAND.x - NPC_FRAME.w / 2) * this.dir,
        y: this.sprite.y - (NPC_FRAME.groundY + 1 - WALKER_HAND.y),
      };
      this.dogs.forEach((dog, i) => {
        const { sprite } = dog;
        const offset = dog.ahead + Math.sin(this.x * 0.15 + i) * 1.5;
        sprite.x = Math.round(rx + offset * this.dir);
        dog.shadow?.setX(sprite.x);
        const collar = spotOf(sprite, 'collar') ?? { x: sprite.x + 3 * this.dir, y: sprite.y - sprite.height + 3 };
        drawLeash(this.leash!, hand, collar, this.clay ? LEASH_COLORS[dog.kind] : 0x3a2a20, this.clay ? 0.8 : 1, this.clay ? 2.5 : 0);
      });
    }
  }

  private turn(dir: 1 | -1): void {
    this.dir = dir;
    this.sprite.setFlipX(dir < 0);
    this.dogs.forEach((d) => d.sprite.setFlipX(dir < 0));
  }

  setTint(tint: number): void {
    this.sprite.setTint(tint);
    this.dogs.forEach((d) => d.sprite.setTint(tint));
  }

  /** Pasea perros (para que ladren si pasa algo raro por la calle). */
  get hasDogs(): boolean {
    return this.dogs.length > 0;
  }

  get posX(): number {
    return this.x;
  }

  setVisible(v: boolean): void {
    this.visible = v;
    this.sprite.setVisible(v);
    this.shadow?.setVisible(v);
    this.dogs.forEach((d) => {
      d.sprite.setVisible(v);
      d.shadow?.setVisible(v);
    });
    this.leash?.setVisible(v);
  }

  destroy(): void {
    this.sprite.destroy();
    this.shadow?.destroy();
    this.dogs.forEach((d) => {
      d.sprite.destroy();
      d.shadow?.destroy();
    });
    this.leash?.destroy();
  }

  get kind(): NpcPlacement['kind'] {
    return this.placement.kind;
  }
}
