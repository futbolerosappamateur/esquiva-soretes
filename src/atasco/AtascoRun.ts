import { RNG } from '../core/rng';
import { ATASCO, BOARDS, EXIT, SIZE } from './atascoTuning';

export interface AtascoInput {
  /** De -1 a 1. */
  x: number;
  /** De -1 (arriba) a 1 (abajo). */
  y: number;
  /** Agarrar el auto, o soltarlo (un toque). */
  act: boolean;
}
export interface Car {
  /** El 0 es la grúa. */
  id: number;
  across: boolean;
  /** La fila (si va acostado) o la columna (si va parado). */
  lane: number;
  /** El primer lugar que ocupa en su fila o columna. */
  at: number;
  long: number;
  /** Lo que le falta para terminar de limpiar el vidrio (s). */
  stuck: number;
}
export type AtascoEvent =
  | { type: 'move' | 'board' | 'win' | 'lose' }
  | { type: 'grab' | 'drop' | 'slide' | 'honk' | 'busy' | 'aim' | 'plop' | 'hint'; car: number }
  | { type: 'out'; neat: boolean; coins: number };
type Lane = Pick<Car, 'across' | 'lane' | 'at' | 'long'>;

/** Lee un tablero de letras. */
export function parse(rows: readonly string[]): Car[] {
  const cars = new Map<string, Car>();
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === '.') return;
      const car = cars.get(c);
      if (!car) cars.set(c, { id: c.charCodeAt(0) - 65, across: rows[y][x + 1] === c, lane: 0, at: 0, long: 1, stuck: 0 });
      else car.long++;
      const it = cars.get(c)!;
      if (it.long === 1) [it.lane, it.at] = it.across ? [y, x] : [x, y];
    }),
  );
  return [...cars.values()].sort((a, b) => a.id - b.id);
}

const cell = (c: Lane, at: number) => (c.across ? c.lane * SIZE + at : at * SIZE + c.lane);
/** Qué auto hay en cada lugar (-1: ninguno), con los autos en `at`. */
function plan(cars: readonly Lane[], at: readonly number[]): Int8Array {
  const g = new Int8Array(SIZE * SIZE).fill(-1);
  cars.forEach((c, i) => {
    for (let k = 0; k < c.long; k++) g[cell(c, at[i] + k)] = i;
  });
  return g;
}

/** La solución con menos corridas (mover un auto, los lugares que sea, es una): cuántas son y la primera. */
export function solve(cars: readonly Lane[]): { moves: number; first: { car: number; to: number } | null } | null {
  type Node = { at: number[]; first: { car: number; to: number } | null };
  let edge: Node[] = [{ at: cars.map((c) => c.at), first: null }];
  const seen = new Set([edge[0].at.join('')]);
  for (let moves = 0; edge.length; moves++) {
    const next: Node[] = [];
    for (const { at, first } of edge) {
      if (at[0] === EXIT.at) return { moves, first };
      const g = plan(cars, at);
      cars.forEach((c, i) => {
        for (const dir of [-1, 1]) {
          for (let to = at[i] + dir; ; to += dir) {
            const nose = dir < 0 ? to : to + c.long - 1;
            if (nose < 0 || nose >= SIZE || g[cell(c, nose)] >= 0) break;
            const moved = [...at];
            moved[i] = to;
            const key = moved.join('');
            if (seen.has(key)) continue;
            seen.add(key);
            next.push({ at: moved, first: first ?? { car: i, to } });
          }
        }
      });
    }
    edge = next;
  }
  return null;
}

/**
 * El atasco de Warnes: se agarra un auto, se lo corre por su fila o su
 * columna, y así hasta que la grúa de los soretes tenga la salida libre.
 */
