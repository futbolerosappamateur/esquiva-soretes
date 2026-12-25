import { RNG } from '../core/rng';
import { ANIMATED_TREES, EVENT_TREES, TREE_TUNING, WIND_TREES } from '../data/trees';
import { CLAY_LAMPS, CLAY_TREES, spotHash, URBAN_ART, type UrbanArt } from '../data/urban';
import { OBSTACLE_TYPES, variantOf } from '../entities/obstacles/ObstacleTypes';
import type { LevelLayout, PropPlacement } from './LevelLayout';

/**
 * Qué árbol de plastilina va en cada lugar (sin gráficos: se prueba).
 *
 * Los árboles de plastilina son más grandes que los provisionales: con el
 * tronco más ancho y la copa más baja podrían tapar un sorete, una moneda o la
 * basura de la misión que el nivel puso cerca. El lugar del árbol y su
 * colisión no cambian (el nivel es el mismo); lo que se elige es el dibujo:
 * entre los modelos, tres tamaños y para qué lado mira, el primero que no tape
 * nada. También se cuida que se vean el vecino de la misión y las vecinas que
 * riegan; si no se puede todo, manda lo que se pisa o se junta.
 *
 * Los árboles animados (data/trees) entran igual: cada nivel elige unos pocos
 * dibujos con brisa, que reemplazan a su gemelo quieto (o se suman, si no lo
 * tienen), y unos pocos con evento (el pájaro, el gato), que se turnan cada
 * tanto a lo largo del recorrido. Los demás dibujos siguen quietos.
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
  /** Un vecino: conviene que se vea, pero manda lo que se puede pisar o juntar. */
  person?: boolean;
}

export interface ClayTreeChoice {
  id: string;
  /** Multiplica el tamaño del dibujo (los más grandes tienen la copa más alta). */
  scale: number;
  flip: boolean;
  /** Franjas del dibujo que tapan algo (0: nada). Las que sólo tapan a un vecino suman muy poquito. */
  overlap: number;
}

/** Tamaños que se prueban, de menor a mayor. */
export const TREE_SCALES = [1, 1.12, 1.25];

/** Lo que pesa tapar a un vecino al lado de tapar un sorete: sólo desempata. */
const PERSON_WEIGHT = 1 / 1000;

/** Los vecinos que importan para jugar: el de la misión (avisa qué hay que hacer) y las que riegan (se ve venir el chorro). */
export function neighborBoxes(layout: LevelLayout): Box[] {
  const spots = [...layout.waterLadies, ...(layout.mission ? [layout.mission.giver] : [])];
  return spots.map(({ x, y }) => ({ x0: x - 8, x1: x + 9, y0: y - 53, y1: y + 1, person: true }));
}

/** Lo que el nivel pone en la vereda y se tiene que ver: soretes, baldosas flojas, monedas, la misión y sus vecinos. */
export function visibleBoxes(layout: LevelLayout): Box[] {
  const boxes: Box[] = [];
  for (const o of layout.obstacles) {
    const fp = variantOf(o.type, o.variant).footprint;
    const h = o.type === 'giant' ? 26 : OBSTACLE_TYPES[o.type].layer === 'decal' ? 8 : 14;
    boxes.push({ x0: o.x - fp.w / 2 - 2, x1: o.x + fp.w / 2 + 2, y0: o.y - h, y1: o.y + fp.h / 2 + 1 });
  }
  for (const c of layout.coins) boxes.push({ x0: c.x - 5, x1: c.x + 5, y0: c.y - 14, y1: c.y + 1 });
  for (const it of layout.mission?.items ?? []) boxes.push({ x0: it.x - 7, x1: it.x + 7, y0: it.y - 12, y1: it.y + 2 });
  return [...boxes, ...neighborBoxes(layout)];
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
    let hidden = 0;
    for (const box of boxes) {
      if (box.y1 > y0 && box.y0 < y1 && box.x1 > x0 && box.x0 < x1) hidden = Math.max(hidden, box.person ? PERSON_WEIGHT : 1);
      if (hidden === 1) break;
    }
    n += hidden;
  }
  return n;
}

/** Un árbol ya elegido, donde se dibuja. */
export interface DrawnTree {
  id: string;
  scale: number;
  flip: boolean;
  x: number;
  y: number;
}

