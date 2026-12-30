import { RNG } from '../core/rng';
import { BARRERA, BOCA, CAMPANAS, FLIPPER, JUEGO, LETRA, LETRAS, LUGARES, MESA, MONEDAS, PAREDES, PUERTITA, R, TRENES, type Punto } from './flipperTuning';

export type FlipperEvent =
  | { type: 'launch' }
  | { type: 'flip' }
  | { type: 'wall'; speed: number }
  | { type: 'bell'; n: number }
  | { type: 'letter'; n: number }
  | { type: 'open' }
  | { type: 'sorete'; n: number }
  | { type: 'coin'; n: number }
  | { type: 'nudge' }
  | { type: 'saved' }
  | { type: 'drain' }
  | { type: 'train' }
  | { type: 'next' }
  | { type: 'win' }
  | { type: 'lose' };
export interface FlipperInput {
  left: boolean;
  right: boolean;
  /** Soltar el resorte. */
  fire: boolean;
}
type Tramo = readonly [Punto, Punto];
const TRAMOS: Tramo[] = PAREDES.flatMap((p) => p.slice(1).map((b, i) => [p[i], b] as const));
/** Los pasitos de la bolita: cortos, para que no atraviese nada. */
const PASO = 1 / 400;

/**
 * El flipper del bar de la estación: con las cuatro letras de TREN se levanta la
 * barrera, y la bolita que entra al túnel hace salir un tren. Son tres trenes.
 */
export class FlipperRun {
  phase: 'ready' | 'play' | 'rest' | 'won' | 'lost' = 'ready';
  trainN = 0;
  time = 0;
  coins = 0;
  /** Las que quedan, contando la que está en juego. */
  balls: number = JUEGO.bolitas;
  ball = { x: 368, y: 250, vx: 0, vy: 0 };
  /** El ángulo de cada flipper (0 = horizontal, + = para abajo). */
  flippers: [number, number] = [FLIPPER.rest, FLIPPER.rest];
  letters = [false, false, false, false];
  soretes: { n: number; x: number; y: number }[] = [];
  money: { n: number; x: number; y: number }[] = [];
  /** Los segundos que hace que sonó cada campana. */
  rang = CAMPANAS.map(() => 9);
  inLane = true;
  bells = 0;
  private points = 0;
  private spin: [number, number] = [0, 0];
  private wait = 0;
  private alive = 0;
  private still = 0;
  private grace = true;
  private left = 0;
  private readonly rand: () => number;

  constructor(seed: number) {
    const rng = new RNG(seed);
    this.rand = () => rng.next();
    this.dress();
  }

