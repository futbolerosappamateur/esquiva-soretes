import { RNG } from '../core/rng';
import { COLS, INUNDACION, RAINS, ROWS } from './inundacionTuning';

export interface InundacionInput {
  /** -1, 0 o 1. */
  x: number;
  /** -1 (arriba), 0 o 1 (abajo). */
  y: number;
  /** Girar el caño, o destaparlo (un toque). */
  act: boolean;
}
export interface Cell {
  col: number;
  row: number;
}
/** Derecha, abajo, izquierda y arriba. */
export const STEPS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
export interface Pipe {
  kind: 'recto' | 'codo';
  /** Cuartos de vuelta, para el lado del reloj. El recto en 0 va de izquierda a derecha; el codo, de derecha a abajo. */
  turn: number;
  /** Los toques que faltan para destaparlo. */
  plug: number;
  coin: boolean;
}
export type InundacionEvent =
  | { type: 'move' | 'rain' | 'ready' | 'leak' | 'flood' | 'win' | 'lose' }
  | { type: 'turn' | 'unplug' | 'stuck'; at: Cell }
  /** El agua entró en un caño. */
  | { type: 'flow'; at: Cell }
  | { type: 'done'; dry: boolean; coins: number };

/** Los dos lados que une un caño. */
export const mouths = ({ kind, turn }: Pick<Pipe, 'kind' | 'turn'>): [number, number] => [turn % 4, (turn + (kind === 'recto' ? 2 : 1)) % 4];
const key = (c: Cell) => c.row * COLS + c.col;
const inside = (c: Cell) => c.col >= 0 && c.col < COLS && c.row >= 0 && c.row < ROWS;

