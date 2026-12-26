import { RNG } from '../core/rng';
import { BOTE } from './boteTuning';

export interface Spot {
  x: number;
  y: number;
}
export interface BoteInput {
  /** -1 a 1: para dónde se rema. */
  x: number;
  y: number;
  /** Remada fuerte. */
  jump: boolean;
}

/** Los muelles: tres de cada lado. El número es también su cartel. */
export const DOCKS: readonly (Spot & { id: number; north: boolean })[] = [
  { id: 0, x: 120, y: BOTE.river.minY, north: true },
  { id: 1, x: 400, y: BOTE.river.minY, north: true },
  { id: 2, x: 670, y: BOTE.river.minY, north: true },
  { id: 3, x: 200, y: BOTE.river.maxY, north: false },
  { id: 4, x: 470, y: BOTE.river.maxY, north: false },
  { id: 5, x: 700, y: BOTE.river.maxY, north: false },
];
/** Las boyas, siempre en el mismo lugar. */
export const BUOYS: readonly Spot[] = [{ x: 285, y: 208 }, { x: 330, y: 256 }, { x: 555, y: 218 }, { x: 590, y: 262 }];
const BUOY = { rx: 8, ry: 5 };

export interface Passenger {
  id: number;
  from: number;
  to: number;
  state: 'home' | 'waiting' | 'aboard' | 'done';
}
export type FloatKind = 'camalote' | 'basura' | 'sorete';
/** Lo que baja flotando con la corriente; al irse por un lado vuelve por el otro. */
export interface Drifter extends Spot {
  id: number;
  kind: FloatKind;
  look: number;
  k: number;
}
export interface Ship extends Spot {
  vx: number;
  look: number;
  /** Lo que falta para que entre (ya avisó). */
  wait: number;
}

export type BoteEvent =
  | { type: 'stroke' | 'capsize' | 'up' | 'win' | 'late' | 'weeds' | 'edge' }
  | { type: 'bump'; at: Spot }
  | { type: 'splat'; drifter: Drifter }
  | { type: 'coin'; index: number }
  | { type: 'board' | 'deliver'; passenger: Passenger }
  | { type: 'horn'; ship: Ship };

const FLOAT_SIZE: Record<FloatKind, { rx: number; ry: number }> = { camalote: { rx: 24, ry: 9 }, basura: { rx: 8, ry: 4 }, sorete: { rx: 8, ry: 4 } };

/** Lo que tira la corriente a esa altura del río. */
export const currentAt = (y: number): number => {
  const { minY, maxY } = BOTE.river;
  return BOTE.current * Math.max(0, Math.sin((Math.PI * (y - minY)) / (maxY - minY)));
};

/** La lógica del bote, sin dibujos: la maneja la escena y la rema un robot en las pruebas. */
export class BoteRun {
  x = 120;
  y = 262;
  vx = 0;
  vy = 0;
  phase: 'row' | 'down' | 'won' | 'lost' = 'row';
  left: number = BOTE.time;
  time = 0;
  coins = 0;
  hits = 0;
  capsizes = 0;
  /** Lo que falta para otra remada fuerte, lo que dura el resbalón del sorete, el golpe y la gracia. */
  rest = 0;
  slip = 0;
  stun = 0;
  safe = 0;
  inWeeds = false;
  facing: 1 | -1 = 1;
  readonly passengers: Passenger[] = [];
  readonly drifters: Drifter[] = [];
  readonly coinSpots: (Spot & { taken: boolean })[] = [];
  ship: Ship | null = null;
  private readonly rng: RNG;
  private nextShip: number = BOTE.ship.first;
  private ships = 0;
  private nextPassenger = 0;
  private hand = 0;
  private down = 0;

  constructor(seed: number) {
    const rng = (this.rng = new RNG(seed));
    const { minX, maxX, minY, maxY } = BOTE.river;
    for (let id = 0; id < BOTE.passengers; id++) {
      // Van alternando de orilla: siempre conviene volver con alguien.
      const north = id % 2 === 0;
      this.passengers.push({ id, from: rng.int(0, 2) + (north ? 0 : 3), to: rng.int(0, 2) + (north ? 3 : 0), state: 'home' });
    }
    for (let i = 0; i < BOTE.waiting; i++) this.call();
    let id = 0;
    for (const [kind, n] of Object.entries(BOTE.float) as [FloatKind, number][]) {
      for (let i = 0; i < n; i++) {
        const x = minX + 190 + ((i + rng.range(0.1, 0.9)) / n) * (maxX - minX - 190);
        this.drifters.push({ id: id++, kind, look: rng.int(0, 99), x, y: this.lane(), k: rng.range(0.7, 1.15) });
      }
    }
    for (let i = 0; i < BOTE.coins; i++) this.coinSpots.push({ x: minX + 50 + ((i + rng.range(0.2, 0.8)) / BOTE.coins) * (maxX - minX - 100), y: rng.range(minY + 22, maxY - 20), taken: false });
  }

