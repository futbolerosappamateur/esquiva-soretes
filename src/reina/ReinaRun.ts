import { RNG } from '../core/rng';
import { REINA } from './reinaTuning';

export interface Spot {
  x: number;
  y: number;
}
export interface ReinaInput {
  /** -1 a 1: para dónde se corre. */
  x: number;
  y: number;
  /** Con una bombucha, tirarla; con las manos vacías, un pique. */
  jump: boolean;
}
/** Lo que está cayendo: `t` es lo que falta para que toque el piso. */
export interface Bomb extends Spot {
  id: number;
  t: number;
  warn: number;
}
export interface Puddle extends Spot {
  id: number;
  t: number;
}
export interface Balloon extends Spot {
  id: number;
  look: number;
}
/** Una bombucha en el aire: sube derecho desde donde se la tiró. */
export interface Throw {
  id: number;
  look: number;
  x: number;
  fromY: number;
  t: number;
}
export interface Coin extends Spot {
  id: number;
  t: number;
}
export interface FlockBird extends Spot {
  id: number;
}
export type QueenState = 'air' | 'away' | 'swoop' | 'tired' | 'call';

export type ReinaEvent =
  | { type: 'sprint' | 'throw' | 'miss' | 'hurt' | 'coin' | 'warnSwoop' | 'swoop' | 'land' | 'fly' | 'call' | 'win' | 'lose' }
  | { type: 'pick'; balloon: Balloon }
  | { type: 'drop' | 'splat'; bomb: Bomb }
  | { type: 'hit'; angry: boolean };

const { field } = REINA;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const inside = (a: Spot, b: Spot, rx: number, ry: number): boolean => Math.hypot((a.x - b.x) / rx, (a.y - b.y) / ry) < 1;

