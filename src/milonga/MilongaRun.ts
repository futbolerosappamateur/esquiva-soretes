import { RNG } from '../core/rng';
import { COLS, MILONGA, ROWS, SONGS, timeFor } from './milongaTuning';

export interface MilongaInput {
  /** -1, 0 o 1. */
  x: number;
  /** -1 (arriba), 0 o 1 (abajo). */
  y: number;
  /** Prender la luz (un toque). */
  act: boolean;
}
export interface Cell {
  col: number;
  row: number;
}
export type MilongaEvent =
  | { type: 'song' | 'dark' | 'light' | 'nolight' | 'late' | 'win' | 'lose' }
  /** Los maestros pisaron la baldosa `index` del camino. */
  | { type: 'show'; index: number }
  | { type: 'step'; from: Cell; to: Cell; fresh: boolean }
  | { type: 'splat'; at: Cell }
  | { type: 'done'; clean: boolean; coins: number };

const same = (a: Cell, b: Cell) => a.col === b.col && a.row === b.row;

/**
 * Un camino de la primera a la última columna, de `length` baldosas. Nunca pasa al lado de sí mismo: así,
 * desde cada baldosa hay una sola que sigue.
 */
export function makePath(length: number, rng: RNG): Cell[] {
  const path: Cell[] = [];
  const free = (c: Cell) => c.row >= 0 && c.row < ROWS && c.col < COLS && path.slice(0, -1).every((p) => Math.abs(p.col - c.col) + Math.abs(p.row - c.row) > 1);
  const grow = (): boolean => {
    const last = path[path.length - 1];
    if (path.length === length) return last.col === COLS - 1;
    if (COLS - 1 - last.col > length - path.length) return false;
    const next = rng.shuffle([
      { col: last.col + 1, row: last.row },
      { col: last.col, row: last.row - 1 },
      { col: last.col, row: last.row + 1 },
    ]);
    for (const c of next) {
      if (!free(c)) continue;
      path.push(c);
      if (grow()) return true;
      path.pop();
    }
    return false;
  };
  for (const row of rng.shuffle(Array.from({ length: ROWS }, (_, i) => i))) {
    path.splice(0, path.length, { col: 0, row });
    if (grow()) return path;
  }
  throw new Error(`no hay camino de ${length}`);
}

/**
 * La milonga a oscuras: los maestros bailan un camino, se corta la luz y hay
 * que repetirlo de memoria. Cualquier otra baldosa tiene un sorete.
 */
