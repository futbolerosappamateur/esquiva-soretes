import type Phaser from 'phaser';
import { displayScaleOf } from './renderScale';

interface Point {
  x: number;
  y: number;
}

/** Lo que dice de sí mismo el atlas de un vecino o de un perro de plastilina (scripts/gente/generar-gente.mjs). */
export interface PersonMeta {
  /** Dónde apoya los pies, en fracción del cuadro. */
  origin: Point;
  /** Cuánto avanza (u) en una vuelta de caminar. */
  cycles?: { walk?: { distance?: number } };
  /** Dónde lleva las correas, la punta de la manguera o el collar: unidades desde los pies, con y hacia arriba. */
  hand?: Point;
  nozzle?: Point;
  collar?: Point;
}

/** Los datos del dibujo de plastilina, o null si quedó el pixelado. */
export function personMeta(texture: Phaser.Textures.Texture): PersonMeta | null {
  const meta = (texture.customData as { meta?: Partial<PersonMeta> } | undefined)?.meta;
  return meta?.origin ? (meta as PersonMeta) : null;
}

/** Para a alguien en el piso, a su tamaño: el de plastilina trae su apoyo, y el pixelado usa `fallback`. */
export function standUp<T extends Phaser.GameObjects.Sprite>(sprite: T, fallback: Point): T {
  const o = personMeta(sprite.texture)?.origin ?? fallback;
  sprite.setOrigin(o.x, o.y).setScale(displayScaleOf(sprite.texture));
  return sprite;
}

/** Ajusta el ritmo del caminar a la velocidad (u/s): así los pies no patinan. La animación dura un segundo por vuelta. */
export function paceWalk(sprite: Phaser.GameObjects.Sprite, speed: number, fastest = 3): void {
  const distance = personMeta(sprite.texture)?.cycles?.walk?.distance;
  sprite.anims.timeScale = distance ? Math.min(fastest, Math.max(0.2, speed / distance)) : 1;
}

/** Dónde queda en la pantalla un punto del dibujo (la mano, el collar), según para dónde mira. */
export function spotOf(sprite: Phaser.GameObjects.Sprite, name: 'hand' | 'nozzle' | 'collar'): Point | null {
  const p = personMeta(sprite.texture)?.[name];
  return p ? { x: sprite.x + (sprite.flipX ? -p.x : p.x), y: sprite.y - p.y } : null;
}

/** Una correa: del collar a la mano, con la panza que le da el peso. */
export function drawLeash(g: Phaser.GameObjects.Graphics, hand: Point, collar: Point, color: number, thick: number, sag = 3.5): void {
  const steps = 10;
  g.lineStyle(thick, color, 1);
  g.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = hand.x + (collar.x - hand.x) * t;
    const y = hand.y + (collar.y - hand.y) * t + sag * 4 * t * (1 - t);
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.strokePath();
}

/** El color de la correa de cada perro (el de su collar), en el orden de DOG_KINDS. */
export const LEASH_COLORS = [0xc4507a, 0xb8342e, 0x2f6fae, 0x3d8a4a];
