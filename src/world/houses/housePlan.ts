import { GAME_WIDTH } from '../../config/constants';
import { RNG } from '../../core/rng';
import { HOUSES, WALLS, type HouseSet } from '../../data/houses';
import { CROSS_STREET_WIDTH } from '../LevelGenerator';
import type { LevelLayout } from '../LevelLayout';

/**
 * Qué casa va en cada lugar de un nivel (sin gráficos: se prueba).
 *
 * Es sólo dibujo: se elige después de armado el nivel y con su propio sorteo,
 * así que el recorrido, los soretes y los récords son los de siempre. Cada
 * cuadra va de esquina a esquina, sin huecos ni casas cortadas.
 */
export interface PlacedHouse {
  id: string;
  /** Borde izquierdo y ancho (unidades del mundo). */
  x: number;
  width: number;
  /** Tramos de pared lisa, en unidades del mundo. */
  free: [number, number][];
  /** Centro del lugar para una cartelera apaisada (null: no tiene). */
  panel: number | null;
}

/**
 * Cuánto se monta cada casa sobre la anterior (unidades): tapa la rayita que
 * puede quedar entre dos imágenes y absorbe lo que sobra de la cuadra. Por eso
 * en el borde derecho de una casa sólo hay pared, un cerco o una enredadera.
 */
export const LAP = { min: 1.5, max: 3.5 };
/** Una casa no vuelve a salir hasta que pasaron al menos estas otras. */
export const REST = 11;
/** Negocios seguidos, como mucho. */
export const SHOPS_IN_A_ROW = 2;
/** Dónde empieza la primera cuadra: su esquina asoma por la izquierda de la pantalla. */
const FIRST_X = -40;
/** Un tramo de pared lisa donde entra una cartelera de pie (puede pisar apenas los bordes). */
export const STAND_WIDTH = 36;
/** Lugares para carteleras que se buscan en cada cuadra (tres y que uno sea apaisado), y cuántas veces se la rearma para conseguirlos. */
const ROOM_WANTED = 3.5;
const TRIES = 120;

const width = (id: string): number => HOUSES[id].w;
const quarter = (v: number): number => Math.round(v * 4) / 4;

const place = (id: string, x: number): PlacedHouse => {
  const h = HOUSES[id];
  return { id, x, width: h.w, free: h.free.map(([a, b]) => [x + a, x + b]), panel: h.panel === undefined ? null : x + h.panel };
};

/** Las casas que se ven al empezar en x: las pide el nivel antes de arrancar. */
export const housesNear = (houses: readonly PlacedHouse[], x: number, screens = 1): string[] =>
  houses.filter((h) => h.x + h.width > x - GAME_WIDTH * screens && h.x < x + GAME_WIDTH * (1 + screens)).map((h) => h.id);

/** Los tramos de pared lisa de la fila, juntando los de dos casas vecinas. */
export function freeWalls(houses: readonly PlacedHouse[]): [number, number][] {
  const out: [number, number][] = [];
  for (const h of houses) {
    for (const [a, b] of h.free) {
      const last = out[out.length - 1];
      if (last && a <= last[1]) last[1] = Math.max(last[1], b);
      else out.push([a, b]);
    }
  }
  return out;
}

/** Lugares para una cartelera de pie: pared lisa, lejos de la que ya es para la apaisada. */
export function standSpots(houses: readonly PlacedHouse[]): number[] {
  const panels = houses.flatMap((h) => (h.panel === null ? [] : [h.panel]));
  return freeWalls(houses)
    .filter(([a, b]) => b - a >= STAND_WIDTH && !panels.some((p) => p > a && p < b))
    .map(([a, b]) => (a + b) / 2);
}

/** Una de las casas que se sortean, con cuándo salió por última vez. */
interface Option {
  id: string;
  width: number;
  weight: number;
  shop: boolean;
  wall: boolean;
  seen: number;
}

class Planner {
  private readonly rng: RNG;
  private readonly pool: Option[] = [];
  /** Cuántas casas van y cómo venía la fila: negocios seguidos y si la última fue un paredón. */
  private count = 0;
  private shopping = 0;
  private afterWall = false;

  constructor(
    private readonly set: HouseSet,
    seed: number,
    private readonly room?: (houses: readonly PlacedHouse[]) => number,
  ) {
    this.rng = new RNG((seed ^ 0x0ca5a5) >>> 0);
    const add = (ids: readonly string[], weight: number, shop: boolean) => {
      for (const id of ids) this.pool.push({ id, width: width(id), weight, shop, wall: WALLS.includes(id), seen: -Infinity });
    };
    add(set.homes, 1 / set.homes.length, false);
    add(set.shops, set.shopRatio / set.shops.length, true);
    add(set.walls, 0.6 / set.homes.length, false);
  }

  /** ¿Puede ir ahora? Ni repetida, ni dos paredones juntos, ni una fila de negocios. */
  private allowed(o: Option): boolean {
    return this.count - o.seen > REST && !(o.wall && this.afterWall) && !(o.shop && this.shopping >= SHOPS_IN_A_ROW);
  }

