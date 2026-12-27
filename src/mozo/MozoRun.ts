import { RNG } from '../core/rng';
import { VEHICLE_ART } from '../data/traffic';
import { ALL_ITEMS, MOZO } from './mozoTuning';

export interface MozoInput {
  x: number;
  y: number;
  /** Afirmar la bandeja con la otra mano. */
  jump: boolean;
}

export type LightPhase = keyof typeof MOZO.light;
const NEXT: Record<LightPhase, LightPhase> = { cruzar: 'apurate', apurate: 'autos', autos: 'frenan', frenan: 'cruzar' };

export interface Car {
  id: number;
  model: string;
  lane: number;
  /** El centro. */
  x: number;
  length: number;
  speed: number;
  accel: number;
  odometer: number;
  stopped: number;
}

export interface Walker {
  id: number;
  look: number;
  x: number;
  y: number;
  /** Para dónde cruza: -1 hacia el teatro, 1 hacia el bar. */
  dir: 1 | -1;
  /** De qué costado viene, y para cuál sigue. */
  side: 1 | -1;
  speed: number;
  goalX: number;
  state: 'llega' | 'espera' | 'cruza' | 'sigue';
  delay: number;
  /** Lo que le dura el enojo después de un choque. */
  cross: number;
}

export interface Spot {
  x: number;
  y: number;
}

export type MozoEvent =
  | { type: 'pickup' | 'steady' | 'empty' | 'horn' | 'win' | 'late' }
  | { type: 'light'; phase: LightPhase }
  | { type: 'drop'; kind: number; side: 1 | -1 }
  | { type: 'served'; items: number; of: number; door: number }
  | { type: 'bump'; walker: number }
  | { type: 'slip' | 'coin'; index: number }
  /** Lo tocó un auto: vuela todo lo que llevaba. */
  | { type: 'crash'; kinds: number[] };

/** Los que circulan esa noche: los dibujos sin ocupantes animados, que pesan poco. */
export const FLEET = ['taxi-negro', 'taxi-clasico', 'sedan-naranja-2', 'mini-rojo', 'familiar-mostaza', 'citroen-crema', 'autito-celeste', 'escarabajo-bordo'];
/** Cuántas cosas distintas trae el bar. */
export const KINDS = 5;
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/**
 * La lógica del mozo, sin dibujos: la maneja la escena y la juega un robot en
 * las pruebas. Es un cruce con semáforo y una torre que se quiere caer: se
 * endereza caminando para el lado al que se inclina.
 */
export class MozoRun {
  phase: 'serve' | 'won' | 'lost' = 'serve';
  time = 0;
  x: number = MOZO.bar.x;
  y = 306;
  /** Lo que lleva, de abajo para arriba (vacía: vuelve al bar). */
  load: number[] = [];
  tilt = 0;
  order = 0;
  served = 0;
  coins = 0;
  hits = 0;
  light: LightPhase = 'autos';
  lightLeft: number = MOZO.first;
  cars: Car[] = [];
  people: Walker[] = [];
  poops: (Spot | null)[] = [];
  coinSpots: (Spot | null)[] = [];
  /** Segundos con las dos manos en la bandeja, y lo que falta para poder otra vez. */
  steady = 0;
  steadyWait = 0;
  /** El vuelo después de que lo toca un auto. */
  fly: { t: number; from: Spot; to: Spot } | null = null;
  stun = 0;
  safe = 0;
  moving = false;
  private slow = 0;
  private falling = 0;
  private readonly rng: RNG;
  private readonly sway: number[];
  private readonly laneSpeed: number[];
  private readonly laneWait: number[];
  private nextId = 1;
  private nextLook = 0;

  constructor(seed: number) {
    const rng = (this.rng = new RNG(seed));
    this.sway = [0, 0, 0].map(() => rng.range(0, Math.PI * 2));
    this.laneSpeed = MOZO.cars.base.map(() => rng.range(...MOZO.cars.speed));
    this.laneWait = MOZO.cars.base.map(() => rng.range(0.2, 1.6));
    // Al empezar, la avenida ya está andando.
    MOZO.cars.base.forEach((_, lane) => this.addCar(lane, rng.range(60, 420)));
    this.gather();
  }

  get left(): number {
    return Math.max(0, MOZO.time - this.time);
  }

