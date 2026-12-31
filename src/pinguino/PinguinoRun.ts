import { RNG } from '../core/rng';
import { PINGUINO, PISTAS } from './pinguinoTuning';

const { cols: W, rows: H } = PINGUINO;
export const CELLS = W * H;
/** Donde arranca el pingüino: el medio. */
export const CENTER_CELL = Math.floor(H / 2) * W + Math.floor(W / 2);

export interface PinguinoInput {
  /** El lugar donde se quiere poner nieve. */
  put?: number | null;
  /** Pedir ayuda. */
  hint?: boolean;
}
export type PinguinoEvent =
  | { type: 'put' | 'coin' | 'bad' | 'hint'; cell: number }
  | { type: 'move'; from: number; to: number }
  | { type: 'caught' | 'escape' | 'start' | 'win' | 'lose' | 'noHint' };

/** Los vecinos de cada lugar (las filas van numeradas de corrido). */
export const NEAR: readonly (readonly number[])[] = Array.from({ length: CELLS }, (_, i) => {
  const [c, r] = [i % W, Math.floor(i / W)];
  const k = r % 2;
  return [[c - 1, r], [c + 1, r], [c - 1 + k, r - 1], [c + k, r - 1], [c - 1 + k, r + 1], [c + k, r + 1]].filter(([x, y]) => x >= 0 && y >= 0 && x < W && y < H).map(([x, y]) => y * W + x);
});
export const EDGE: readonly boolean[] = Array.from({ length: CELLS }, (_, i) => NEAR[i].length < 6);
const EDGES = EDGE.flatMap((e, i) => (e ? [i] : []));
const FAR = 99;

/** Cuántos pasos hay de cada lugar libre hasta el borde, y por cuántos caminos así de cortos. */
export function ways(blocked: readonly boolean[]): { dist: Uint8Array; paths: Float64Array } {
  const dist = new Uint8Array(CELLS).fill(FAR);
  const paths = new Float64Array(CELLS);
  const todo: number[] = [];
  for (const e of EDGES) {
    if (blocked[e]) continue;
    dist[e] = 0;
    paths[e] = 1;
    todo.push(e);
  }
  for (let k = 0; k < todo.length; k++) {
    const c = todo[k];
    for (const n of NEAR[c]) {
      if (blocked[n]) continue;
      if (dist[n] === FAR) {
        dist[n] = dist[c] + 1;
        todo.push(n);
      }
      if (dist[n] === dist[c] + 1) paths[n] += paths[c];
    }
  }
  return { dist, paths };
}

/** El paso que da: al borde por lo más corto y, si da igual, por donde le quedan más caminos. `null`: está encerrado. */
export function flee(blocked: readonly boolean[], at: number): number | null {
  const { dist, paths } = ways(blocked);
  if (dist[at] === FAR) return null;
  let best = -1;
  for (const n of NEAR[at]) {
    if (dist[n] !== dist[at] - 1) continue;
    if (best < 0 || paths[n] > paths[best]) best = n;
  }
  return best;
}

interface Nodo {
  blocked: boolean[];
  at: number;
  puts: number[];
  worth: number;
}
/** Una manera de encerrarlo (dónde va cada montón), o `null` si no encuentra. Se sabe para dónde va a ir, así que alcanza con mirar lo de uno. */
export function plan(blocked: readonly boolean[], at: number, width = 8): number[] | null {
  let level: Nodo[] = [{ blocked: [...blocked], at, puts: [], worth: 0 }];
  for (let turn = 0; turn < 30 && level.length; turn++) {
    const next = new Map<string, Nodo>();
    for (const n of level) {
      const { dist } = ways(n.blocked);
      for (let c = 0; c < CELLS; c++) {
        if (dist[c] === FAR || c === n.at) continue;
        const after = [...n.blocked];
        after[c] = true;
        const puts = [...n.puts, c];
        const to = flee(after, n.at);
        if (to === null) return puts;
        if (EDGE[to]) continue;
        const w = ways(after);
        const key = `${to}|${after.map(Number).join('')}`;
        if (!next.has(key)) next.set(key, { blocked: after, at: to, puts, worth: w.dist[to] * 3 - Math.log2(w.paths[to]) });
      }
    }
    level = [...next.values()].sort((a, b) => b.worth - a.worth).slice(0, width);
  }
  return null;
}

/** Una pista al azar que se pueda ganar: los soretes congelados y las monedas. */
export function freeze(soretes: number, rand: () => number): { blocked: boolean[]; coins: number[] } {
  for (;;) {
    const free = Array.from({ length: CELLS }, (_, i) => i).filter((i) => i !== CENTER_CELL);
    const pick = () => free.splice(Math.floor(rand() * free.length), 1)[0];
    const blocked = Array<boolean>(CELLS).fill(false);
    for (let k = 0; k < soretes; k++) blocked[pick()] = true;
    const { dist } = ways(blocked);
    // Que no arranque encerrado ni casi, que se pueda ganar, y que las monedas estén de su lado y lejos del borde.
    if (dist[CENTER_CELL] === FAR || (plan(blocked, CENTER_CELL)?.length ?? 0) < 4) continue;
    const coins: number[] = [];
    while (coins.length < PINGUINO.coins && free.length) {
      const c = pick();
      if (!EDGE[c] && dist[c] < FAR) coins.push(c);
    }
    if (coins.length === PINGUINO.coins) return { blocked, coins };
  }
}

