import { RNG } from '../core/rng';
import { ESPEJOS, SALAS, type Sala } from './espejosTuning';

const { cols: W, rows: H } = ESPEJOS;
export const CELLS = W * H;
/** Para dónde va el rayo: derecha, abajo, izquierda, arriba. */
const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];
/** Un espejo cambia el rumbo según cómo está: `/` (0) o `\` (1). */
const bounce = (dir: number, state: number) => (state ? dir ^ 1 : 3 - dir);

export interface Plano {
  /** La fila por donde entra el sol, desde la izquierda. */
  row: number;
  /** El lugar de cada espejo; el estado de cada uno es un bit, en este orden. */
  espejos: readonly number[];
  /** Los primeros tantos son de vidrio. */
  vidrios: number;
  soretes: readonly number[];
  lamparas: readonly number[];
}
/** Un tramo derecho del rayo, en lugares (-1 y `cols` o `rows`: afuera). */
export interface Tramo {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export interface Rayo {
  /** Cuáles pisa. */
  luz: Uint8Array;
  tramos: Tramo[];
  /** Los soretes que le cortan el paso. */
  tapado: number[];
  /** Cuántos espejos toca. */
  rebotes: number;
}

/** Por dónde va el rayo con los espejos así. */
export function trace(p: Pick<Plano, 'row' | 'espejos' | 'vidrios' | 'soretes'>, mask: number): Rayo {
  const luz = new Uint8Array(CELLS);
  const seen = new Uint8Array(CELLS * 4);
  const tramos: Tramo[] = [];
  const tapado: number[] = [];
  const tocados = new Set<number>();
  const todo = [{ x: -1, y: p.row, dir: 0 }];
  for (let t = todo.pop(); t; t = todo.pop()) {
    let { x, y } = t;
    let { dir } = t;
    let [x0, y0] = [x, y];
    for (;;) {
      x += DX[dir];
      y += DY[dir];
      const out = x < 0 || y < 0 || x >= W || y >= H;
      const c = y * W + x;
      const again = !out && seen[c * 4 + dir] === 1;
      if (out || again) break;
      seen[c * 4 + dir] = 1;
      luz[c] = 1;
      if (p.soretes.includes(c)) {
        tapado.push(c);
        break;
      }
      const m = p.espejos.indexOf(c);
      if (m < 0) continue;
      tocados.add(m);
      const to = bounce(dir, (mask >> m) & 1);
      if (m < p.vidrios) {
        todo.push({ x, y, dir: to });
        continue;
      }
      tramos.push({ x0, y0, x1: x, y1: y });
      [x0, y0, dir] = [x, y, to];
    }
    tramos.push({ x0, y0, x1: x, y1: y });
  }
  return { luz, tramos, tapado, rebotes: tocados.size };
}
/** Sólo lo que pisa, para mirar miles de una: lo mismo que `trace`, sin anotar nada. */
function pisa(p: Pick<Plano, 'row' | 'espejos' | 'vidrios' | 'soretes'>): (mask: number) => Uint8Array {
  const que = new Int8Array(CELLS).fill(-1);
  p.espejos.forEach((c, m) => (que[c] = m));
  for (const c of p.soretes) que[c] = 100;
  const seen = new Uint32Array(CELLS * 4);
  const todo: number[] = [];
  let turno = 0;
  return (mask) => {
    const luz = new Uint8Array(CELLS);
    turno += 1;
    todo.push(p.row * W * 4);
    // Cada paso es un lugar y un rumbo: el rayo está entrando ahí.
    while (todo.length) {
      const at = todo.pop()!;
      let c = at >> 2;
      let dir = at & 3;
      for (;;) {
        if (seen[c * 4 + dir] === turno) break;
        seen[c * 4 + dir] = turno;
        luz[c] = 1;
        const m = que[c];
        if (m === 100) break;
        const x = c % W;
        const y = (c - x) / W;
        const sigue = (d: number) => {
          const [nx, ny] = [x + DX[d], y + DY[d]];
          return nx < 0 || ny < 0 || nx >= W || ny >= H ? -1 : ny * W + nx;
        };
        if (m >= 0) {
          const to = bounce(dir, (mask >> m) & 1);
          if (m >= p.vidrios) dir = to;
          else if (sigue(to) >= 0) todo.push(sigue(to) * 4 + to);
        }
        c = sigue(dir);
        if (c < 0) break;
      }
    }
    return luz;
  };
}
const bits = (n: number) => {
  let k = 0;
  for (; n; n &= n - 1) k++;
  return k;
};
const alumbra = (r: Rayo, lamparas: readonly number[]) => lamparas.every((l) => r.luz[l]);

/** Todas las maneras de dejar los espejos que prenden todo. */
export function solutions(p: Plano): number[] {
  const out: number[] = [];
  for (let m = 0; m < 1 << p.espejos.length; m++) if (alumbra(trace(p, m), p.lamparas)) out.push(m);
  return out;
}
/** De esas, la que está más cerca. */
export const nearest = (all: readonly number[], mask: number): number => all.reduce((a, b) => (bits(b ^ mask) < bits(a ^ mask) ? b : a));

export interface Armada extends Plano {
  mask: number;
  /** Los giros que hacen falta, por lo menos. */
  justo: number;
  coins: number[];
  todas: number[];
}
/** Una sala al azar que se pueda resolver con los giros que pide, y con monedas que se alcanzan sin pasarse. */
export function build(s: Sala, rand: () => number): Armada {
  const pick = <T>(list: T[]): T => list.splice(Math.floor(rand() * list.length), 1)[0];
  for (;;) {
    const row = 1 + Math.floor(rand() * (H - 2));
    // Adelante de la ventana no va nada: que se vea entrar el sol.
    const free = Array.from({ length: CELLS }, (_, i) => i).filter((i) => i !== row * W);
    const espejos: number[] = [];
    // El primero, siempre en el camino del sol.
    const first = row * W + 2 + Math.floor(rand() * 6);
    free.splice(free.indexOf(first), 1);
    while (espejos.length < s.espejos - 1) espejos.push(pick(free));
    espejos.splice(Math.floor(rand() * s.espejos), 0, first);
    const soretes = Array.from({ length: s.soretes }, () => pick(free));
    const base = { row, espejos, vidrios: s.vidrios, soretes };
    const goal = Math.floor(rand() * (1 << s.espejos));
    const rayo = trace(base, goal);
    if (rayo.rebotes < s.giros + 1) continue;
    const enLuz = free.filter((c) => rayo.luz[c]);
    if (enLuz.length < s.lamparas + 3) continue;
    const lamparas: number[] = [];
    while (lamparas.length < s.lamparas && enLuz.length) {
      const c = pick(enLuz);
      // Una pegada a la otra no tiene gracia.
      if (lamparas.every((l) => Math.abs((l % W) - (c % W)) + Math.abs(Math.floor(l / W) - Math.floor(c / W)) > 1)) lamparas.push(c);
    }
    if (lamparas.length < s.lamparas) continue;
    const plano: Plano = { ...base, lamparas };
    const ver = pisa(base);
    const luces = Array.from({ length: 1 << s.espejos }, (_, m) => ver(m));
    const all = luces.map((_, m) => m);
    const todas = all.filter((m) => lamparas.every((l) => luces[m][l]));
    // Si se arregla de demasiadas maneras, sale de casualidad.
    if (todas.length > 1 << (s.espejos - s.giros)) continue;
    const falta = all.map((m) => bits(nearest(todas, m) ^ m));
    const starts = all.filter((m) => falta[m] === s.giros && !lamparas.some((l) => luces[m][l]));
    if (!starts.length) continue;
    const mask = pick(starts);
    // Las monedas: una vuelta de más, pero que se pueda pagar.
    const caro = new Uint8Array(CELLS).fill(99);
    for (const m of all) {
      const extra = bits(m ^ mask) + falta[m] - s.giros;
      if (extra > ESPEJOS.sobra / ESPEJOS.coins) continue;
      for (let c = 0; c < CELLS; c++) if (luces[m][c] && extra < caro[c]) caro[c] = extra;
    }
    const ahora = luces[mask];
    const lugares = free.filter((c) => caro[c] < 99 && !ahora[c] && !lamparas.includes(c));
    if (lugares.length < ESPEJOS.coins) continue;
    return { ...plano, mask, justo: s.giros, coins: Array.from({ length: ESPEJOS.coins }, () => pick(lugares)), todas };
  }
}

export interface EspejosInput {
  /** El lugar del espejo que se quiere girar. */
  turn?: number | null;
  hint?: boolean;
}
export type EspejosEvent = { type: 'turn' | 'coin' | 'bad' | 'hint' | 'lamp'; cell: number } | { type: 'done' | 'out' | 'start' | 'win' | 'lose' | 'noHint' };

/** La vuelta entera de «El rayo rebotador», sin nada de dibujo. */
export class EspejosRun {
  phase: 'play' | 'rest' | 'won' | 'lost' = 'play';
  time = 0;
  board = 0;
  sala!: Armada;
  mask = 0;
  rayo!: Rayo;
  coins = 0;
  /** Las monedas que quedan en esta sala. */
  left: number[] = [];
  /** Los giros que quedan. */
  giros = 0;
  vidas: number = ESPEJOS.vidas;
  ayudas: number = ESPEJOS.ayudas;
  /** Los giros de más en toda la vuelta. */
  demas = 0;
  hint: number | null = null;
  /** Cómo terminó la última sala (mientras se descansa). */
  done = false;
  private puntos = 0;
  private wait = 0;
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.open(0);
  }

