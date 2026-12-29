import { RNG } from '../core/rng';
import { ASKS, COLORS, ITEMS, KINDS, PULGAS, STALLS } from './pulgasTuning';

export interface PulgasInput {
  /** De -1 a 1. */
  x: number;
  /** De -1 (arriba) a 1 (abajo). */
  y: number;
  /** Agarrar lo que está bajo la mano (un toque). */
  act: boolean;
}
/** Lo que hay en un lugar: un cachivache (0 a ITEMS-1), un sorete o nada. */
export const POOP = -1;
export const EMPTY = -2;
export const kindOf = (item: number) => KINDS[Math.floor(item / COLORS.length)];
export const colorOf = (item: number) => item % COLORS.length;
/** «LA LÁMPARA ROJA». */
export function nameOf(item: number): string {
  const kind = kindOf(item);
  return `${kind.la ? 'LA' : 'EL'} ${kind.name} ${COLORS[colorOf(item)][kind.la ? 'la' : 'el']}`;
}

export interface Flea {
  id: number;
  /** Dónde está parada; null: la cazaron y todavía no volvió. */
  cell: number | null;
  /** Lo que falta para el próximo salto, o para volver (s). */
  in: number;
  hops: number;
}
export type PulgasEvent =
  | { type: 'move' | 'stall' | 'hint' | 'ask' | 'win' | 'lose' }
  | { type: 'found'; cell: number; item: number; quick: boolean }
  | { type: 'wrong' | 'poop' | 'empty'; cell: number }
  | { type: 'hop'; flea: number; from: number | null; to: number }
  | { type: 'caught'; flea: number; cell: number; paid: boolean }
  | { type: 'swap'; a: number; b: number }
  | { type: 'done'; stall: number };

/**
 * El mercado de pulgas: cada cliente pide un cachivache y hay que encontrarlo
 * en la montaña. Las pulgas saltan de cosa en cosa y cada tanto cambian dos de
 * lugar; entre las cosas también hay soretes.
 */
