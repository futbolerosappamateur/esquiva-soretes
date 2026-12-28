import { RNG } from '../core/rng';
import { GOLF, HOLES, lengthOf, speedFor, type Box, type Hole, type Spot } from './minigolfTuning';

export interface GolfBall { x: number; y: number; vx: number; vy: number }
/** Lo que le pasa a la pelota en un pasito. */
export type Bump = 'wall' | 'pot' | 'dog' | 'gate' | 'sunk' | 'water' | 'sorete';
export type MinigolfEvent =
  | { type: 'hole' | 'power' | 'swing' | 'hit' | 'coin' | 'win' | 'lose' | 'extra' }
  | { type: 'bump'; what: Bump; x: number; y: number; force: number }
  | { type: 'sunk'; strokes: number; par: number; coins: number }
  | { type: 'stop' };
export interface MinigolfInput {
  /** Gira la puntería: para un lado (−1) o para el otro (1). */
  x: number;
  press: boolean;
}

const { court, ball: R } = GOLF;
const inside = (b: Spot, [x0, y0, x1, y1]: Box): boolean => b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1;

/** Rebota contra algo que empuja para el lado (nx, ny); devuelve con cuánta fuerza pegó. */
function bounce(b: GolfBall, nx: number, ny: number, keep: number): number {
  const v = b.vx * nx + b.vy * ny;
  if (v >= 0) return 0;
  b.vx -= (1 + keep) * v * nx;
  b.vy -= (1 + keep) * v * ny;
  return -v;
}
function hitBox(b: GolfBall, box: Box): number {
  const px = Math.min(box[2], Math.max(box[0], b.x));
  const py = Math.min(box[3], Math.max(box[1], b.y));
  let [dx, dy] = [b.x - px, b.y - py];
  let d = Math.hypot(dx, dy);
  if (d >= R) return 0;
  if (d === 0) {
    // Quedó adentro (una puerta que se cerró encima): sale por el lado más cercano.
    const out = [b.x - box[0], box[2] - b.x, b.y - box[1], box[3] - b.y];
    const i = out.indexOf(Math.min(...out));
    [dx, dy] = [[-1, 0], [1, 0], [0, -1], [0, 1]][i];
    b.x += dx * (out[i] + R);
    b.y += dy * (out[i] + R);
    d = 1;
  } else {
    b.x = px + (dx / d) * R;
    b.y = py + (dy / d) * R;
  }
  return bounce(b, dx / d, dy / d, GOLF.bounce.wall);
}
function hitRound(b: GolfBall, c: Spot, r: number, keep: number): number {
  const [dx, dy] = [b.x - c.x, b.y - c.y];
  const d = Math.hypot(dx, dy) || 1;
  if (d >= r + R) return 0;
  b.x = c.x + (dx / d) * (r + R);
  b.y = c.y + (dy / d) * (r + R);
  return bounce(b, dx / d, dy / d, keep);
}

export const gateShut = (h: Hole, t: number): boolean => !!h.gate && t % h.gate.every < h.gate.shut;
export function dogAt(h: Hole, t: number): (Spot & { dir: 1 | -1 }) | null {
  if (!h.dog) return null;
  const k = (t / h.dog.lap) % 1;
  return { x: h.dog.x, y: h.dog.y0 + (h.dog.y1 - h.dog.y0) * (k < 0.5 ? k * 2 : 2 - k * 2), dir: k < 0.5 ? 1 : -1 };
}