  get train(): (typeof TRENES)[number] {
    return TRENES[this.trainN];
  }
  get open(): boolean {
    return this.letters.every(Boolean);
  }
  get lost(): number {
    return JUEGO.bolitas - this.balls;
  }
  get score(): number {
    return this.points + this.coins * JUEGO.score.coin + (this.phase === 'won' ? (this.balls - 1) * JUEGO.score.ball : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.lost <= JUEGO.stars.three ? 3 : this.lost <= JUEGO.stars.two ? 2 : 1;
  }
  /** La punta de un flipper (0 el izquierdo, 1 el derecho). */
  tip(i: number): Punto {
    const [x, y] = FLIPPER.pivots[i];
    const a = this.flippers[i];
    return [x + (i ? -1 : 1) * FLIPPER.length * Math.cos(a), y + FLIPPER.length * Math.sin(a)];
  }

  step(dt: number, input: FlipperInput): FlipperEvent[] {
    const out: FlipperEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    this.rang = this.rang.map((t) => t + dt);
    if (this.phase === 'rest') {
      this.turn(dt, input, out);
      this.wait -= dt;
      if (this.wait <= 0) {
        this.trainN += 1;
        this.dress();
        this.place(true);
        out.push({ type: 'next' });
      }
      return out;
    }
    if (this.phase === 'ready') {
      this.turn(dt, input, out);
      this.wait += dt;
      if (!input.fire && this.wait < JUEGO.resorte.wait) return out;
      this.ball.vy = -(JUEGO.resorte.speed + JUEGO.resorte.extra * this.rand());
      this.phase = 'play';
      this.alive = 0;
      out.push({ type: 'launch' });
      return out;
    }
    this.alive += dt;
    this.left += dt;
    while (this.left >= PASO && this.phase === 'play') {
      this.left -= PASO;
      this.turn(PASO, input, out);
      this.roll(PASO, out);
    }
    return out;
  }

  // ---------------------------------------------------------------- adentro

  private dress(): void {
    const lit: readonly number[] = this.train.lit;
    this.letters = this.letters.map((_, n) => lit.includes(n));
    const places = LUGARES.map((p, n) => ({ n, x: p[0], y: p[1] }));
    this.soretes = Array.from({ length: this.train.soretes }, () => places.splice(Math.floor(this.rand() * places.length), 1)[0]);
    this.money = MONEDAS.map(([x, y], n) => ({ n, x, y }));
  }
  /** La bolita, otra vez en el resorte. */
  private place(fresh: boolean): void {
    this.ball = { x: (MESA.lane + MESA.right) / 2, y: 250, vx: 0, vy: 0 };
    this.inLane = true;
    this.phase = 'ready';
    this.wait = 0;
    this.still = 0;
    if (fresh) this.grace = true;
  }

  private turn(dt: number, input: FlipperInput, out: FlipperEvent[]): void {
    [input.left, input.right].forEach((held, i) => {
      const was = this.flippers[i];
      const to = held ? FLIPPER.up : FLIPPER.rest;
      const by = (held ? FLIPPER.speed : FLIPPER.back) * dt;
      const a = was > to ? Math.max(to, was - by) : Math.min(to, was + by);
      if (held && was === FLIPPER.rest) out.push({ type: 'flip' });
      this.flippers[i] = a;
      this.spin[i] = (a - was) / dt;
    });
  }

  private roll(dt: number, out: FlipperEvent[]): void {
    const { ball: b } = this;
    b.vy += this.train.gravity * dt;
    const drag = 1 - JUEGO.roce * dt;
    b.vx *= drag;
    b.vy *= drag;
    const v = Math.hypot(b.vx, b.vy);
    if (v > JUEGO.max) {
      b.vx *= JUEGO.max / v;
      b.vy *= JUEGO.max / v;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (this.inLane) {
      // Si el resorte no alcanzó, vuelve a quedar para tirar.
      if (b.y > 250 && b.vy > 0) {
        this.place(false);
        return;
      }
      if (b.x < MESA.lane - R || (b.y < 60 && b.x < 340)) this.inLane = false;
    }
    for (const t of TRAMOS) this.bump(t, 0, JUEGO.rebote.wall, out);
    if (!this.inLane) this.bump(PUERTITA, 0, JUEGO.rebote.wall, out);
    if (!this.open) this.bump(BARRERA, 0, JUEGO.rebote.wall, out);
    this.hitFlippers();
    this.hitThings(out);
    if (this.open && b.x > BOCA.x0 - 4 && b.x < BOCA.x1 + 4 && b.y < BOCA.y && b.y > 30) {
      this.arrive(out);
      return;
    }
    this.watch(dt, out);
    if (b.y > MESA.bottom + R) this.drain(out);
  }

  /** Choca contra un tramo (de grueso `r`). Devuelve si lo tocó. */
  private bump([[ax, ay], [bx, by]]: Tramo, r: number, back: number, out: FlipperEvent[] | null): boolean {
    const { ball: b } = this;
    // Lejos de la bolita no hay cuenta que hacer: son muchos tramos por pasito.
    const far = R + r;
    if (b.x < (ax < bx ? ax : bx) - far || b.x > (ax > bx ? ax : bx) + far || b.y < (ay < by ? ay : by) - far || b.y > (ay > by ? ay : by) + far) return false;
    const [dx, dy] = [bx - ax, by - ay];
    const t = Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.y - ay) * dy) / (dx * dx + dy * dy)));
    const [nx, ny] = [b.x - ax - dx * t, b.y - ay - dy * t];
    const d = Math.hypot(nx, ny);
    if (d >= R + r || d === 0) return false;
    b.x += (nx / d) * (R + r - d);
    b.y += (ny / d) * (R + r - d);
    const into = (b.vx * nx + b.vy * ny) / d;
    if (into < 0) {
      // Despacito no rebota: rueda.
      const k = into < -30 ? 1 + back : 1;
      b.vx -= (k * into * nx) / d;
      b.vy -= (k * into * ny) / d;
      if (into < -70) out?.push({ type: 'wall', speed: -into });
    }
    return true;
  }

  private hitFlippers(): void {
    const { ball: b } = this;
    if (b.y < 190) return;
    FLIPPER.pivots.forEach(([px, py], i) => {
      const [tx, ty] = this.tip(i);
      const [dx, dy] = [tx - px, ty - py];
      const t = Math.max(0, Math.min(1, ((b.x - px) * dx + (b.y - py) * dy) / FLIPPER.length ** 2));
      const [cx, cy] = [dx * t, dy * t];
      const [nx, ny] = [b.x - px - cx, b.y - py - cy];
      const d = Math.hypot(nx, ny);
      const reach = R + FLIPPER.r;
      if (d >= reach || d === 0) return;
      b.x += (nx / d) * (reach - d);
      b.y += (ny / d) * (reach - d);
      // La velocidad del flipper en ese punto: el izquierdo gira al revés que el derecho.
      const w = this.spin[i] * (i ? -1 : 1);
      const [ux, uy] = [-w * cy, w * cx];
      const into = ((b.vx - ux) * nx + (b.vy - uy) * ny) / d;
      if (into >= 0) return;
      const k = into < -40 ? 1 + JUEGO.rebote.flipper : 1;
      b.vx -= (k * into * nx) / d;
      b.vy -= (k * into * ny) / d;
    });
  }

  private hitThings(out: FlipperEvent[]): void {
    const { ball: b } = this;
    CAMPANAS.forEach((c, n) => {
      const [nx, ny] = [b.x - c.x, b.y - c.y];
      const d = Math.hypot(nx, ny);
      if (d >= R + 12 || d === 0) return;
      b.x = c.x + (nx / d) * (R + 12);
      b.y = c.y + (ny / d) * (R + 12);
      const into = (b.vx * nx + b.vy * ny) / d;
      const go = Math.max(JUEGO.rebote.bell, -into * 0.8) - into;
      b.vx += (go * nx) / d;
      b.vy += (go * ny) / d;
      this.rang[n] = 0;
      if (this.bells < JUEGO.bells) this.points += JUEGO.score.bell;
      this.bells += 1;
      out.push({ type: 'bell', n });
    });
    LETRAS.forEach((l, n) => {
      if (this.letters[n]) return;
      if (!this.bump([[l.x, l.y - LETRA.h], [l.x, l.y + LETRA.h]], LETRA.w, JUEGO.rebote.letter, null)) return;
      this.letters[n] = true;
      this.points += JUEGO.score.letter;
      out.push({ type: 'letter', n });
      if (this.open) out.push({ type: 'open' });
    });
    const touch = (o: { x: number; y: number }, r: number) => Math.hypot(b.x - o.x, b.y - o.y) < R + r;
    if (this.soretes.some((s) => touch(s, 9))) this.soretes = this.soretes.filter((s) => {
      if (!touch(s, 9)) return true;
      b.vx *= JUEGO.freno;
      b.vy *= JUEGO.freno;
      this.points += JUEGO.score.sorete;
      out.push({ type: 'sorete', n: s.n });
      return false;
    });
    if (this.money.some((m) => touch(m, JUEGO.coinR))) this.money = this.money.filter((m) => {
      if (!touch(m, JUEGO.coinR)) return true;
      this.coins += 1;
      out.push({ type: 'coin', n: m.n });
      return false;
    });
  }

  /** Entró al túnel: sale el tren. */
  private arrive(out: FlipperEvent[]): void {
    this.points += JUEGO.score.train;
    out.push({ type: 'train' });
    if (this.trainN + 1 < TRENES.length) {
      this.phase = 'rest';
      this.wait = JUEGO.rest;
    } else {
      this.phase = 'won';
      out.push({ type: 'win' });
    }
  }
  /** Si se queda trabada (y nadie la sostiene con el flipper), la mesa le da un golpecito. */
  private watch(dt: number, out: FlipperEvent[]): void {
    const { ball: b } = this;
    this.still = Math.hypot(b.vx, b.vy) < 14 ? this.still + dt : 0;
    if (this.still < JUEGO.quieta) return;
    this.still = 0;
    b.vx += (this.rand() - 0.5) * 160;
    b.vy -= 90;
    out.push({ type: 'nudge' });
  }
  private drain(out: FlipperEvent[]): void {
    if (this.grace && this.alive < JUEGO.gracia) {
      this.grace = false;
      out.push({ type: 'saved' });
      this.place(false);
      return;
    }
    this.balls -= 1;
    out.push({ type: 'drain' });
    if (this.balls > 0) this.place(true);
    else {
      this.phase = 'lost';
      out.push({ type: 'lose' });
    }
  }
}
