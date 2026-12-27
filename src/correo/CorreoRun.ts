import { RNG } from '../core/rng';
import { CORREO } from './correoTuning';

export interface Roof {
  id: number;
  x: number;
  half: number;
  high: number;
  /** null: todavía espera. */
  got: null | 'yes' | 'bullseye' | 'missed';
}
export interface Parcel {
  id: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  age: number;
}
export interface Flock {
  id: number;
  at: number;
  high: number;
  phase: number;
}
export type CorreoEvent =
  | { type: 'drop' | 'empty' | 'win' | 'late' }
  | { type: 'deliver'; roof: number; bullseye: boolean; x: number; z: number }
  | { type: 'lost'; low: boolean; x: number; z: number }
  | { type: 'missed'; roof: number }
  | { type: 'bump'; what: 'roof' | 'flock' }
  | { type: 'coin'; id: number }
  | { type: 'wind'; wind: number };
export interface CorreoInput {
  x: number;
  y: number;
  drop: boolean;
}

/** Medio ancho del edificio: el techo entero, un poco más que la marca donde hay que embocar. */
export const buildingHalf = (roof: Pick<Roof, 'half'>) => roof.half + 13;

/**
 * El correo aéreo: volar por arriba del barrio y tirar las encomiendas en
 * paracaídas para que caigan en los techos donde las esperan. La encomienda
 * sale con la velocidad del avión, y después la lleva el viento.
 */
export class CorreoRun {
  phase: 'fly' | 'won' | 'lost' = 'fly';
  time = 0;
  x: number = CORREO.start;
  z = 120;
  vx: number = CORREO.speed.cruise;
  vz = 0;
  left: number = CORREO.parcels;
  coins = 0;
  bumps = 0;
  stun = 0;
  safe = 0;
  readonly roofs: readonly Roof[];
  readonly flocks: readonly Flock[];
  readonly coinSpots: readonly { x: number; z: number }[];
  readonly winds: readonly number[];
  readonly taken = new Set<number>();
  parcels: Parcel[] = [];
  private reload = 0;
  private nextId = 0;
  private sector = 0;

  constructor(seed: number) {
    const rng = new RNG(seed);
    const { targets, wind, flocks } = CORREO;
    let before = -1;
    this.roofs = Array.from({ length: targets.count }, (_, id) => {
      // Dos seguidos nunca de la misma altura; los primeros, bajos.
      let k = rng.int(0, id < 3 ? 1 : targets.high.length - 1);
      if (k === before) k = (k + 1) % (id < 3 ? 2 : targets.high.length);
      before = k;
      return { id, x: targets.first + id * targets.every + rng.range(-targets.jitter, targets.jitter), half: targets.half[k], high: targets.high[k], got: null };
    });
    let blow = rng.chance(0.5) ? 1 : -1;
    this.winds = Array.from({ length: Math.ceil(CORREO.length / wind.every) + 1 }, (_, i) => {
      if (i === 0) return 0;
      blow = rng.chance(0.65) ? -blow : blow;
      return blow * Math.round(wind.max * Math.min(1, 0.35 + i * 0.1) * rng.range(0.7, 1));
    });
    this.flocks = Array.from({ length: flocks.count }, (_, id) => {
      const roof = this.roofs[3 + id];
      return { id, at: roof.x + targets.every * rng.range(0.4, 0.62), high: rng.range(Math.max(70, roof.high + 24), 168), phase: rng.range(0, 6) };
    });
    // Las monedas, de a tres, a medio camino entre dos techos.
    this.coinSpots = Array.from({ length: CORREO.coins / 3 }, (_, g) => {
      const roof = this.roofs[Math.floor((g * (targets.count - 1)) / (CORREO.coins / 3))];
      const z = rng.range(66, 170);
      return [-1, 0, 1].map((k) => ({ x: roof.x + targets.every * 0.36 + k * 24, z: z + (g % 2 ? 9 * k : -9 * k) }));
    }).flat();
  }

  get wind(): number {
    return this.windAt(this.x);
  }
  private windAt(x: number): number {
    return this.winds[Math.max(0, Math.min(this.winds.length - 1, Math.floor(x / CORREO.wind.every)))];
  }
  get delivered(): number {
    return this.roofs.filter((r) => r.got === 'yes' || r.got === 'bullseye').length;
  }
  get bullseyes(): number {
    return this.roofs.filter((r) => r.got === 'bullseye').length;
  }
  /** El próximo techo que todavía espera. */
  get next(): Roof | null {
    return this.roofs.find((r) => r.got === null) ?? null;
  }
  get stars(): number {
    return this.phase === 'won' ? CORREO.stars.filter((n) => this.delivered >= n).length : 0;
  }
  get score(): number {
    return CORREO.points.arrive + this.delivered * CORREO.points.parcel + this.bullseyes * CORREO.points.bullseye + this.coins * 25;
  }
  flockAt(f: Flock): { x: number; z: number } {
    // Salen para acá cuando el avión se acerca.
    const near = Math.max(0, (this.x + 520 - f.at) / CORREO.speed.cruise);
    return { x: f.at - near * CORREO.flocks.speed, z: f.high + CORREO.flocks.sway * Math.sin(this.time * 1.7 + f.phase) };
  }

