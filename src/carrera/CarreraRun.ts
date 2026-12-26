import { lerp } from '../core/math';
import { RNG } from '../core/rng';
import { CARRERA } from './carreraTuning';
import { buildPista, curveAt, type Pista, type Thing } from './pista';

export interface CarreraInput {
  /** -1 a 1: doblar. */
  x: number;
  /** Más de cero: frenar. */
  y: number;
  /** El turbo, si está cargado. */
  turbo: boolean;
}

export interface Rival {
  id: number;
  /** Lo andado desde la largada (los de adelante arrancan con ventaja). */
  z: number;
  x: number;
  speed: number;
  pace: number;
  targetX: number;
  /** Para dónde se está corriendo (para el dibujo). */
  lean: number;
  finished: boolean;
}

export type CarreraEvent =
  | { type: 'coin' | 'slip' | 'cone' | 'spin' | 'dog'; thing: Thing }
  | { type: 'pass' | 'passed'; place: number }
  | { type: 'bump' | 'draft' | 'full' | 'turbo' | 'empty' | 'grass' | 'last' | 'finish' }
  | { type: 'lap'; lap: number };

const approach = (v: number, to: number, step: number): number => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** La lógica de la carrera, sin dibujos: la maneja la escena y la corre un robot en las pruebas. */
export class CarreraRun {
  readonly pista: Pista;
  z = 0;
  x = 0;
  speed = 0;
  phase: 'race' | 'done' = 'race';
  time = 0;
  coins = 0;
  hits = 0;
  /** Lo cargado del turbo (0 a 1), lo que le queda andando, y si viene en la succión. */
  charge = 0;
  boosting = 0;
  drafting = false;
  slip = 0;
  spin = 0;
  safe = 0;
  onGrass = false;
  place: number;
  readonly rivals: Rival[];
  /** Lo que ya se llevó por delante en esta vuelta. */
  private taken = new Map<number, number>();
  /** Dónde va cada perro que ya salió a cruzar (en esta vuelta). */
  private dogs = new Map<number, { lap: number; x: number }>();
  /** El volante: de -1 a 1. */
  pressed = 0;

  constructor(seed: number) {
    this.pista = buildPista(seed);
    const rng = new RNG(seed + 5);
    const n = 7;
    const [slow, fast] = CARRERA.rivals.pace;
    // Adelante, los más rápidos: hay que ir pasándolos de a uno.
    this.rivals = Array.from({ length: n }, (_, id) => {
      const x = (id % 2 ? 1 : -1) * 0.42;
      return { id, z: (id + 1) * CARRERA.grid, x, speed: 0, pace: lerp(slow, fast, id / (n - 1)) + rng.range(-0.006, 0.006), targetX: x, lean: 0, finished: false };
    });
    this.x = 0.42;
    this.place = n + 1;
  }

  get goal(): number {
    return this.pista.length * CARRERA.laps;
  }

  get lap(): number {
    return Math.min(CARRERA.laps, Math.floor(this.z / this.pista.length) + 1);
  }

  get won(): boolean {
    return this.phase === 'done' && this.place <= 3;
  }

  get stars(): number {
    return this.won ? 4 - this.place : 0;
  }

  /** Para el ranking del especial: el puesto, el tiempo y las monedas. */
  get score(): number {
    if (this.phase !== 'done') return 100;
    return Math.max(100, (8 - this.place) * 500 + Math.round(Math.max(0, CARRERA.par - this.time) * 60) + this.coins * 25 - this.hits * 50);
  }

  /** Qué hay tirado que todavía se pueda tocar, y dónde (los perros se mueven). */
  thingX(t: Thing): number | null {
    if (this.taken.get(t.id) === this.lapOf(t)) return null;
    if (t.kind !== 'perro') return t.x;
    const dog = this.dogs.get(t.id);
    return dog && dog.lap === this.lapOf(t) ? dog.x : t.x;
  }

  /** En qué vuelta se va a cruzar con eso la próxima vez. */
  private lapOf(t: Thing): number {
    return Math.floor((this.z - t.z + this.pista.length - 60) / this.pista.length);
  }

  /** A cuánto está, para adelante, algo que está en ese lugar de la vuelta. */
  ahead(z: number): number {
    const { length } = this.pista;
    return ((((z - this.z + 60) % length) + length) % length) - 60;
  }

