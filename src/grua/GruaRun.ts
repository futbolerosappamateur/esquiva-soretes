import { RNG } from '../core/rng';
import { GRUA } from './gruaTuning';

export interface GruaInput {
  x: number;
  drop: boolean;
}
export interface Crate {
  id: number;
  /** 1, liviano; 2, pesado. */
  weight: 1 | 2;
  /** Ensuciado por una paloma. */
  dirty: boolean;
}
export interface Stacked extends Crate {
  column: number;
  row: number;
  /** Lo que quedó corrido. */
  off: number;
  perfect: boolean;
}
export interface Falling extends Crate {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Ya no tiene arreglo: va al agua. */
  lost: boolean;
}
export interface GruaPigeon {
  id: number;
  x: number;
  dir: 1 | -1;
  scared: boolean;
}
export type GruaEvent =
  | { type: 'grab' | 'drop' | 'bump' | 'warn' | 'wind' | 'win' | 'late' }
  | { type: 'land'; crate: Stacked }
  | { type: 'slide' | 'miss' | 'splash'; x: number };

const { trolley, cable, box, truck, barge, land } = GRUA;
const mid = (barge.columns - 1) / 2;

/**
 * La grúa del puerto: el carro corre por la viga y el contenedor se hamaca del
 * cable. Hay que soltarlo sobre una columna de la barcaza, y repartir el peso:
 * si se carga demasiado un lado, lo último resbala al agua.
 */