/** Un pasito de la pelota por la cancha, a esa hora del reloj. */
export function glide(b: GolfBall, h: Hole, t: number, dt: number): { what: Bump; force: number } | null {
  const v = Math.hypot(b.vx, b.vy);
  if (v === 0) return null;
  const drag = h.sand?.some((s) => inside(b, s)) ? GOLF.drag.sand : GOLF.drag.grass;
  const slower = Math.max(0, v - drag * dt);
  b.vx *= slower / v;
  b.vy *= slower / v;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  let hit: { what: Bump; force: number } | null = null;
  const note = (what: Bump, force: number) => { if (force > 0 && (!hit || force > hit.force)) hit = { what, force }; };
  if (b.x < court.x0 + R) { b.x = court.x0 + R; note('wall', bounce(b, 1, 0, GOLF.bounce.wall)); }
  if (b.x > court.x1 - R) { b.x = court.x1 - R; note('wall', bounce(b, -1, 0, GOLF.bounce.wall)); }
  if (b.y < court.y0 + R) { b.y = court.y0 + R; note('wall', bounce(b, 0, 1, GOLF.bounce.wall)); }
  if (b.y > court.y1 - R) { b.y = court.y1 - R; note('wall', bounce(b, 0, -1, GOLF.bounce.wall)); }
  for (const w of h.walls ?? []) note('wall', hitBox(b, w));
  if (h.gate && gateShut(h, t)) note('gate', hitBox(b, h.gate.box));
  for (const p of h.pots ?? []) note('pot', hitRound(b, p, GOLF.pot, GOLF.bounce.pot));
  const dog = dogAt(h, t);
  if (dog) note('dog', hitRound(b, dog, GOLF.dog.r, GOLF.bounce.dog));
  if (h.water?.some((w) => inside(b, w))) return { what: 'water', force: slower };
  if (h.soretes.some((s) => Math.hypot(s.x - b.x, s.y - b.y) < GOLF.sorete + R * 0.4)) return { what: 'sorete', force: slower };
  if (Math.hypot(h.cup.x - b.x, h.cup.y - b.y) < GOLF.cup.r && slower < GOLF.cup.max) return { what: 'sunk', force: slower };
  return hit;
}

const flip = (h: Hole): Hole => {
  const Y = court.y0 + court.y1;
  const p = <T extends Spot>(s: T): T => ({ ...s, y: Y - s.y });
  const b = ([x0, y0, x1, y1]: Box): Box => [x0, Y - y1, x1, Y - y0];
  return { ...h, tee: p(h.tee), cup: p(h.cup), coin: p(h.coin), soretes: h.soretes.map(p), walls: h.walls?.map(b), sand: h.sand?.map(b), water: h.water?.map(b), pots: h.pots?.map(p), ...(h.gate ? { gate: { ...h.gate, box: b(h.gate.box) } } : {}), ...(h.dog ? { dog: { ...h.dog, y0: Y - h.dog.y0, y1: Y - h.dog.y1 } } : {}) };
};

/** El torneo, sin dibujos: lo maneja la escena y lo juega un robot en las pruebas. */
export class MinigolfRun {
  phase: 'aim' | 'power' | 'swing' | 'roll' | 'rest' | 'won' | 'lost' = 'aim';
  time = 0;
  hole = 0;
  /** Los nueve hoyos; algunos, dados vuelta. */
  readonly holes: Hole[];
  ball: GolfBall = { x: 0, y: 0, vx: 0, vy: 0 };
  angle = 0;
  /** La barra: va y viene entre 0 y 1. */
  power = 0;
  strokes = 0;
  /** Cuántos golpes llevó cada hoyo terminado. */
  readonly card: number[] = [];
  /** Los golpes de más. */
  faults = 0;
  coins = 0;
  coinTaken = false;
  private points = 0;
  private from: Spot = { x: 0, y: 0 };
  private wait = 0;
  private held = 0;
  private charge = 0;

  constructor(seed: number) {
    const rng = new RNG(seed);
    this.holes = HOLES.map((h) => (rng.chance(0.5) ? flip(h) : h));
    this.tee();
  }

  get now(): Hole {
    return this.holes[this.hole];
  }
  get lives(): number {
    return Math.max(0, GOLF.lives - this.faults);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.faults <= GOLF.stars.three ? 3 : this.faults <= GOLF.stars.two ? 2 : 1;
  }
  get score(): number {
    return this.phase === 'won' ? GOLF.score.win + this.points + this.lives * GOLF.score.life : 0;
  }

  /** Adónde iría a parar un tiro que saliera dentro de `delay` segundos. */
  peek(angle: number, power: number, dt = 1 / 120, delay = 0): GolfBall & { end: 'sunk' | 'water' | 'sorete' | 'stop' } {
    const v = speedFor(lengthOf(power));
    const b: GolfBall = { x: this.ball.x, y: this.ball.y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v };
    for (let t = this.time + delay + GOLF.windup; b.vx !== 0 || b.vy !== 0; t += dt) {
      const hit = glide(b, this.now, t, dt);
      if (hit && (hit.what === 'sunk' || hit.what === 'water' || hit.what === 'sorete')) return { ...b, end: hit.what };
    }
    return { ...b, end: 'stop' };
  }

