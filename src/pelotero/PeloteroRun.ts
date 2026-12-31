import { JARDINES, PELOTERO } from './peloteroTuning';

/** Para dónde: derecha, abajo, izquierda y arriba. */
export type Dir = 0 | 1 | 2 | 3;
export const DIRS: readonly Dir[] = [0, 1, 2, 3];
export const VEC = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
] as const;

export interface PeloteroInput {
  /** La dirección que se tiene apretada. */
  dir?: Dir | null;
  undo?: boolean;
  restart?: boolean;
  /** Pedir una pista. */
  lupa?: boolean;
}
export type PeloteroEvent =
  | { type: 'step' | 'blocked' | 'stuck' | 'undo' | 'restart' | 'start' | 'garden' | 'win' | 'lose' | 'noHint' }
  | { type: 'push' | 'in' | 'out'; ball: number }
  | { type: 'coin'; cell: number }
  | { type: 'hint'; ball: number; dir: Dir };

/** Un jardín: los lugares van numerados de corrido, fila por fila. */
export interface Jardin {
  w: number;
  h: number;
  wall: readonly boolean[];
  goal: readonly boolean[];
  /** Los lugares de los que una bola ya no puede llegar a ninguna cueva. */
  dead: readonly boolean[];
  balls: readonly number[];
  me: number;
  coins: readonly number[];
}

const delta = (w: number, d: Dir) => VEC[d].x + VEC[d].y * w;

export function parse(rows: readonly string[]): Jardin {
  const w = rows[0].length;
  const cells = [...rows.join('')];
  const where = (c: string) => cells.flatMap((x, i) => (x === c ? [i] : []));
  const wall = cells.map((c) => c === '#');
  const dead = cells.map((c) => c !== 'x');
  // Para atrás desde cada cueva: de dónde se podría haber traído una bola.
  const todo = where('x');
  while (todo.length) {
    const c = todo.pop()!;
    for (const d of DIRS) {
      const [a, b] = [c + delta(w, d), c + 2 * delta(w, d)];
      if (wall[a] || wall[b] || !dead[a]) continue;
      dead[a] = false;
      todo.push(a);
    }
  }
  return { w, h: rows.length, wall, goal: cells.map((c) => c === 'x'), dead, balls: where('o'), me: where('@')[0], coins: where('$') };
}

/** A qué lugares llega caminando, y con qué paso entró a cada uno (-1: no llega; 4: ya estaba ahí). */
function walk(j: Jardin, balls: readonly number[], me: number): Int8Array {
  const by = new Int8Array(j.wall.length).fill(-1);
  by[me] = 4;
  const todo = [me];
  for (let k = 0; k < todo.length; k++) {
    for (const d of DIRS) {
      const n = todo[k] + delta(j.w, d);
      if (by[n] >= 0 || j.wall[n] || balls.includes(n)) continue;
      by[n] = d;
      todo.push(n);
    }
  }
  return by;
}