export class GruaRun {
  phase: 'work' | 'won' | 'lost' = 'work';
  time = 0;
  x: number = truck.x;
  v = 0;
  /** El ángulo del cable (0, derecho para abajo) y lo rápido que se hamaca. */
  angle = 0;
  spin = 0;
  load: Crate | null = null;
  /** El que espera en el camión. */
  next: Crate;
  /** Lo que falta para terminar de enganchar. */
  grabbing = 0;
  falling: Falling[] = [];
  stack: Stacked[] = [];
  lost = 0;
  bumps = 0;
  pigeon: GruaPigeon | null = null;
  wind: { dir: 1 | -1; at: number } | null = null;
  private readonly rng: RNG;
  private made = 0;
  private heavies = 0;
  private nextWind: number;
  private nextPigeon: number;
  private pigeons = 0;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.nextWind = this.rng.range(...(GRUA.wind.first as unknown as [number, number]));
    this.nextPigeon = this.rng.range(...(GRUA.pigeon.first as unknown as [number, number]));
    this.next = this.make();
  }

  get left(): number {
    return Math.max(0, GRUA.time - this.time);
  }
  get perfects(): number {
    return this.stack.filter((c) => c.perfect).length;
  }
  get coins(): number {
    return this.stack.length + this.perfects;
  }
  get score(): number {
    if (this.phase !== 'won') return 0;
    return GRUA.points.win + this.perfects * GRUA.points.perfect + Math.floor(this.left * GRUA.points.second);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return 1 + GRUA.stars.filter((s) => this.score >= s).length;
  }
  /** El peso de cada lado: negativo, se inclina a la izquierda. */
  get moment(): number {
    return this.stack.reduce((sum, c) => sum + c.weight * (c.column - mid), 0);
  }
  /** Cuánto empuja el viento ahora (0 mientras sólo avisa). */
  get push(): number {
    return this.wind && this.time >= this.wind.at ? this.wind.dir * GRUA.wind.push : 0;
  }
  /** Cuánto se corrió la barcaza con las olas. */
  get drift(): number {
    const k = Math.min(1, this.stack.length / GRUA.goal);
    return (barge.sway[0] + (barge.sway[1] - barge.sway[0]) * k) * Math.sin(this.time * barge.swell);
  }
  get loadX(): number {
    return this.x + cable.length * Math.sin(this.angle);
  }
  get loadY(): number {
    return trolley.y + cable.length * Math.cos(this.angle);
  }
  height(column: number): number {
    return this.stack.filter((c) => c.column === column).length;
  }
  slotX(column: number): number {
    return barge.x + (column - mid) * barge.pitch + this.drift;
  }
  /** La altura (y) a la que queda el centro de un contenedor en esa fila. */
  rowY(row: number): number {
    return barge.deck - box.h * (row + 0.5);
  }
  /** ¿Se banca la barcaza ese peso ahí? */
  holds(column: number, weight: number): boolean {
    return Math.abs(this.moment + weight * (column - mid)) <= GRUA.balance;
  }

  private make(): Crate {
    const { from, chance, max } = GRUA.heavy;
    const heavy = this.made >= from && this.heavies < max && this.rng.chance(chance);
    if (heavy) this.heavies++;
    return { id: this.made++, weight: heavy ? 2 : 1, dirty: false };
  }

  step(dt: number, input: GruaInput): GruaEvent[] {
    const out: GruaEvent[] = [];
    if (this.phase !== 'work') return out;
    this.time += dt;
    if (this.left <= 0) {
      this.phase = 'lost';
      out.push({ type: 'late' });
      return out;
    }
    this.weather(out);
    this.fly(dt, out);
    this.swing(dt, input, out);
    this.drops(dt, out);
    if (this.stack.length >= GRUA.goal) {
      this.phase = 'won';
      out.push({ type: 'win' });
    }
    return out;
  }

  private weather(out: GruaEvent[]): void {
    const { warn, time, every } = GRUA.wind;
    if (!this.wind && this.time >= this.nextWind) {
      this.wind = { dir: this.rng.chance(0.5) ? 1 : -1, at: this.time + warn };
      out.push({ type: 'warn' });
    } else if (this.wind) {
      const { at } = this.wind;
      if (this.time >= at && this.time - 1 / 120 < at) out.push({ type: 'wind' });
      if (this.time >= at + time) {
        this.wind = null;
        this.nextWind = this.time + this.rng.range(every[0], every[1]);
      }
    }
  }

  private fly(dt: number, out: GruaEvent[]): void {
    const { every, speed, y, reach, kick } = GRUA.pigeon;
    const p = this.pigeon;
    if (!p) {
      if (this.time < this.nextPigeon) return;
      const dir = this.rng.chance(0.5) ? 1 : -1;
      this.pigeon = { id: this.pigeons++, x: dir > 0 ? -20 : 500, dir, scared: false };
      return;
    }
    p.x += p.dir * speed * (p.scared ? 2.4 : 1) * dt;
    if (p.x < -30 || p.x > 510) {
      this.pigeon = null;
      this.nextPigeon = this.time + this.rng.range(every[0], every[1]);
      return;
    }
    if (p.scared || !this.load || this.grabbing > 0 || Math.abs(p.x - this.loadX) > reach[0] || Math.abs(y - this.loadY) > reach[1]) return;
    // Se la llevó puesta: el contenedor se hamaca y queda firmado.
    p.scared = true;
    this.load.dirty = true;
    this.spin += p.dir * kick;
    this.bumps++;
    out.push({ type: 'bump' });
  }

  private swing(dt: number, input: GruaInput, out: GruaEvent[]): void {
    if (this.grabbing > 0) {
      this.grabbing -= dt;
      this.v = 0;
      this.angle *= 1 - Math.min(1, dt * 10);
      this.spin = 0;
      if (this.grabbing > 0) return;
      this.grabbing = 0;
      this.load = this.next;
      this.next = this.make();
      out.push({ type: 'grab' });
      return;
    }
    const want = (Math.abs(input.x) < 0.2 ? 0 : input.x) * trolley.speed;
    const most = (want === 0 || Math.sign(want) !== Math.sign(this.v) ? trolley.brake : trolley.accel) * dt;
    const before = this.v;
    this.v += Math.max(-most, Math.min(most, want - this.v));
    const x = this.x + this.v * dt;
    this.x = Math.max(trolley.from, Math.min(trolley.to, x));
    if (this.x !== x) this.v = 0;
    const accel = (this.v - before) / dt;
    // Un péndulo colgado de algo que acelera; el viento sólo mueve lo que tiene cuerpo.
    const side = (this.load ? this.push : this.push * 0.3) - accel;
    this.spin += ((-cable.gravity * Math.sin(this.angle) + side * Math.cos(this.angle)) / cable.length - cable.damping * this.spin) * dt;
    this.angle += this.spin * dt;
    if (Math.abs(this.angle) > cable.max) {
      this.angle = Math.sign(this.angle) * cable.max;
      this.spin = 0;
    }
    if (this.load) {
      if (!input.drop || this.loadX < GRUA.dock) return;
      const swing = cable.length * this.spin;
      this.falling.push({ ...this.load, x: this.loadX, y: this.loadY, vx: this.v + swing * Math.cos(this.angle), vy: -swing * Math.sin(this.angle), lost: false });
      this.load = null;
      out.push({ type: 'drop' });
    } else if (Math.abs(this.x - truck.x) <= truck.near) {
      this.grabbing = truck.grab;
      this.x = truck.x;
    }
  }

  private drops(dt: number, out: GruaEvent[]): void {
    for (const c of this.falling) {
      c.vy += GRUA.fall * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (!c.lost) this.touch(c, out);
      if (c.y > GRUA.water) out.push({ type: 'splash', x: c.x });
    }
    this.falling = this.falling.filter((c) => c.y <= GRUA.water && !this.stack.some((s) => s.id === c.id));
  }

  private touch(c: Falling, out: GruaEvent[]): void {
    const near = Array.from({ length: barge.columns }, (_, i) => i).filter((i) => Math.abs(c.x - this.slotX(i)) < box.w - 2);
    if (!near.length) return;
    const top = Math.max(...near.map((i) => this.height(i)));
    if (c.y < this.rowY(top)) return;
    const column = near.reduce((a, b) => (Math.abs(c.x - this.slotX(a)) <= Math.abs(c.x - this.slotX(b)) ? a : b));
    const off = c.x - this.slotX(column);
    const row = this.height(column);
    if (Math.abs(off) > land.ok) {
      // Pegó en el canto del vecino, o quedó entre dos columnas.
      this.lose(c, off, out, 'miss');
      return;
    }
    // Se acomoda contra el vecino y sigue bajando hasta su lugar.
    if (c.y < this.rowY(row)) return;
    if (row >= barge.rows) return this.lose(c, off, out, 'miss');
    if (!this.holds(column, c.weight)) return this.lose(c, column - mid, out, 'slide');
    const crate: Stacked = { id: c.id, weight: c.weight, dirty: c.dirty, column, row, off: Math.round(off * 0.5), perfect: !c.dirty && Math.abs(off) <= land.perfect };
    this.stack.push(crate);
    out.push({ type: 'land', crate });
  }

  /** Rebota y termina en el agua. */
  private lose(c: Falling, side: number, out: GruaEvent[], type: 'miss' | 'slide'): void {
    c.lost = true;
    c.vy = -120;
    c.vx = (Math.sign(side) || 1) * 70;
    this.lost++;
    out.push({ type, x: c.x });
  }
}
