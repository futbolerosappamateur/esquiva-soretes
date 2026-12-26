import { RNG } from '../core/rng';
import { DRAGON } from './dragonTuning';

export type FixedKind = 'soretes' | 'petardos' | 'puesto0' | 'puesto1';

/** Algo quieto en la calle: una elipse en el piso. Los petardos cruzan de vereda a vereda. */
export interface Fixed {
  id: number;
  kind: FixedKind;
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** Se pasa saltando. */
  low: boolean;
}

export interface Pickup {
  x: number;
  y: number;
  z: number;
}

/** Un buscapié: por qué línea viene y dónde se cruza con la cabeza. */
export interface RocketPlan {
  meet: number;
  y: number;
}

export interface Recorrido {
  things: Fixed[];
  lights: Pickup[];
  coins: Pickup[];
  rockets: RocketPlan[];
  /** Por dónde va la perla. */
  pathY(x: number): number;
  /** Cuánto salta la perla ahí (donde hay que saltar). */
  pathZ(x: number): number;
}

const SIZE: Record<FixedKind, { rx: number; ry: number; low: boolean }> = {
  soretes: { rx: 7, ry: 4.5, low: true },
  petardos: { rx: 5, ry: 200, low: true },
  puesto0: { rx: 27, ry: 9, low: false },
  puesto1: { rx: 27, ry: 9, low: false },
};
/** Medio salto de la perla (u de camino), y su altura. */
const HOP = { half: 28, high: 24 };
const smooth = (t: number): number => t * t * (3 - 2 * t);

/**
 * El desfile de esa semilla. Primero se dibuja el camino de la perla, y todo lo
 * demás se acomoda alrededor: siguiéndola (y saltando donde salta) se llega.
 */
export function buildRecorrido(seed: number): Recorrido {
  const rng = new RNG(seed);
  const { length, path, street } = DRAGON;
  const count = Math.ceil(length / path.every) + 6;
  const things: Fixed[] = [];
  const hops: number[] = [];
  const at: number[] = [236, 236, 236, 236];
  const plans: { k: number; kind: 'petardos' | 'soretes' | 'puesto' | 'buscapie' }[] = [];
  const add = (kind: FixedKind, x: number, y: number) => things.push({ id: things.length, kind, x, y, ...SIZE[kind] });

  // Qué pasa en cada tramo: al principio, de a una cosa por vez.
  let last = '';
  for (let k = 5; k < count - 8; ) {
    const t = k / count;
    const pool = t < 0.1 ? ['soretes', 'puesto'] : t < 0.24 ? ['petardos', 'puesto', 'soretes'] : ['petardos', 'puesto', 'soretes', 'buscapie', 'buscapie'];
    const options = pool.filter((o) => o !== last);
    last = options[rng.int(0, options.length - 1)];
    plans.push({ k, kind: last as (typeof plans)[number]['kind'] });
    k += t < 0.3 ? 4 : t < 0.65 ? 3 : rng.int(2, 3);
  }
  const flat = new Set(plans.filter((p) => p.kind === 'petardos' || p.kind === 'soretes').map((p) => p.k));
  for (let k = at.length; k < count; k++) {
    const from = at[k - 1];
    // Donde se salta, la perla viene derecho.
    if (flat.has(k - 1)) {
      at.push(from);
      continue;
    }
    const turn = rng.range(14, path.turn) * (rng.chance(0.5) ? 1 : -1);
    const y = from + turn;
    at.push(y < path.minY || y > path.maxY ? from - turn : y);
  }
  const pathY = (x: number): number => {
    const k = Math.max(0, Math.min(count - 2, Math.floor(x / path.every)));
    return at[k] + (at[k + 1] - at[k]) * smooth(Math.max(0, Math.min(1, x / path.every - k)));
  };

  const rockets: RocketPlan[] = [];
  for (const { k, kind } of plans) {
    const x = (k + 0.5) * path.every;
    const y = pathY(x);
    if (kind === 'petardos') {
      add('petardos', x, (street.minY + street.maxY) / 2);
      hops.push(x);
    } else if (kind === 'soretes') {
      // Justo en el camino: se salta, o se le da la vuelta.
      add('soretes', x, y);
      hops.push(x);
    } else if (kind === 'puesto') {
      const far = y > (street.minY + street.maxY) / 2;
      add(rng.chance(0.5) ? 'puesto0' : 'puesto1', x, far ? Math.min(y - 38, 202) : Math.max(y + 38, 274));
    } else {
      // Por la línea más cercana al camino que igual deja pasar el dragón entero.
      const long = DRAGON.carriers.max * DRAGON.carriers.gap;
      let best: number | null = null;
      for (let lane = street.minY + 4; lane <= street.maxY - 4; lane += 4) {
        let near = Infinity;
        for (let back = -70; back <= long + 20; back += 10) near = Math.min(near, Math.abs(pathY(x - back) - lane));
        if (near >= DRAGON.rocket.apart && (best === null || near < Math.abs(best - y))) best = lane;
      }
      if (best !== null) rockets.push({ meet: x, y: best });
    }
  }
  // Lo de todas las veredas: soretes sueltos a los costados del camino.
  for (let x = 420; x < length - 260; x += rng.range(100, 180)) {
    const side = rng.chance(0.5) ? 1 : -1;
    const y = pathY(x) + side * rng.range(28, 52);
    const clash = things.some((o) => o.kind !== 'petardos' && Math.abs(o.x - x) < 52 && Math.abs(o.y - y) < 26) || things.some((o) => o.kind === 'petardos' && Math.abs(o.x - x) < 26);
    if (y > street.minY + 4 && y < street.maxY - 4 && !clash) add('soretes', x, y);
  }

  const pathZ = (x: number): number => hops.reduce((z, h) => Math.max(z, HOP.high * (1 - ((x - h) / HOP.half) ** 2)), 0);
  const lights: Pickup[] = [];
  for (let x = 370; x < length - 60; x += DRAGON.lights.every) lights.push({ x, y: pathY(x), z: pathZ(x) });
  // Las monedas van corridas del camino: hay que decidirse.
  const coins: Pickup[] = [];
  const step = (length - 700) / DRAGON.coins;
  for (let i = 0; i < DRAGON.coins; i++) {
    for (let tries = 0; tries < 12; tries++) {
      const x = 480 + step * (i + rng.range(0.1, 0.9));
      const y = pathY(x) + (rng.chance(0.5) ? 1 : -1) * rng.range(22, 40);
      if (y < street.minY + 6 || y > street.maxY - 6) continue;
      if (things.some((o) => Math.abs(o.x - x) < o.rx + 24 && Math.abs(o.y - y) < o.ry + 14)) continue;
      coins.push({ x, y, z: 0 });
      break;
    }
  }
  return { things, lights, coins, rockets, pathY, pathZ };
}
