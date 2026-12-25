import type Phaser from 'phaser';
import { displayScaleOf } from './renderScale';

interface Point {
  x: number;
  y: number;
}

/** Los puntos del dibujo que usa el juego: dónde lleva las correas, la punta de la manguera, el collar y la boca. */
export type Spot = 'hand' | 'nozzle' | 'collar' | 'mouth';

/**
 * Lo que dice de sí mismo el atlas de alguien de plastilina: un vecino o un perro
 * (scripts/gente/generar-gente.mjs) o un personaje que se juega (generar-personajes.mjs).
 * Los puntos van en unidades desde los pies, con y hacia arriba.
 */
export interface PersonMeta extends Partial<Record<Spot, Point>> {
  /** Dónde apoya los pies, en fracción del cuadro. */
  origin: Point;
  /** Cuánto avanza (u) en una vuelta de caminar. */
  cycles?: { walk?: { distance?: number } };
  /** Los puntos que cambian de lugar en cada cuadro (la mano del paseador): cuadro → puntos. */
  spots?: Record<string, Partial<Record<Spot, Point>>>;
}

/** Los datos del dibujo de plastilina, o null si quedó el pixelado. */
export function personMeta(texture: Phaser.Textures.Texture): PersonMeta | null {
  const meta = (texture.customData as { meta?: Partial<PersonMeta> } | undefined)?.meta;
  return meta?.origin ? (meta as PersonMeta) : null;
}

/** Para a alguien en el piso, a su tamaño (por `base`): el de plastilina trae su apoyo, y el pixelado usa `fallback`. */
export function standUp<T extends Phaser.GameObjects.Sprite>(sprite: T, fallback: Point, base = 1): T {
  const o = personMeta(sprite.texture)?.origin ?? fallback;
  sprite.setOrigin(o.x, o.y).setScale(base * displayScaleOf(sprite.texture));
  return sprite;
}

/** Alto (u) de alguien parado, de los pies a la punta de la gorra, si su atlas trae los cuadros recortados (o null). */
export function heightOf(texture: Phaser.Textures.Texture, frame: string): number | null {
  const meta = personMeta(texture);
  if (!meta || !texture.has(frame)) return null;
  const f = texture.get(frame);
  return f.trimmed ? (meta.origin.y * f.realHeight - f.y) * displayScaleOf(texture) : null;
}

/** Ajusta el ritmo del caminar a la velocidad (u/s): así los pies no patinan. La animación dura un segundo por vuelta. */
export function paceWalk(sprite: Phaser.GameObjects.Sprite, speed: number, fastest = 3): void {
  const distance = personMeta(sprite.texture)?.cycles?.walk?.distance;
  sprite.anims.timeScale = distance ? Math.min(fastest, Math.max(0.2, speed / distance)) : 1;
}

/** Dónde queda en la pantalla un punto del dibujo (la mano, el collar), según el cuadro y para dónde mira. */
export function spotOf(sprite: Phaser.GameObjects.Sprite, name: Spot): Point | null {
  const meta = personMeta(sprite.texture);
  const p = meta?.spots?.[sprite.frame.name]?.[name] ?? meta?.[name];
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