export interface Solucion {
  pushes: number;
  /** El primer empujón: dónde está la bola y para dónde va. */
  first: { cell: number; dir: Dir } | null;
}
/** La solución con menos empujones. `null`: así no sale. `undefined`: no terminó de buscar. */
export function solve(j: Jardin, balls: readonly number[], me: number, cap = 30000): Solucion | null | undefined {
  interface Nodo { balls: number[]; me: number; first: Solucion['first'] }
  let level: Nodo[] = [{ balls: [...balls].sort((a, b) => a - b), me, first: null }];
  const seen = new Set<string>();
  for (let pushes = 0; level.length; pushes++) {
    const next: Nodo[] = [];
    for (const n of level) {
      const by = walk(j, n.balls, n.me);
      const key = `${n.balls.join()}|${by.findIndex((d) => d >= 0)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (n.balls.every((b) => j.goal[b])) return { pushes, first: n.first };
      if (seen.size > cap) return undefined;
      n.balls.forEach((b, i) => {
        for (const d of DIRS) {
          const to = b + delta(j.w, d);
          if (by[b - delta(j.w, d)] < 0 || j.wall[to] || j.dead[to] || n.balls.includes(to)) continue;
          const moved = [...n.balls];
          moved[i] = to;
          next.push({ balls: moved.sort((x, y) => x - y), me: b, first: n.first ?? { cell: b, dir: d } });
        }
      });
    }
    level = next;
  }
  return null;
}

/** La vuelta entera de «El escarabajo pelotero», sin nada de dibujo. */
export class PeloteroRun {
  phase: 'play' | 'rest' | 'won' | 'lost' = 'play';
  time = 0;
  garden = 0;
  jardin!: Jardin;
  balls: number[] = [];
  me = 0;
  /** El movimiento que se está haciendo (`t` va de 0 a 1), con la bola que empuja (-1: ninguna). */
  move: { from: number; dir: Dir; ball: number; t: number } | null = null;
  /** Para dónde quedó mirando. */
  facing: Dir = 1;
  coins = 0;
  /** Las monedas que quedan en este jardín. */
  left: number[] = [];
  pushes = 0;
  /** Los empujones de más de los jardines terminados. */
  extra = 0;
  lupas: number = PELOTERO.lupas;
  hint: { ball: number; dir: Dir } | null = null;
  /** Así como está, ya no sale. */
  stuck = false;
  private path: Dir[] = [];
  private past: { balls: number[]; me: number; pushes: number; facing: Dir }[] = [];
  private puntos = 0;
  private wait = 0;
  private idle = 0;
  private checked = true;
  private bumped = false;

  constructor() {
    this.plant(0);
  }

  get score(): number {
    if (this.phase !== 'won') return this.puntos;
    return this.puntos + PELOTERO.score.win + Math.floor(Math.max(0, PELOTERO.time - this.time) * PELOTERO.score.second);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.extra <= PELOTERO.stars.three ? 3 : this.extra <= PELOTERO.stars.two ? 2 : 1;
  }
  get canUndo(): boolean {
    return this.phase === 'play' && this.past.length > 0;
  }
  get par(): number {
    return JARDINES[this.garden].par;
  }
  get walking(): boolean {
    return !!this.move || this.path.length > 0;
  }

  /** Ir caminando a un lugar. Devuelve si se puede llegar. */
  goTo(cell: number): boolean {
    if (this.phase !== 'play' || this.move) return false;
    const way = this.route(cell);
    if (way) this.path = way;
    return !!way;
  }

  /** Ponerse detrás de una bola y darle un empujón. Devuelve si se puede. */
  pushTo(ball: number, dir: Dir): boolean {
    if (this.phase !== 'play' || this.move) return false;
    const d = delta(this.jardin.w, dir);
    const at = this.balls[ball];
    if (!this.open(at + d)) return false;
    const way = this.route(at - d);
    if (way) this.path = [...way, dir];
    return !!way;
  }

  step(dt: number, input: PeloteroInput = {}): PeloteroEvent[] {
    const out: PeloteroEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.phase = 'play';
        this.plant(this.garden + 1);
        out.push({ type: 'start' });
      }
      return out;
    }
    if (this.move) {
      const { move } = this;
      move.t += dt / (move.ball >= 0 ? PELOTERO.empuje : PELOTERO.paso);
      if (move.t < 1) return this.late(out);
      this.arrive(out);
      if (this.phase !== 'play') return out;
    }
    if (input.undo) this.undo(out);
    else if (input.restart) this.restart(out);
    else if (input.lupa) this.look(out);
    this.go(input.dir ?? null, out);
    if (!this.move) {
      this.idle += dt;
      if (!this.checked && this.idle > PELOTERO.mira) {
        this.checked = true;
        this.stuck = solve(this.jardin, this.balls, this.me) === null;
        if (this.stuck) out.push({ type: 'stuck' });
      }
    }
    return this.late(out);
  }

  // ---------------------------------------------------------------- adentro

  private plant(n: number): void {
    this.garden = n;
    this.jardin = parse(JARDINES[n].rows);
    this.balls = [...this.jardin.balls];
    this.left = [...this.jardin.coins];
    Object.assign(this, { me: this.jardin.me, move: null, facing: 1, pushes: 0, path: [], past: [], hint: null, stuck: false, idle: 0, checked: true });
  }

  private open(cell: number): boolean {
    return !this.jardin.wall[cell] && !this.balls.includes(cell);
  }

  private route(cell: number): Dir[] | null {
    const by = walk(this.jardin, this.balls, this.me);
    if (by[cell] === undefined || by[cell] < 0) return null;
    const way: Dir[] = [];
    for (let c = cell; by[c] !== 4; c -= delta(this.jardin.w, way[0])) way.unshift(by[c] as Dir);
    return way;
  }

  /** Se hizo de noche. */
  private late(out: PeloteroEvent[]): PeloteroEvent[] {
    if (this.time >= PELOTERO.time) {
      this.phase = 'lost';
      this.path = [];
      out.push({ type: 'lose' });
    }
    return out;
  }

  private go(asked: Dir | null, out: PeloteroEvent[]): void {
    if (asked !== null) this.path = [];
    const dir = asked ?? this.path.shift() ?? null;
    if (dir === null) {
      this.bumped = false;
      return;
    }
    this.facing = dir;
    const d = delta(this.jardin.w, dir);
    const to = this.me + d;
    const ball = this.balls.indexOf(to);
    if (this.jardin.wall[to] || (ball >= 0 && !this.open(to + d))) {
      this.path = [];
      // Con la tecla apretada contra algo, avisa una sola vez.
      if (!this.bumped) out.push({ type: 'blocked' });
      this.bumped = true;
      return;
    }
    this.bumped = false;
    this.idle = 0;
    this.move = { from: this.me, dir, ball, t: 0 };
    if (ball < 0) {
      out.push({ type: 'step' });
      return;
    }
    this.past.push({ balls: [...this.balls], me: this.me, pushes: this.pushes, facing: this.facing });
    this.hint = null;
    out.push({ type: 'push', ball });
  }

  private arrive(out: PeloteroEvent[]): void {
    const { from, dir, ball } = this.move!;
    const { goal, w } = this.jardin;
    const d = delta(w, dir);
    this.move = null;
    this.me = from + d;
    const coin = this.left.indexOf(this.me);
    if (coin >= 0) {
      this.left.splice(coin, 1);
      this.coins += 1;
      out.push({ type: 'coin', cell: this.me });
    }
    if (ball < 0) return;
    this.pushes += 1;
    this.balls[ball] = this.me + d;
    this.checked = false;
    if (goal[this.balls[ball]]) out.push({ type: 'in', ball });
    else if (goal[this.me]) out.push({ type: 'out', ball });
    if (!this.balls.every((b) => goal[b])) return;
    const more = this.pushes - this.par;
    const { garden, neat, extra } = PELOTERO.score;
    this.extra += more;
    this.puntos += garden + Math.max(0, neat - extra * more);
    this.path = [];
    this.past = [];
    out.push({ type: 'garden' });
    if (this.garden === JARDINES.length - 1) {
      this.phase = 'won';
      out.push({ type: 'win' });
    } else {
      this.phase = 'rest';
      this.wait = PELOTERO.rest;
    }
  }

  private undo(out: PeloteroEvent[]): void {
    const last = this.past.pop();
    if (!last) return;
    Object.assign(this, { ...last, path: [], hint: null, stuck: false, checked: true, idle: 0 });
    out.push({ type: 'undo' });
  }

  private restart(out: PeloteroEvent[]): void {
    if (!this.past.length) return;
    // Las monedas que ya juntó no vuelven a aparecer.
    const { left } = this;
    this.plant(this.garden);
    this.left = left;
    out.push({ type: 'restart' });
  }

  private look(out: PeloteroEvent[]): void {
    const s = this.lupas > 0 && !this.hint ? solve(this.jardin, this.balls, this.me) : undefined;
    if (s?.first) {
      this.lupas -= 1;
      this.hint = { ball: this.balls.indexOf(s.first.cell), dir: s.first.dir };
      out.push({ type: 'hint', ...this.hint });
    } else if (s === null) {
      this.stuck = true;
      this.checked = true;
      out.push({ type: 'stuck' });
    } else out.push({ type: 'noHint' });
  }
}
