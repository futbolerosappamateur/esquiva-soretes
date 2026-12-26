import { RNG } from '../core/rng';
import { BOCHAS, lengthOf, powerFor, speedFor } from './bochasTuning';

export type Side = 'yo' | 'el';
export interface Ball {
  id: number;
  kind: Side | 'bochin';
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  mass: number;
  /** Pisó un sorete. */
  muddy: boolean;
}
export interface Sorete {
  x: number;
  y: number;
  look: number;
  done: boolean;
}
export interface Coin {
  x: number;
  y: number;
  taken: boolean;
}
export interface Dog {
  x: number;
  y: number;
  dir: 1 | -1;
  /** Por dónde va de la vuelta (radianes). */
  at: number;
  /** Recién jugó con una bocha: la deja pasar. */
  busy: number;
}
export type BochasEvent =
  | { type: 'hand' | 'power' | 'swing' | 'win' | 'lose' }
  | { type: 'turn'; side: Side }
  | { type: 'throw'; ball: Ball }
  | { type: 'clack'; force: number; x: number; y: number }
  | { type: 'wall' | 'dog'; ball: Ball }
  | { type: 'sorete'; ball: Ball; sorete: Sorete }
  | { type: 'coin'; coin: Coin }
  | { type: 'count'; side: Side; points: number };

export interface BochasInput {
  /** Para arriba (−1) o para abajo (1). */
  y: number;
  press: boolean;
}

const { court, from, aim, jack, ball: bocha, dog: DOG } = BOCHAS;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const still = (b: Ball): boolean => b.vx === 0 && b.vy === 0;

