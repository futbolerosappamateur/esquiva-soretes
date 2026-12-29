import { RNG } from '../core/rng';
import { FRONTON, WALLS } from './frontonTuning';

const { court, ball, me, smash, grid, pigeon, drop, aim, score } = FRONTON;

export interface FrontonInput {
  /** −1 a la izquierda, 1 a la derecha. */
  x: number;
  press: boolean;
}

export interface Piece {
  id: number;
  x: number;
  y: number;
  /** Los pelotazos que le faltan. */
  hits: number;
  hard: boolean;
}

export interface Pigeon {
  x: number;
  dir: number;
  /** Dónde larga lo suyo (null si ya lo largó). */
  dropAt: number | null;
  /** Le pegó la pelota y se fue volando. */
  gone: boolean;
}

export type FrontonEvent =
  | { type: 'serve' | 'bounce' | 'miss' | 'pigeon' | 'win' | 'lose' | 'late' }
  | { type: 'paddle'; smash: boolean }
  | { type: 'crack' | 'clean'; id: number; x: number; y: number }
  | { type: 'shoo'; x: number; coin: boolean }
  | { type: 'drop' | 'splat'; x: number }
  | { type: 'slip' }
  | { type: 'wall'; next: number };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * El frontón de Almagro: con la paleta se devuelve la pelota contra la pared,
 * hasta limpiar los soretes que dejaron las palomas. Sin dibujo ni sonido.
 */