  get aboard(): Passenger[] {
    return this.passengers.filter((p) => p.state === 'aboard');
  }

  get delivered(): number {
    return this.passengers.filter((p) => p.state === 'done').length;
  }

  get stars(): number {
    if (this.phase !== 'won') return 0;
    return 1 + Number(this.left >= BOTE.stars.spare) + Number(this.capsizes <= BOTE.stars.capsizes);
  }

  get score(): number {
    const base = this.delivered * 150 + this.coins * 25 - this.hits * 30 - this.capsizes * 120;
    return Math.max(100, Math.round(base + (this.phase === 'won' ? 600 + this.left * 30 : 0)));
  }

  private lane(): number {
    return this.rng.range(BOTE.river.minY + 26, BOTE.river.maxY - 24);
  }

  /** Aparece otro que quiere cruzar, en un muelle donde no haya nadie. */
  private call(): boolean {
    const busy = new Set(this.passengers.filter((p) => p.state === 'waiting').map((p) => p.from));
    const p = this.passengers.find((q) => q.state === 'home');
    if (!p) return false;
    if (busy.has(p.from)) {
      const bank = p.from < 3 ? 0 : 3;
      const free = [0, 1, 2].map((i) => i + bank).filter((i) => !busy.has(i));
      if (!free.length) return false;
      p.from = this.rng.pick(free);
    }
    p.state = 'waiting';
    return true;
  }

  step(dt: number, input: BoteInput): BoteEvent[] {
    const out: BoteEvent[] = [];
    this.moveRiver(dt, out);
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    this.left = Math.max(0, this.left - dt);
    for (const t of ['rest', 'slip', 'stun', 'safe', 'hand'] as const) this[t] = Math.max(0, this[t] - dt);
    if (this.left === 0) {
      this.phase = 'lost';
      out.push({ type: 'late' });
      return out;
    }
    const waiting = this.passengers.filter((p) => p.state === 'waiting').length;
    if (waiting < BOTE.waiting) {
      this.nextPassenger -= dt;
      if (this.nextPassenger <= 0) {
        this.call();
        this.nextPassenger = BOTE.next;
      }
    }
    if (this.phase === 'down') {
      this.x = this.inside(this.x + currentAt(this.y) * dt);
      this.down -= dt;
      if (this.down <= 0) {
        this.phase = 'row';
        this.safe = BOTE.capsize.safe;
        out.push({ type: 'up' });
      }
      return out;
    }
    this.row(dt, input, out);
    this.touch(out);
    if (this.phase === 'row') this.useDocks(out);
    return out;
  }

  private inside(x: number): number {
    return Math.min(BOTE.river.maxX, Math.max(BOTE.river.minX, x));
  }

  private row(dt: number, input: BoteInput, out: BoteEvent[]): void {
    const { row, drag, stroke, river, depth } = BOTE;
    const len = Math.max(1, Math.hypot(input.x, input.y));
    const [ix, iy] = [input.x / len, input.y / len];
    const control = this.stun > 0 ? 0 : this.slip > 0 ? BOTE.poop.control : 1;
    const pull = this.inWeeds ? BOTE.weeds : 1;
    this.vx += ix * row * control * pull * dt;
    this.vy += iy * row * control * pull * dt;
    if (Math.abs(ix) > 0.25) this.facing = ix > 0 ? 1 : -1;
    if (input.jump && this.rest === 0 && control === 1) {
      // Sin elegir para dónde, empuja hacia donde mira.
      const still = Math.hypot(ix, iy) < 0.2;
      this.vx += (still ? this.facing : ix) * stroke.push * pull;
      this.vy += (still ? 0 : iy) * stroke.push * pull;
      this.rest = stroke.every;
      out.push({ type: 'stroke' });
    }
    const slow = Math.exp(-drag * (this.inWeeds ? 2.2 : 1) * dt);
    this.vx *= slow;
    this.vy *= slow;
    const x = this.x + (this.vx + currentAt(this.y)) * dt;
    const y = this.y + this.vy * depth * dt;
    this.x = this.inside(x);
    this.y = Math.min(river.maxY, Math.max(river.minY, y));
    // La orilla frena en seco; fuerte, se siente.
    if (x !== this.x) this.vx = 0;
    if (y !== this.y) {
      if (Math.abs(this.vy) > 130) out.push({ type: 'edge' });
      this.vy = 0;
    }
  }

  private hit(p: Spot, rx: number, ry: number): boolean {
    return Math.hypot((p.x - this.x) / (rx + BOTE.body.rx), (p.y - this.y) / (ry + BOTE.body.ry)) < 1;
  }

