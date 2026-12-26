import { RNG } from '../core/rng';
import { lerp } from '../core/math';
import { MOTO } from './motoTuning';

/** Lo que hay en la calle. */
export type HazardKind = 'bache' | 'sorete' | 'cono' | 'lomo' | 'zanja' | 'rampa' | 'doble' | 'auto' | 'cruce' | 'perro' | 'moneda' | 'fuego';

export interface Hazard {
  kind: HazardKind;
  /** Centro. Lo que se mueve arranca de acá. */
  x: number;
  y: number;
  /** Medio largo y medio ancho para los choques. */
  rx: number;
  ry: number;
  /** Se pasa saltando. */
  low: boolean;
  /** Velocidad a lo largo de la calle y a lo ancho. */
  vx: number;
  vy: number;
  /** Lo que se mueve arranca cuando la moto está a esta distancia. */
  wake: number;
  /** Qué dibujo le toca (lo elige la escena con esto). */
  look: number;
}

export interface Course {
  length: number;
  hazards: Hazard[];
}

const SIZE: Record<HazardKind, Pick<Hazard, 'rx' | 'ry' | 'low'>> = {
  bache: { rx: 17, ry: 6, low: true },
  sorete: { rx: 6, ry: 4, low: true },
  cono: { rx: 5, ry: 5, low: true },
  lomo: { rx: 8, ry: 200, low: true },
  zanja: { rx: 26, ry: 200, low: true },
  rampa: { rx: 20, ry: 13, low: false },
  doble: { rx: 38, ry: 9, low: false },
  auto: { rx: 38, ry: 9, low: false },
  cruce: { rx: 17, ry: 14, low: false },
  perro: { rx: 9, ry: 5, low: true },
  moneda: { rx: 9, ry: 11, low: false },
  fuego: { rx: 11, ry: 13, low: false },
};
export const PICKUPS: readonly HazardKind[] = ['moneda', 'fuego'];
/** Con esto se cae; con el sorete patina y el lomo de burro sólo sacude. */
export const HARD: readonly HazardKind[] = ['bache', 'cono', 'zanja', 'doble', 'auto', 'cruce', 'perro'];

const L = MOTO.lanes;
const AUTO_SPEED = 105;

/** La velocidad de crucero a esa altura del recorrido (0 a 1). */
export const cruiseAt = (t: number): number => lerp(MOTO.cruise[0], MOTO.cruise[1], Math.min(1, Math.max(0, t)));

type Pattern = 'baches' | 'soretes' | 'conos' | 'doble' | 'lomo' | 'zanja' | 'perro' | 'transito' | 'mezcla';
/** Qué puede tocar en cada tramo: primero se aprende cada cosa y al final se mezcla todo. */
const STAGES: readonly (readonly Pattern[])[] = [
  ['baches', 'soretes', 'lomo'],
  ['doble', 'zanja', 'conos', 'baches', 'soretes'],
  ['transito', 'zanja', 'perro', 'doble', 'conos'],
  ['mezcla', 'transito', 'perro', 'zanja', 'conos'],
  ['mezcla', 'transito', 'zanja', 'mezcla', 'doble'],
];

/**
 * El recorrido: siempre el mismo con la misma semilla. `corners` son las
 * esquinas (de dónde a dónde va la calle que cruza): ahí sólo pasan autos.
 */
