import { CLAY_TREES, spotHash, URBAN_ART, type UrbanArt } from '../data/urban';
import { OBSTACLE_TYPES, variantOf } from '../entities/obstacles/ObstacleTypes';
import type { LevelLayout, PropPlacement } from './LevelLayout';

/**
 * Qué árbol de plastilina va en cada lugar (sin gráficos: se prueba).
 *
 * Los árboles de plastilina son más grandes que los provisionales: con el
 * tronco más ancho y la copa más baja podrían tapar un sorete, una moneda o la
 * basura de la misión que el nivel puso cerca. El lugar del árbol y su
 * colisión no cambian (el nivel es el mismo); lo que se elige es el dibujo:
 * entre los cuatro modelos y tres tamaños, el primero que no tape nada.
 */

export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface ClayTreeChoice {
  id: string;
  /** Multiplica el tamaño del dibujo (los más grandes tienen la copa más alta). */
  scale: number;
  flip: boolean;
  /** Franjas del dibujo que tapan algo (0: nada). */
  overlap: number;
}

/** Tamaños que se prueban, de menor a mayor. */
export const TREE_SCALES = [1, 1.12, 1.25];

/** Lo que el nivel pone en la vereda y se tiene que ver: soretes, baldosas flojas, monedas y la misión. */
export function visibleBoxes(layout: LevelLayout): Box[] {
  const boxes: Box[] = [];
  for (const o of layout.obstacles) {
    const fp = variantOf(o.type, o.variant).footprint;
    const h = o.type === 'giant' ? 26 : OBSTACLE_TYPES[o.type].layer === 'decal' ? 8 : 14;
    boxes.push({ x0: o.x - fp.w / 2 - 2, x1: o.x + fp.w / 2 + 2, y0: o.y - h, y1: o.y + fp.h / 2 + 1 });
  }
  for (const c of layout.coins) boxes.push({ x0: c.x - 5, x1: c.x + 5, y0: c.y - 14, y1: c.y + 1 });
  for (const it of layout.mission?.items ?? []) boxes.push({ x0: it.x - 7, x1: it.x + 7, y0: it.y - 12, y1: it.y + 2 });
  return boxes;
}

/** Cuántas franjas opacas del árbol (dibujado en x, y) se cruzan con alguna caja. */
export function treeOverlap(art: UrbanArt, scale: number, flip: boolean, x: number, y: number, boxes: readonly Box[]): number {
  const rows = art.rows ?? [];
  const s = scale / art.ppu;
  let n = 0;
  for (const [ry, l, r] of rows) {
    // Las franjas de 3 px del dibujo, en coordenadas del mundo.
    const y0 = y + (ry - art.foot.y) * s;
    const y1 = y0 + 3 * s;
    const a = flip ? art.foot.x - r : l - art.foot.x;
    const b = flip ? art.foot.x - l : r - art.foot.x;
    const x0 = x + a * s;
    const x1 = x + b * s;
    for (const box of boxes) {
      if (box.y1 > y0 && box.y0 < y1 && box.x1 > x0 && box.x0 < x1) {
        n++;
        break;
      }
    }
  }
  return n;
}

/**
 * El árbol para un lugar: primero el modelo que le toca por su posición (así
 * varían), y si tapa algo, los otros y los tamaños más grandes. Si ninguno
 * queda libre, el que menos tapa.
 */
export function chooseClayTree(p: PropPlacement, boxes: readonly Box[]): ClayTreeChoice {
  const h = spotHash(p.x, p.y);
  const first = (p.variant + h) % CLAY_TREES.length;
  const flip = (h >>> 3) % 2 === 1;
  // Sólo importan las cajas cerca (las copas miden hasta ~100 unidades de ancho a cada lado).
  const near = boxes.filter((b) => b.x1 > p.x - 130 && b.x0 < p.x + 130 && b.y0 < p.y);
  let best: ClayTreeChoice | null = null;
  for (const scale of TREE_SCALES) {
    for (let k = 0; k < CLAY_TREES.length; k++) {
      const id = CLAY_TREES[(first + k) % CLAY_TREES.length];
      const art = URBAN_ART[id];
      if (!art) continue;
      const overlap = treeOverlap(art, scale, flip, p.x, p.y, near);
      if (overlap === 0) return { id, scale, flip, overlap };
      if (!best || overlap < best.overlap) best = { id, scale, flip, overlap };
    }
  }
  return best ?? { id: CLAY_TREES[first], scale: 1, flip, overlap: 0 };
}