/** Qué parte de una caja (0 a 1) queda detrás de los árboles. */
export function coveredByTrees(trees: readonly DrawnTree[], box: Box): number {
  let area = 0;
  for (const t of trees) {
    const art = treeShapeOf(t.id);
    if (!art?.rows) continue;
    const s = t.scale / art.ppu;
    for (const [ry, l, r] of art.rows) {
      const y0 = t.y + (ry - art.foot.y) * s;
      const h = Math.min(y0 + 3 * s, box.y1) - Math.max(y0, box.y0);
      if (h <= 0) continue;
      const x0 = t.x + (t.flip ? art.foot.x - r : l - art.foot.x) * s;
      const w = Math.min(x0 + (r - l) * s, box.x1) - Math.max(x0, box.x0);
      if (w > 0) area += w * h;
    }
  }
  return Math.min(1, area / ((box.x1 - box.x0) * (box.y1 - box.y0)));
}

/** Qué parte de una caja (0 a 1) tapan otras cajas. */
export function coveredByBoxes(boxes: readonly Box[], box: Box): number {
  let area = 0;
  for (const b of boxes) area += Math.max(0, Math.min(b.x1, box.x1) - Math.max(b.x0, box.x0)) * Math.max(0, Math.min(b.y1, box.y1) - Math.max(b.y0, box.y0));
  return Math.min(1, area / ((box.x1 - box.x0) * (box.y1 - box.y0)));
}

/** El farol que va en un lugar, hacia qué lado mira y dónde queda la luz (null: sin dibujo). */
export function lampAt(p: { x: number; y: number }): { art: UrbanArt; flip: boolean; headX: number; headY: number } | null {
  const h = spotHash(p.x, p.y);
  const art = URBAN_ART[CLAY_LAMPS[h % CLAY_LAMPS.length]];
  if (!art?.head) return null;
  const flip = (h >>> 3) % 2 === 1;
  return { art, flip, headX: p.x + ((art.head.x - art.foot.x) / art.ppu) * (flip ? -1 : 1), headY: p.y + (art.head.y - art.foot.y) / art.ppu };
}

/** Lo que tapa ese farol: el poste y la luz. */
export function lampBoxes(p: { x: number; y: number }): Box[] {
  const lamp = lampAt(p);
  if (!lamp) return [];
  const { art, headX, headY } = lamp;
  return [
    { x0: p.x - 2.5, x1: p.x + 2.5, y0: headY + 9, y1: p.y },
    { x0: Math.min(p.x, headX) - 8, x1: Math.max(p.x, headX) + 8, y0: p.y - art.foot.y / art.ppu, y1: headY + 9 },
  ];
}

/**
 * Qué parte de una caja (0 a 1) tapan los árboles y los faroles de un nivel.
 * Son los que dibuja WorldView, pero sin dibujar nada: sirve para armar la
 * fila de casas antes de que empiece el nivel.
 */
export function streetCover(layout: LevelLayout, seed: number): (box: Box) => number {
  const spots = layout.props.filter((p) => p.kind === 'tree');
  const boxes = visibleBoxes(layout);
  const plan = planLevelTrees(seed, spots, boxes, { x0: layout.startX, x1: layout.length });
  const trees = spots.map((p): DrawnTree => ({ ...plannedTree(p, boxes, plan), x: p.x, y: p.y }));
  const lamps = layout.props.filter((p) => p.kind === 'lamp').map((p) => ({ x: p.x, boxes: lampBoxes(p) }));
  const near = (x: number, box: Box) => x > box.x0 - 130 && x < box.x1 + 130;
  return (box) =>
    Math.min(
      1,
      coveredByTrees(trees.filter((t) => near(t.x, box)), box) + coveredByBoxes(lamps.filter((l) => near(l.x, box)).flatMap((l) => l.boxes), box),
    );
}

/** Sólo importan las cajas cerca (las copas miden hasta ~110 unidades de ancho a cada lado). */
function boxesNear(p: PropPlacement, boxes: readonly Box[]): Box[] {
  return boxes.filter((b) => b.x1 > p.x - 130 && b.x0 < p.x + 130 && b.y0 < p.y);
}

/**
 * El árbol para un lugar: primero el modelo que le toca por su posición (así
 * varían), y si tapa algo, los otros, los tamaños más grandes y, al final, dados
 * vuelta. Si ninguno queda libre, el que menos tapa. `designs`: los dibujos entre los que se
 * elige (los quietos de siempre, o los del nivel con los de brisa).
 */
