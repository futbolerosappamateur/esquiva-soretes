import { RNG } from '../core/rng';
import { KINDS, PELOTAS, POOP, TREES } from './pelotasTuning';

export interface Hung {
  id: number;
  /** Cuál de KINDS, o POOP. */
  kind: number;
  row: number;
  col: number;
  coin: boolean;
}
export interface Spot {
  row: number;
  col: number;
}
export type PelotasEvent =
  | { type: 'shoot' }
  | { type: 'bounce' }
  | { type: 'hang'; ball: Hung }
  | { type: 'pop'; same: Hung[]; hanging: Hung[] }
  | { type: 'coin'; ball: Hung }
  | { type: 'pigeon' }
  | { type: 'last' }
  | { type: 'swap' }
  | { type: 'tree' }
  | { type: 'clear' }
  | { type: 'win' }
  | { type: 'lose' };
export interface PelotasInput {
  /** A dónde se apunta (dedo o mouse), o null para girar con `turn`. */
  aim: number | null;
  turn: number;
  fire: boolean;
  swap: boolean;
}

const MINX = PELOTAS.left;
const MAXX = PELOTAS.left + PELOTAS.cols * PELOTAS.r * 2;
export const FIELD = { minX: MINX, maxX: MAXX } as const;
const colsOf = (row: number): number => PELOTAS.cols - (row % 2);
const key = (s: Spot): number => s.row * 100 + s.col;
const around = ({ row, col }: Spot): Spot[] => {
  const d = row % 2 ? 0 : -1;
  return [
    { row, col: col - 1 },
    { row, col: col + 1 },
    { row: row - 1, col: col + d },
    { row: row - 1, col: col + d + 1 },
    { row: row + 1, col: col + d },
    { row: row + 1, col: col + d + 1 },
  ].filter((s) => s.row >= 0 && s.col >= 0 && s.col < colsOf(s.row));
};

/**
 * El árbol de las pelotas: se tira una pelota a la copa y, si quedan tres o más
 * iguales juntas, caen con todo lo que colgaba de ellas. La rama se va doblando
 * con el peso y cada cosa que cae la levanta un poco. Son tres árboles.
 */
export class PelotasRun {
  phase: 'play' | 'rest' | 'won' | 'lost' = 'play';
  treeN = 0;
  time = 0;
  coins = 0;
  angle = 0;
  /** Cuánto bajó la rama. */
  sag = 0;
  now = 0;
  next = 0;
  ball: { x: number; y: number; vx: number; vy: number; kind: number } | null = null;
  pigeon: { x: number; dir: number } | null = null;
  /** Lo que cayó, para los puntos y el cartel del final. */
  fallen = 0;
  poops = 0;
  shots = 0;
  private points = 0;
  private hung = new Map<number, Hung>();
  private ids = 0;
  private counted = 0;
  private wait = 0;
  private pigeonIn = 0;
  private readonly rand: () => number;

  constructor(seed: number) {
    const rng = new RNG(seed);
    this.rand = () => rng.next();
    this.plant();
  }