/** Un camino al azar de la primera a la última columna, de `length` caños, sin cruzarse. */
export function makeRoute(length: number, rng: RNG): Cell[] {
  const path: Cell[] = [];
  const grow = (): boolean => {
    const last = path[path.length - 1];
    if (path.length === length) return last.col === COLS - 1;
    if (COLS - 1 - last.col > length - path.length) return false;
    for (const [x, y] of rng.shuffle([[1, 0], [0, 1], [0, -1]])) {
      const c = { col: last.col + x, row: last.row + y };
      if (!inside(c) || path.some((p) => p.col === c.col && p.row === c.row)) continue;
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
 * Se viene el agua: hay que girar los caños para llevar la lluvia de la calle
 * al Riachuelo antes de que llegue. Si se derrama un rato, se inunda.
 */
export class InundacionRun {
  /** `flow`: llueve y se juega; `rest`: entre aguacero y aguacero. */
  phase: 'flow' | 'rest' | 'won' | 'lost' = 'flow';
  time = 0;
  rain = 0;
  pipes: Pipe[] = [];
  /** El camino con el que se armó: siempre hay al menos ese. */
  route: Cell[] = [];
  /** La fila por donde baja el agua y la fila por donde sale. */
  entry = 0;
  exit = 0;
  cursor: Cell = { col: 0, row: 0 };
  /** Los caños con agua, en orden, y lo que avanzó en el último (0 a 1). */
  wet: Cell[] = [];
  fill = 0;
  /** Lo que falta para que el agua llegue al primer caño. */
  coming = 0;
  /** Cuánto hace que se está derramando. */
  spill = 0;
  /** El camino está armado hasta el río: el agua corre sola. */
  ready = false;
  faults = 0;
  dries = 0;
  coins = 0;
  private points = 0;
  private rainFaults = 0;
  /** Con cuánta ventaja se armó el camino (0 a 1): los caños que todavía estaban secos. */
  private early = 0;
  private busy = 0;
  private wait = 0;
  private held = { x: 0, y: 0, for: 0, first: true };
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.build();
  }

  get lives(): number {
    return Math.max(0, INUNDACION.lives - this.faults);
  }
  get score(): number {
    return this.points + (this.phase === 'won' ? INUNDACION.score.win + this.lives * INUNDACION.score.life : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.faults <= INUNDACION.stars.three ? 3 : this.faults <= INUNDACION.stars.two ? 2 : 1;
  }
  pipeAt(c: Cell): Pipe {
    return this.pipes[key(c)];
  }
  isWet(c: Cell): boolean {
    return this.wet.some((w) => w.col === c.col && w.row === c.row);
  }

  private build(): void {
    const { rng } = this;
    const { length, start, plugs } = RAINS[this.rain];
    const route = makeRoute(length, rng);
    this.route = route;
    this.entry = route[0].row;
    this.exit = route[length - 1].row;
    this.pipes = Array.from({ length: COLS * ROWS }, () => ({ kind: rng.chance(0.55) ? 'codo' : 'recto', turn: rng.int(0, 3), plug: 0, coin: false }) as Pipe);
    route.forEach((c, i) => {
      const from = i ? route[i - 1] : { col: -1, row: c.row };
      const to = route[i + 1] ?? { col: COLS, row: c.row };
      this.pipes[key(c)].kind = from.row === to.row || from.col === to.col ? 'recto' : 'codo';
    });
    // Que no salga armado de entrada: en el camino, casi todos torcidos.
    for (let i = 0; i < length; i++) {
      const pipe = this.pipeAt(route[i]);
      if (this.fits(route, i) && rng.chance(0.8)) pipe.turn = (pipe.turn + 1 + (pipe.kind === 'codo' ? rng.int(0, 2) : 0)) % 4;
    }
    if (this.trace().reached) this.pipeAt(route[0]).turn++;
    for (const c of rng.shuffle([...route]).slice(0, plugs)) this.pipeAt(c).plug = INUNDACION.plug;
    for (const c of rng.shuffle([...route]).filter((c) => !this.pipeAt(c).plug).slice(0, INUNDACION.loose)) this.pipeAt(c).coin = true;
    Object.assign(this, { cursor: { ...route[0] }, wet: [], fill: 0, coming: start, spill: 0, ready: false, rainFaults: 0 });
  }

  /** Si ese caño del camino ya está bien puesto. */
  private fits(route: Cell[], i: number): boolean {
    const c = route[i];
    const from = i ? route[i - 1] : { col: -1, row: c.row };
    const to = route[i + 1] ?? { col: COLS, row: c.row };
    const m = mouths(this.pipeAt(c)).map((s) => [c.col + STEPS[s][0], c.row + STEPS[s][1]].join());
    return m.includes([from.col, from.row].join()) && m.includes([to.col, to.row].join());
  }

  /** Por dónde iría el agua con los caños como están: hasta dónde llega y si sale al río. */
  trace(): { cells: Cell[]; reached: boolean } {
    const cells: Cell[] = [];
    let at: Cell = { col: 0, row: this.entry };
    let side = 2;
    for (;;) {
      if (at.col === COLS && at.row === this.exit) return { cells, reached: true };
      if (!inside(at) || cells.some((c) => c.col === at.col && c.row === at.row)) return { cells, reached: false };
      const pipe = this.pipeAt(at);
      const m = mouths(pipe);
      if (pipe.plug || !m.includes(side)) return { cells, reached: false };
      cells.push(at);
      const out = m[0] === side ? m[1] : m[0];
      at = { col: at.col + STEPS[out][0], row: at.row + STEPS[out][1] };
      side = (out + 2) % 4;
    }
  }

  step(dt: number, input: InundacionInput): InundacionEvent[] {
    if (this.phase === 'won' || this.phase === 'lost') return [];
    this.time += dt;
    const out: InundacionEvent[] = [];
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.rain++;
        this.build();
        this.phase = 'flow';
        out.push({ type: 'rain' });
      }
      return out;
    }
    this.point(dt, input, out);
    if (input.act) this.press(out);
    this.busy = Math.max(0, this.busy - dt);
    this.pour(dt, out);
    return out;
  }

  private point(dt: number, input: InundacionInput, out: InundacionEvent[]): void {
    const x = Math.sign(input.x);
    const y = x ? 0 : Math.sign(input.y);
    const { held } = this;
    if (x !== held.x || y !== held.y) this.held = { x, y, for: 0, first: true };
    else {
      held.for += dt;
      if (held.for < (held.first ? INUNDACION.move.first : INUNDACION.move.repeat)) return;
      Object.assign(held, { for: 0, first: false });
    }
    const to = { col: this.cursor.col + x, row: this.cursor.row + y };
    if ((!x && !y) || !inside(to)) return;
    this.cursor = to;
    out.push({ type: 'move' });
  }

  private press(out: InundacionEvent[]): void {
    const at = { ...this.cursor };
    const pipe = this.pipeAt(at);
    // El que ya tiene agua no se toca; con el camino armado, tampoco los demás.
    if (this.isWet(at) || this.ready) {
      out.push({ type: 'stuck', at });
      return;
    }
    if (this.busy > 0) return;
    if (pipe.plug) {
      pipe.plug--;
      out.push({ type: 'unplug', at });
    } else {
      pipe.turn = (pipe.turn + 1) % 4;
      this.busy = INUNDACION.turn;
      out.push({ type: 'turn', at });
    }
    if (this.trace().reached) {
      this.ready = true;
      this.early = 1 - this.wet.length / this.trace().cells.length;
      out.push({ type: 'ready' });
    }
  }

  private pour(dt: number, out: InundacionEvent[]): void {
    if (this.ready) this.coming = 0;
    if (this.coming > 0) {
      this.coming -= dt;
      return;
    }
    const { cells, reached } = this.trace();
    if (this.wet.length && this.fill < 1) {
      this.fill += dt / (this.ready ? INUNDACION.rush : RAINS[this.rain].tile);
      if (this.fill < 1) return;
      this.fill = 1;
    }
    const next = cells[this.wet.length];
    if (next) {
      this.wet.push(next);
      this.fill = 0;
      this.spill = 0;
      out.push({ type: 'flow', at: next });
      return;
    }
    if (reached) {
      this.finish(out);
      return;
    }
    if (this.spill === 0) out.push({ type: 'leak' });
    this.spill += dt;
    if (this.spill < INUNDACION.leak) return;
    // Se inundó: baja el agua y se empieza de nuevo, con los caños como quedaron.
    this.faults++;
    this.rainFaults++;
    Object.assign(this, { wet: [], fill: 0, spill: 0, coming: INUNDACION.again });
    out.push({ type: 'flood' });
    if (this.lives > 0) return;
    this.phase = 'lost';
    out.push({ type: 'lose' });
  }

  private finish(out: InundacionEvent[]): void {
    const { score, coins } = INUNDACION;
    const dry = this.rainFaults === 0;
    const paid = coins.rain + (dry ? coins.dry : 0) + this.wet.filter((c) => this.pipeAt(c).coin).length;
    this.coins += paid;
    this.points += this.wet.length * score.pipe + (dry ? score.dry : 0) + Math.round(score.pace * this.early);
    if (dry) this.dries++;
    out.push({ type: 'done', dry, coins: paid });
    if (this.rain === RAINS.length - 1) {
      this.phase = 'won';
      out.push({ type: 'win' });
      return;
    }
    this.phase = 'rest';
    this.wait = INUNDACION.rest;
  }
}
