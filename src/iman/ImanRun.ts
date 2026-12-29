import { RNG } from '../core/rng';
import { IMAN, JUNK, THROWS, TREASURES } from './imanTuning';

export interface ImanInput {
  /** De -1 a 1. */
  x: number;
  /** Con el dedo o el mouse: hasta dónde llevarlo (null: con las flechas). */
  to: number | null;
  /** El imantazo (un toque). */
  act: boolean;
}
export interface Junk {
  id: number;
  kind: string;
  kg: number;
  r: number;
  x: number;
  y: number;
  /** Lo grande del lecho. */
  big: boolean;
  state: 'river' | 'stuck' | 'gone';
}
export interface Swimmer {
  id: number;
  kind: 'pez' | 'sorete';
  look: number;
  x: number;
  y: number;
  vx: number;
  gone: boolean;
}
export interface Coin {
  id: number;
  x: number;
  y: number;
  gone: boolean;
}
export type ImanEvent =
  | { type: 'bottom' | 'throw' | 'win' | 'lose' }
  | { type: 'knock'; by: Swimmer; last: boolean }
  | { type: 'stick'; junk: Junk }
  | { type: 'full'; junk: Junk }
  | { type: 'splat'; poop: Swimmer; lost: Junk | null }
  | { type: 'coin'; coin: Coin }
  | { type: 'pulse'; got: number }
  | { type: 'out'; kg: number };

/** Cuántos dibujos de peces hay. */
export const FISH_LOOKS = 4;

/**
 * La pesca con imán: al bajar hay que esquivar a los que nadan (al tercer
 * golpe, para arriba); al subir se pega la chatarra que se toca, y un sorete
 * hace soltar lo último que se pegó. Son tres tiradas, cada una más honda.
 */
