import { RNG } from '../core/rng';
import { CAJON, PEDIDOS, SORETE, type Pedido } from './cajonTuning';

const N = CAJON.lado;
export const CELLS = N * N;

export interface Pieza {
  id: number;
  kind: number;
  coin: boolean;
  /** Un taladro: al alinearse, se lleva toda su fila y su columna. */
  taladro: boolean;
  /** Dónde se la ve (en lugares). */
  x: number;
  y: number;
}
export interface CajonInput {
  /** Los dos lugares que se quieren cambiar. */
  swap?: readonly [number, number] | null;
}
export type CajonEvent =
  | { type: 'swap' | 'bad'; a: number; b: number }
  | { type: 'clear'; piezas: Pieza[]; cadena: number }
  | { type: 'drill'; cell: number }
  | { type: 'made'; cell: number }
  | { type: 'land' | 'shuffle' | 'done' | 'out' | 'start' | 'win' | 'lose' };

export const near = (a: number, b: number): boolean => Math.abs((a % N) - (b % N)) + Math.abs(Math.floor(a / N) - Math.floor(b / N)) === 1;

/** Las filas y columnas de tres o más iguales. */
export function runs(kinds: readonly number[]): number[][] {
  const out: number[][] = [];
  for (const [step, line] of [
    [1, N],
    [N, 1],
  ]) {
    for (let l = 0; l < N; l++) {
      let run: number[] = [];
      for (let i = 0; i <= N; i++) {
        const c = l * line + i * step;
        if (i < N && run.length && kinds[c] === kinds[run[0]]) run.push(c);
        else {
          if (run.length >= 3 && kinds[run[0]] !== SORETE) out.push(run);
          run = i < N ? [c] : [];
        }
      }
    }
  }
  return out;
}
/** Todos los cambios que alinean algo. */
export function moves(kinds: readonly number[]): [number, number][] {
  const out: [number, number][] = [];
  const k = [...kinds];
  for (let a = 0; a < CELLS; a++) {
    for (const b of [a + 1, a + N]) {
      if (b >= CELLS || !near(a, b) || k[a] === SORETE || k[b] === SORETE || k[a] === k[b]) continue;
      [k[a], k[b]] = [k[b], k[a]];
      if (runs(k).length) out.push([a, b]);
      [k[a], k[b]] = [k[b], k[a]];
    }
  }
  return out;
}