  /** Sortea una de las que cumplen, con más chances cuanto más hace que no sale. */
  private pick(fits: (o: Option) => boolean): Option | null {
    const age = (o: Option) => Math.min(1, (this.count - o.seen) / 30) ** 2;
    const options = this.pool.filter((o) => this.allowed(o) && fits(o));
    return options.length ? this.rng.weighted(options.map((o) => ({ item: o, weight: o.weight * age(o) }))) : null;
  }

  private took(o: Option | null): void {
    if (o) o.seen = this.count;
    this.count++;
    this.shopping = o?.shop ? this.shopping + 1 : 0;
    this.afterWall = o ? o.wall : true;
  }

  /** Prueba algo y deja todo como estaba. */
  private rehearse<T>(fn: () => T): T {
    const { count, shopping, afterWall } = this;
    const seen = this.pool.map((o) => o.seen);
    const result = fn();
    this.pool.forEach((o, i) => (o.seen = seen[i]));
    Object.assign(this, { count, shopping, afterWall });
    return result;
  }

  /** Las casas entre dos esquinas (null: con las que salieron no se llega justo al final). */
  private fill(total: number, corners: number): string[] | null {
    const row: string[] = [];
    // El paredón de la cartelera apaisada, por el medio de la cuadra.
    const { billboardWall } = this.set;
    let wallAt = total * this.rng.range(0.25, 0.75);
    let sum = corners;
    for (;;) {
      /** Cuánto se montarían entre sí si la cuadra terminara con esta. */
      const lap = (o: Option) => (sum + o.width - total) / (row.length + 2);
      const closing = this.pick((o) => lap(o) >= LAP.min && lap(o) <= LAP.max);
      if (closing) {
        this.took(closing);
        return [...row, closing.id];
      }
      if (sum >= wallAt + corners / 2 && !this.afterWall) {
        wallAt = Infinity;
        this.took(null);
        row.push(billboardWall);
        sum += width(billboardWall);
        continue;
      }
      const next = this.pick((o) => lap(o) < LAP.min);
      if (!next) return null;
      this.took(next);
      row.push(next.id);
      sum += next.width;
    }
  }

  block(x0: number, x1: number, index: number): PlacedHouse[] {
    const start = this.set.start[index % this.set.start.length];
    const end = this.set.end[index % this.set.end.length];
    const total = x1 - x0;
    let best: string[] | null = null;
    let most = -1;
    const wanted = this.room ? ROOM_WANTED : 0;
    for (let i = 0; (i < TRIES && most < wanted) || !best; i++) {
      if (i > TRIES * 50) throw new Error(`No hay casas que llenen una cuadra de ${total} unidades`);
      const row = this.rehearse(() => this.fill(total, width(start) + width(end)));
      if (!row) continue;
      const room = this.room?.(line(x0, x1, [start, ...row, end])) ?? 0;
      if (room > most) {
        most = room;
        best = row;
      }
    }
    for (const id of best) this.took(this.pool.find((o) => o.id === id) ?? null);
    return line(x0, x1, [start, ...best, end]);
  }

  /** Lo que asoma del otro lado de la última calle. */
  tail(x0: number, x1: number, index: number): PlacedHouse[] {
    const out = [place(this.set.start[index % this.set.start.length], x0)];
    for (let x = x0 + out[0].width - LAP.min; x < x1; ) {
      const next = this.pick(() => true)!;
      this.took(next);
      out.push(place(next.id, x));
      x += next.width - LAP.min;
    }
    return out;
  }
}

/** Ubica las casas de punta a punta, repartiendo lo que sobra entre todos los empalmes. */
function line(x0: number, x1: number, ids: readonly string[]): PlacedHouse[] {
  const lap = (ids.reduce((sum, id) => sum + width(id), 0) - (x1 - x0)) / (ids.length - 1);
  let x = x0;
  return ids.map((id, i) => {
    const house = place(id, i === ids.length - 1 ? x1 - width(id) : quarter(x));
    x += width(id) - lap;
    return house;
  });
}

/**
 * Las casas de un nivel, de izquierda a derecha. `room` dice cuántas
 * carteleras a la vista entran en una fila: cada cuadra se arma varias veces
 * y queda la que mejor las muestra.
 */
export function planHouses(layout: LevelLayout, set: HouseSet, seed: number, room?: (houses: readonly PlacedHouse[]) => number): PlacedHouse[] {
  const planner = new Planner(set, seed, room);
  const out: PlacedHouse[] = [];
  layout.blocks.forEach((block, i) => {
    out.push(...planner.block(i === 0 ? FIRST_X : block.startX, layout.crossings[i]?.x0 ?? layout.crossStreetX, i));
  });
  out.push(...planner.tail(layout.crossStreetX + CROSS_STREET_WIDTH, layout.worldWidth, layout.blocks.length));
  return out;
}
