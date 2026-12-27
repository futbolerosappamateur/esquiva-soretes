import { RNG } from '../core/rng';
import { MUDANZA, THINGS, type ThingKind } from './mudanzaTuning';

export interface MudanzaInput {
  /** -1, 0 o 1. */
  x: number;
  /** Bajarla de una. */
  down: boolean;
  /** Girarla (un toque). */
  turn: boolean;
}
export type Cell = readonly [col: number, row: number];
export interface Thing {
  id: number;
  kind: ThingKind;
  /** Cuartos de vuelta, como las agujas del reloj. */
  turn: number;
  col: number;
  /** La fila de arriba (0 es la boca de la caja; negativa, todavía colgando). */
  y: number;
}
export interface Loaded extends Thing {
  /** Lo frágil que quedó aplastado. */
  broken: boolean;
}
export type MudanzaEvent =
  | { type: 'move' | 'turn' | 'blocked' }
  | { type: 'land'; thing: Loaded; hard: boolean }
  | { type: 'crush'; thing: Loaded }
  /** No entró: se cayó a la vereda. */
  | { type: 'crash'; thing: Thing }
  | { type: 'leave' | 'arrive' | 'win' | 'lose' };

const { cols, rows, slide } = MUDANZA;
/** Los casilleros de cada cosa con cada giro. */
const SHAPES = Object.fromEntries(
  Object.entries(THINGS).map(([kind, map]) => {
    let grid = map.map((row) => [...row].map((c) => c === '#'));
    const turns: Cell[][] = [];
    for (let i = 0; i < 4; i++) {
      turns.push(grid.flatMap((row, r) => row.flatMap((on, c) => (on ? [[c, r] as const] : []))));
      const g = grid;
      grid = g[0].map((_, c) => g.map((_row, r) => g[g.length - 1 - r][c]));
    }
    return [kind, turns];
  }),
) as Record<ThingKind, Cell[][]>;

export const shapeOf = (kind: ThingKind, turn: number): readonly Cell[] => SHAPES[kind][((turn % 4) + 4) % 4];
/** El ancho y el alto, ya girada. */
export function sizeOf(kind: ThingKind, turn: number): { w: number; h: number } {
  const cells = shapeOf(kind, turn);
  return { w: Math.max(...cells.map((c) => c[0])) + 1, h: Math.max(...cells.map((c) => c[1])) + 1 };
}
export const isFragile = (kind: ThingKind): boolean => MUDANZA.fragile.includes(kind);

/**
 * La mudanza de la milonga: las cosas bajan de a una por la soga y hay que
 * acomodarlas en la caja del flete, girándolas para que entren todas. Lo que
 * sobresale se cae, y lo frágil se rompe si le apoyan algo encima.
 */