  get door(): Spot {
    return { x: MOZO.doors.x[Math.min(this.order, MOZO.orders.length - 1)], y: MOZO.walk.minY };
  }

  get onStreet(): boolean {
    return this.y > MOZO.street.top && this.y < MOZO.street.bottom;
  }

  get stars(): number {
    if (this.phase !== 'won') return 0;
    return 1 + Number(this.served >= MOZO.stars.two) + Number(this.served >= MOZO.stars.three);
  }

  get score(): number {
    const { points } = MOZO;
    const won = this.phase === 'won' ? points.arrive + Math.floor(this.left) * points.second : 0;
    return Math.max(100, won + this.served * points.item + this.coins * 25);
  }

  step(dt: number, input: MozoInput): MozoEvent[] {
    const out: MozoEvent[] = [];
    if (this.phase !== 'serve') return out;
    this.time += dt;
    this.stepLight(dt, out);
    this.stepCars(dt);
    this.stepPeople(dt);
    for (const k of ['stun', 'safe', 'slow', 'steady', 'steadyWait'] as const) this[k] = Math.max(0, this[k] - dt);
    if (this.fly) this.stepFly(dt);
    else {
      this.move(dt, input, out);
      this.balance(dt, input, out);
      this.touch(out);
      this.places(out);
    }
    if (this.phase === 'serve' && this.time >= MOZO.time) {
      this.phase = 'lost';
      out.push({ type: 'late' });
    }
    return out;
  }

  // -------------------------------------------------------------- la avenida

  private stepLight(dt: number, out: MozoEvent[]): void {
    this.lightLeft -= dt;
    if (this.lightLeft > 0) return;
    this.light = NEXT[this.light];
    this.lightLeft += MOZO.light[this.light];
    out.push({ type: 'light', phase: this.light });
    if (this.light !== 'autos') return;
    if (this.onStreet) out.push({ type: 'horn' });
    this.gather();
  }

  private addCar(lane: number, x?: number): void {
    // Ninguno igual a los últimos que entraron.
    const recent = this.cars.slice(-4).map((c) => c.model);
    const options = FLEET.filter((m) => !recent.includes(m));
    const model = options[this.rng.int(0, options.length - 1)];
    const length = VEHICLE_ART[model].lengthU;
    this.cars.push({ id: this.nextId++, model, lane, x: x ?? -length / 2 - 30, length, speed: this.cruise(lane), accel: 0, odometer: 0, stopped: 0 });
  }

  private cruise(lane: number): number {
    return this.laneSpeed[lane] + this.order * MOZO.cars.perOrder;
  }

  private stepCars(dt: number): void {
    const { cars } = MOZO;
    // Con el verde esperan igual a que termine de cruzar la gente (a los mozos, no).
    const open = this.light === 'autos' && !this.people.some((p) => p.state === 'cruza');
    for (let lane = 0; lane < cars.base.length; lane++) {
      const row = this.cars.filter((c) => c.lane === lane).sort((a, b) => b.x - a.x);
      let ahead = Infinity;
      for (const c of row) {
        const front = c.x + c.length / 2;
        let room = ahead - front - cars.room;
        const toStop = cars.stop - front;
        // El que ya no llega a frenar, pasa.
        if (!open && toStop > -1 && (c.speed * c.speed) / (2 * cars.decel) <= toStop + 1) room = Math.min(room, toStop);
        const top = Math.min(this.cruise(lane), Math.sqrt(2 * cars.decel * 0.9 * Math.max(0, room)));
        const before = c.speed;
        c.speed = c.speed < top ? Math.min(top, c.speed + cars.accel * dt) : Math.max(top, c.speed - cars.decel * 1.6 * dt);
        if (room <= 0.5) c.speed = 0;
        c.accel = (c.speed - before) / dt;
        c.x += c.speed * dt;
        c.odometer += c.speed * dt;
        c.stopped = c.speed < 1 ? c.stopped + dt : 0;
        ahead = c.x - c.length / 2;
      }
      this.laneWait[lane] -= dt;
      if (this.laneWait[lane] <= 0 && ahead > 10) {
        this.addCar(lane);
        this.laneWait[lane] = this.rng.range(...cars.gap);
      }
    }
    this.cars = this.cars.filter((c) => c.x < 620);
  }