export function buildCourse(length: number, corners: readonly { x0: number; x1: number }[], seed: number): Course {
  const rng = new RNG(seed);
  const hazards: Hazard[] = [];
  const put = (kind: HazardKind, x: number, y: number, more: Partial<Hazard> = {}) => {
    hazards.push({ kind, x, y, ...SIZE[kind], vx: 0, vy: 0, wake: 0, look: rng.int(0, 1000), ...more });
  };
  const coins = (x: number, y: number, n = 4) => {
    for (let i = 0; i < n; i++) put('moneda', x + i * 26, y);
  };
  let last: Pattern | null = null;
  let safe = 1;

  /** Pone un grupo en x y devuelve cuánto ocupa. */
  const pattern = (p: Pattern, x: number, v: number): number => {
    // El carril libre se corre a lo sumo dos lugares de un grupo al siguiente.
    const free = Math.min(3, Math.max(0, safe + rng.pick([-2, -1, 1, 2])));
    safe = free;
    switch (p) {
      case 'baches': {
        L.forEach((y, i) => i !== free && rng.chance(0.75) && put('bache', x + rng.range(-24, 24), y));
        coins(x - 40, L[free]);
        return 60;
      }
      case 'soretes': {
        for (let row = 0; row < 3; row++) L.forEach((y, i) => i !== free && rng.chance(0.62) && put('sorete', x + row * 46 + rng.range(-10, 10), y + rng.range(-7, 7)));
        coins(x, L[free]);
        return 110;
      }
      case 'conos': {
        // Una hilera que obliga a correrse, y después a volver.
        L.forEach((y, i) => i !== free && [-9, 9].forEach((dy) => put('cono', x, y + dy)));
        const back = free < 2 ? free + 2 : free - 2;
        const far = x + v * 0.95;
        L.forEach((y, i) => i !== back && [-9, 9].forEach((dy) => put('cono', far, y + dy)));
        coins(far - 30, L[back], 3);
        safe = back;
        return v * 0.95;
      }
      case 'doble': {
        // Los que pararon «un minutito»: siempre junto al cordón.
        safe = Math.max(1, free);
        put('doble', x, L[0]);
        put('bache', x + rng.range(-20, 40), L[safe === 3 ? 2 : 3]);
        coins(x - 30, L[safe]);
        return 90;
      }
      case 'lomo':
        put('lomo', x, 224);
        coins(x - 26, L[free], 3);
        return 20;
      case 'zanja':
        put('rampa', x - 62, L[free]);
        put('zanja', x, 224);
        // Unas monedas en el aire, para el que vuela.
        coins(x - 26, L[free], 3);
        return 60;
      case 'perro':
        // Cruza de la vereda para abajo: se lo salta o se le pasa por atrás.
        put('perro', x, MOTO.road.minY - 6, { vy: rng.range(50, 66), wake: v * 1.25 });
        coins(x + 60, L[free], 3);
        return 70;
      case 'transito': {
        // Autos que van para el mismo lado, más despacio: se los va pasando.
        const lanes = rng.shuffle([0, 1, 2, 3]).slice(0, 3);
        lanes.forEach((lane, i) => put('auto', x + i * 150, L[lane], { vx: AUTO_SPEED, wake: 430 }));
        safe = lanes[2] === 3 ? 2 : lanes[2] + 1;
        // Mientras los pasa, los autos avanzan: ese pedazo de calle queda libre.
        return 300 + (AUTO_SPEED * 800) / (v - AUTO_SPEED);
      }
      case 'mezcla': {
        // Dos cosas seguidas: correrse y, enseguida, saltar.
        put('doble', x, L[0]);
        L.forEach((y, i) => i > 0 && i !== free && put(rng.chance(0.5) ? 'bache' : 'sorete', x + rng.range(0, 30), y));
        safe = Math.max(1, free);
        const next = x + v * 0.95;
        if (rng.chance(0.5)) put('lomo', next, 224);
        else put('zanja', next, 224);
        coins(next - 20, L[safe], 3);
        return v * 0.95 + 40;
      }
    }
  };

  let x = 620;
  let flames = 0;
  const end = length - 520;
  while (x < end) {
    const t = x / length;
    const v = cruiseAt(t);
    const corner = corners.find((c) => c.x1 > x - 60 && c.x0 < x + v * 2.3);
    if (corner) {
      // En la esquina cruza un auto (desde la segunda): pasa por el medio de la bocacalle.
      const i = corners.indexOf(corner);
      if (i > 0) put('cruce', (corner.x0 + corner.x1) / 2, MOTO.road.minY - 60, { vy: 118, wake: v * (1.05 + 0.2 * rng.next()) });
      x = corner.x1 + v * 0.95;
      continue;
    }
    const options = STAGES[Math.min(STAGES.length - 1, Math.floor(t * STAGES.length))].filter((p) => p !== last);
    last = rng.pick(options);
    x += pattern(last, x, v);
    // Dos fueguitos en todo el recorrido, en el carril libre.
    if (t > 0.34 * (flames + 1)) {
      put('fuego', x + v * 0.5, L[safe]);
      flames++;
    }
    x += v * lerp(1.25, 0.95, t);
  }
  hazards.sort((a, b) => a.x - b.x);
  return { length, hazards };
}