  private fall(p: Parcel, dt: number, wind: number): void {
    const { drop } = CORREO;
    p.age += dt;
    p.vz -= drop.gravity * dt;
    if (p.age > drop.open) {
      p.vz += (-drop.fall - p.vz) * Math.min(1, dt * 9);
      p.vx += (wind - p.vx) * (dt / drop.drift);
    }
    p.x += p.vx * dt;
    p.z += p.vz * dt;
  }
  /** Desde acá, ¿llega a abrirse el paracaídas antes de ese techo? */
  highEnough(z: number): boolean {
    const p: Parcel = { id: -1, x: 0, z: this.z - CORREO.plane.tall, vx: 0, vz: Math.min(0, this.vz * 0.4), age: 0 };
    while (p.age < CORREO.drop.safe) this.fall(p, 1 / 60, 0);
    return p.z > z;
  }
  /** Dónde cae lo que se tire ahora, a la altura `z`. */
  aim(z: number): number {
    const p: Parcel = { id: -1, x: this.x, z: this.z - CORREO.plane.tall, vx: this.vx, vz: Math.min(0, this.vz * 0.4), age: 0 };
    const wind = this.wind;
    for (let i = 0; i < 600 && p.z > z; i++) this.fall(p, 1 / 60, wind);
    return p.x;
  }

  step(dt: number, input: CorreoInput): CorreoEvent[] {
    const out: CorreoEvent[] = [];
    if (this.phase !== 'fly') return out;
    this.time += dt;
    this.fly(dt, input, out);
    this.reload = Math.max(0, this.reload - dt);
    if (input.drop && this.reload === 0 && this.stun === 0) {
      if (this.left > 0) {
        this.left--;
        this.reload = CORREO.reload;
        this.parcels.push({ id: this.nextId++, x: this.x, z: this.z - CORREO.plane.tall, vx: this.vx, vz: Math.min(0, this.vz * 0.4), age: 0 });
        out.push({ type: 'drop' });
      } else out.push({ type: 'empty' });
    }
    this.parcels = this.parcels.filter((p) => !this.land(p, dt, out));
    for (const r of this.roofs) {
      // Ya no llega ninguna: quedó esperando.
      if (r.got === null && this.x > r.x + 190 && !this.parcels.some((p) => p.x < r.x + 60)) {
        r.got = 'missed';
        out.push({ type: 'missed', roof: r.id });
      }
    }
    this.coinSpots.forEach((c, id) => {
      if (this.taken.has(id) || Math.abs(c.x - this.x) > 20 || Math.abs(c.z - this.z) > 15) return;
      this.taken.add(id);
      this.coins++;
      out.push({ type: 'coin', id });
    });
    if (this.x >= CORREO.length) {
      const won = this.delivered >= CORREO.stars[0];
      this.phase = won ? 'won' : 'lost';
      out.push({ type: won ? 'win' : 'late' });
    }
    return out;
  }

  private fly(dt: number, input: CorreoInput, out: CorreoEvent[]): void {
    const { speed, high, plane, bump, flocks } = CORREO;
    this.stun = Math.max(0, this.stun - dt);
    this.safe = Math.max(0, this.safe - dt);
    const want = input.x > 0 ? speed.cruise + (speed.fast - speed.cruise) * input.x : speed.cruise + (speed.cruise - speed.slow) * input.x;
    this.vx += Math.max(-speed.accel * dt, Math.min(speed.accel * dt, (this.stun ? speed.slow : want) - this.vx));
    const climb = (this.stun ? 0.5 : -input.y) * high.rate;
    this.vz += Math.max(-high.accel * dt, Math.min(high.accel * dt, climb - this.vz));
    this.x += this.vx * dt;
    this.z = Math.max(high.min, Math.min(high.max, this.z + this.vz * dt));
    if (this.z === high.min || this.z === high.max) this.vz = 0;

    // Contra un edificio rebota en el techo; las palomas lo zamarrean. Las dos cosas hacen perder una encomienda.
    let what: 'roof' | 'flock' | null = null;
    for (const r of this.roofs) {
      if (Math.abs(r.x - this.x) > buildingHalf(r) + plane.half || this.z - plane.tall > r.high) continue;
      this.z = Math.min(high.max, r.high + plane.tall);
      this.vz = high.rate;
      what = 'roof';
    }
    for (const f of this.flocks) {
      const at = this.flockAt(f);
      if (Math.abs(at.x - this.x) < flocks.reach + plane.half - 4 && Math.abs(at.z - this.z) < flocks.reach) what ??= 'flock';
    }
    if (what && this.safe === 0) {
      this.bumps++;
      this.left = Math.max(0, this.left - 1);
      this.stun = bump.stun;
      this.safe = bump.safe;
      out.push({ type: 'bump', what });
    }
    const sector = Math.floor(this.x / CORREO.wind.every);
    if (sector !== this.sector) {
      this.sector = sector;
      out.push({ type: 'wind', wind: this.wind });
    }
  }

  /** Baja un poquito; true si ya terminó. */
  private land(p: Parcel, dt: number, out: CorreoEvent[]): boolean {
    this.fall(p, dt, this.windAt(p.x));
    for (const r of this.roofs) {
      const off = Math.abs(p.x - r.x);
      if (off > buildingHalf(r) || p.z > r.high || p.z < r.high - 14) continue;
      const low = p.age < CORREO.drop.safe;
      if (low || off > r.half + CORREO.drop.half || (r.got !== null && r.got !== 'missed')) out.push({ type: 'lost', low, x: p.x, z: r.high });
      else {
        const bullseye = off <= CORREO.bullseye;
        r.got = bullseye ? 'bullseye' : 'yes';
        out.push({ type: 'deliver', roof: r.id, bullseye, x: p.x, z: r.high });
      }
      return true;
    }
    if (p.z > 0) return false;
    out.push({ type: 'lost', low: false, x: p.x, z: 0 });
    return true;
  }
}