  private touch(out: BoteEvent[]): void {
    this.coinSpots.forEach((c, index) => {
      if (c.taken || !this.hit(c, 6, 6)) return;
      c.taken = true;
      this.coins++;
      out.push({ type: 'coin', index });
    });
    const wet = this.drifters.some((d) => d.kind === 'camalote' && this.hit(d, FLOAT_SIZE.camalote.rx - 14, FLOAT_SIZE.camalote.ry - 4));
    if (wet && !this.inWeeds) out.push({ type: 'weeds' });
    this.inWeeds = wet;
    const { ship } = this;
    if (this.safe === 0 && ship && ship.wait <= 0 && this.hit(ship, BOTE.ship.rx - 12, BOTE.ship.ry)) {
      this.phase = 'down';
      this.down = BOTE.capsize.down;
      this.capsizes++;
      this.vx = this.vy = 0;
      this.slip = this.stun = 0;
      // Los que venían arriba vuelven nadando a su muelle.
      for (const p of this.aboard) p.state = 'waiting';
      out.push({ type: 'capsize' });
      return;
    }
    if (this.safe > 0) return;
    for (const d of this.drifters) {
      if (d.kind === 'camalote' || !this.hit(d, FLOAT_SIZE[d.kind].rx, FLOAT_SIZE[d.kind].ry)) continue;
      if (d.kind === 'sorete') {
        this.slip = BOTE.poop.time;
        this.safe = 0.3;
        out.push({ type: 'splat', drifter: { ...d } });
        this.relaunch(d);
      } else this.bump(d, out);
      return;
    }
    const buoy = BUOYS.find((b) => this.hit(b, BUOY.rx, BUOY.ry));
    if (buoy) this.bump(buoy, out);
  }

  private bump(at: Spot, out: BoteEvent[]): void {
    const { bump, depth } = BOTE;
    const [dx, dy] = [this.x - at.x, (this.y - at.y) / depth];
    const n = Math.max(1, Math.hypot(dx, dy));
    const power = Math.max(46, Math.hypot(this.vx, this.vy) * bump.bounce);
    this.vx = (dx / n) * power;
    this.vy = (dy / n) * power;
    this.stun = bump.stun;
    this.safe = bump.safe;
    this.hits++;
    out.push({ type: 'bump', at: { x: at.x, y: at.y } });
  }

  private relaunch(d: Drifter): void {
    d.x = BOTE.river.minX - 90 - this.rng.range(0, 60);
    d.y = this.lane();
    d.k = this.rng.range(0.7, 1.15);
  }

  private useDocks(out: BoteEvent[]): void {
    const { dock } = BOTE;
    if (this.hand > 0 || Math.hypot(this.vx, this.vy) > dock.speed) return;
    const at = DOCKS.find((d) => Math.hypot((d.x - this.x) / dock.rx, (d.y - this.y) / dock.ry) < 1);
    if (!at) return;
    const off = this.aboard.find((p) => p.to === at.id);
    if (off) {
      off.state = 'done';
      this.hand = dock.every;
      out.push({ type: 'deliver', passenger: off });
      if (this.delivered === BOTE.passengers) {
        this.phase = 'won';
        out.push({ type: 'win' });
      }
      return;
    }
    const on = this.passengers.find((p) => p.state === 'waiting' && p.from === at.id);
    if (!on || this.aboard.length >= BOTE.seats) return;
    on.state = 'aboard';
    this.hand = dock.every;
    this.nextPassenger = Math.max(this.nextPassenger, BOTE.next);
    out.push({ type: 'board', passenger: on });
  }

  private moveRiver(dt: number, out: BoteEvent[]): void {
    for (const d of this.drifters) {
      d.x += (currentAt(d.y) * 0.9 + 6) * d.k * dt;
      if (d.x > BOTE.river.maxX + 100) this.relaunch(d);
    }
    const { ship: tuning, river } = BOTE;
    if (this.ship) {
      const s = this.ship;
      if (s.wait > 0) s.wait -= dt;
      else s.x += s.vx * dt;
      if (s.x < river.minX - 190 || s.x > river.maxX + 190) {
        this.ship = null;
        this.nextShip = this.rng.range(...tuning.every);
      }
      return;
    }
    if (this.phase === 'won' || this.phase === 'lost') return;
    this.nextShip -= dt;
    if (this.nextShip > 0) return;
    // Entra por el borde de la pantalla: cerca, para que se lo vea venir.
    const right = this.ships++ % 2 === 0;
    const speed = this.rng.range(...tuning.speed);
    const edge = right ? Math.min(river.maxX + 100, this.x + 360) : Math.max(river.minX - 100, this.x - 360);
    this.ship = { x: edge, y: this.rng.pick(tuning.lanes), vx: right ? -speed : speed, look: this.rng.int(0, 99), wait: tuning.warn };
    out.push({ type: 'horn', ship: this.ship });
  }
}