  step(dt: number, input: CarreraInput): CarreraEvent[] {
    const out: CarreraEvent[] = [];
    this.moveRivals(dt);
    if (this.phase === 'done') {
      this.speed = approach(this.speed, 260, 380 * dt);
      this.x = approach(this.x, 0.3, 0.4 * dt);
      this.z += this.speed * dt;
      return out;
    }
    this.time += dt;
    for (const timer of ['slip', 'spin', 'safe'] as const) this[timer] = Math.max(0, this[timer] - dt);
    this.useTurbo(dt, input, out);
    this.drive(dt, input, out);
    this.touchThings(dt, out);
    this.touchRivals(out);
    this.rank(out);
    return out;
  }

  private useTurbo(dt: number, input: CarreraInput, out: CarreraEvent[]): void {
    const { turbo } = CARRERA;
    if (this.boosting > 0) {
      this.boosting = Math.max(0, this.boosting - dt);
      this.charge = this.boosting / turbo.time;
      this.drafting = false;
      return;
    }
    if (input.turbo && this.spin === 0) {
      if (this.charge >= turbo.min) {
        this.boosting = this.charge * turbo.time;
        out.push({ type: 'turbo' });
        return;
      }
      out.push({ type: 'empty' });
    }
    const drafting = this.spin === 0 && this.speed > CARRERA.speed * 0.5 && this.rivals.some((r) => r.z - this.z > 40 && r.z - this.z < turbo.reach && Math.abs(r.x - this.x) < turbo.align);
    if (drafting && !this.drafting) out.push({ type: 'draft' });
    this.drafting = drafting;
    if (drafting) this.fill(dt / turbo.fill, out);
  }

  private fill(by: number, out: CarreraEvent[]): void {
    if (this.charge >= 1) return;
    this.charge = Math.min(1, this.charge + by);
    if (this.charge === 1) out.push({ type: 'full' });
  }

  private drive(dt: number, input: CarreraInput, out: CarreraEvent[]): void {
    const { grass, turbo } = CARRERA;
    const boosting = this.boosting > 0;
    const curve = curveAt(this.pista, this.z);
    const pct = this.speed / CARRERA.speed;
    const grassNow = Math.abs(this.x) > grass.edge;
    if (grassNow && !this.onGrass) out.push({ type: 'grass' });
    this.onGrass = grassNow;

    const top = CARRERA.speed * (boosting ? turbo.boost : 1) * (grassNow ? grass.max * (boosting ? 1.4 : 1) : 1) * (this.slip > 0 ? CARRERA.slip.slow : 1);
    if (this.spin > 0) this.speed = approach(this.speed, CARRERA.speed * CARRERA.spin.slow, 1500 * dt);
    else if (this.speed > top) this.speed = approach(this.speed, top, grass.brake * dt);
    else if (input.y > 0.4) this.speed = approach(this.speed, 200, CARRERA.brake * dt);
    else this.speed = approach(this.speed, top, (boosting ? turbo.accel : CARRERA.accel * (1.6 - pct)) * dt);

    const control = this.spin > 0 ? 0 : this.slip > 0 ? CARRERA.slip.control : 1;
    // El volante responde de a poquito: se ve doblar y no pega saltos.
    this.pressed = approach(this.pressed, clamp(input.x, -1, 1), 9 * dt);
    this.x += this.pressed * control * CARRERA.steer * Math.min(1, pct * 1.6) * dt;
    this.x -= curve * CARRERA.drift * pct * pct * dt;
    this.x = clamp(this.x, -grass.limit, grass.limit);

    const lap = this.lap;
    this.z += this.speed * dt;
    if (this.z >= this.goal) {
      this.phase = 'done';
      this.boosting = 0;
      this.rank([]);
      out.push({ type: 'finish' });
    } else if (this.lap > lap) {
      out.push({ type: 'lap', lap: this.lap });
      if (this.lap === CARRERA.laps) out.push({ type: 'last' });
    }
  }