/** La vuelta entera de «El pingüino escapista», sin nada de dibujo. */
export class PinguinoRun {
  phase: 'play' | 'rest' | 'won' | 'lost' = 'play';
  time = 0;
  /** La pista que se está jugando. */
  board = 0;
  soretes: readonly boolean[] = [];
  /** Donde no puede pisar: los soretes y la nieve. */
  blocked: boolean[] = [];
  at = CENTER_CELL;
  move: { from: number; to: number; t: number } | null = null;
  coins = 0;
  /** Las monedas que quedan en esta pista. */
  left: number[] = [];
  mounds = 0;
  escapes = 0;
  ayudas: number = PINGUINO.ayudas;
  hint: number | null = null;
  /** Cómo terminó la última pista (mientras se descansa). */
  caught = false;
  private queued: number | null = null;
  private puntos = 0;
  private wait = 0;

  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.open(0);
  }

  get score(): number {
    if (this.phase !== 'won') return this.puntos;
    return this.puntos + PINGUINO.score.win + Math.floor(Math.max(0, PINGUINO.time - this.time) * PINGUINO.score.second);
  }
  get stars(): number {
    return this.phase === 'won' ? PINGUINO.escapes - this.escapes : 0;
  }
  canPut(cell: number): boolean {
    return cell >= 0 && cell < CELLS && !this.blocked[cell] && cell !== (this.move?.to ?? this.at);
  }

  step(dt: number, input: PinguinoInput = {}): PinguinoEvent[] {
    const out: PinguinoEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        if (this.caught) this.open(this.board + 1);
        else this.retry();
        out.push({ type: 'start' });
      }
      return this.late(out);
    }
    if (this.move) {
      // Lo que se toca mientras camina vale para cuando llega.
      if (input.put !== undefined && input.put !== null) this.queued = input.put;
      this.move.t += dt / PINGUINO.paso;
      if (this.move.t < 1) return this.late(out);
      this.at = this.move.to;
      this.move = null;
      if (EDGE[this.at]) {
        this.gone(out);
        return this.late(out);
      }
    }
    if (input.hint) this.look(out);
    const put = input.put ?? this.queued;
    this.queued = null;
    if (put !== null) this.snow(put, out);
    return this.late(out);
  }

  // ---------------------------------------------------------------- adentro

  private open(n: number): void {
    const { blocked, coins } = freeze(PISTAS[n].soretes, () => this.rng.next());
    this.board = n;
    this.soretes = blocked;
    this.left = coins;
    this.retry();
  }

  /** La misma pista desde el principio (las monedas que ya juntó no vuelven). */
  private retry(): void {
    Object.assign(this, { phase: 'play', blocked: [...this.soretes], at: CENTER_CELL, move: null, mounds: 0, hint: null, queued: null, caught: false });
  }

  private snow(cell: number, out: PinguinoEvent[]): void {
    if (!this.canPut(cell)) {
      out.push({ type: 'bad', cell });
      return;
    }
    this.blocked[cell] = true;
    this.mounds += 1;
    this.hint = null;
    out.push({ type: 'put', cell });
    const coin = this.left.indexOf(cell);
    if (coin >= 0) {
      this.left.splice(coin, 1);
      this.coins += 1;
      out.push({ type: 'coin', cell });
    }
    const to = flee(this.blocked, this.at);
    if (to !== null) {
      this.move = { from: this.at, to, t: 0 };
      out.push({ type: 'move', from: this.at, to });
      return;
    }
    const { board, neat, mound } = PINGUINO.score;
    this.puntos += board + Math.max(0, neat - mound * this.mounds);
    this.caught = true;
    out.push({ type: 'caught' });
    if (this.board === PISTAS.length - 1) {
      this.phase = 'won';
      out.push({ type: 'win' });
    } else this.pause();
  }

  private pause(): void {
    this.phase = 'rest';
    this.wait = PINGUINO.rest;
  }

  private gone(out: PinguinoEvent[]): void {
    this.escapes += 1;
    out.push({ type: 'escape' });
    if (this.escapes < PINGUINO.escapes) this.pause();
    else {
      this.phase = 'lost';
      out.push({ type: 'lose' });
    }
  }

  /** Se hizo de noche. */
  private late(out: PinguinoEvent[]): PinguinoEvent[] {
    if (this.time >= PINGUINO.time && (this.phase === 'play' || this.phase === 'rest')) {
      this.phase = 'lost';
      out.push({ type: 'lose' });
    }
    return out;
  }

  private look(out: PinguinoEvent[]): void {
    const way = this.ayudas > 0 && this.hint === null ? plan(this.blocked, this.at) : null;
    if (!way) {
      out.push({ type: 'noHint' });
      return;
    }
    this.ayudas -= 1;
    this.hint = way[0];
    out.push({ type: 'hint', cell: this.hint });
  }
}