  get score(): number {
    if (this.phase !== 'won') return this.puntos;
    return this.puntos + ESPEJOS.score.win + Math.floor(Math.max(0, ESPEJOS.time - this.time) * ESPEJOS.score.second);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.demas <= ESPEJOS.stars.three ? 3 : this.demas <= ESPEJOS.stars.two ? 2 : 1;
  }
  isMirror(cell: number): boolean {
    return this.sala.espejos.includes(cell);
  }
  lit(cell: number): boolean {
    return this.rayo.luz[cell] === 1;
  }

  step(dt: number, input: EspejosInput = {}): EspejosEvent[] {
    const out: EspejosEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        if (this.done) this.open(this.board + 1);
        else this.retry();
        out.push({ type: 'start' });
      }
    } else {
      if (input.hint) this.look(out);
      if (input.turn !== undefined && input.turn !== null) this.turn(input.turn, out);
    }
    // Se puso el sol.
    if (this.time >= ESPEJOS.time && (this.phase === 'play' || this.phase === 'rest')) {
      this.phase = 'lost';
      out.push({ type: 'lose' });
    }
    return out;
  }

  // ---------------------------------------------------------------- adentro

  private open(n: number): void {
    this.board = n;
    this.sala = build(SALAS[n], () => this.rng.next());
    this.left = [...this.sala.coins];
    this.retry();
  }

  /** La misma sala desde el principio (las monedas que ya juntó no vuelven). */
  private retry(): void {
    Object.assign(this, { phase: 'play', mask: this.sala.mask, rayo: trace(this.sala, this.sala.mask), giros: this.sala.justo + ESPEJOS.sobra, hint: null, done: false });
  }

  private turn(cell: number, out: EspejosEvent[]): void {
    const m = this.sala.espejos.indexOf(cell);
    if (m < 0) {
      out.push({ type: 'bad', cell });
      return;
    }
    const antes = this.rayo;
    this.mask ^= 1 << m;
    this.rayo = trace(this.sala, this.mask);
    this.giros -= 1;
    this.hint = null;
    out.push({ type: 'turn', cell });
    for (const l of this.sala.lamparas) if (this.rayo.luz[l] && !antes.luz[l]) out.push({ type: 'lamp', cell: l });
    for (const c of this.left.filter((x) => this.rayo.luz[x])) {
      this.left.splice(this.left.indexOf(c), 1);
      this.coins += 1;
      out.push({ type: 'coin', cell: c });
    }
    if (alumbra(this.rayo, this.sala.lamparas)) {
      this.demas += ESPEJOS.sobra - this.giros;
      this.puntos += ESPEJOS.score.sala + this.giros * ESPEJOS.score.giro;
      this.done = true;
      out.push({ type: 'done' });
      if (this.board === SALAS.length - 1) {
        this.phase = 'won';
        out.push({ type: 'win' });
      } else this.pause();
    } else if (this.giros <= 0) {
      this.demas += ESPEJOS.sobra;
      this.vidas -= 1;
      out.push({ type: 'out' });
      if (this.vidas > 0) this.pause();
      else {
        this.phase = 'lost';
        out.push({ type: 'lose' });
      }
    }
  }

  private pause(): void {
    this.phase = 'rest';
    this.wait = ESPEJOS.rest;
  }

  /** Marca un espejo que hay que girar. */
  private look(out: EspejosEvent[]): void {
    if (this.ayudas <= 0 || this.hint !== null) {
      out.push({ type: 'noHint' });
      return;
    }
    const diff = nearest(this.sala.todas, this.mask) ^ this.mask;
    this.ayudas -= 1;
    this.hint = this.sala.espejos[Math.log2(diff & -diff)];
    out.push({ type: 'hint', cell: this.hint });
  }
}