export class MilongaRun {
  /** `show`: bailan los maestros; `dark`: le toca a uno; `rest`: entre tema y tema. */
  phase: 'show' | 'dark' | 'rest' | 'won' | 'lost' = 'show';
  time = 0;
  song = 0;
  path: Cell[] = [];
  /** Hasta qué baldosa bailaron los maestros. */
  shown = -1;
  /** La baldosa del camino donde está uno, y la más lejos a la que llegó. */
  index = 0;
  best = 0;
  /** Lo que queda para terminar el tema. */
  left = 0;
  /** Lo que queda de luz pedida. */
  lit = 0;
  lights: number = MILONGA.lights;
  /** Lo que falta para poder dar otro paso, y si es por el susto. */
  busy = 0;
  stunned = false;
  /** Los soretes que ya se pisaron en este tema: quedan a la vista. */
  splats: Cell[] = [];
  faults = 0;
  cleans = 0;
  coins = 0;
  private points = 0;
  private wait: number = MILONGA.ready;
  private songFaults = 0;
  private held = { x: 0, y: 0, for: 0 };
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.path = makePath(SONGS[0].length, this.rng);
  }

  get lives(): number {
    return Math.max(0, MILONGA.lives - this.faults);
  }
  get at(): Cell {
    return this.path[this.index];
  }
  get score(): number {
    const { score } = MILONGA;
    return this.points + (this.phase === 'won' ? score.win + this.lives * score.life + this.lights * score.light : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.faults <= MILONGA.stars.three ? 3 : this.faults <= MILONGA.stars.two ? 2 : 1;
  }

  step(dt: number, input: MilongaInput): MilongaEvent[] {
    if (this.phase === 'won' || this.phase === 'lost') return [];
    this.time += dt;
    const out: MilongaEvent[] = [];
    if (this.phase === 'show') this.show(dt, out);
    else if (this.phase === 'rest') this.pause(dt, out);
    else this.dance(dt, input, out);
    // Lo que ya venía apretado cuando se apaga la luz no cuenta como un paso.
    if (this.phase !== 'dark') this.held = { x: Math.sign(input.x), y: Math.sign(input.y), for: 0 };
    return out;
  }

  private show(dt: number, out: MilongaEvent[]): void {
    this.wait -= dt;
    if (this.wait > 0) return;
    if (this.shown < this.path.length - 1) {
      this.shown++;
      const last = this.shown === this.path.length - 1;
      this.wait += last ? MILONGA.hold : SONGS[this.song].beat;
      out.push({ type: 'show', index: this.shown });
      return;
    }
    this.phase = 'dark';
    this.left = timeFor(this.path.length);
    out.push({ type: 'dark' });
  }

  private pause(dt: number, out: MilongaEvent[]): void {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.song++;
    Object.assign(this, { phase: 'show', path: makePath(SONGS[this.song].length, this.rng), shown: -1, index: 0, best: 0, lit: 0, busy: 0, stunned: false, splats: [], songFaults: 0, wait: MILONGA.ready });
    out.push({ type: 'song' });
  }

  private dance(dt: number, input: MilongaInput, out: MilongaEvent[]): void {
    this.lit = Math.max(0, this.lit - dt);
    this.left -= dt;
    if (this.left <= 0) {
      this.left = timeFor(this.path.length);
      this.lit = MILONGA.light;
      out.push({ type: 'late' });
      this.fault(out);
      return;
    }
    if (input.act) this.turnOn(out);
    const [x, y] = [Math.sign(input.x), input.x ? 0 : Math.sign(input.y)];
    const fresh = x !== this.held.x || y !== this.held.y;
    this.held = { x, y, for: fresh ? 0 : this.held.for + dt };
    this.busy -= dt;
    if (this.busy > 0) {
      // El que se apura no pierde el paso: sale apenas puede.
      if (fresh) this.held.for = MILONGA.repeat;
      return;
    }
    this.stunned = false;
    if ((!x && !y) || (!fresh && this.held.for < MILONGA.repeat)) return;
    this.held.for = 0;
    this.move({ col: this.at.col + x, row: this.at.row + y }, out);
  }

  private move(to: Cell, out: MilongaEvent[]): void {
    if (to.col < 0 || to.col >= COLS || to.row < 0 || to.row >= ROWS) return;
    const from = this.at;
    const next = this.path[this.index + 1];
    const forward = !!next && same(next, to);
    const back = this.index > 0 && same(this.path[this.index - 1], to);
    if (!forward && !back) {
      // Pisar dos veces el mismo, que ya está a la vista, no se cobra: no lo deja pasar.
      if (this.splats.some((s) => same(s, to))) return;
      this.splats.push(to);
      this.busy = MILONGA.stun;
      this.stunned = true;
      out.push({ type: 'splat', at: to });
      this.fault(out);
      return;
    }
    this.busy = MILONGA.step;
    this.index += forward ? 1 : -1;
    const fresh = this.index > this.best;
    if (fresh) {
      this.best = this.index;
      this.points += MILONGA.score.step;
    }
    out.push({ type: 'step', from, to, fresh });
    if (this.index === this.path.length - 1) this.finish(out);
  }

  private finish(out: MilongaEvent[]): void {
    const { score, coins } = MILONGA;
    const clean = this.songFaults === 0;
    const paid = coins.song + (clean ? coins.clean : 0);
    this.coins += paid;
    this.points += (clean ? score.clean : 0) + Math.round(score.pace * (this.left / timeFor(this.path.length)));
    if (clean) this.cleans++;
    out.push({ type: 'done', clean, coins: paid });
    if (this.song === SONGS.length - 1) {
      this.phase = 'won';
      out.push({ type: 'win' });
      return;
    }
    this.phase = 'rest';
    this.wait = MILONGA.rest;
  }

  private turnOn(out: MilongaEvent[]): void {
    if (this.lit > 0) return;
    if (this.lights <= 0) {
      out.push({ type: 'nolight' });
      return;
    }
    this.lights--;
    this.lit = MILONGA.light;
    out.push({ type: 'light' });
  }

  private fault(out: MilongaEvent[]): void {
    this.faults++;
    this.songFaults++;
    if (this.lives > 0) return;
    this.phase = 'lost';
    out.push({ type: 'lose' });
  }
}
