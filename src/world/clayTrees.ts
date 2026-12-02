import { RNG } from '../core/rng';
import { ANIMATED_TREES, EVENT_TREES, TREE_TUNING, WIND_TREES } from '../data/trees';
import { CLAY_TREES, spotHash, URBAN_ART } from '../data/urban';
import { OBSTACLE_TYPES, variantOf } from '../entities/obstacles/ObstacleTypes';
import type { LevelLayout, PropPlacement } from './LevelLayout';

/**
 * Qué árbol de plastilina va en cada lugar (sin gráficos: se prueba).
 *
 * Los árboles de plastilina son más grandes que los provisionales: con el
 * tronco más ancho y la copa más baja podrían tapar un sorete, una moneda o la
 * basura de la misión que el nivel puso cerca. El lugar del árbol y su
 * colisión no cambian (el nivel es el mismo); lo que se elige es el dibujo:
 * entre los modelos y tres tamaños, el primero que no tape nada.
 *
 * Los árboles animados (data/trees) entran igual: cada nivel elige unos pocos
 * dibujos con brisa, que reemplazan a su gemelo quieto (o se suman, si no lo
 * tienen), y a veces un árbol con evento. Los demás dibujos siguen quietos.
 */

/** Lo que hace falta de un dibujo para saber qué tapa (los quietos y los animados lo tienen). */
export interface TreeShape {
  ppu: number;
  foot: { x: number; y: number };
  rows?: [number, number, number][];
}

/** El dibujo de un árbol, quieto (data/urban) o animado (data/trees). */
export function treeShapeOf(id: string): TreeShape | undefined {
  return URBAN_ART[id] ?? ANIMATED_TREES[id];
}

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
export function treeOverlap(art: TreeShape, scale: number, flip: boolean, x: number, y: number, boxes: readonly Box[]): number {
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

/** Sólo importan las cajas cerca (las copas miden hasta ~110 unidades de ancho a cada lado). */
function boxesNear(p: PropPlacement, boxes: readonly Box[]): Box[] {
  return boxes.filter((b) => b.x1 > p.x - 130 && b.x0 < p.x + 130 && b.y0 < p.y);
}

/**
 * El árbol para un lugar: primero el modelo que le toca por su posición (así
 * varían), y si tapa algo, los otros y los tamaños más grandes. Si ninguno
 * queda libre, el que menos tapa. `designs`: los dibujos entre los que se
 * elige (los quietos de siempre, o los del nivel con los de brisa).
 */
export function chooseClayTree(p: PropPlacement, boxes: readonly Box[], designs: readonly string[] = CLAY_TREES): ClayTreeChoice {
  const h = spotHash(p.x, p.y);
  const first = (p.variant + h) % designs.length;
  const flip = (h >>> 3) % 2 === 1;
  const near = boxesNear(p, boxes);
  let best: ClayTreeChoice | null = null;
  for (const scale of TREE_SCALES) {
    for (let k = 0; k < designs.length; k++) {
      const id = designs[(first + k) % designs.length];
      const art = treeShapeOf(id);
      if (!art) continue;
      const overlap = treeOverlap(art, scale, flip, p.x, p.y, near);
      if (overlap === 0) return { id, scale, flip, overlap };
      if (!best || overlap < best.overlap) best = { id, scale, flip, overlap };
    }
  }
  return best ?? { id: designs[first], scale: 1, flip, overlap: 0 };
}

/**
 * Los dibujos que se reparten los árboles de un nivel: los quietos de siempre,
 * con cada uno de brisa en el lugar de su gemelo (el mismo dibujo, quieto); los
 * que no tienen gemelo se suman al final.
 */
export function levelTreeDesigns(wind: readonly string[]): string[] {
  const designs = CLAY_TREES.map((id) => wind.find((w) => ANIMATED_TREES[w]?.gemelo === id) ?? id);
  for (const w of wind) if (!designs.includes(w)) designs.push(w);
  return designs;
}

export interface EventTreeSpot {
  id: string;
  x: number;
  y: number;
  scale: number;
  flip: boolean;
}

export interface LevelTreePlan {
  /** Dibujos con brisa del nivel. */
  wind: string[];
  /** Entre qué dibujos se eligen los árboles (levelTreeDesigns). */
  designs: string[];
  /** El árbol con evento, si al nivel le toca uno. */
  event: EventTreeSpot | null;
}

/**
 * Los árboles animados de un nivel: siempre los mismos para la misma semilla
 * (no usa el sorteo del nivel, así que no cambia nada del juego).
 *
 * `spots`: los árboles de plastilina del nivel (los de las cuadras con fondo
 * por capas no cuentan: usan el árbol del dibujo). `span`: dónde empieza y
 * termina el recorrido. `forced` (?arbol=, para probar): 'no' (ninguno),
 * 'todos' (todos los de brisa), 'evento' o el id de uno.
 */
export function planLevelTrees(
  seed: number,
  spots: readonly PropPlacement[],
  boxes: readonly Box[],
  span: { x0: number; x1: number },
  forced: string | null = null,
): LevelTreePlan {
  if (forced === 'no') return { wind: [], designs: [...CLAY_TREES], event: null };
  const rng = new RNG((seed ^ 0xa7b0e5) >>> 0);
  let wind = rng.shuffle([...WIND_TREES]).slice(0, TREE_TUNING.windPerLevel);
  if (forced === 'todos') wind = [...WIND_TREES];
  else if (forced && WIND_TREES.includes(forced) && !wind.includes(forced)) wind = [forced, ...wind.slice(0, TREE_TUNING.windPerLevel - 1)];

  const forcedEvent = forced === 'evento' || (forced !== null && EVENT_TREES.includes(forced));
  const wantsEvent = rng.chance(TREE_TUNING.eventChance) || forcedEvent;
  const eventId = forced && EVENT_TREES.includes(forced) ? forced : rng.pick(EVENT_TREES);
  let event: EventTreeSpot | null = null;
  const art = eventId ? ANIMATED_TREES[eventId] : undefined;
  if (wantsEvent && art) {
    const len = span.x1 - span.x0;
    const [a, b] = TREE_TUNING.eventSpan;
    // Para probar, el primero fuera de la primera pantalla; si no, uno cualquiera del medio del nivel.
    const candidates = forcedEvent
      ? spots.filter((p) => p.x >= span.x0 + TREE_TUNING.forcedEventFrom).sort((p, q) => p.x - q.x)
      : rng.shuffle(spots.filter((p) => p.x >= span.x0 + len * a && p.x <= span.x0 + len * b));
    search: for (const p of candidates) {
      const flip = (spotHash(p.x, p.y) >>> 3) % 2 === 1;
      const near = boxesNear(p, boxes);
      for (const scale of TREE_SCALES) {
        if (treeOverlap(art, scale, flip, p.x, p.y, near) === 0) {
          event = { id: art.id, x: p.x, y: p.y, scale, flip };
          break search;
        }
      }
    }
  }
  return { wind, designs: levelTreeDesigns(wind), event };
}

/** Qué dibujo lleva un árbol del nivel: el del evento si es ese lugar; si no, el que le toca entre los del nivel. */
export function plannedTree(p: PropPlacement, boxes: readonly Box[], plan: LevelTreePlan): ClayTreeChoice {
  const e = plan.event;
  if (e && e.x === p.x && e.y === p.y) return { id: e.id, scale: e.scale, flip: e.flip, overlap: 0 };
  return chooseClayTree(p, boxes, plan.designs);
}
