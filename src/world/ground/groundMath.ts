import { LAYOUT } from '../../config/constants';
import { CROSS_STREET_WIDTH } from '../LevelGenerator';
import type { LevelLayout } from '../LevelLayout';

/**
 * Cuentas del piso de plastilina (sin Phaser, para probarlas). El dibujo de la
 * vereda y el de la calle se repiten cada GROUND_PERIOD unidades. La vereda
 * vuelve a empezar en cada cuadra, igual que la grilla con la que el nivel
 * ubica las baldosas flojas, las tapas y los remiendos (world/patterns.ts):
 * así caen justo sobre una baldosa del dibujo en todas las cuadras.
 */

/** Ancho repetible de los dibujos (20 baldosas) y columnas de más que traen a la derecha. */
export const GROUND_PERIOD = 320;
/** Cada tramo se mete esto debajo del siguiente (y de la esquina), para que no se vea una línea entre los dos. */
export const GROUND_LAP = 2;
/** Dónde empieza el dibujo de la calle: las primeras unidades quedan tapadas por el cordón. */
export const STREET_LAP = 2;

/** Un tramo de piso: de x0 a x1, con el dibujo contado desde `anchor`. */
export interface GroundSpan {
  anchor: number;
  x0: number;
  x1: number;
}

/** Una repetición del dibujo: se ubica en x y se ve de `from` a `to` (contado desde x). */
export interface GroundPiece {
  x: number;
  from: number;
  to: number;
}

/** Vereda de cada cuadra (entre esquina y esquina) y la que asoma del otro lado de la última calle. */
export function sidewalkSpans(layout: Pick<LevelLayout, 'blocks' | 'crossings' | 'crossStreetX' | 'worldWidth'>): GroundSpan[] {
  const spans = layout.blocks.map((b, i) => ({
    anchor: b.startX,
    x0: i === 0 ? b.startX : b.startX - GROUND_LAP,
    x1: (layout.crossings[i]?.x0 ?? layout.crossStreetX) + GROUND_LAP,
  }));
  const after = layout.crossStreetX + CROSS_STREET_WIDTH;
  return [...spans, { anchor: after, x0: after - GROUND_LAP, x1: layout.worldWidth }];
}

/** Detalles que ocupan una baldosa entera. */
const WHOLE_TILE_DECALS = ['cover', 'patch', 'hole'];

/**
 * Dónde se dibuja un detalle del piso. El nivel acomoda los que ocupan una
 * baldosa a una grilla que cuenta desde el comienzo del nivel; desde la segunda
 * cuadra esa grilla no es la del dibujo, así que van a la baldosa que pisan.
 */
export function decalX(frame: string | undefined, x: number, sidewalk: readonly GroundSpan[]): number {
  if (!frame || !WHOLE_TILE_DECALS.includes(frame)) return x;
  const span = sidewalk.find((s) => x >= s.x0 && x < s.x1);
  return span ? span.anchor + (Math.floor((x - span.anchor) / LAYOUT.tileW) + 0.5) * LAYOUT.tileW : x;
}

/** Las repeticiones que cubren un tramo, de izquierda a derecha (cada una va por encima de la anterior). */
export function groundPieces(span: GroundSpan): GroundPiece[] {
  const pieces: GroundPiece[] = [];
  const first = Math.floor((span.x0 - span.anchor) / GROUND_PERIOD);
  for (let k = first; span.anchor + k * GROUND_PERIOD < span.x1; k++) {
    const x = span.anchor + k * GROUND_PERIOD;
    pieces.push({ x, from: Math.max(0, span.x0 - x), to: Math.min(GROUND_PERIOD + GROUND_LAP, span.x1 - x) });
  }
  return pieces;
}