export function chooseClayTree(p: PropPlacement, boxes: readonly Box[], designs: readonly string[] = CLAY_TREES): ClayTreeChoice {
  const h = spotHash(p.x, p.y);
  const first = (p.variant + h) % designs.length;
  const side = (h >>> 3) % 2 === 1;
  const near = boxesNear(p, boxes);
  let best: ClayTreeChoice | null = null;
  for (const flip of [side, !side]) {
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
  }
  return best ?? { id: designs[first], scale: 1, flip: side, overlap: 0 };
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
  /** Los árboles con evento, de izquierda a derecha. */
  events: EventTreeSpot[];
}

/**
 * Los árboles animados de un nivel: siempre los mismos para la misma semilla
 * (no usa el sorteo del nivel, así que no cambia nada del juego).
 *
 * `spots`: los árboles de plastilina del nivel (los de las cuadras con fondo
 * por capas no cuentan: usan el árbol del dibujo). `span`: dónde empieza y
 * termina el recorrido. `forced` (?arbol=, para probar): 'no' (ninguno),
 * 'todos' (todos los de brisa), o el id de uno (si es de evento, todos los
 * eventos del nivel son ese).
 */
export function planLevelTrees(
  seed: number,
  spots: readonly PropPlacement[],
  boxes: readonly Box[],
  span: { x0: number; x1: number },
  forced: string | null = null,
): LevelTreePlan {
  if (forced === 'no') return { wind: [], designs: [...CLAY_TREES], events: [] };
  const rng = new RNG((seed ^ 0xa7b0e5) >>> 0);
  let wind = rng.shuffle([...WIND_TREES]).slice(0, TREE_TUNING.windPerLevel);
  if (forced === 'todos') wind = [...WIND_TREES];
  else if (forced && WIND_TREES.includes(forced) && !wind.includes(forced)) wind = [forced, ...wind.slice(0, TREE_TUNING.windPerLevel - 1)];

  // Los de evento: unos pocos dibujos por nivel, que se turnan. De izquierda a derecha, cada tanto, el
  // primer árbol donde no tape nada el dibujo que menos veces salió (o, si no entra, el que le sigue).
  const ids = forced !== null && EVENT_TREES.includes(forced) ? [forced] : rng.shuffle([...EVENT_TREES]).slice(0, TREE_TUNING.eventsPerLevel);
  const events: EventTreeSpot[] = [];
  if (ids.length > 0) {
    const len = span.x1 - span.x0;
    const [a, b] = TREE_TUNING.eventSpan;
    const [every0, every1] = TREE_TUNING.eventEvery;
    const to = span.x0 + len * b;
    // Al probar uno (?arbol=), el primero aparece enseguida; si no, a una distancia que cambia con el nivel.
    let next = span.x0 + len * a + (ids.length === 1 && ids[0] === forced ? 0 : rng.range(0, every0 / 2));
    const placed = new Map(ids.map((id) => [id, 0]));
    for (const p of [...spots].sort((p, q) => p.x - q.x)) {
      if (p.x < next) continue;
      if (p.x > to) break;
      const flip = (spotHash(p.x, p.y) >>> 3) % 2 === 1;
      const near = boxesNear(p, boxes);
      // El orden del sorteo desempata (sort es estable).
      const byTurn = [...ids].sort((p1, p2) => (placed.get(p1) ?? 0) - (placed.get(p2) ?? 0));
      search: for (const id of byTurn) {
        const art = ANIMATED_TREES[id];
        if (!art) continue;
        for (const scale of TREE_SCALES) {
          if (treeOverlap(art, scale, flip, p.x, p.y, near) > 0) continue;
          events.push({ id, x: p.x, y: p.y, scale, flip });
          placed.set(id, (placed.get(id) ?? 0) + 1);
          next = p.x + rng.range(every0, every1);
          break search;
        }
      }
    }
  }
  return { wind, designs: levelTreeDesigns(wind), events };
}

/** Qué dibujo lleva un árbol del nivel: el de un evento si es su lugar; si no, el que le toca entre los del nivel. */
export function plannedTree(p: PropPlacement, boxes: readonly Box[], plan: LevelTreePlan): ClayTreeChoice {
  const e = plan.events.find((ev) => ev.x === p.x && ev.y === p.y);
  if (e) return { id: e.id, scale: e.scale, flip: e.flip, overlap: 0 };
  return chooseClayTree(p, boxes, plan.designs);
}