export class PulgasRun {
  phase: 'play' | 'rest' | 'won' | 'lost' = 'play';
  /** El reloj del turno: corre con el tiempo y con cada error. */
  spent = 0;
  time = 0;
  stall = 0;
  cells: number[] = [];
  /** Lo que piden los clientes de este puesto, en orden. */
  asks: number[] = [];
  asked = 0;
  fleas: Flea[] = [];
  cursor = { col: 0, row: 0 };
  found = 0;
  errors = 0;
  caught = 0;
  coins = 0;
  hint = false;
  private points = 0;
  /** Lo que lleva esperando este cliente (s). */
  private looking = 0;
  private wait = 0;
  private key = { x: 0, y: 0, for: 0, first: true };
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.build();
  }

  get shape(): (typeof STALLS)[number] {
    return STALLS[this.stall];
  }
  /** Lo que se está buscando (null: todavía no llegó el que sigue). */
  get wanted(): number | null {
    return this.phase === 'play' && this.wait <= 0 && this.asked < this.asks.length ? this.asks[this.asked] : null;
  }
  get left(): number {
    return Math.max(0, PULGAS.time - this.spent);
  }
  get score(): number {
    return this.points + (this.phase === 'won' ? PULGAS.score.win + Math.floor(this.left) * PULGAS.score.second : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.left >= PULGAS.stars.three ? 3 : this.left >= PULGAS.stars.two ? 2 : 1;
  }

  /** Un pasito del juego. */
  step(dt: number, input: PulgasInput): PulgasEvent[] {
    const out: PulgasEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait > 0) return out;
      this.stall++;
      this.build();
      this.phase = 'play';
      out.push({ type: 'stall' });
      return out;
    }
    this.spent += dt;
    if (this.wait > 0) {
      this.wait -= dt;
      if (this.wait <= 0 && this.looking === 0) out.push({ type: 'ask' });
    }
    if (this.wanted !== null) {
      this.looking += dt;
      if (!this.hint && this.looking > PULGAS.hint) {
        this.hint = true;
        out.push({ type: 'hint' });
      }
    }
    this.steer(dt, input, out);
    if (input.act) out.push(...this.touch(this.cursor.col, this.cursor.row));
    if (this.phase === 'play') this.jump(dt, out);
    this.late(out);
    return out;
  }

  /** Meter la mano en un lugar (con el dedo, directo ahí). */
  touch(col: number, row: number): PulgasEvent[] {
    const { cols, rows } = this.shape;
    if (this.phase !== 'play' || this.wait > 0 || col < 0 || row < 0 || col >= cols || row >= rows) return [];
    this.cursor = { col, row };
    const cell = row * cols + col;
    const item = this.cells[cell];
    if (item === this.wanted) return this.give(cell, item);
    const flea = this.fleas.find((f) => f.cell === cell);
    if (flea) {
      this.caught++;
      const paid = this.caught <= PULGAS.maxFleas;
      if (paid) {
        this.coins += PULGAS.coins.flea;
        this.points += PULGAS.score.flea;
      }
      Object.assign(flea, { cell: null, in: PULGAS.flea.back });
      return [{ type: 'caught', flea: flea.id, cell, paid }];
    }
    if (item === EMPTY) return [{ type: 'empty', cell }];
    const type = item === POOP ? 'poop' : 'wrong';
    this.errors++;
    this.spent += PULGAS.cost[type];
    this.wait = PULGAS.oops;
    const out: PulgasEvent[] = [{ type, cell }];
    this.late(out);
    return out;
  }

  private give(cell: number, item: number): PulgasEvent[] {
    const quick = this.looking <= PULGAS.quick;
    this.points += PULGAS.score.found + (quick ? PULGAS.score.quick : 0);
    this.cells[cell] = EMPTY;
    this.found++;
    this.asked++;
    this.looking = 0;
    this.hint = false;
    const out: PulgasEvent[] = [{ type: 'found', cell, item, quick }];
    if (this.asked < this.asks.length) {
      this.wait = PULGAS.next;
      return out;
    }
    this.coins += PULGAS.coins.stall;
    out.push({ type: 'done', stall: this.stall });
    if (this.stall + 1 < STALLS.length) {
      this.phase = 'rest';
      this.wait = PULGAS.rest;
    } else {
      this.phase = 'won';
      out.push({ type: 'win' });
    }
    return out;
  }

  private late(out: PulgasEvent[]): void {
    if (this.phase !== 'play' || this.left > 0) return;
    this.phase = 'lost';
    out.push({ type: 'lose' });
  }

  private steer(dt: number, { x, y }: PulgasInput, out: PulgasEvent[]): void {
    const { key, cursor } = this;
    const [kx, ky] = [Math.abs(x) > 0.4 ? Math.sign(x) : 0, Math.abs(y) > 0.4 ? Math.sign(y) : 0];
    if (!kx && !ky) {
      Object.assign(key, { x: 0, y: 0 });
      return;
    }
    if (kx !== key.x || ky !== key.y) Object.assign(key, { x: kx, y: ky, for: 0, first: true });
    else {
      key.for -= dt;
      if (key.for > 0) return;
    }
    key.for = key.first ? PULGAS.move.first : PULGAS.move.repeat;
    key.first = false;
    const { cols, rows } = this.shape;
    const col = Math.min(cols - 1, Math.max(0, cursor.col + kx));
    const row = Math.min(rows - 1, Math.max(0, cursor.row + ky));
    if (col === cursor.col && row === cursor.row) return;
    this.cursor = { col, row };
    out.push({ type: 'move' });
  }

  /** Las pulgas: cada tantos saltos, la que salta se lleva lo que tenía abajo y deja lo otro. */
  private jump(dt: number, out: PulgasEvent[]): void {
    for (const flea of this.fleas) {
      flea.in -= dt;
      if (flea.in > 0) continue;
      const from = flea.cell;
      const free = this.cells.flatMap((item, i) => (item >= 0 && !this.fleas.some((f) => f.cell === i) ? [i] : []));
      flea.in = this.rng.range(PULGAS.flea.every[0], PULGAS.flea.every[1]);
      if (!free.length) continue;
      const to = free[this.rng.int(0, free.length - 1)];
      flea.cell = to;
      flea.hops++;
      out.push({ type: 'hop', flea: flea.id, from, to });
      if (from === null || flea.hops % PULGAS.flea.swap || this.cells[from] < 0) continue;
      [this.cells[from], this.cells[to]] = [this.cells[to], this.cells[from]];
      out.push({ type: 'swap', a: from, b: to });
    }
  }

  private shuffled<T>(list: T[]): T[] {
    for (let i = list.length - 1; i > 0; i--) {
      const j = this.rng.int(0, i);
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  private build(): void {
    const { cols, rows, poops, fleas, asks } = this.shape;
    const items = this.shuffled(Array.from({ length: ITEMS }, (_, i) => i)).slice(0, cols * rows - poops);
    this.asks = items.slice(0, asks);
    this.cells = this.shuffled([...items, ...Array.from({ length: poops }, () => POOP)]);
    this.fleas = Array.from({ length: fleas }, (_, id) => ({ id, cell: null, in: 1 + id * 1.3, hops: 0 }));
    this.cursor = { col: Math.floor(cols / 2), row: Math.floor(rows / 2) };
    Object.assign(this, { asked: 0, looking: 0, hint: false, wait: 0 });
  }
}

/** Para las reglas online: los puntos más altos, sin lo que sobra del turno. */
export const MAX_POINTS = PULGAS.score.win + ASKS * (PULGAS.score.found + PULGAS.score.quick) + PULGAS.maxFleas * PULGAS.score.flea;