export class AtascoRun {
  phase: 'play' | 'rest' | 'won' | 'lost' = 'play';
  time = 0;
  board = 0;
  cars: Car[] = [];
  cursor = { col: 0, row: 0 };
  /** El auto agarrado. */
  held: number | null = null;
  /** Las corridas de este atasco, y las de más de los anteriores. */
  moves = 0;
  extra = 0;
  solved = 0;
  coins = 0;
  /** El auto que conviene correr, si hace rato que no se avanza. */
  hint: number | null = null;
  /** La paloma ya eligió: a quién le toca y en cuánto (s). */
  aim: { car: number; in: number } | null = null;
  private points = 0;
  private from = 0;
  private idle = 0;
  private wait = 0;
  private next: number;
  private key = { x: 0, y: 0, for: 0, first: true };
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.next = this.rng.range(...(ATASCO.pigeon.every as unknown as [number, number]));
    this.build();
  }

  get left(): number {
    return Math.max(0, ATASCO.time - this.time);
  }
  get score(): number {
    return this.points + (this.phase === 'won' ? ATASCO.score.win + Math.floor(this.left) * ATASCO.score.second : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.extra <= ATASCO.stars.three ? 3 : this.extra <= ATASCO.stars.two ? 2 : 1;
  }
  /** El auto que hay en un lugar, o null. */
  carAt(col: number, row: number): Car | null {
    const i = plan(this.cars, this.cars.map((c) => c.at))[row * SIZE + col];
    return i < 0 ? null : this.cars[i];
  }

  private build(): void {
    this.cars = parse(BOARDS[this.board].rows);
    Object.assign(this, { cursor: { col: this.cars[0].at, row: EXIT.row }, held: null, moves: 0, hint: null, aim: null, idle: 0 });
  }

  step(dt: number, input: AtascoInput): AtascoEvent[] {
    if (this.phase === 'won' || this.phase === 'lost') return [];
    this.time += dt;
    const out: AtascoEvent[] = [];
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.board++;
        this.build();
        this.phase = 'play';
        out.push({ type: 'board' });
      }
      return out;
    }
    if (this.left <= 0) {
      this.phase = 'lost';
      out.push({ type: 'lose' });
      return out;
    }
    for (const c of this.cars) c.stuck = Math.max(0, c.stuck - dt);
    this.fly(dt, out);
    if (input.act) this.press(out);
    this.point(dt, input, out);
    this.think(dt, out);
    return out;
  }

  /** Con el dedo o el mouse: agarrar lo que haya en un lugar. */
  touch(col: number, row: number): AtascoEvent[] {
    const out: AtascoEvent[] = [];
    if (this.phase !== 'play' || col < 0 || col >= SIZE || row < 0 || row >= SIZE) return out;
    if (this.held !== null) this.release(out);
    this.cursor = { col, row };
    this.press(out);
    return out;
  }
  /** Correr un lugar el auto agarrado; `again`: sigue el mismo empujón. */
  pull(dir: number, again: boolean): AtascoEvent[] {
    const out: AtascoEvent[] = [];
    if (this.phase !== 'play' || this.held === null) return out;
    const car = this.cars[this.held];
    this.push(car, car.across ? dir : 0, car.across ? 0 : dir, again, out);
    return out;
  }
  /** Levantar el dedo. */
  letGo(): AtascoEvent[] {
    const out: AtascoEvent[] = [];
    if (this.phase === 'play' && this.held !== null) this.release(out);
    return out;
  }

  private press(out: AtascoEvent[]): void {
    if (this.held !== null) {
      this.release(out);
      return;
    }
    const car = this.carAt(this.cursor.col, this.cursor.row);
    if (!car) return;
    if (car.stuck > 0) {
      out.push({ type: 'busy', car: car.id });
      return;
    }
    this.held = car.id;
    this.from = car.at;
    out.push({ type: 'grab', car: car.id });
  }

  private release(out: AtascoEvent[]): void {
    const car = this.cars[this.held!];
    this.held = null;
    if (car.at !== this.from) {
      this.moves++;
      this.idle = 0;
      this.hint = null;
    }
    out.push({ type: 'drop', car: car.id });
  }

  private point(dt: number, input: AtascoInput, out: AtascoEvent[]): void {
    const flat = Math.abs(input.x) >= Math.abs(input.y);
    const x = flat && Math.abs(input.x) > 0.4 ? Math.sign(input.x) : 0;
    const y = !flat && Math.abs(input.y) > 0.4 ? Math.sign(input.y) : 0;
    const { key } = this;
    let again = false;
    if (x !== key.x || y !== key.y) this.key = { x, y, for: 0, first: true };
    else {
      key.for += dt;
      if (key.for < (key.first ? ATASCO.move.first : ATASCO.move.repeat)) return;
      Object.assign(key, { for: 0, first: false });
      again = true;
    }
    if (!x && !y) return;
    const { cursor } = this;
    if (this.held !== null) {
      this.push(this.cars[this.held], x, y, again, out);
      return;
    }
    const [col, row] = [cursor.col + x, cursor.row + y];
    if (col < 0 || col >= SIZE || row < 0 || row >= SIZE) return;
    this.cursor = { col, row };
    out.push({ type: 'move' });
  }

  private push(car: Car, x: number, y: number, again: boolean, out: AtascoEvent[]): void {
    const dir = car.across ? x : y;
    if (!dir) return;
    const nose = dir < 0 ? car.at - 1 : car.at + car.long;
    const [col, row] = car.across ? [nose, car.lane] : [car.lane, nose];
    if (nose < 0 || nose >= SIZE || this.carAt(col, row)) {
      // Contra otro auto, un bocinazo (uno solo por empujón).
      if (!again) out.push({ type: 'honk', car: car.id });
      return;
    }
    car.at += dir;
    this.cursor = { col: this.cursor.col + x, row: this.cursor.row + y };
    out.push({ type: 'slide', car: car.id });
    if (car.id === 0 && car.at === EXIT.at) this.leave(out);
  }

  /** La grúa llegó a la salida. */
  private leave(out: AtascoEvent[]): void {
    const { score, coins } = ATASCO;
    this.release(out);
    const over = Math.max(0, this.moves - BOARDS[this.board].par);
    const neat = over <= ATASCO.neat;
    const paid = coins.board + (neat ? coins.neat : 0);
    this.extra += over;
    this.solved++;
    this.coins += paid;
    this.points += score.board + Math.max(0, score.neat - over * score.extra);
    this.aim = null;
    out.push({ type: 'out', neat, coins: paid });
    if (this.board === BOARDS.length - 1) {
      this.phase = 'won';
      out.push({ type: 'win' });
      return;
    }
    this.phase = 'rest';
    this.wait = ATASCO.rest;
  }

  /** La paloma elige un auto, avisa y lo deja frenado un ratito. Ni la grúa ni el que se está corriendo. */
  private fly(dt: number, out: AtascoEvent[]): void {
    const { pigeon } = ATASCO;
    if (this.aim) {
      this.aim.in -= dt;
      if (this.aim.in > 0) return;
      const car = this.cars[this.aim.car];
      this.aim = null;
      if (car.id === this.held) return;
      car.stuck = pigeon.stuck;
      out.push({ type: 'plop', car: car.id });
      return;
    }
    this.next -= dt;
    if (this.next > 0) return;
    this.next = this.rng.range(pigeon.every[0], pigeon.every[1]);
    const free = this.cars.filter((c) => c.id !== 0 && c.id !== this.held);
    const car = this.rng.pick(free);
    this.aim = { car: car.id, in: pigeon.warn };
    out.push({ type: 'aim', car: car.id });
  }

  private think(dt: number, out: AtascoEvent[]): void {
    if (this.phase !== 'play' || this.held !== null || this.hint !== null) return;
    this.idle += dt;
    if (this.idle < ATASCO.hint) return;
    this.hint = solve(this.cars)?.first?.car ?? null;
    if (this.hint !== null) out.push({ type: 'hint', car: this.hint });
  }
}