export class FrontonRun {
  phase: 'serve' | 'play' | 'rest' | 'won' | 'lost' = 'serve';
  why: 'lives' | 'late' | null = null;
  x = 240;
  bx = 240;
  by: number = court.paddle - 8;
  vx = 0;
  vy = 0;
  lives: number = FRONTON.lives;
  coins = 0;
  cleaned = 0;
  time = 0;
  wall = 0;
  pieces: Piece[] = [];
  pigeon: Pigeon | null = null;
  drops: { x: number; y: number }[] = [];
  /** La pelota va con todo: pasa de largo hasta tocar la pared. */
  fire = false;
  /** Lo que le queda patinando (s). */
  slip = 0;
  /** Lo que falta para sacar, o para la pared que sigue (s). */
  wait: number = FRONTON.serve;
  /** Hace cuánto apretó (s). */
  pressed = 9;
  private readonly rng: RNG;
  private nextPigeon: number;
  private paid = 0;
  private nextId = 0;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.nextPigeon = this.between(pigeon.every);
    this.build();
  }

  get left(): number {
    return Math.max(0, FRONTON.time - this.time);
  }

  get lost(): number {
    return FRONTON.lives - this.lives;
  }

  get stars(): 0 | 1 | 2 | 3 {
    if (this.phase !== 'won') return 0;
    return this.lost <= FRONTON.stars.three ? 3 : this.lost <= FRONTON.stars.two ? 2 : 1;
  }

  get score(): number {
    const base = this.cleaned * score.piece;
    return this.phase === 'won' ? base + score.win + this.lives * score.life + Math.floor(this.left) * score.second : base;
  }

  /** Dónde va a llegar la pelota a la altura de la paleta (null si todavía sube). */
  get landing(): number | null {
    if (this.vy <= 0) return null;
    const [a, b] = [court.left + ball.r, court.right - ball.r];
    const span = b - a;
    const raw = this.bx - a + (this.vx * (court.paddle - this.by)) / this.vy;
    const m = ((raw % (2 * span)) + 2 * span) % (2 * span);
    return a + (m > span ? 2 * span - m : m);
  }

  step(dt: number, input: FrontonInput): FrontonEvent[] {
    const out: FrontonEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    this.slip = Math.max(0, this.slip - dt);
    this.pressed += dt;
    if (input.press && this.phase === 'play' && this.pressed > smash.again) this.pressed = 0;
    if (this.slip <= 0) this.x = clamp(this.x + clamp(input.x, -1, 1) * me.speed * dt, court.left + me.half * 0.6, court.right - me.half * 0.6);
    this.fly(dt, out);
    if (this.phase === 'play') this.move(dt, out);
    else {
      this.wait -= dt;
      this.bx = this.x + 6;
      this.by = court.paddle - 8;
      if (this.phase === 'rest' && this.wait <= 0) {
        this.build();
        this.phase = 'serve';
        this.wait = FRONTON.serve;
      } else if (this.phase === 'serve' && (this.wait <= 0 || (input.press && this.wait < FRONTON.serve - 0.25))) {
        this.phase = 'play';
        this.pressed = 9;
        this.launch((this.rng.next() - 0.5) * 0.9, ball.speed[this.wall]);
        out.push({ type: 'serve' });
      }
    }
    if (this.left <= 0 && this.phase !== ('won' as string) && this.phase !== ('lost' as string)) {
      out.push({ type: 'late' });
      this.end('late', out);
    }
    return out;
  }

  private between([a, b]: readonly [number, number]): number {
    return a + (b - a) * this.rng.next();
  }

  private build(): void {
    this.pieces = WALLS[this.wall].flatMap((row, r) =>
      [...row].flatMap((c, k) => (c === '.' ? [] : [{ id: this.nextId++, x: grid.x + k * grid.w, y: grid.y + r * grid.h, hits: c === 'd' ? 2 : 1, hard: c === 'd' }])),
    );
    this.paid = 0;
  }

  /** Sale para arriba: `angle` desde la vertical. */
  private launch(angle: number, speed: number): void {
    this.vx = Math.sin(angle) * speed;
    this.vy = -Math.cos(angle) * speed;
  }

  private move(dt: number, out: FrontonEvent[]): void {
    this.bx += this.vx * dt;
    this.by += this.vy * dt;
    if ((this.bx < court.left + ball.r && this.vx < 0) || (this.bx > court.right - ball.r && this.vx > 0)) {
      this.vx = -this.vx;
      out.push({ type: 'bounce' });
    }
    if (this.by < court.top + ball.r && this.vy < 0) {
      this.vy = -this.vy;
      if (this.fire) {
        this.fire = false;
        this.vx /= smash.speed;
        this.vy /= smash.speed;
      }
      out.push({ type: 'bounce' });
    }
    this.hitPieces(out);
    if (this.phase !== 'play') return;
    this.hitPigeon(out);
    if (this.vy > 0 && this.by >= court.paddle - ball.r && this.by <= court.paddle + 8 && Math.abs(this.bx - this.x) <= me.half + ball.r) this.paddle(out);
    if (this.by > court.out) {
      this.lives--;
      out.push({ type: 'miss' });
      this.fire = false;
      if (this.lives <= 0) this.end('lives', out);
      else {
        this.phase = 'serve';
        this.wait = FRONTON.serve;
      }
    }
  }

  private paddle(out: FrontonEvent[]): void {
    const hard = this.pressed <= smash.window;
    const speed = Math.min(ball.max, Math.hypot(this.vx, this.vy) + ball.up);
    let angle = clamp((this.bx - this.x) / me.half, -1, 1) * me.angle;
    if (this.pieces.length <= aim.left) {
      // Con los últimos, la mano ayuda: va para el más cercano al tiro.
      const to = this.pieces.map((p) => Math.atan2(p.x - this.bx, this.by - p.y)).sort((a, b) => Math.abs(a - angle) - Math.abs(b - angle))[0];
      angle += (clamp(to, -1.1, 1.1) - angle) * aim.pull;
    }
    this.by = court.paddle - ball.r;
    this.fire = hard;
    this.launch(angle, speed * (hard ? smash.speed : 1));
    out.push({ type: 'paddle', smash: hard });
  }

  private hitPieces(out: FrontonEvent[]): void {
    const [hw, hh] = grid.half;
    for (const p of this.pieces) {
      const [dx, dy] = [this.bx - p.x, this.by - p.y];
      const [ox, oy] = [hw + ball.r - Math.abs(dx), hh + ball.r - Math.abs(dy)];
      if (ox <= 0 || oy <= 0) continue;
      p.hits = this.fire ? 0 : p.hits - 1;
      if (!this.fire) {
        // Rebota para el lado por el que entró.
        if (ox < oy) this.vx = Math.abs(this.vx) * (dx < 0 ? -1 : 1);
        else this.vy = Math.abs(this.vy) * (dy < 0 ? -1 : 1);
        this.steepen();
      }
      if (p.hits > 0) {
        if (ox < oy) this.bx += Math.sign(dx) * ox;
        else this.by += Math.sign(dy) * oy;
        out.push({ type: 'crack', id: p.id, x: p.x, y: p.y });
      } else {
        this.cleaned++;
        this.pieces = this.pieces.filter((q) => q !== p);
        out.push({ type: 'clean', id: p.id, x: p.x, y: p.y });
      }
      break;
    }
    if (this.pieces.length) return;
    this.coins += FRONTON.coins.wall;
    this.fire = false;
    if (++this.wall >= WALLS.length) {
      this.wall = WALLS.length - 1;
      this.phase = 'won';
      out.push({ type: 'win' });
      return;
    }
    out.push({ type: 'wall', next: this.wall });
    this.phase = 'rest';
    this.wait = FRONTON.rest;
    this.drops = [];
  }

  /** Que nunca vaya y venga acostada. */
  private steepen(): void {
    const v = Math.hypot(this.vx, this.vy);
    if (Math.abs(this.vy) >= v * ball.steep) return;
    this.vy = v * ball.steep * (this.vy < 0 ? -1 : 1);
    this.vx = Math.sqrt(v * v - this.vy * this.vy) * (this.vx < 0 ? -1 : 1);
  }

  private hitPigeon(out: FrontonEvent[]): void {
    const p = this.pigeon;
    if (!p || p.gone || Math.abs(this.bx - p.x) > pigeon.half[0] + ball.r || Math.abs(this.by - pigeon.y) > pigeon.half[1] + ball.r) return;
    p.gone = true;
    const coin = this.paid < pigeon.paid;
    if (coin) {
      this.paid++;
      this.coins += FRONTON.coins.pigeon;
    }
    out.push({ type: 'shoo', x: p.x, coin });
  }

  private fly(dt: number, out: FrontonEvent[]): void {
    const p = this.pigeon;
    if (p) {
      p.x += p.dir * pigeon.speed * dt;
      if (!p.gone && p.dropAt !== null && (p.x - p.dropAt) * p.dir >= 0) {
        p.dropAt = null;
        this.drops.push({ x: p.x, y: pigeon.y + 8 });
        out.push({ type: 'drop', x: p.x });
      }
      if (p.x < -40 || p.x > 520) this.pigeon = null;
    } else if (this.phase === 'play' && (this.nextPigeon -= dt) <= 0) {
      const dir = this.rng.next() < 0.5 ? 1 : -1;
      this.pigeon = { x: dir > 0 ? -30 : 510, dir, dropAt: 70 + this.rng.next() * 340, gone: false };
      this.nextPigeon = this.between(pigeon.every);
      out.push({ type: 'pigeon' });
    }
    for (const d of this.drops) d.y += drop.speed * dt;
    this.drops = this.drops.filter((d) => {
      if (d.y < court.paddle + 6) return true;
      if (Math.abs(d.x - this.x) < drop.half) {
        this.slip = drop.slip;
        out.push({ type: 'slip' });
      } else out.push({ type: 'splat', x: d.x });
      return false;
    });
  }

  private end(why: 'lives' | 'late', out: FrontonEvent[]): void {
    this.phase = 'lost';
    this.why = why;
    out.push({ type: 'lose' });
  }
}