export class ImanRun {
  phase: 'down' | 'up' | 'rest' | 'won' | 'lost' = 'down';
  time = 0;
  throwN = 0;
  x = 240;
  y = 0;
  vx = 0;
  /** Los golpes de esta bajada. */
  knocks = 0;
  safe = 0;
  /** Lo que lleva pegado, en orden. */
  held: Junk[] = [];
  junk: Junk[] = [];
  swimmers: Swimmer[] = [];
  coinsLeft: Coin[] = [];
  /** Los kilos que ya salieron del río. */
  kg = 0;
  coins = 0;
  treasures = 0;
  pieces = 0;
  /** Lo que falta para el próximo imantazo, y lo que le queda al que está andando (s). */
  charge = 0;
  pulsing = 0;
  private wait = 0;
  private seen = new Set<number>();
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.build();
  }

  get shape(): (typeof THROWS)[number] {
    return THROWS[this.throwN];
  }
  get load(): number {
    return this.held.reduce((a, j) => a + j.kg, 0);
  }
  get score(): number {
    const { score } = IMAN;
    return this.kg * score.kg + this.coins * score.coin + this.treasures * score.treasure + (this.phase === 'won' ? score.win : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.kg >= IMAN.stars.three ? 3 : this.kg >= IMAN.stars.two ? 2 : 1;
  }

  step(dt: number, input: ImanInput): ImanEvent[] {
    const out: ImanEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    this.swim(dt);
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.throwN++;
        this.build();
        out.push({ type: 'throw' });
      }
      return out;
    }
    this.safe = Math.max(0, this.safe - dt);
    this.steer(dt, input);
    if (this.phase === 'down') this.sink(dt, out);
    else this.rise(dt, input.act, out);
    for (const c of this.coinsLeft) {
      if (c.gone || Math.hypot(c.x - this.x, c.y - this.y) > IMAN.coins.r) continue;
      c.gone = true;
      this.coins++;
      out.push({ type: 'coin', coin: c });
    }
    return out;
  }

  private steer(dt: number, { x, to }: ImanInput): void {
    const { side, minX, maxX } = IMAN;
    const want = to === null ? x * side.speed : Math.max(-side.speed, Math.min(side.speed, (to - this.x) * 9));
    this.vx += (want - this.vx) * Math.min(1, dt * side.grip);
    this.x = Math.min(maxX, Math.max(minX, this.x + this.vx * dt));
  }

  private sink(dt: number, out: ImanEvent[]): void {
    const { down, r, fish, poop, knocks, safe } = IMAN;
    const { depth } = this.shape;
    this.y += (down.from + (down.to - down.from) * Math.min(1, this.y / depth)) * dt;
    if (this.y >= depth) {
      this.y = depth;
      out.push({ type: 'bottom' });
      this.turn();
      return;
    }
    if (this.safe > 0) return;
    const by = this.swimmers.find((s) => !s.gone && Math.hypot(s.x - this.x, s.y - this.y) < r + (s.kind === 'pez' ? fish.r : poop.r));
    if (!by) return;
    this.knocks++;
    this.safe = safe;
    const last = this.knocks >= knocks;
    out.push({ type: 'knock', by, last });
    if (last) this.turn();
  }

  private turn(): void {
    this.phase = 'up';
    this.safe = 0;
    this.charge = 0;
  }

  private rise(dt: number, act: boolean, out: ImanEvent[]): void {
    const { up, r, poop, holds, pulse } = IMAN;
    this.y -= Math.max(up.min, up.speed - this.load * up.perKg) * dt;
    this.charge = Math.max(0, this.charge - dt);
    this.pulsing = Math.max(0, this.pulsing - dt);
    const near = (j: Junk, far: number) => j.state === 'river' && Math.hypot(j.x - this.x, j.y - this.y) < far;
    if (act && this.charge <= 0) {
      this.charge = pulse.every;
      this.pulsing = pulse.time;
      out.push({ type: 'pulse', got: this.junk.filter((j) => near(j, pulse.r)).length });
    }
    for (const j of this.junk) {
      if (this.pulsing > 0 && near(j, pulse.r) && this.held.length < holds) {
        const d = Math.max(1, Math.hypot(j.x - this.x, j.y - this.y));
        const k = Math.min(1, (pulse.pull * dt) / d);
        j.x += (this.x - j.x) * k;
        j.y += (this.y - j.y) * k;
      }
      if (!near(j, r + j.r)) continue;
      if (this.held.length >= holds) {
        // Lleno: avisa una vez por cosa y sigue de largo.
        if (!this.seen.has(j.id)) out.push({ type: 'full', junk: j });
        this.seen.add(j.id);
        continue;
      }
      j.state = 'stuck';
      this.held.push(j);
      out.push({ type: 'stick', junk: j });
    }
    if (this.safe <= 0) {
      const hit = this.swimmers.find((s) => s.kind === 'sorete' && !s.gone && Math.hypot(s.x - this.x, s.y - this.y) < r + poop.r);
      if (hit) {
        hit.gone = true;
        this.safe = IMAN.safe;
        const lost = this.held.pop() ?? null;
        if (lost) lost.state = 'gone';
        out.push({ type: 'splat', poop: hit, lost });
      }
    }
    if (this.y <= 0) this.land(out);
  }

  private land(out: ImanEvent[]): void {
    this.y = 0;
    const { load } = this;
    this.kg += load;
    this.pieces += this.held.length;
    this.treasures += this.held.filter((j) => j.big).length;
    out.push({ type: 'out', kg: load });
    if (this.throwN + 1 < THROWS.length) {
      this.phase = 'rest';
      this.wait = IMAN.rest;
      return;
    }
    this.phase = this.kg >= IMAN.goal ? 'won' : 'lost';
    out.push({ type: this.phase === 'won' ? 'win' : 'lose' });
  }

  private swim(dt: number): void {
    const { minX, maxX, fish } = IMAN;
    for (const s of this.swimmers) {
      s.x += s.vx * dt;
      if ((s.x < minX - fish.turn && s.vx < 0) || (s.x > maxX + fish.turn && s.vx > 0)) s.vx = -s.vx;
    }
  }

  private build(): void {
    const { rng } = this;
    const { depth, row, swim, junk } = this.shape;
    const { minX, maxX, clear, poop, coins } = IMAN;
    const between = ([a, b]: readonly [number, number], t: number) => a + (b - a) * t;
    Object.assign(this, { phase: 'down', x: 240, y: 0, vx: 0, knocks: 0, safe: 0, held: [], charge: 0, pulsing: 0, seen: new Set() });
    this.swimmers = [];
    for (let y = clear; y < depth - 70; y += between(row, y / depth) * rng.range(0.85, 1.15)) {
      const kind = rng.next() < poop.share ? 'sorete' : 'pez';
      const speed = between(swim, y / depth) * rng.range(0.75, 1.25) * (kind === 'sorete' ? poop.swim : 1);
      this.swimmers.push({ id: this.swimmers.length, kind, look: rng.int(0, FISH_LOOKS - 1), x: rng.range(minX, maxX), y, vx: rng.next() < 0.5 ? speed : -speed, gone: false });
    }
    this.junk = Array.from({ length: junk }, (_, id) => {
      const t = (id + 0.5) / junk;
      const kinds = JUNK.filter((j) => j.from <= t);
      // De lo que hay a esa hondura, casi siempre lo más pesado.
      const kind = kinds[Math.max(0, kinds.length - 1 - Math.floor(rng.next() * Math.min(5, kinds.length)))];
      return { id, kind: kind.id, kg: kind.kg, r: kind.r, x: rng.range(minX + 14, maxX - 14), y: clear * 0.6 + t * (depth - clear * 0.6 - 90) + rng.range(-14, 14), big: false, state: 'river' as const };
    });
    const big = TREASURES[this.throwN];
    this.junk.push({ id: junk, kind: big.id, kg: big.kg, r: big.r, x: rng.range(minX + 70, maxX - 70), y: depth - 12, big: true, state: 'river' });
    this.coinsLeft = Array.from({ length: coins.each }, (_, id) => ({ id, x: rng.range(minX + 10, maxX - 10), y: ((id + 0.7) / (coins.each + 0.6)) * (depth - 100) + 60, gone: false }));
  }
}