  get tree(): (typeof TREES)[number] {
    return TREES[this.treeN];
  }
  get cells(): Hung[] {
    return [...this.hung.values()];
  }
  get left(): number {
    return this.cells.filter((b) => b.kind !== POOP).length;
  }
  /** Lo que hoy está más abajo. */
  get lowest(): number {
    let row = -1;
    for (const b of this.hung.values()) if (b.row > row) row = b.row;
    return row < 0 ? 0 : this.at({ row, col: 0 }).y + PELOTAS.r;
  }
  get score(): number {
    return this.points + this.coins * PELOTAS.score.coin + (this.phase === 'won' ? PELOTAS.score.win : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.time <= PELOTAS.stars.three ? 3 : this.time <= PELOTAS.stars.two ? 2 : 1;
  }

  at({ row, col }: Spot): { x: number; y: number } {
    return { x: MINX + PELOTAS.r * (1 + 2 * col + (row % 2)), y: PELOTAS.top + this.sag + PELOTAS.r + row * PELOTAS.rowH };
  }

  /** Por dónde pasaría un tiro con ese ángulo y en qué lugar quedaría. */
  trace(angle: number): { path: { x: number; y: number }[]; spot: Spot | null } {
    const p: { x: number; y: number; vx: number; vy: number } = { ...PELOTAS.from, vx: Math.sin(angle), vy: -Math.cos(angle) };
    const path = [{ x: p.x, y: p.y }];
    for (let i = 0; i < 400; i++) {
      p.x += p.vx * 5;
      p.y += p.vy * 5;
      if (this.wall(p)) path.push({ x: p.x, y: p.y });
      if (this.touches(p.x, p.y)) return { path: [...path, { x: p.x, y: p.y }], spot: this.nearest(p.x, p.y) };
    }
    return { path, spot: null };
  }
  /** Las iguales que quedarían juntas si `kind` cayera en `spot`. */
  group(spot: Spot, kind: number): Hung[] {
    const seen = new Set([key(spot)]);
    const out: Hung[] = [];
    const todo = [spot];
    while (todo.length) {
      for (const n of around(todo.pop()!)) {
        const b = this.hung.get(key(n));
        if (!b || b.kind !== kind || seen.has(key(n))) continue;
        seen.add(key(n));
        out.push(b);
        todo.push(n);
      }
    }
    return out;
  }

  step(dt: number, input: PelotasInput): PelotasEvent[] {
    const out: PelotasEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.treeN += 1;
        this.plant();
        this.phase = 'play';
        out.push({ type: 'tree' });
      }
      return out;
    }
    const { maxAngle, turn, speed, from } = PELOTAS;
    const want = input.aim ?? this.angle + input.turn * turn * dt;
    this.angle = Math.max(-maxAngle, Math.min(maxAngle, want));
    if (input.swap && this.now !== this.next) {
      [this.now, this.next] = [this.next, this.now];
      out.push({ type: 'swap' });
    }
    if (input.fire && !this.ball) {
      this.ball = { ...from, vx: Math.sin(this.angle) * speed, vy: -Math.cos(this.angle) * speed, kind: this.now };
      this.shots += 1;
      this.now = this.next;
      this.next = this.deal();
      out.push({ type: 'shoot' });
    }
    this.sag += this.tree.sink * dt;
    this.fly(dt, out);
    this.flap(dt);
    if (this.phase === 'play' && this.lowest > PELOTAS.limit) {
      this.phase = 'lost';
      this.ball = null;
      out.push({ type: 'lose' });
    }
    return out;
  }

  // ---------------------------------------------------------------- adentro

  private wall(p: { x: number; vx: number }): boolean {
    const [lo, hi] = [MINX + PELOTAS.r, MAXX - PELOTAS.r];
    if (p.x >= lo && p.x <= hi) return false;
    p.x = p.x < lo ? 2 * lo - p.x : 2 * hi - p.x;
    p.vx = -p.vx;
    return true;
  }
  private touches(x: number, y: number): boolean {
    if (y <= PELOTAS.top + this.sag + PELOTAS.r) return true;
    // Sólo los lugares que están a mano: la guía hace esta cuenta muchas veces por cuadro.
    const { r, rowH } = PELOTAS;
    const reach = r * PELOTAS.touch;
    const dy = y - PELOTAS.top - this.sag - r;
    for (let row = Math.max(0, Math.ceil((dy - reach) / rowH)); row <= (dy + reach) / rowH; row++) {
      const dx = x - MINX - r * (1 + (row % 2));
      for (let col = Math.max(0, Math.ceil((dx - reach) / (2 * r))); col <= (dx + reach) / (2 * r); col++)
        if (this.hung.has(row * 100 + col) && (dx - 2 * r * col) ** 2 + (dy - rowH * row) ** 2 < reach * reach) return true;
    }
    return false;
  }
  private nearest(x: number, y: number): Spot {
    const mid = Math.round((y - PELOTAS.top - this.sag - PELOTAS.r) / PELOTAS.rowH);
    let best: Spot = { row: 0, col: 0 };
    let near = Infinity;
    for (let row = Math.max(0, mid - 1); row <= mid + 1; row++)
      for (let col = 0; col < colsOf(row); col++) {
        const s = { row, col };
        if (this.hung.has(key(s)) || (row > 0 && !around(s).some((n) => this.hung.has(key(n))))) continue;
        const p = this.at(s);
        const d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < near) [near, best] = [d, s];
      }
    return best;
  }

  private fly(dt: number, out: PelotasEvent[]): void {
    const { ball } = this;
    if (!ball) return;
    // En pasos cortos: no se saltea a nadie aunque la pantalla vaya lenta.
    const steps = Math.max(1, Math.ceil((PELOTAS.speed * dt) / 5));
    for (let i = 0; i < steps; i++) {
      ball.x += (ball.vx * dt) / steps;
      ball.y += (ball.vy * dt) / steps;
      if (this.wall(ball)) out.push({ type: 'bounce' });
      if (this.pigeon && Math.hypot(this.pigeon.x - ball.x, PELOTAS.pigeon.y - ball.y) < PELOTAS.pigeon.r + PELOTAS.r * 0.6) {
        this.ball = null;
        out.push({ type: 'pigeon' });
        return;
      }
      if (this.touches(ball.x, ball.y)) {
        this.ball = null;
        this.settle(this.nearest(ball.x, ball.y), ball.kind, out);
        return;
      }
    }
  }

  private settle(spot: Spot, kind: number, out: PelotasEvent[]): void {
    const ball: Hung = { ...spot, id: this.ids++, kind, coin: false };
    const same = this.group(spot, kind);
    this.hung.set(key(spot), ball);
    out.push({ type: 'hang', ball });
    if (same.length + 1 < PELOTAS.match) return;
    const group = [ball, ...same];
    for (const b of group) this.hung.delete(key(b));
    // Los soretes pegados al grupo también se sueltan: así ninguna pelota queda tapada para siempre.
    const poops = new Set(group.flatMap(around).map((n) => this.hung.get(key(n))).filter((b) => b?.kind === POOP) as Hung[]);
    for (const b of poops) this.hung.delete(key(b));
    const loose = [...poops, ...this.loose()];
    for (const b of loose) this.hung.delete(key(b));
    this.drop(group, loose, out);
    if (this.left > PELOTAS.last) return;
    const rest = this.cells;
    this.hung.clear();
    if (rest.length) {
      out.push({ type: 'last' });
      this.drop([], rest, out);
    }
    this.pigeon = null;
    out.push({ type: 'clear' });
    if (this.treeN + 1 < TREES.length) {
      this.phase = 'rest';
      this.wait = PELOTAS.rest;
    } else {
      this.phase = 'won';
      out.push({ type: 'win' });
    }
  }
  /** Lo que quedó sin de dónde colgar. */
  private loose(): Hung[] {
    const held = new Set<number>();
    const todo: Spot[] = this.cells.filter((b) => b.row === 0);
    for (const s of todo) held.add(key(s));
    while (todo.length)
      for (const n of around(todo.pop()!))
        if (this.hung.has(key(n)) && !held.has(key(n))) {
          held.add(key(n));
          todo.push(n);
        }
    return this.cells.filter((b) => !held.has(key(b)));
  }
  private drop(same: Hung[], hanging: Hung[], out: PelotasEvent[]): void {
    out.push({ type: 'pop', same, hanging });
    for (const [list, each] of [[hanging, PELOTAS.score.hang], [same, PELOTAS.score.ball]] as const)
      for (const b of list) {
        if (b.kind === POOP) {
          this.poops += 1;
          this.points += PELOTAS.score.poop;
        } else {
          this.fallen += 1;
          // Suman tantas como había al empezar: tirar de más no da puntos.
          if (this.counted > 0) this.points += each;
          this.counted -= 1;
        }
        if (b.coin) {
          this.coins += 1;
          out.push({ type: 'coin', ball: b });
        }
      }
    this.sag = Math.max(0, this.sag - (same.length + hanging.length) * PELOTAS.lift);
  }

  private flap(dt: number): void {
    if (!this.tree.pigeon || this.phase !== 'play') return;
    if (this.pigeon) {
      this.pigeon.x += this.pigeon.dir * PELOTAS.pigeon.speed * dt;
      if (this.pigeon.x < -20 || this.pigeon.x > 500) this.pigeon = null;
      return;
    }
    this.pigeonIn -= dt;
    if (this.pigeonIn > 0) return;
    this.pigeonIn = this.tree.pigeon * (0.7 + 0.6 * this.rand());
    const dir = this.rand() < 0.5 ? 1 : -1;
    this.pigeon = { x: dir > 0 ? -18 : 498, dir };
  }

  /** Arma la copa: vecinas parecidas, soretes nunca arriba de todo y las monedas en las pelotas de abajo. */
  private plant(): void {
    const { rows, kinds, poops, pigeon } = this.tree;
    const { rand } = this;
    this.hung.clear();
    this.sag = 0;
    this.ball = null;
    this.pigeon = null;
    this.pigeonIn = pigeon;
    // Qué clases tocan en este árbol.
    const bag = KINDS.map((_, i) => i).sort((a, b) => ((a * 7 + this.treeN) % 6) - ((b * 7 + this.treeN) % 6)).slice(0, kinds);
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < colsOf(row); col++) {
        const near = around({ row, col }).map((n) => this.hung.get(key(n))).filter((b) => b !== undefined);
        const kind = near.length && rand() < PELOTAS.clump ? near[Math.floor(rand() * near.length)].kind : bag[Math.floor(rand() * bag.length)];
        this.hung.set(row * 100 + col, { id: this.ids++, kind, row, col, coin: false });
      }
    const pick = (n: number, from: Hung[], mark: (b: Hung) => void) => {
      for (let i = 0; i < n; i++) mark(from.splice(Math.floor(rand() * from.length), 1)[0]);
    };
    pick(poops, this.cells.filter((b) => b.row > 0), (b) => (b.kind = POOP));
    pick(PELOTAS.coins, this.cells.filter((b) => b.kind !== POOP), (b) => (b.coin = true));
    this.counted = this.left;
    this.now = this.deal();
    this.next = this.deal();
  }
  /** La próxima pelota: siempre de una clase que quede y, casi siempre, de las que están a mano. */
  private deal(): number {
    const balls = this.cells.filter((b) => b.kind !== POOP);
    const handy = balls.filter((b) => around(b).some((n) => n.row > b.row && !this.hung.has(key(n))) || !around(b).some((n) => n.row > b.row && this.hung.has(key(n))));
    const from = handy.length && this.rand() < PELOTAS.kind ? handy : balls;
    return from.length ? from[Math.floor(this.rand() * from.length)].kind : 0;
  }
}