  /** Los que van a cruzar en el próximo semáforo: llegan caminando y esperan en el cordón. */
  private gather(): void {
    const { people, walk } = MOZO;
    const n = people.count + this.order;
    for (let i = 0; i < n; i++) {
      const dir = i % 2 ? 1 : -1;
      const side = this.rng.chance(0.5) ? 1 : -1;
      this.people.push({
        id: this.nextId++,
        look: this.nextLook++,
        x: 240 - side * (270 + this.rng.range(0, 60)),
        y: (dir < 0 ? people.near : people.far) + this.rng.range(-2, 2),
        dir,
        side,
        speed: this.rng.range(...people.speed),
        goalX: walk.minX + 14 + ((walk.maxX - walk.minX - 28) * (i + this.rng.range(0.1, 0.9))) / n,
        state: 'llega',
        delay: this.rng.range(0, 1.8),
        cross: 0,
      });
    }
  }

  private stepPeople(dt: number): void {
    const { people } = MOZO;
    for (const p of this.people) {
      p.cross = Math.max(0, p.cross - dt);
      if (p.cross > 0.9) continue;
      if (p.state === 'llega') {
        // Apuran el paso para llegar al cordón.
        p.x += p.side * 62 * dt;
        if ((p.goalX - p.x) * p.side <= 0) p.state = 'espera';
      } else if (p.state === 'espera') {
        if (this.light === 'cruzar' && (p.delay -= dt) <= 0) p.state = 'cruza';
      } else if (p.state === 'cruza') {
        p.y += p.dir * p.speed * dt;
        if (p.dir < 0 ? p.y <= people.far : p.y >= people.near) p.state = 'sigue';
      } else p.x += p.side * p.speed * dt;
    }
    this.people = this.people.filter((p) => p.state !== 'sigue' || Math.abs(p.x - 240) < 275);
  }

  // -------------------------------------------------------------- el mozo

  private move(dt: number, input: MozoInput, out: MozoEvent[]): void {
    const { walk, walker, steady } = MOZO;
    if (input.jump && this.load.length && !this.steadyWait && !this.stun) {
      this.steady = steady.time;
      this.steadyWait = steady.wait;
      out.push({ type: 'steady' });
    }
    const [ix, iy] = this.steady || this.stun ? [0, 0] : [clamp(input.x, -1, 1), clamp(input.y, -1, 1)];
    this.moving = Math.abs(ix) + Math.abs(iy) > 0.1;
    const k = (this.load.length ? 1 : walker.empty) * (this.slow ? 0.45 : 1);
    this.x = clamp(this.x + ix * walker.vx * k * dt, walk.minX, walk.maxX);
    this.y = clamp(this.y + iy * walker.vy * k * dt, walk.minY, walk.maxY);
  }

  private balance(dt: number, input: MozoInput, out: MozoEvent[]): void {
    const { tray, steady } = MOZO;
    const n = this.load.length;
    if (!n) return;
    if (this.steady) {
      this.tilt *= Math.exp(-steady.rate * dt);
      this.falling = 0;
      return;
    }
    const t = this.time;
    const wave = Math.sin(1.13 * t + this.sway[0]) + 0.8 * Math.sin(1.9 * t + this.sway[1]) + 0.6 * Math.sin(0.55 * t + this.sway[2]);
    const ix = this.stun ? 0 : clamp(input.x, -1, 1);
    // Con la torre derecha, correrse de costado la tumba apenas; inclinada, ir para ese lado la salva.
    const toward = clamp((ix * this.tilt) / 0.12, 0, 1);
    this.tilt += (tray.grow + tray.growEach * n) * this.tilt * dt;
    this.tilt += (tray.sway + tray.swayEach * n) * (this.moving ? 1 : tray.still) * wave * 0.7 * dt;
    this.tilt -= ix * (tray.drag + (tray.save - tray.drag) * toward) * dt;
    this.tilt = clamp(this.tilt, -tray.max, tray.max);
    if (Math.abs(this.tilt) < tray.limit) {
      this.falling = 0;
      return;
    }
    if (!this.falling) this.falling = tray.firstDrop;
    this.falling -= dt;
    if (this.falling > 0) return;
    this.falling = tray.nextDrop;
    out.push({ type: 'drop', kind: this.load.pop()!, side: this.tilt < 0 ? -1 : 1 });
    if (!this.load.length) this.clear(out);
  }