/** La vuelta entera de «El cajón de la ferretera», sin nada de dibujo. */
export class CajonRun {
  phase: 'play' | 'rest' | 'won' | 'lost' = 'play';
  /** Lo que está pasando adentro del cajón. */
  mode: 'quieto' | 'cambio' | 'vuelta' | 'limpia' | 'cae' = 'quieto';
  time = 0;
  board = 0;
  grid: (Pieza | null)[] = [];
  /** Lo que falta juntar: [pieza, cuántas]. */
  falta: [number, number][] = [];
  movimientos = 0;
  coins = 0;
  vidas: number = CAJON.vidas;
  /** Los movimientos que sobraron en los pedidos ya entregados. */
  sobra = 0;
  /** Un cambio que sirve, si hace rato que no se juega. */
  hint: [number, number] | null = null;
  done = false;
  private quieto = 0;
  private t = 0;
  private par: [number, number] = [0, 0];
  private v = 0;
  private cadena = 0;
  private ids = 0;
  private wait = 0;
  /** Las monedas de este pedido que ya se juntaron (al repetirlo no vuelven). */
  private juntadas = 0;
  private puntos = 0;
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.open(0);
  }

  get pedido(): Pedido {
    return PEDIDOS[this.board];
  }
  get score(): number {
    return this.puntos + (this.phase === 'won' ? CAJON.score.win : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.sobra >= CAJON.stars.three ? 3 : this.sobra >= CAJON.stars.two ? 2 : 1;
  }
  get kinds(): number[] {
    return this.grid.map((p) => p?.kind ?? SORETE);
  }
  get ready(): boolean {
    return this.phase === 'play' && this.mode === 'quieto';
  }
  canMove(cell: number): boolean {
    return cell >= 0 && cell < CELLS && (this.grid[cell]?.kind ?? SORETE) !== SORETE;
  }

  step(dt: number, input: CajonInput = {}): CajonEvent[] {
    const out: CajonEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        if (this.done) this.open(this.board + 1);
        else this.fill();
        out.push({ type: 'start' });
      }
      return out;
    }
    this.t += dt;
    switch (this.mode) {
      case 'quieto':
        this.quieto += dt;
        if (!this.hint && this.quieto >= CAJON.pista) this.hint = this.rng.pick(moves(this.kinds));
        if (input.swap) this.change(input.swap[0], input.swap[1], out);
        break;
      case 'cambio':
      case 'vuelta':
        this.slide();
        break;
      case 'limpia':
        if (this.t >= CAJON.limpia) this.drop();
        break;
      case 'cae':
        this.fall(dt, out);
        break;
    }
    if (this.mode === 'cambio' && this.t >= CAJON.cambio) {
      this.movimientos -= 1;
      this.clear(out);
    } else if (this.mode === 'vuelta' && this.t >= CAJON.cambio * 2) this.calm();
    return out;
  }

  // ---------------------------------------------------------------- adentro

  private calm(): void {
    for (let c = 0; c < CELLS; c++) this.place(c);
    this.mode = 'quieto';
    this.quieto = 0;
    this.hint = null;
  }
  private place(c: number): void {
    const p = this.grid[c];
    if (p) [p.x, p.y] = [c % N, Math.floor(c / N)];
  }
  private make(kind: number, c: number, coin = false): Pieza {
    return { id: this.ids++, kind, coin, taladro: false, x: c % N, y: Math.floor(c / N) };
  }

  private open(n: number): void {
    this.board = n;
    this.juntadas = 0;
    this.fill();
  }

  /** Llena el cajón: nada alineado de entrada, y con algo para hacer. */
  private fill(): void {
    const p = this.pedido;
    const donde = (n: number) => {
      const cells = Array.from({ length: CELLS }, (_, i) => i);
      return new Set(Array.from({ length: n }, () => cells.splice(this.rng.int(0, cells.length - 1), 1)[0]));
    };
    const soretes = donde(p.soretes);
    let kinds: number[];
    do {
      kinds = Array.from({ length: CELLS }, (_, c) => (soretes.has(c) ? SORETE : this.rng.int(0, p.clases - 1)));
    } while (runs(kinds).length || moves(kinds).length < 4);
    this.grid = kinds.map((k, c) => this.make(k, c));
    const libres = this.grid.filter((q): q is Pieza => q !== null && q.kind !== SORETE);
    for (let k = this.juntadas; k < CAJON.coins; k++) libres.splice(this.rng.int(0, libres.length - 1), 1)[0].coin = true;
    this.falta = [...p.pide.map(([k, n]): [number, number] => [k, n]), ...(p.soretes ? [[SORETE, p.soretes] as [number, number]] : [])];
    this.movimientos = p.movimientos;
    this.phase = 'play';
    this.done = false;
    this.calm();
  }

  private change(a: number, b: number, out: CajonEvent[]): void {
    if (!this.canMove(a) || !this.canMove(b) || !near(a, b)) return;
    this.par = [a, b];
    this.t = 0;
    this.hint = null;
    [this.grid[a], this.grid[b]] = [this.grid[b], this.grid[a]];
    if (runs(this.kinds).length) {
      this.mode = 'cambio';
      this.cadena = 0;
      out.push({ type: 'swap', a, b });
      return;
    }
    [this.grid[a], this.grid[b]] = [this.grid[b], this.grid[a]];
    this.mode = 'vuelta';
    out.push({ type: 'bad', a, b });
  }

  /** Se corren los dos (y vuelven, si no servía). */
  private slide(): void {
    const k = Math.min(1, this.t / CAJON.cambio);
    const ida = this.mode === 'cambio' ? 1 - k : this.t <= CAJON.cambio ? k * 0.6 : Math.max(0, 2 - this.t / CAJON.cambio) * 0.6;
    const [a, b] = this.par;
    for (const [c, o] of [
      [a, b],
      [b, a],
    ]) {
      const p = this.grid[c];
      if (!p) continue;
      p.x = (c % N) + ((o % N) - (c % N)) * ida;
      p.y = Math.floor(c / N) + (Math.floor(o / N) - Math.floor(c / N)) * ida;
    }
  }

  private clear(out: CajonEvent[]): void {
    const lines = runs(this.kinds);
    const fuera = new Set<number>(lines.flat());
    // Los que se alinean de a cuatro o más dejan un taladro.
    const nuevos = new Set<number>();
    for (const l of lines) if (l.length >= 4 && !l.some((c) => this.grid[c]?.taladro)) nuevos.add(l.find((c) => this.par.includes(c)) ?? l[Math.floor(l.length / 2)]);
    // Al lado de lo que se alinea, los soretes no aguantan.
    for (const c of [...fuera]) for (const o of [c - 1, c + 1, c - N, c + N]) if (o >= 0 && o < CELLS && near(c, o) && this.grid[o]?.kind === SORETE) fuera.add(o);
    const listos = new Set<number>();
    for (;;) {
      const d = [...fuera].find((c) => this.grid[c]?.taladro && !listos.has(c));
      if (d === undefined) break;
      listos.add(d);
      out.push({ type: 'drill', cell: d });
      for (let i = 0; i < N; i++) {
        fuera.add(Math.floor(d / N) * N + i);
        fuera.add(i * N + (d % N));
      }
    }
    this.cadena += 1;
    const piezas: Pieza[] = [];
    for (const c of fuera) {
      const p = this.grid[c];
      if (!p) continue;
      const pide = this.falta.find(([k]) => k === p.kind);
      if (pide) pide[1] = Math.max(0, pide[1] - 1);
      if (p.coin) {
        this.coins += 1;
        this.juntadas += 1;
      }
      piezas.push({ ...p });
      if (nuevos.has(c)) {
        Object.assign(p, { taladro: true, coin: false });
        out.push({ type: 'made', cell: c });
      } else this.grid[c] = null;
    }
    out.push({ type: 'clear', piezas, cadena: this.cadena });
    for (let c = 0; c < CELLS; c++) this.place(c);
    this.par = [-1, -1];
    this.mode = 'limpia';
    this.t = 0;
  }

  /** Baja todo lo que quedó en el aire, y entran piezas nuevas por arriba. */
  private drop(): void {
    for (let x = 0; x < N; x++) {
      const col: Pieza[] = [];
      for (let y = N - 1; y >= 0; y--) {
        const p = this.grid[y * N + x];
        if (p) col.push(p);
      }
      const vacios = N - col.length;
      for (let k = 0; k < vacios; k++) col.push({ ...this.make(this.rng.int(0, this.pedido.clases - 1), x), y: -1 - k });
      for (let y = N - 1; y >= 0; y--) this.grid[y * N + x] = col[N - 1 - y];
    }
    this.mode = 'cae';
    this.v = CAJON.cae;
  }

  private fall(dt: number, out: CajonEvent[]): void {
    this.v += CAJON.apura * dt;
    let moving = false;
    this.grid.forEach((p, c) => {
      if (!p) return;
      const y = Math.floor(c / N);
      p.y = Math.min(y, p.y + this.v * dt);
      if (p.y < y) moving = true;
    });
    if (moving) return;
    out.push({ type: 'land' });
    if (runs(this.kinds).length) this.clear(out);
    else this.settle(out);
  }

  private settle(out: CajonEvent[]): void {
    this.calm();
    const { pedido, sobra } = CAJON.score;
    if (this.falta.every(([, n]) => n === 0)) {
      this.sobra += this.movimientos;
      this.puntos += pedido + this.movimientos * sobra;
      this.done = true;
      out.push({ type: 'done' });
      if (this.board < PEDIDOS.length - 1) this.pause();
      else {
        this.phase = 'won';
        out.push({ type: 'win' });
      }
      return;
    }
    if (this.movimientos <= 0) {
      this.vidas -= 1;
      out.push({ type: 'out' });
      if (this.vidas > 0) this.pause();
      else {
        this.phase = 'lost';
        out.push({ type: 'lose' });
      }
      return;
    }
    if (!moves(this.kinds).length) this.shuffle(out);
  }

  /** No quedó nada para hacer: se sacude el cajón. */
  private shuffle(out: CajonEvent[]): void {
    const lugares = this.grid.flatMap((p, c) => (p && p.kind !== SORETE ? [c] : []));
    do {
      const sueltas = lugares.map((c) => this.grid[c]);
      for (const c of lugares) this.grid[c] = sueltas.splice(this.rng.int(0, sueltas.length - 1), 1)[0];
    } while (runs(this.kinds).length || !moves(this.kinds).length);
    this.calm();
    out.push({ type: 'shuffle' });
  }

  private pause(): void {
    this.phase = 'rest';
    this.wait = CAJON.rest;
  }
}