/** La lógica de la pelea, sin dibujos: la maneja la escena y la juega un robot en las pruebas. */
export class ReinaRun {
  x: number = REINA.start.x;
  y: number = REINA.start.y;
  vx = 0;
  vy = 0;
  facing: 1 | -1 = 1;
  phase: 'fight' | 'won' | 'lost' = 'fight';
  time = 0;
  coins = 0;
  hits = 0;
  lives: number = REINA.lives;
  hp: number = REINA.hp;
  stun = 0;
  safe = 0;
  burst = 0;
  /** Lo que falta para otro pique y para tirar otra. */
  rest = 0;
  hand = 0;
  readonly carried: Balloon[] = [];
  balloons: Balloon[] = [];
  throws: Throw[] = [];
  bombs: Bomb[] = [];
  puddles: Puddle[] = [];
  coinDrops: Coin[] = [];
  flock: { t: number; dir: 1 | -1; gap: number; birds: FlockBird[] } | null = null;
  readonly queen = { x: REINA.queen.home as number, y: field.minY as number, vx: REINA.queen.speed[0] as number, state: 'air' as QueenState, t: 0, dir: 1 as 1 | -1, flinch: 0 };
  private readonly rng: RNG;
  private ids = 0;
  private nextBalloon: number = REINA.balloon.first;
  private nextBomb = 1.4;
  private volley: number = REINA.volley[0];
  private moves = 0;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.addBalloon();
    this.addBalloon();
  }

  /** Qué tan enojada está: 0, 1 o 2. */
  get anger(): 0 | 1 | 2 {
    const third = REINA.hp / 3;
    return this.hp > third * 2 ? 0 : this.hp > third ? 1 : 2;
  }

  get stars(): number {
    if (this.phase !== 'won') return 0;
    return 1 + Number(this.time <= REINA.stars.time) + Number(this.hits <= REINA.stars.hits);
  }

  get score(): number {
    const base = (REINA.hp - this.hp) * 100 + this.coins * 25 - this.hits * 80;
    return Math.max(100, Math.round(base + (this.phase === 'won' ? 800 + Math.max(0, REINA.par - this.time) * 25 : 0)));
  }

  /** Si se la puede mojar: volando o cansada (en la pasada y al irse, no). */
  get reachable(): boolean {
    return this.queen.state === 'air' || this.queen.state === 'tired' || this.queen.state === 'call';
  }

  step(dt: number, input: ReinaInput): ReinaEvent[] {
    const out: ReinaEvent[] = [];
    if (this.phase !== 'fight') return out;
    this.time += dt;
    for (const t of ['stun', 'safe', 'burst', 'rest', 'hand'] as const) this[t] = Math.max(0, this[t] - dt);
    this.move(dt, input, out);
    this.moveQueen(dt, out);
    this.moveThings(dt, out);
    return out;
  }

  // ---------------------------------------------------------------- quien juega

  private move(dt: number, input: ReinaInput, out: ReinaEvent[]): void {
    const { run, sprint, balloon, bomb } = REINA;
    const slow = this.puddles.some((p) => inside(p, this, bomb.rx, bomb.ry)) ? bomb.slow : 1;
    let [wx, wy] = [0, 0];
    if (this.stun === 0) {
      const len = Math.max(1, Math.hypot(input.x, input.y));
      if (input.jump && this.carried.length && this.hand === 0) {
        const b = this.carried.shift()!;
        this.throws.push({ id: b.id, look: b.look, x: this.x, fromY: this.y, t: balloon.flight });
        this.hand = balloon.again;
        out.push({ type: 'throw' });
      } else if (input.jump && !this.carried.length && this.rest === 0) {
        this.burst = sprint.time;
        this.rest = sprint.every;
        out.push({ type: 'sprint' });
      }
      const speed = run.speed * slow * (this.burst > 0 ? sprint.boost : 1);
      [wx, wy] = [(input.x / len) * speed, (input.y / len) * speed];
      if (Math.abs(input.x) > 0.25) this.facing = input.x > 0 ? 1 : -1;
    }
    const k = 1 - Math.exp(-run.accel * dt);
    this.vx += (wx - this.vx) * k;
    this.vy += (wy - this.vy) * k;
    this.x = clamp(this.x + this.vx * dt, field.minX, field.maxX);
    this.y = clamp(this.y + this.vy * run.depth * dt, field.minY, field.maxY);
  }

  private hurt(out: ReinaEvent[]): void {
    if (this.safe > 0) return;
    this.lives--;
    this.hits++;
    this.stun = REINA.hurt.stun;
    this.safe = REINA.hurt.safe;
    out.push({ type: 'hurt' });
    if (this.lives > 0) return;
    this.phase = 'lost';
    out.push({ type: 'lose' });
  }

  // ---------------------------------------------------------------- la Reina

  private moveQueen(dt: number, out: ReinaEvent[]): void {
    const { queen: tuning, swoop } = REINA;
    const { queen: q, anger } = this;
    q.flinch = Math.max(0, q.flinch - dt);
    q.t = Math.max(0, q.t - dt);
    switch (q.state) {
      case 'air': {
        if (q.flinch > 0) return;
        // Va y viene, apurándose según lo enojada que esté.
        const speed = tuning.speed[anger];
        if (q.x <= tuning.minX) q.dir = 1;
        else if (q.x >= tuning.maxX) q.dir = -1;
        q.vx = q.dir * speed;
        q.x += q.vx * dt;
        this.nextBomb -= dt;
        if (this.nextBomb > 0) return;
        if (this.volley > 0) {
          this.volley--;
          this.nextBomb = REINA.bomb.every[anger];
          this.dropBomb(out);
          // Enojada, tira otra más, lejos de la primera.
          if (anger === 2 && this.volley % 2 === 0) this.dropBomb(out, true);
          return;
        }
        this.volley = REINA.volley[anger];
        this.nextBomb = 1;
        // Una vez cada cosa; tranquila, sólo la pasada al ras.
        if (anger > 0 && this.moves++ % 2 === 0) return this.callFlock(out);
        q.state = 'away';
        q.t = swoop.warn;
        q.dir = this.x > (field.minX + field.maxX) / 2 ? -1 : 1;
        q.x = q.dir > 0 ? -70 : 550;
        q.y = this.y;
        out.push({ type: 'warnSwoop' });
        return;
      }
      case 'away':
        // Hasta la mitad del aviso ajusta la puntería; después ya no.
        if (q.t > swoop.warn * 0.55) q.y = this.y;
        if (q.t > 0) return;
        q.state = 'swoop';
        out.push({ type: 'swoop' });
        return;
      case 'swoop': {
        const before = q.x;
        q.vx = q.dir * swoop.speed;
        q.x += q.vx * dt;
        if (Math.abs(this.y - q.y) < swoop.ry && Math.abs(this.x - (before + q.x) / 2) < swoop.rx) this.hurt(out);
        if (q.dir > 0 ? q.x < 560 : q.x > -80) return;
        q.state = 'tired';
        q.t = swoop.tired[anger];
        q.x = this.rng.range(150, 330);
        q.y = field.minY;
        q.vx = 0;
        out.push({ type: 'land' });
        return;
      }
      case 'tired':
      case 'call':
        q.vx = 0;
        if (q.t > 0) return;
        q.state = 'air';
        q.dir = this.rng.range(0, 1) < 0.5 ? -1 : 1;
        this.nextBomb = 0.7;
        out.push({ type: 'fly' });
    }
  }

  private dropBomb(out: ReinaEvent[], apart = false): void {
    const { warn, spread } = REINA.bomb;
    const t = warn[this.anger];
    // Apunta adonde va a estar si sigue así, con algo de error.
    const lead = apart ? 0 : 0.45;
    const x = apart ? this.rng.range(field.minX, field.maxX) : this.x + this.vx * lead + this.rng.range(-spread, spread) * 0.6;
    const y = apart ? this.rng.range(field.minY, field.maxY) : this.y + this.vy * lead * 0.7 + this.rng.range(-spread, spread) * 0.25;
    const bomb: Bomb = { id: ++this.ids, x: clamp(x, field.minX, field.maxX), y: clamp(y, field.minY, field.maxY), t, warn: t };
    this.bombs.push(bomb);
    out.push({ type: 'drop', bomb });
  }

  private callFlock(out: ReinaEvent[]): void {
    const { flock } = REINA;
    this.queen.state = 'call';
    this.queen.t = flock.warn + 2.4;
    const dir = this.rng.range(0, 1) < 0.5 ? 1 : -1;
    // El hueco nunca queda en la misma franja donde está quien juega: hay que moverse.
    const mine = Math.round(((this.y - field.minY) / (field.maxY - field.minY)) * (flock.rows - 1));
    const gap = this.rng.pick(Array.from({ length: flock.rows }, (_, i) => i).filter((i) => i !== mine));
    const birds = Array.from({ length: flock.rows }, (_, i) => i)
      .filter((i) => i !== gap)
      .map((i) => ({ id: ++this.ids, x: (dir > 0 ? -24 : 504) - dir * (i % 2) * 14, y: field.minY + (i / (flock.rows - 1)) * (field.maxY - field.minY) }));
    this.flock = { t: flock.warn, dir, gap, birds };
    out.push({ type: 'call' });
  }

  // ---------------------------------------------------------------- lo demás

  private addBalloon(): void {
    for (let k = 0; k < 20; k++) {
      const spot = { x: this.rng.range(field.minX + 14, field.maxX - 14), y: this.rng.range(field.minY + 6, field.maxY - 4) };
      if (this.balloons.some((b) => Math.hypot(b.x - spot.x, b.y - spot.y) < 70) || Math.hypot(spot.x - this.x, spot.y - this.y) < 50) continue;
      this.balloons.push({ id: ++this.ids, look: this.rng.int(0, 2), ...spot });
      return;
    }
  }

  private moveThings(dt: number, out: ReinaEvent[]): void {
    const { balloon, bomb, flock: birds, coin } = REINA;
    this.nextBalloon -= dt;
    if (this.nextBalloon <= 0) {
      if (this.balloons.length < balloon.ground) this.addBalloon();
      this.nextBalloon = balloon.every;
    }
    if (this.carried.length < balloon.carry && this.stun === 0) {
      const i = this.balloons.findIndex((b) => inside(b, this, balloon.reach, balloon.reach * 0.7));
      if (i >= 0) {
        const [b] = this.balloons.splice(i, 1);
        this.carried.push(b);
        out.push({ type: 'pick', balloon: b });
      }
    }
    for (const t of [...this.throws]) {
      t.t -= dt;
      if (t.t > 0) continue;
      this.throws.splice(this.throws.indexOf(t), 1);
      if (this.reachable && this.queen.flinch === 0 && Math.abs(t.x - this.queen.x) < balloon.wide) this.wet(out);
      else out.push({ type: 'miss' });
      if (this.phase !== 'fight') return;
    }
    for (const b of [...this.bombs]) {
      b.t -= dt;
      if (b.t > 0) continue;
      this.bombs.splice(this.bombs.indexOf(b), 1);
      this.puddles.push({ id: b.id, x: b.x, y: b.y, t: bomb.puddle });
      out.push({ type: 'splat', bomb: b });
      if (inside(b, this, bomb.rx, bomb.ry)) this.hurt(out);
    }
    for (const p of this.puddles) p.t -= dt;
    this.puddles = this.puddles.filter((p) => p.t > 0);
    for (const c of this.coinDrops) {
      c.t -= dt;
      if (!inside(c, this, coin.reach, coin.reach * 0.75)) continue;
      c.t = 0;
      this.coins++;
      out.push({ type: 'coin' });
    }
    this.coinDrops = this.coinDrops.filter((c) => c.t > 0);
    const f = this.flock;
    if (!f) return;
    f.t = Math.max(0, f.t - dt);
    if (f.t > 0) return;
    for (const b of f.birds) {
      b.x += f.dir * birds.speed * dt;
      if (inside(b, this, birds.rx + 5, birds.ry + 2)) this.hurt(out);
    }
    if (f.birds.every((b) => (f.dir > 0 ? b.x > 510 : b.x < -30))) this.flock = null;
  }

  private wet(out: ReinaEvent[]): void {
    const { queen: q } = this;
    const before = this.anger;
    this.hp--;
    q.flinch = REINA.queen.flinch;
    out.push({ type: 'hit', angry: this.hp > 0 && this.anger !== before });
    this.coinDrops.push({ id: ++this.ids, x: clamp(q.x + this.rng.range(-50, 50), field.minX + 8, field.maxX - 8), y: this.rng.range(field.minY + 14, field.maxY - 6), t: REINA.coin.life });
    if (this.hp > 0) return;
    this.phase = 'won';
    out.push({ type: 'win' });
  }
}