  private clear(out: MozoEvent[]): void {
    this.load = [];
    this.tilt = 0;
    this.falling = 0;
    out.push({ type: 'empty' });
  }

  private shake(by: number): void {
    if (this.load.length) this.tilt = clamp(this.tilt + by, -MOZO.tray.max, MOZO.tray.max);
  }

  private touch(out: MozoEvent[]): void {
    const { cars, people, bump, slip } = MOZO;
    if (!this.safe) {
      const car = this.cars.find((c) => c.speed > 25 && Math.abs(c.x - this.x) < c.length / 2 + 3 && this.y > cars.base[c.lane] - cars.behind && this.y < cars.base[c.lane] + cars.front);
      if (car) return this.crash(out);
      const p = this.people.find((q) => !q.cross && Math.abs(q.x - this.x) < people.dx && Math.abs(q.y - this.y) < people.dy);
      if (p) {
        const side = p.x > this.x ? 1 : -1;
        p.cross = 1.5;
        this.shake(side * bump);
        this.x = clamp(this.x - side * 5, MOZO.walk.minX, MOZO.walk.maxX);
        this.slow = 0.4;
        out.push({ type: 'bump', walker: p.id });
      }
    }
    this.poops.forEach((p, index) => {
      if (!p || Math.abs(p.x - this.x) > 9 || Math.abs(p.y - this.y) > 5) return;
      this.poops[index] = null;
      this.slow = 0.7;
      this.shake(slip * (this.rng.chance(0.5) ? 1 : -1));
      out.push({ type: 'slip', index });
    });
    this.coinSpots.forEach((p, index) => {
      if (!p || Math.abs(p.x - this.x) > 13 || Math.abs(p.y - this.y) > 9) return;
      this.coinSpots[index] = null;
      this.coins++;
      out.push({ type: 'coin', index });
    });
  }

  private crash(out: MozoEvent[]): void {
    this.hits++;
    // Vuelve por el aire a la vereda de la que salió: a buscar otra bandeja, o a cruzar de nuevo.
    this.fly = { t: 0, from: { x: this.x, y: this.y }, to: { x: this.x, y: this.load.length ? 304 : 153 } };
    out.push({ type: 'crash', kinds: this.load });
    if (this.load.length) this.clear(out);
  }

  private stepFly(dt: number): void {
    const f = this.fly!;
    f.t = Math.min(1, f.t + dt / 0.85);
    this.y = f.from.y + (f.to.y - f.from.y) * f.t;
    if (f.t < 1) return;
    this.fly = null;
    this.stun = 0.9;
    this.safe = 1.6;
  }

  private places(out: MozoEvent[]): void {
    const { bar, doors, orders } = MOZO;
    if (!this.load.length) {
      if (this.stun || this.y < bar.y || Math.abs(this.x - bar.x) > bar.reach) return;
      this.load = Array.from({ length: orders[this.order] }, (_, i) => (i + this.order + this.rng.int(0, 1)) % KINDS);
      this.tilt = 0;
      this.scatter();
      out.push({ type: 'pickup' });
      return;
    }
    if (this.y > doors.y || Math.abs(this.x - this.door.x) > doors.reach) return;
    const items = this.load.length;
    this.served += items;
    out.push({ type: 'served', items, of: orders[this.order], door: this.order });
    this.load = [];
    this.tilt = 0;
    this.order++;
    if (this.order < orders.length) return;
    this.phase = 'won';
    out.push({ type: 'win' });
  }

  /** Lo que hay en la senda para este viaje. */
  private scatter(): void {
    const { walk } = MOZO;
    const taken: Spot[] = [];
    const spot = (): Spot => {
      let p = { x: 0, y: 0 };
      for (let tries = 0; tries < 30; tries++) {
        p = { x: this.rng.range(walk.minX + 12, walk.maxX - 12), y: this.rng.range(172, 284) };
        if (!taken.some((q) => Math.abs(q.x - p.x) < 30 && Math.abs(q.y - p.y) < 16)) break;
      }
      taken.push(p);
      return p;
    };
    this.poops = Array.from({ length: MOZO.poops }, spot);
    this.coinSpots = Array.from({ length: MOZO.coins }, spot);
  }
}

/** Las monedas de una vuelta perfecta: si se cae todo, el pedido se repite y aparecen otras. */
export const MAX_COINS = MOZO.coins * MOZO.orders.length * 2;
export { ALL_ITEMS };
