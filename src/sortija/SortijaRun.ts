import { RNG } from '../core/rng';
import { LENGTH, SORTIJA } from './sortijaTuning';

export interface Ring {
  x: number;
  /** Altura de descanso, y lo que sube y baja (0: quieta). */
  z: number;
  sway: number;
  secs: number;
  gold: boolean;
  state: 'hangs' | 'caught' | 'missed';
}
export interface Obstacle {
  x: number;
  kind: 'fardo' | 'tronco' | 'sorete';
  hit: boolean;
}
export type SortijaEvent =
  | { type: 'jump' | 'land' | 'win' | 'late' | 'few' }
  | { type: 'ring'; id: number; streak: number }
  /** `off`: cuánto le erró (positivo: pasó por arriba). */
  | { type: 'miss'; id: number; off: number }
  | { type: 'bump' | 'poop' | 'coin'; id: number };
export interface SortijaInput {
  /** Taloneando (1) o sujetando (−1). */
  x: number;
  /** El palillo para arriba (1) o para abajo (−1). */
  aim: number;
  jump: boolean;
}

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const towards = (v: number, to: number, by: number): number => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));

/**
 * La carrera de sortija: al galope, pasar el palillo por la argolla que cuelga
 * de cada arco. Más despacio tiembla menos, pero hay que llegar a tiempo; y
 * entre arco y arco hay que saltar lo que aparezca.
 */
export class SortijaRun {
  phase: 'ride' | 'won' | 'lost' = 'ride';
  time = 0;
  x: number = SORTIJA.start;
  v: number = SORTIJA.speed.cruise;
  z = 0;
  vz = 0;
  /** El palillo, de abajo (0) a arriba (1). */
  aim = 0.5;
  /** El momento del galope, en vueltas. */
  stride = 0;
  stun = 0;
  coins = 0;
  caught = 0;
  bumps = 0;
  streak = 0;
  readonly rings: readonly Ring[];
  readonly obstacles: readonly Obstacle[];
  readonly coinSpots: readonly { x: number; z: number }[];
  readonly taken = new Set<number>();
  private next = 0;

  constructor(seed: number) {
    const rng = new RNG(seed);
    const { first, gap, tip, sway, blocks, double } = SORTIJA;
    let before = 0.5;
    this.rings = Array.from({ length: SORTIJA.rings }, (_, i) => {
      // Cada una distinta de la anterior y ninguna en el medio: siempre hay que mover el palillo.
      let h = rng.range(0.12, 0.88);
      while (Math.abs(h - before) < 0.22 || Math.abs(h - 0.5) < 0.2) h = rng.range(0.12, 0.88);
      before = h;
      const moves = i >= sway.from;
      return { x: first + gap * i, z: tip.low + (tip.high - tip.low) * h, sway: moves ? sway.high * rng.range(0.6, 1) : 0, secs: rng.range(...(sway.secs as unknown as [number, number])), gold: i === SORTIJA.rings - 1, state: 'hangs' as const };
    });
    const kinds = ['fardo', 'sorete', 'tronco', 'sorete'] as const;
    const obstacles: Obstacle[] = [];
    for (let i = 0; i < SORTIJA.rings - 1; i++) {
      const x = first + gap * i + rng.range(blocks.at[0], blocks.at[1]);
      obstacles.push({ x, kind: kinds[(i + seed) % 4], hit: false });
      if (i >= double.from) obstacles.push({ x: x + double.apart, kind: kinds[(i + seed + 1) % 4], hit: false });
    }
    // En la largada, uno para aprender a saltar.
    this.obstacles = [{ x: 330, kind: 'sorete', hit: false }, ...obstacles];
    // Las monedas van en arco por encima de lo que se salta, de a tres: hay que saltar para alcanzarlas.
    const over = this.obstacles.filter((_, i) => i % 2 === 0 || i < 4).slice(0, SORTIJA.coins / 3);
    this.coinSpots = over.flatMap((o) => [-26, 0, 26].map((d) => ({ x: o.x + d, z: d ? 60 : 68 })));
  }

