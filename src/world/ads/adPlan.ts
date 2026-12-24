import { LAYOUT } from '../../config/constants';
import { RNG } from '../../core/rng';
import { AD_TUNING, BILLBOARDS, type BillboardKind } from '../../data/ads';
import { FACADE_SPECS, VERSALLES_SPECS, type FacadeSpec } from '../../graphics/facadeSpecs';
import type { Box } from '../clayTrees';
import type { LevelLayout } from '../LevelLayout';

/**
 * Dónde van las carteleras de un nivel (sin gráficos: se prueba).
 *
 * Se eligen después de armado el nivel y con su propio sorteo: no cambian
 * nada de lo que ya hay ni chocan con nadie. Las apaisadas van sobre los
 * paredones lisos (los pintados se respetan) y las de pie, en la unión de dos
 * casas, sin tapar la puerta de un negocio, una vecina ni la misión.
 */
export interface BillboardSpot {
  kind: BillboardKind;
  /** Centro del marco y altura donde apoya (unidades del mundo). */
  x: number;
  y: number;
  /** El papel: lo que tiene que quedar a la vista. */
  panel: Box;
  /** Qué parte del papel tapan un árbol o un farol (0 a 1). */
  cover: number;
}

export interface BillboardOptions {
  seed: number;
  /** Qué parte de una caja tapan los árboles y los faroles. */
  cover?: (box: Box) => number;
  /** Tramos que no dibuja el juego (fondos por capas): ahí no van. */
  blocked?: (x0: number, x1: number) => boolean;
}

const SPECS = new Map<string, FacadeSpec>([...FACADE_SPECS, ...VERSALLES_SPECS].map((f) => [f.id, f]));

export function billboardAt(kind: BillboardKind, x: number): Omit<BillboardSpot, 'cover'> {
  const { w, h, panel, base } = BILLBOARDS[kind];
  const x0 = x - w / 2 + panel.x;
  const y0 = base - h + panel.y;
  return { kind, x, y: base, panel: { x0, x1: x0 + panel.w, y0, y1: y0 + panel.h } };
}

/** Todos los lugares posibles, de izquierda a derecha. */
export function billboardCandidates(layout: LevelLayout): Omit<BillboardSpot, 'cover'>[] {
  const out: Omit<BillboardSpot, 'cover'>[] = [];
  const row = layout.facades.filter((f) => SPECS.has(f.id)).sort((a, b) => a.x - b.x);
  // Los edificios de las esquinas se dibujan encima de la última casa de la cuadra: ahí no van.
  const corners = layout.facades.filter((f) => !SPECS.has(f.id));
  row.forEach((f, i) => {
    const spec = SPECS.get(f.id)!;
    if (spec.ground === 'wall' && !spec.mural) out.push(billboardAt('cartelera', f.x + f.width / 2));
    const next = row[i + 1];
    const right = next && SPECS.get(next.id);
    if (!right || Math.abs(f.x + f.width - next.x) > 1) return;
    // Los negocios tienen la puerta en la punta derecha; los paredones son para las apaisadas o el mural.
    if (spec.ground === 'shop' || spec.ground === 'wall' || right.ground === 'wall') return;
    out.push(billboardAt('afichera', next.x));
  });
  return out.filter((s) => {
    const half = BILLBOARDS[s.kind].w / 2;
    return corners.every((c) => c.x >= s.x + half || c.x + c.width <= s.x - half);
  });
}

export function planBillboards(layout: LevelLayout, { seed, cover = () => 0, blocked = () => false }: BillboardOptions): BillboardSpot[] {
  const t = AD_TUNING;
  const rng = new RNG((seed ^ 0xca27e1) >>> 0);
  const people = [
    ...layout.waterLadies.map((l) => l.x),
    ...(layout.mission ? [layout.mission.giver.x, ...(layout.mission.target.y < LAYOUT.walkMinY + 20 ? [layout.mission.target.x] : [])] : []),
  ];
  const free = billboardCandidates(layout).filter((s) => {
    const half = BILLBOARDS[s.kind].w / 2;
    if (s.x - half < layout.startX + t.clearStart || s.x + half > layout.length - t.clearCorner) return false;
    if (layout.crossings.some((c) => s.x + half > c.x0 - t.clearCorner && s.x - half < c.x1 + t.clearCorner)) return false;
    if (people.some((x) => Math.abs(x - s.x) < half + t.clearPeople)) return false;
    return !blocked(s.x - half, s.x + half);
  });
  const spots: BillboardSpot[] = [];
  const fits = (x: number) => spots.every((s) => Math.abs(s.x - x) >= t.minGap);
  for (const block of layout.blocks) {
    const here = free
      .filter((s) => s.x >= block.startX && s.x < block.endX)
      .map((s) => ({ ...s, cover: cover(s.panel) }))
      .filter((s) => s.cover <= t.maxCover);
    // Primero las despejadas. Una apaisada por cuadra, si hay paredón; el resto, de pie.
    const order = rng.shuffle(here).sort((a, b) => Math.round(a.cover * 20) - Math.round(b.cover * 20));
    const mixed = (list: typeof order) => {
      const wide = list.filter((s) => s.kind === 'cartelera');
      return [...wide.slice(0, 1), ...list.filter((s) => s.kind === 'afichera'), ...wide.slice(1)];
    };
    const clear = order.filter((s) => s.cover <= t.clearCover);
    let left: number = t.perBlock;
    for (const s of [...mixed(clear), ...mixed(order.filter((o) => !clear.includes(o)))]) {
      if (left === 0) break;
      if (!fits(s.x)) continue;
      spots.push(s);
      left--;
    }
  }
  return spots.sort((a, b) => a.x - b.x);
}
