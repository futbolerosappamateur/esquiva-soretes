import { RNG } from '../core/rng';
import { PASEO } from './paseoTuning';

export interface Spot {
  x: number;
  y: number;
}

export type StallKind = 'puesto0' | 'puesto1' | 'mesa' | 'banco' | 'cantero';

/** Algo de la plaza que no se puede atravesar: una elipse en el piso. */
export interface Solid extends Spot {
  kind: StallKind;
  rx: number;
  ry: number;
}

export interface Plaza {
  solids: Solid[];
  coins: Spot[];
  /** Los tres perros que ya andan sueltos al empezar. */
  dogs: Spot[];
}

const SIZE: Record<StallKind, { rx: number; ry: number }> = {
  puesto0: { rx: 27, ry: 9 },
  puesto1: { rx: 27, ry: 9 },
  mesa: { rx: 17, ry: 7 },
  banco: { rx: 19, ry: 5 },
  cantero: { rx: 15, ry: 8 },
};
const solid = (kind: StallKind, x: number, y: number): Solid => ({ kind, x, y, ...SIZE[kind] });

/** La plaza de la feria: los puestos, las mesas de los cafés y los bancos están siempre en el mismo lugar. */
const SOLIDS: readonly Solid[] = [
  solid('puesto0', 164, 196),
  solid('mesa', 226, 266),
  solid('cantero', 318, 222),
  solid('puesto1', 432, 268),
  solid('banco', 446, 194),
  solid('mesa', 542, 230),
];

/** Lejos (en elipse) de todo lo sólido por ese margen. */
export const isFree = (solids: readonly Solid[], x: number, y: number, margin: number): boolean =>
  solids.every((s) => Math.hypot((x - s.x) / (s.rx + margin), (y - s.y) / (s.ry + margin * PASEO.depth)) >= 1);

/** La plaza de esa semilla: siempre la misma. */
export function buildPlaza(seed: number): Plaza {
  const rng = new RNG(seed);
  const { minX, maxX, minY, maxY } = PASEO.plaza;
  const taken: Spot[] = [{ x: 60, y: 240 }];
  const spot = (x0: number, x1: number, apart: number): Spot => {
    let best: Spot = { x: (x0 + x1) / 2, y: (minY + maxY) / 2 };
    for (let tries = 0; tries < 200; tries++) {
      const p = { x: rng.range(x0, x1), y: rng.range(minY + 10, maxY - 10) };
      if (!isFree(SOLIDS, p.x, p.y, 16)) continue;
      best = p;
      if (taken.every((t) => Math.hypot(t.x - p.x, (t.y - p.y) / PASEO.depth) > apart)) break;
    }
    taken.push(best);
    return best;
  };
  const band = (maxX - minX - 160) / PASEO.loose;
  const dogs = Array.from({ length: PASEO.loose }, (_, i) => spot(minX + 110 + i * band, minX + 110 + (i + 1) * band, 60));
  const coins = Array.from({ length: PASEO.coins }, () => spot(minX + 40, maxX - 60, 40));
  return { solids: SOLIDS.map((s) => ({ ...s })), coins, dogs };
}