  ringZ(r: Ring): number {
    return r.z + r.sway * Math.sin((this.time / r.secs) * Math.PI * 2);
  }

  /** La punta del palillo. */
  get tip(): { x: number; z: number } {
    const { low, high, x, shake } = SORTIJA.tip;
    const bob = this.z > 0 ? 0 : shake * (this.v / SORTIJA.speed.fast) * Math.sin(this.stride * Math.PI * 2);
    return { x: this.x + x, z: low + (high - low) * this.aim + bob + this.z };
  }

  get stars(): number {
    return this.phase === 'won' ? SORTIJA.stars.filter((n) => this.caught >= n).length : 0;
  }

  get score(): number {
    const { ring, gold, second } = SORTIJA.points;
    const rings = this.rings.reduce((n, r) => n + (r.state === 'caught' ? (r.gold ? gold : ring) : 0), 0);
    return rings + (this.phase === 'won' ? Math.floor(Math.max(0, SORTIJA.limit - this.time) * second) : 0);
  }

  step(dt: number, input: SortijaInput): SortijaEvent[] {
    const out: SortijaEvent[] = [];
    if (this.phase !== 'ride') return out;
    const { speed, jump, tip, reach } = SORTIJA;
    this.time += dt;
    this.stun = Math.max(0, this.stun - dt);
    const want = input.x > 0.3 ? speed.fast : input.x < -0.3 ? speed.slow : speed.cruise;
    if (this.stun <= 0) this.v = towards(this.v, want, speed.change * dt);
    this.aim = clamp(this.aim + clamp(input.aim, -1, 1) * tip.rate * dt, 0, 1);
    if (this.z <= 0 && input.jump && this.stun <= 0) {
      this.vz = jump.up;
      out.push({ type: 'jump' });
    }
    if (this.vz !== 0 || this.z > 0) {
      this.vz -= jump.gravity * dt;
      this.z += this.vz * dt;
      if (this.z <= 0) {
        this.z = this.vz = 0;
        out.push({ type: 'land' });
      }
    } else this.stride += (this.v / tip.stride) * dt;
    this.x += this.v * dt;

    this.obstacles.forEach((o, id) => {
      const size = o.kind === 'sorete' ? SORTIJA.poops : SORTIJA.blocks;
      if (o.hit || Math.abs(o.x - this.x) > size.half + 12 || this.z > size.high) return;
      o.hit = true;
      this.bumps++;
      if (o.kind === 'sorete') this.v *= SORTIJA.poops.slow;
      else {
        this.v = Math.min(this.v, SORTIJA.blocks.slow);
        this.stun = SORTIJA.blocks.stun;
      }
      out.push({ type: o.kind === 'sorete' ? 'poop' : 'bump', id });
    });
    this.coinSpots.forEach((c, id) => {
      if (this.taken.has(id) || Math.abs(c.x - this.x) > 16 || Math.abs(c.z - this.z - 30) > 24) return;
      this.taken.add(id);
      this.coins++;
      out.push({ type: 'coin', id });
    });

    const ring = this.rings[this.next];
    const point = this.tip;
    if (ring && point.x >= ring.x) {
      const off = point.z - this.ringZ(ring);
      if (Math.abs(off) <= (ring.gold ? reach.gold : reach.ring)) {
        ring.state = 'caught';
        this.caught++;
        this.streak++;
        if (ring.gold) this.coins += SORTIJA.goldCoins;
        out.push({ type: 'ring', id: this.next, streak: this.streak });
      } else {
        ring.state = 'missed';
        this.streak = 0;
        out.push({ type: 'miss', id: this.next, off });
      }
      this.next++;
    }

    if (this.x >= LENGTH) {
      const won = this.caught >= SORTIJA.stars[0];
      this.phase = won ? 'won' : 'lost';
      out.push({ type: won ? 'win' : 'few' });
    } else if (this.time >= SORTIJA.limit) {
      this.phase = 'lost';
      out.push({ type: 'late' });
    }
    return out;
  }
}