  private tee(): void {
    this.ball = { ...this.now.tee, vx: 0, vy: 0 };
    this.strokes = 0;
    this.coinTaken = false;
    this.aim();
  }
  private aim(): void {
    const { cup } = this.now;
    Object.assign(this, { phase: 'aim', power: 0, charge: 0, held: 0, angle: Math.atan2(cup.y - this.ball.y, cup.x - this.ball.x) });
  }

  step(dt: number, input: MinigolfInput): MinigolfEvent[] {
    const out: MinigolfEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    if (this.time === 0) out.push({ type: 'hole' });
    this.time += dt;
    if (this.phase === 'aim') {
      const x = Math.min(1, Math.max(-1, input.x));
      this.held = Math.abs(x) > 0.2 ? this.held + dt : 0;
      if (this.held > 0) this.angle += x * (this.held < GOLF.aim.warm ? GOLF.aim.slow : GOLF.aim.fast) * dt;
      if (input.press) {
        this.phase = 'power';
        out.push({ type: 'power' });
      }
    } else if (this.phase === 'power') {
      this.charge += dt / GOLF.power.secs;
      const t = this.charge % 2;
      this.power = t < 1 ? t : 2 - t;
      if (input.press) {
        this.phase = 'swing';
        this.wait = GOLF.windup;
        out.push({ type: 'swing' });
      }
    } else if (this.phase === 'swing') {
      if ((this.wait -= dt) <= 0) this.hit(out);
    } else if (this.phase === 'roll') this.roll(dt, out);
    else if ((this.wait -= dt) <= 0) {
      this.hole++;
      this.tee();
      out.push({ type: 'hole' });
    }
    return out;
  }

  private hit(out: MinigolfEvent[]): void {
    const v = speedFor(lengthOf(this.power));
    this.from = { x: this.ball.x, y: this.ball.y };
    this.ball.vx = Math.cos(this.angle) * v;
    this.ball.vy = Math.sin(this.angle) * v;
    this.strokes++;
    this.phase = 'roll';
    out.push({ type: 'hit' });
  }

  private roll(dt: number, out: MinigolfEvent[]): void {
    const { ball, now } = this;
    const hit = glide(ball, now, this.time, dt);
    if (hit) out.push({ type: 'bump', what: hit.what, x: ball.x, y: ball.y, force: hit.force });
    if (!this.coinTaken && Math.hypot(now.coin.x - ball.x, now.coin.y - ball.y) < GOLF.coin + R) {
      this.coinTaken = true;
      this.coins += GOLF.coins.coin;
      out.push({ type: 'coin' });
    }
    if (hit?.what === 'sunk') return this.sink(out);
    if (hit?.what === 'water' || hit?.what === 'sorete') Object.assign(ball, { ...this.from, vx: 0, vy: 0 });
    if (ball.vx !== 0 || ball.vy !== 0) return;
    out.push({ type: 'stop' });
    // Ya se usaron todos los golpes del hoyo: el que viene es de más.
    if (this.strokes >= now.par) {
      this.faults++;
      out.push({ type: 'extra' });
      if (this.lives === 0) {
        this.phase = 'lost';
        out.push({ type: 'lose' });
        return;
      }
    }
    this.aim();
  }

  private sink(out: MinigolfEvent[]): void {
    const { par } = this.now;
    Object.assign(this.ball, { x: this.now.cup.x, y: this.now.cup.y, vx: 0, vy: 0 });
    const coins = GOLF.coins.hole + (this.strokes < par ? GOLF.coins.under : 0);
    this.coins += coins;
    this.points += Math.max(0, par - this.strokes + 1) * GOLF.score.stroke;
    this.card.push(this.strokes);
    out.push({ type: 'sunk', strokes: this.strokes, par, coins });
    if (this.hole === this.holes.length - 1) {
      this.phase = 'won';
      out.push({ type: 'win' });
      return;
    }
    this.phase = 'rest';
    this.wait = GOLF.rest;
  }
}