  private touchThings(dt: number, out: CarreraEvent[]): void {
    for (const t of this.pista.things) {
      const d = this.ahead(t.z);
      if (d > 1500) continue;
      const lap = this.lapOf(t);
      if (t.kind === 'perro' && this.taken.get(t.id) !== lap) {
        const dog = this.dogs.get(t.id);
        if (dog?.lap !== lap) this.dogs.set(t.id, { lap, x: t.x });
        else dog.x += t.vx * dt;
      }
      const x = this.thingX(t);
      if (x === null || Math.abs(d) > 34 || Math.abs(x - this.x) > (t.kind === 'aceite' ? 0.27 : t.kind === 'moneda' ? 0.25 : 0.2)) continue;
      if (t.kind === 'moneda') {
        this.taken.set(t.id, lap);
        this.coins++;
        if (this.boosting === 0) this.fill(CARRERA.turbo.coin, out);
        out.push({ type: 'coin', thing: t });
        continue;
      }
      if (this.safe > 0 || this.spin > 0) continue;
      if (t.kind !== 'aceite') this.taken.set(t.id, lap);
      if (t.kind === 'sorete') {
        this.slip = CARRERA.slip.time;
        out.push({ type: 'slip', thing: t });
      } else if (t.kind === 'cono') {
        this.speed *= CARRERA.cone.slow;
        out.push({ type: 'cone', thing: t });
      } else {
        // El aceite y el perro (que se salva siempre) terminan en trompo.
        this.spin = CARRERA.spin.time;
        this.safe = CARRERA.spin.time + CARRERA.spin.safe;
        this.boosting = 0;
        this.charge *= 0.5;
        this.hits++;
        out.push({ type: t.kind === 'perro' ? 'dog' : 'spin', thing: t });
      }
    }
  }

  private touchRivals(out: CarreraEvent[]): void {
    const { car, bump } = CARRERA;
    if (this.safe > 0) return;
    for (const r of this.rivals) {
      const [dz, dx] = [r.z - this.z, r.x - this.x];
      if (Math.abs(dz) > car.long || Math.abs(dx) > car.wide) continue;
      if (dz > 0 && this.speed > r.speed) {
        // Lo toca de atrás: el otro sale empujado.
        this.speed = r.speed * bump.slow;
        r.speed = Math.min(CARRERA.speed, r.speed * bump.push);
        this.hits++;
        this.boosting = 0;
      } else if (dz <= 0) r.speed = Math.min(r.speed, this.speed * 0.9);
      const side = dx === 0 ? 1 : Math.sign(dx);
      this.x -= side * 0.1;
      r.targetX = clamp(r.x + side * 0.4, -0.85, 0.85);
      this.safe = bump.safe;
      out.push({ type: 'bump' });
      return;
    }
  }

  private moveRivals(dt: number): void {
    const { rivals, speed } = CARRERA;
    const player = { z: this.z, x: this.x, speed: this.speed, id: -1 };
    for (const r of this.rivals) {
      const curve = Math.abs(curveAt(this.pista, r.z));
      const gap = r.z - this.z;
      const rubber = this.phase === 'done' || r.finished ? 1 : gap > rivals.far ? rivals.ease : gap < -rivals.near ? rivals.push : 1;
      let top = speed * r.pace * (1 - rivals.lift * curve) * rubber;
      // Si alcanza a uno más lento, se corre para el lado con más lugar; si no llega, levanta.
      for (const o of [player, ...this.rivals]) {
        const d = o.z - r.z;
        if (o.id === r.id || d <= 0 || d > rivals.look || Math.abs(o.x - r.x) > CARRERA.car.wide + 0.08 || o.speed >= top) continue;
        r.targetX = clamp(o.x + (o.x > 0 ? -1 : 1) * 0.52, -0.82, 0.82);
        if (d < CARRERA.car.long * 1.7) top = Math.min(top, o.speed * 0.97);
      }
      if (r.z >= this.goal) {
        r.finished = true;
        if (this.phase === 'done') top *= 0.4;
      }
      r.speed = approach(r.speed, top, (r.speed > top ? 700 : CARRERA.accel * 0.95) * dt);
      const before = r.x;
      r.x = approach(r.x, r.targetX, rivals.steer * dt);
      r.lean = Math.sign(Math.round((r.x - before) * 1e5));
      r.z += r.speed * dt;
    }
  }

  private rank(out: CarreraEvent[]): void {
    const place = 1 + this.rivals.filter((r) => r.finished || r.z > this.z).length;
    if (place !== this.place) out.push({ type: place < this.place ? 'pass' : 'passed', place });
    this.place = place;
  }
}
