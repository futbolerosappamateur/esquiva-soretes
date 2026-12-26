import { lerp } from '../core/math';
import { RNG } from '../core/rng';
import { LIMPIA } from './limpiaTuning';

/** Lo que hay colgado, saliendo o cayendo por el edificio. */
export type FacadeKind = 'aire' | 'ropa' | 'postigo' | 'balcon' | 'cornisa' | 'vecina' | 'maceta' | 'paloma' | 'moneda' | 'ovillo';

export interface FacadeThing {
  kind: FacadeKind;
  /** Centro de lo que golpea. */
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** Se pasa pateando la pared. */
  low: boolean;
  vx: number;
  vy: number;
  /** Cuánto antes de llegar a esa altura (en segundos) se despierta. 0: siempre está. */
  wake: number;
  look: number;
}

export interface DirtyWindow {
  floor: number;
  column: number;
  x: number;
  y: number;
  look: number;
}

export interface Facade {
  length: number;
  dirty: DirtyWindow[];
  things: FacadeThing[];
}

export const PICKUPS: readonly FacadeKind[] = ['moneda', 'ovillo'];
const SIZE: Record<FacadeKind, Pick<FacadeThing, 'rx' | 'ry' | 'low' | 'wake'>> = {
  aire: { rx: 18, ry: 10, low: true, wake: 0 },
  ropa: { rx: 38, ry: 11, low: true, wake: 0 },
  postigo: { rx: 42, ry: 26, low: false, wake: 1.35 },
  balcon: { rx: 74, ry: 20, low: false, wake: 0 },
  cornisa: { rx: 400, ry: 8, low: true, wake: 0 },
  vecina: { rx: 17, ry: 24, low: false, wake: 0 },
  maceta: { rx: 8, ry: 10, low: false, wake: 1 },
  paloma: { rx: 11, ry: 8, low: false, wake: 1 },
  moneda: { rx: 11, ry: 11, low: false, wake: 0 },
  ovillo: { rx: 14, ry: 14, low: false, wake: 0 },
};

/** Velocidad de bajada a esa altura del edificio (0 a 1). */
export const cruiseAt = (t: number): number => lerp(LIMPIA.cruise[0], LIMPIA.cruise[1], Math.min(1, Math.max(0, t)));
export const windowY = (floor: number): number => floor * LIMPIA.floor + LIMPIA.window.y;
/** Entre una ventana y la de abajo. */
const gapY = (floor: number): number => floor * LIMPIA.floor + 97;

type Pattern = 'aire' | 'ropa' | 'postigo' | 'balcon' | 'cornisa' | 'vecina' | 'maceta' | 'paloma';
/** Primero se aprende cada cosa y al final se mezcla todo. */
const STAGES: readonly (readonly Pattern[])[] = [
  ['aire', 'ropa', 'aire'],
  ['maceta', 'cornisa', 'balcon', 'ropa'],
  ['paloma', 'postigo', 'vecina', 'balcon', 'cornisa'],
  ['maceta', 'paloma', 'postigo', 'vecina', 'cornisa', 'balcon', 'aire'],
];

/**
 * Arma el frente: qué ventanas están sucias (un camino que siempre se puede
 * seguir, de a una columna por piso, con otra suelta de tentación) y qué
 * estorba, siempre con una columna libre para pasar.
 */
export function buildFacade(floors: number, seed: number): Facade {
  const rng = new RNG(seed);
  const { columns: C, width } = LIMPIA;
  const dirty: DirtyWindow[] = [];
  const things: FacadeThing[] = [];
  const put = (kind: FacadeKind, x: number, y: number, extra: Partial<FacadeThing> = {}) => things.push({ kind, x, y, ...SIZE[kind], vx: 0, vy: 0, look: rng.int(0, 11), ...extra });
  const foul = (floor: number, column: number) => {
    if (dirty.some((d) => d.floor === floor && d.column === column)) return;
    dirty.push({ floor, column, x: C[column], y: windowY(floor), look: rng.int(0, 11) });
  };
  let at = 2;
  let last: Pattern | null = null;
  // El primer piso es para acomodarse, y los dos últimos, para aterrizar.
  for (let f = 1; f < floors - 1; f++) {
    const t = f / floors;
    const from = at;
    if (rng.chance(0.62)) at = Math.min(4, Math.max(0, at + (rng.chance(0.5) ? 1 : -1)));
    foul(f, at);
    // La tentación: otra más, al lado del camino.
    if (f > 3 && rng.chance(0.3)) foul(f, at === 4 ? 3 : at === 0 ? 1 : at + (rng.chance(0.5) ? 1 : -1));
    if (f % 9 === 6) put('ovillo', C[at], gapY(f));
    // Un piso sí y uno no hay algo; al final, casi en todos.
    if (f < 3 || f > floors - 3 || (f % 2 === 0 && !rng.chance(t * 0.75))) {
      if (f % 9 !== 6 && rng.chance(0.55)) for (const dy of [-14, 6, 26]) put('moneda', C[at], gapY(f) + dy - 10);
      continue;
    }
    const pool = STAGES[Math.min(STAGES.length - 1, Math.floor(t * STAGES.length))].filter((p) => p !== last);
    const what = rng.pick([...pool]);
    last = what;
    const other = () => rng.pick([0, 1, 2, 3, 4].filter((c) => c !== at && c !== from));
    switch (what) {
      case 'aire':
        // Uno en el camino (se patea o se rodea) y otro suelto.
        if (f % 9 !== 6) put('aire', C[at], gapY(f) + 2);
        put('aire', C[other()], gapY(f) + 2);
        break;
      case 'ropa':
        put('ropa', (C[Math.min(3, at)] + C[Math.min(3, at) + 1]) / 2, gapY(f) + 3);
        break;
      case 'cornisa':
        put('cornisa', LIMPIA.left + width / 2, gapY(f) + 8);
        break;
      case 'balcon': {
        // Tapa dos columnas del piso de abajo: nunca la del camino.
        const spots = [0, 1, 2, 3].filter((c) => c !== at && c + 1 !== at);
        const c = rng.pick(spots);
        put('balcon', (C[c] + C[c + 1]) / 2, windowY(f) + 16);
        break;
      }
      case 'postigo':
        put('postigo', C[other()], windowY(f));
        break;
      case 'vecina':
        put('vecina', C[other()], windowY(f) + 40);
        break;
      case 'maceta':
        // Cae por la columna del camino, o por dos.
        put('maceta', C[at], windowY(f), { vy: 250 });
        if (t > 0.6) put('maceta', C[other()], windowY(f) + 30, { vy: 250 });
        break;
      case 'paloma': {
        const side = rng.chance(0.5) ? 1 : -1;
        put('paloma', side > 0 ? LIMPIA.left - 60 : LIMPIA.left + width + 60, windowY(f), { vx: side * 150 });
        break;
      }
    }
  }
  return { length: floors * LIMPIA.floor, dirty, things };
}

/** El edificio de la prueba. */
export const LIMPIA_LEVEL = { barrioId: 'monserrat', seed: 77 } as const;
export const limpiaLevel = (seed: number = LIMPIA_LEVEL.seed): Facade => buildFacade(LIMPIA.floors, seed);