/** El partido, sin dibujos: lo maneja la escena y lo juega un robot en las pruebas. */
export class BochasRun {
  phase: 'aim' | 'power' | 'swing' | 'roll' | 'count' | 'won' | 'lost' = 'aim';
  turn: Side = 'yo';
  time = 0;
  hand = 0;
  points: Record<Side, number> = { yo: 0, el: 0 };
  left: Record<Side, number> = { yo: BOCHAS.each, el: BOCHAS.each };
  coins = 0;
  angle = 0;
  /** La barra: va y viene entre 0 y 1. */
  power = 0;
  /** Lo que queda para decidirse. */
  clock: number = BOCHAS.clock;
  balls: Ball[] = [];
  soretes: Sorete[] = [];
  coinSpots: Coin[] = [];
  dog: Dog | null = null;
  /** Cómo terminó la última mano (mientras se cuenta). */
  result: { side: Side; points: number } | null = null;
  private readonly rng: RNG;
  private ids = 0;
  private wait = 0;
  private held = 0;
  private charge = 0;
  private plan = { angle: 0, power: 0 };

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.deal();
  }

  get jack(): Ball {
    return this.balls[0];
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return 1 + BOCHAS.stars.filter((n) => this.points.el <= n).length;
  }
  get score(): number {
    const { win, apart, coin } = BOCHAS.points;
    if (this.phase !== 'won') return 0;
    return win + (BOCHAS.goal - this.points.el) * apart + this.coins * coin;
  }
  /** Lo que hay de una bocha al bochín. */
  gap(b: Ball): number {
    return Math.hypot(b.x - this.jack.x, b.y - this.jack.y) - b.r - this.jack.r;
  }
  best(side: Side): number {
    return Math.min(Infinity, ...this.balls.filter((b) => b.kind === side).map((b) => this.gap(b)));
  }
  /** Quién va ganando la mano, y con cuáles (nadie, si no hay ninguna tirada). */
  get leading(): { side: Side; balls: Ball[] } | null {
    const [mine, his] = [this.best('yo'), this.best('el')];
    if (mine === his) return null;
    const side = mine < his ? 'yo' : 'el';
    return { side, balls: this.balls.filter((b) => b.kind === side && this.gap(b) < Math.max(mine, his)) };
  }
  /** La fuerza justa para llegar al bochín. */
  get needed(): number {
    return powerFor(Math.hypot(this.jack.x - from.x, this.jack.y - from.y));
  }

  /** Una mano nueva: el bochín, los soretes, las monedas y la perra. */
  private deal(): void {
    const { rng } = this;
    const { spot, sorete, coins } = BOCHAS;
    const at = { x: rng.range(spot.x[0], spot.x[1]), y: rng.range(spot.y[0], spot.y[1]) };
    this.balls = [{ id: this.ids++, kind: 'bochin', ...at, vx: 0, vy: 0, r: jack.r, mass: jack.mass, muddy: false }];
    this.soretes = [];
    this.coinSpots = [];
    // El tiro derecho al bochín siempre arranca limpio: los estorbos molestan cuando el bochín se mueve o se pifia.
    const line = Math.atan2(at.y - from.y, at.x - from.x);
    const aside = (x: number, y: number): number => Math.abs((y - from.y) * Math.cos(line) - (x - from.x) * Math.sin(line));
    const free = (x: number, y: number): boolean => aside(x, y) > 13 && Math.hypot(x - at.x, y - at.y) > 34 && [...this.soretes, ...this.coinSpots].every((o) => Math.hypot(o.x - x, o.y - y) > 30);
    const place = (x0: number, x1: number): { x: number; y: number } => {
      for (;;) {
        const p = { x: rng.range(x0, x1), y: rng.range(court.y0 + 12, court.y1 - 12) };
        if (free(p.x, p.y)) return p;
      }
    };
    for (let i = 0; i < sorete.perHand[Math.min(this.hand, sorete.perHand.length - 1)]; i++) this.soretes.push({ ...place(150, 420), look: i % 3, done: false });
    // Las monedas, en cambio, tientan a desviarse.
    for (let i = 0; i < coins.perHand; i++) this.coinSpots.push({ ...place(140, 430), taken: false });
    this.dog = this.hand >= DOG.from ? { x: 0, y: 0, dir: 1, at: rng.range(0, Math.PI * 2), busy: 0 } : null;
    this.walkDog(0);
    this.left = { yo: BOCHAS.each, el: BOCHAS.each };
    this.result = null;
  }

  private start(side: Side, out: BochasEvent[]): void {
    Object.assign(this, { turn: side, phase: 'aim', angle: 0, power: 0, charge: 0, held: 0, clock: BOCHAS.clock });
    if (side === 'el') {
      this.wait = this.rng.range(BOCHAS.think[0], BOCHAS.think[1]);
      this.plan = this.think();
    }
    out.push({ type: 'turn', side });
  }

  /** Adónde apunta el rival: al bochín, o a la mejor bocha del otro si la tiene pegada. */
  private think(): { angle: number; power: number } {
    const { rival } = BOCHAS;
    const noise = (): number => (this.rng.next() + this.rng.next() + this.rng.next() - 1.5) * 1.15;
    const near = this.balls.filter((b) => b.kind === 'yo').sort((a, b) => this.gap(a) - this.gap(b))[0];
    const strike = near && this.gap(near) < 16 && this.leading?.side === 'yo' && this.rng.chance(rival.hit);
    const to = strike ? near : this.jack;
    const length = Math.hypot(to.x - from.x, to.y - from.y) + (strike ? 90 : -4);
    return { angle: clamp(Math.atan2(to.y - from.y, to.x - from.x) + noise() * rival.angle, -aim.max, aim.max), power: powerFor(length + noise() * rival.length) };
  }

  step(dt: number, input: BochasInput): BochasEvent[] {
    const out: BochasEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    if (this.time === 0) out.push({ type: 'hand' }, { type: 'turn', side: this.turn });
    this.time += dt;
    this.walkDog(dt);
    if (this.phase === 'count') this.countDown(dt, out);
    else if (this.phase === 'swing') {
      if ((this.wait -= dt) <= 0) this.release(out);
    } else if (this.phase === 'roll') this.roll(dt, out);
    else if (this.turn === 'el') this.rivalTurn(dt, out);
    else this.myTurn(dt, input, out);
    return out;
  }

  private myTurn(dt: number, input: BochasInput, out: BochasEvent[]): void {
    this.clock = Math.max(0, this.clock - dt);
    if (this.phase === 'aim') {
      const y = clamp(input.y, -1, 1);
      // Un toque corto afina; apretado, gira más rápido.
      this.held = Math.abs(y) > 0.2 ? this.held + dt : 0;
      if (this.held > 0) this.angle = clamp(this.angle + y * (this.held < aim.warm ? aim.slow : aim.fast) * dt, -aim.max, aim.max);
      if (!input.press && this.clock > 0) return;
      this.phase = 'power';
      this.charge = 0;
      // Si se le acabó el tiempo, igual le queda una vuelta de la barra.
      this.clock = Math.max(this.clock, BOCHAS.power.secs * 2);
      out.push({ type: 'power' });
      return;
    }
    this.charge += dt / BOCHAS.power.secs;
    const t = this.charge % 2;
    this.power = t < 1 ? t : 2 - t;
    if (input.press || this.clock === 0) this.swing(out);
  }

  private rivalTurn(dt: number, out: BochasEvent[]): void {
    this.wait -= dt;
    this.angle += (this.plan.angle - this.angle) * Math.min(1, dt * 5);
    if (this.wait > 0) return;
    this.angle = this.plan.angle;
    this.power = this.plan.power;
    this.swing(out);
  }

  private swing(out: BochasEvent[]): void {
    this.phase = 'swing';
    this.wait = BOCHAS.windup;
    out.push({ type: 'swing' });
  }

  private release(out: BochasEvent[]): void {
    const v = speedFor(lengthOf(this.power));
    const b: Ball = { id: this.ids++, kind: this.turn, x: from.x, y: from.y, vx: Math.cos(this.angle) * v, vy: Math.sin(this.angle) * v, r: bocha.r, mass: bocha.mass, muddy: false };
    this.balls.push(b);
    this.left[this.turn]--;
    this.phase = 'roll';
    this.wait = 0;
    out.push({ type: 'throw', ball: b });
  }

  private roll(dt: number, out: BochasEvent[]): void {
    for (const b of this.balls) this.move(b, dt, out);
    for (let i = 0; i < this.balls.length; i++) for (let j = i + 1; j < this.balls.length; j++) this.collide(this.balls[i], this.balls[j], out);
    this.wait = this.balls.every(still) ? this.wait + dt : 0;
    if (this.wait < BOCHAS.rest) return;
    if (this.left.yo + this.left.el === 0) return this.count(out);
    // Tira el que no tiene la más cerca, mientras le queden.
    const lead = this.leading?.side;
    const other: Side = this.turn === 'yo' ? 'el' : 'yo';
    const next: Side = lead ? (lead === 'yo' ? 'el' : 'yo') : other;
    this.start(this.left[next] > 0 ? next : next === 'yo' ? 'el' : 'yo', out);
  }

  private move(b: Ball, dt: number, out: BochasEvent[]): void {
    const v = Math.hypot(b.vx, b.vy);
    if (v === 0) return;
    const slower = Math.max(0, v - BOCHAS.drag * dt);
    b.vx *= slower / v;
    b.vy *= slower / v;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const hit = (b.x < court.x0 + b.r && b.vx < 0) || (b.x > court.x1 - b.r && b.vx > 0) ? 'vx' : (b.y < court.y0 + b.r && b.vy < 0) || (b.y > court.y1 - b.r && b.vy > 0) ? 'vy' : null;
    if (hit) {
      b[hit] *= -BOCHAS.bounce.wall;
      out.push({ type: 'wall', ball: b });
    }
    b.x = clamp(b.x, court.x0 + b.r, court.x1 - b.r);
    b.y = clamp(b.y, court.y0 + b.r, court.y1 - b.r);
    if (b.kind === 'bochin') return;
    for (const s of this.soretes) {
      if (s.done || Math.hypot(s.x - b.x, s.y - b.y) > BOCHAS.sorete.r + b.r * 0.5) continue;
      s.done = true;
      b.muddy = true;
      b.vx *= BOCHAS.sorete.keep;
      b.vy *= BOCHAS.sorete.keep;
      out.push({ type: 'sorete', ball: b, sorete: s });
    }
    if (b.kind === 'yo') {
      for (const c of this.coinSpots) {
        if (c.taken || Math.hypot(c.x - b.x, c.y - b.y) > BOCHAS.coins.r + b.r * 0.5) continue;
        c.taken = true;
        this.coins++;
        out.push({ type: 'coin', coin: c });
      }
    }
    const d = this.dog;
    if (d && d.busy <= 0 && slower > 20 && Math.hypot(d.x - b.x, d.y - b.y) < DOG.r + b.r) {
      // Le da con la pata: sale para el costado.
      const turn = DOG.kick * (b.y < d.y ? -1 : 1);
      const a = Math.atan2(b.vy, b.vx) + turn;
      b.vx = Math.cos(a) * slower * DOG.keep;
      b.vy = Math.sin(a) * slower * DOG.keep;
      d.busy = 1;
      out.push({ type: 'dog', ball: b });
    }
  }

  private collide(a: Ball, b: Ball, out: BochasEvent[]): void {
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const dist = Math.hypot(dx, dy);
    const over = a.r + b.r - dist;
    if (over <= 0 || dist === 0) return;
    const [nx, ny] = [dx / dist, dy / dist];
    const total = a.mass + b.mass;
    a.x -= (nx * over * b.mass) / total;
    a.y -= (ny * over * b.mass) / total;
    b.x += (nx * over * a.mass) / total;
    b.y += (ny * over * a.mass) / total;
    const speed = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (speed <= 0) return;
    const j = ((1 + BOCHAS.bounce.ball) * speed) / (1 / a.mass + 1 / b.mass);
    a.vx -= (j * nx) / a.mass;
    a.vy -= (j * ny) / a.mass;
    b.vx += (j * nx) / b.mass;
    b.vy += (j * ny) / b.mass;
    if (speed > 6) out.push({ type: 'clack', force: speed, x: a.x + nx * a.r, y: a.y + ny * a.r });
  }

  private walkDog(dt: number): void {
    const d = this.dog;
    if (!d) return;
    d.busy = Math.max(0, d.busy - dt);
    if (d.busy > 0.4) return;
    d.at = (d.at + (dt / DOG.lap) * Math.PI * 2) % (Math.PI * 2);
    d.x = DOG.x + DOG.wide * Math.cos(d.at);
    d.y = DOG.y + DOG.tall * Math.sin(d.at);
    d.dir = d.at < Math.PI ? -1 : 1;
  }

  private count(out: BochasEvent[]): void {
    const lead = this.leading;
    this.phase = 'count';
    this.wait = BOCHAS.count;
    // Empatadas al milímetro: el punto es de quien juega.
    this.result = lead ? { side: lead.side, points: lead.balls.length } : { side: 'yo', points: 1 };
    this.points[this.result.side] = Math.min(BOCHAS.goal, this.points[this.result.side] + this.result.points);
    out.push({ type: 'count', ...this.result });
  }

  private countDown(dt: number, out: BochasEvent[]): void {
    if ((this.wait -= dt) > 0) return;
    if (this.points.yo >= BOCHAS.goal || this.points.el >= BOCHAS.goal) {
      this.phase = this.points.yo >= BOCHAS.goal ? 'won' : 'lost';
      out.push({ type: this.phase === 'won' ? 'win' : 'lose' });
      return;
    }
    // Arranca el que ganó la mano.
    const first = this.result!.side;
    this.hand++;
    this.deal();
    out.push({ type: 'hand' });
    this.start(first, out);
  }
}