export class MudanzaRun {
  phase: 'load' | 'won' | 'lost' = 'load';
  time = 0;
  trip = 0;
  current: Thing | null = null;
  /** Lo que falta cargar en este viaje, en orden. */
  queue: ThingKind[] = [];
  loaded: Loaded[] = [];
  /** Lo que le falta al flete para volver (0: está cargando). */
  away = 0;
  crashes = 0;
  crushed = 0;
  /** Cosas y cosas frágiles que llegaron sanas, de todos los viajes. */
  carried = 0;
  safe = 0;
  private readonly rng: RNG;
  private made = 0;
  private wait: number = MUDANZA.swap;
  private touching = 0;
  /** Cuántas veces se trepó al girar: con tope, para que no se pueda tener colgada para siempre. */
  private climbs = 0;
  private held = 0;
  /** La que sigue no baja de golpe hasta soltar y volver a apretar. */
  private armed = false;
  private repeat = 0;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.pack();
  }

  get damage(): number {
    return this.crashes + this.crushed;
  }
  /** Cada cosa rota cuesta una vida, se haya caído o la hayan aplastado. */
  get lives(): number {
    return Math.max(0, MUDANZA.lives - this.damage);
  }
  get coins(): number {
    return this.carried + this.safe * MUDANZA.coins.fragile;
  }
  get score(): number {
    const { score } = MUDANZA;
    return this.carried * score.thing + this.safe * score.fragile + (this.phase === 'won' ? score.win + this.lives * score.life : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.damage <= MUDANZA.stars.three ? 3 : this.damage <= MUDANZA.stars.two ? 2 : 1;
  }

  /** Qué hay en un casillero de la caja. */
  at(col: number, row: number): Loaded | null {
    return this.loaded.find((t) => shapeOf(t.kind, t.turn).some(([c, r]) => t.col + c === col && t.y + r === row)) ?? null;
  }
  /** Si esa cosa entra ahí sin chocar (arriba de la caja, sólo cuentan los costados). */
  fits(kind: ThingKind, turn: number, col: number, y: number): boolean {
    const taken = this.taken();
    return shapeOf(kind, turn).every(([c, r]) => col + c >= 0 && col + c < cols && y + r < rows && !(y + r >= 0 && taken.has((y + r) * cols + col + c)));
  }
  /** La fila en la que quedaría si se la suelta desde ahí. */
  landing(kind: ThingKind, turn: number, col: number, from: number = -MUDANZA.hang): number {
    let y = Math.ceil(from);
    while (this.fits(kind, turn, col, y + 1)) y++;
    return y;
  }

  step(dt: number, input: MudanzaInput): MudanzaEvent[] {
    if (this.phase !== 'load') return [];
    this.time += dt;
    const out: MudanzaEvent[] = [];
    if (this.away > 0) {
      this.away -= dt;
      if (this.away <= 0) {
        this.away = 0;
        this.loaded = [];
        this.trip++;
        this.pack();
        out.push({ type: 'arrive' });
      }
      return out;
    }
    if (!this.current) {
      this.wait -= dt;
      if (this.wait <= 0) this.next();
      return out;
    }
    if (input.turn) out.push({ type: this.rotate(this.current) ? 'turn' : 'blocked' });
    this.shift(dt, Math.sign(input.x), out);
    this.armed ||= !input.down;
    this.fall(dt, input.down && this.armed, out);
    return out;
  }

  // ---------------------------------------------------------------- adentro

  private grid: Set<number> | null = null;
  private taken(): Set<number> {
    return (this.grid ??= new Set(this.loaded.flatMap((t) => shapeOf(t.kind, t.turn).map(([c, r]) => (t.y + r) * cols + t.col + c))));
  }

  /** El orden de cada viaje es sorteado, pero lo frágil nunca viene entre lo primero. */
  private pack(): void {
    const load = [...MUDANZA.trips[this.trip].load];
    const solid = this.rng.shuffle(load.filter((k) => !isFragile(k)));
    const first = solid.splice(0, 4);
    this.queue = [...first, ...this.rng.shuffle([...solid, ...load.filter(isFragile)])];
    this.grid = null;
    this.wait = MUDANZA.swap;
  }

  private next(): void {
    const kind = this.queue.shift()!;
    this.current = { id: this.made++, kind, turn: 0, col: Math.floor((cols - sizeOf(kind, 0).w) / 2), y: -MUDANZA.hang };
    this.touching = 0;
    this.climbs = 0;
    this.armed = false;
  }

  /** Gira sobre su centro; si choca, prueba corriéndose un poco. */
  private rotate(t: Thing): boolean {
    const turn = (t.turn + 1) % 4;
    const [a, b] = [sizeOf(t.kind, t.turn), sizeOf(t.kind, turn)];
    const col = t.col + Math.floor((a.w - b.w + (t.turn % 2)) / 2);
    const y = Math.ceil(t.y);
    for (const up of this.climbs < MUDANZA.climbs ? [0, 1, 2] : [0]) for (const side of [0, -1, 1, -2, 2]) {
      if (!this.fits(t.kind, turn, col + side, y - up)) continue;
      if (up) this.climbs++;
      Object.assign(t, { turn, col: col + side, y: up ? y - up : this.fits(t.kind, turn, col + side, Math.floor(t.y)) ? t.y : y });
      return true;
    }
    return false;
  }

  private shift(dt: number, x: number, out: MudanzaEvent[]): void {
    if (x !== this.held) {
      this.held = x;
      this.repeat = slide.wait;
      if (x) this.nudge(x, out);
      return;
    }
    if (!x) return;
    this.repeat -= dt;
    if (this.repeat > 0) return;
    this.repeat += slide.every;
    this.nudge(x, out);
  }

  private nudge(x: number, out: MudanzaEvent[]): void {
    const t = this.current!;
    // Entre dos filas alcanza con que entre en la de abajo (nunca sube): así se puede meter en los huecos justos.
    for (const y of [t.y, Math.ceil(t.y)]) {
      if (!this.fits(t.kind, t.turn, t.col + x, Math.floor(y)) || !this.fits(t.kind, t.turn, t.col + x, Math.ceil(y))) continue;
      t.col += x;
      t.y = y;
      out.push({ type: 'move' });
      return;
    }
  }

  private fall(dt: number, down: boolean, out: MudanzaEvent[]): void {
    const t = this.current!;
    const floor = this.landing(t.kind, t.turn, t.col, t.y);
    if (t.y < floor) {
      t.y = Math.min(floor, t.y + (down ? MUDANZA.fast : MUDANZA.trips[this.trip].speed) * dt);
      this.touching = 0;
      return;
    }
    t.y = floor;
    this.touching += dt;
    if (!down && this.touching < MUDANZA.settle) return;
    this.settle(t, down, out);
  }

  private settle(t: Thing, hard: boolean, out: MudanzaEvent[]): void {
    this.current = null;
    this.wait = MUDANZA.swap;
    const cells = shapeOf(t.kind, t.turn);
    if (cells.some(([, r]) => t.y + r < 0)) {
      this.crashes++;
      out.push({ type: 'crash', thing: t });
    } else {
      const under = new Set(cells.map(([c, r]) => this.at(t.col + c, t.y + r + 1)));
      const thing: Loaded = { ...t, broken: false };
      this.loaded.push(thing);
      this.grid = null;
      this.carried++;
      out.push({ type: 'land', thing, hard });
      for (const u of under) if (u && isFragile(u.kind) && !u.broken) {
        u.broken = true;
        this.crushed++;
        out.push({ type: 'crush', thing: u });
      }
    }
    if (this.lives <= 0) {
      this.phase = 'lost';
      out.push({ type: 'lose' });
      return;
    }
    if (this.queue.length) return;
    this.safe += this.loaded.filter((l) => isFragile(l.kind) && !l.broken).length;
    if (this.trip + 1 < MUDANZA.trips.length) {
      this.away = MUDANZA.leave;
      out.push({ type: 'leave' });
    } else {
      this.phase = 'won';
      out.push({ type: 'win' });
    }
  }
}
