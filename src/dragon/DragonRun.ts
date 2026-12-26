import { DRAGON } from './dragonTuning';
import { buildRecorrido, type Fixed, type FixedKind, type Recorrido } from './recorrido';

export interface DragonInput {
  x: number;
  y: number;
  jump: boolean;
}

export interface Spot {
  x: number;
  y: number;
  z: number;
}

export interface Rocket {
  id: number;
  x: number;
  y: number;
}

export type DragonEvent =
  | { type: 'jump' | 'land' | 'win' | 'broken' }
  | { type: 'light' | 'coin'; index: number }
  /** Se sumó alguien a la cola, o el último se soltó. */
  | { type: 'join'; carriers: number }
  | { type: 'hit'; by: FixedKind | 'buscapie'; at: Spot; lost: Spot; thing: number }
  | { type: 'rocket'; rocket: Rocket };

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
/** Cada cuánto se anota por dónde pasó la cabeza (u de camino). */
const CRUMB = 2;

/**
 * La lógica de la danza del dragón, sin dibujos: la maneja la escena y la juega
 * un robot en las pruebas. Todos pisan, y saltan, donde pisó y saltó la cabeza:
 * por eso lo quieto sólo se mira ahí, y lo que se mueve, en todo el dragón.
 */
export class DragonRun {
  readonly map: Recorrido;
  phase: 'dance' | 'won' | 'lost' = 'dance';
  time = 0;
  /** Lo andado por el desfile: el borde izquierdo de la pantalla. */
  scroll = 0;
  x: number = DRAGON.head.startX;
  y = 236;
  z = 0;
  vz = 0;
  safe = 0;
  carriers: number = DRAGON.carriers.start;
  /** Lucecitas juntadas para el que sigue, y en total. */
  charge = 0;
  lights = 0;
  coins = 0;
  hits = 0;
  rockets: Rocket[] = [];
  lightsLeft: boolean[];
  coinsLeft: boolean[];
  private nextRocket = 0;
  /** Lo que ya chocó no vuelve a molestar. */
  private readonly gone = new Set<number>();
  private trail: Spot[] = [];
  private spare = 0;

  constructor(seed: number) {
    this.map = buildRecorrido(seed);
    this.lightsLeft = this.map.lights.map(() => true);
    this.coinsLeft = this.map.coins.map(() => true);
    for (let d = this.long + 20; d >= 0; d -= CRUMB) this.trail.push({ x: this.x - d, y: this.y, z: 0 });
  }

  private get long(): number {
    return DRAGON.carriers.max * DRAGON.carriers.gap;
  }

  get speed(): number {
    const [a, b] = DRAGON.speed;
    return a + (b - a) * Math.min(1, this.x / DRAGON.length);
  }

  get progress(): number {
    return clamp((this.x - DRAGON.head.startX) / (DRAGON.length - DRAGON.head.startX), 0, 1);
  }

  get stars(): number {
    if (this.phase !== 'won') return 0;
    return 1 + Number(this.carriers >= DRAGON.stars.two) + Number(this.carriers >= DRAGON.stars.three && this.hits <= DRAGON.stars.hits);
  }

  /** Para el ranking del especial: no hay puntos por apurarse, el paso lo marca el desfile. */
  get score(): number {
    const { points, lights } = DRAGON;
    const won = this.phase === 'won' ? points.arrive + this.carriers * points.carrier : 0;
    return Math.max(100, Math.round(won + this.lights * lights.points + this.coins * 25 - this.hits * points.hit));
  }

  /** Dónde estaba la cabeza `back` unidades de camino atrás. */
  placeBehind(back: number): Spot {
    const last = this.trail.length - 1;
    const p = (back - this.spare) / CRUMB;
    const mix = (a: Spot, b: Spot, t: number): Spot => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
    if (p <= 0) return mix(this, this.trail[last], this.spare > 0 ? back / this.spare : 0);
    const i = Math.min(last - 1, Math.floor(p));
    return mix(this.trail[last - i], this.trail[last - i - 1], Math.min(1, p - i));
  }

  /** Dónde va cada uno: el 0 es quien se maneja. */
  carrierAt(i: number): Spot {
    return i === 0 ? { x: this.x, y: this.y, z: this.z } : this.placeBehind(i * DRAGON.carriers.gap);
  }

  isGone(id: number): boolean {
    return this.gone.has(id);
  }

  step(dt: number, input: DragonInput): DragonEvent[] {
    const out: DragonEvent[] = [];
    if (this.phase !== 'dance') return out;
    this.time += dt;
    this.safe = Math.max(0, this.safe - dt);
    this.move(dt, input, out);
    this.moveRockets(dt, out);
    this.collect(out);
    this.collide(out);
    if (this.phase === 'dance' && this.x >= DRAGON.length) {
      this.phase = 'won';
      out.push({ type: 'win' });
    }
    return out;
  }

  private move(dt: number, input: DragonInput, out: DragonEvent[]): void {
    const { head, street, jump } = DRAGON;
    const go = this.speed * dt;
    this.scroll += go;
    this.x = clamp(this.x + go + clamp(input.x, -1, 1) * head.vx * dt, this.scroll + head.minX, this.scroll + head.maxX);
    this.y = clamp(this.y + clamp(input.y, -1, 1) * head.vy * dt, street.minY, street.maxY);
    if (input.jump && this.z === 0) {
      this.vz = jump.v;
      out.push({ type: 'jump' });
    }
    if (this.vz !== 0 || this.z > 0) {
      this.z += this.vz * dt - (jump.gravity * dt * dt) / 2;
      this.vz -= jump.gravity * dt;
      if (this.z <= 0) {
        this.z = 0;
        this.vz = 0;
        out.push({ type: 'land' });
      }
    }
    this.leaveTrail();
  }

  /** El camino se mide a lo largo de la calle: así nadie se amontona cuando la cabeza dobla. */
  private leaveTrail(): void {
    let last = this.trail[this.trail.length - 1];
    for (this.spare = this.x - last.x; this.spare >= CRUMB; this.spare = this.x - last.x) {
      const t = CRUMB / this.spare;
      last = { x: last.x + CRUMB, y: last.y + (this.y - last.y) * t, z: last.z + (this.z - last.z) * t };
      this.trail.push(last);
    }
    const keep = Math.ceil((this.long + 20) / CRUMB) + 4;
    if (this.trail.length > keep * 2) this.trail = this.trail.slice(-keep);
  }

  private moveRockets(dt: number, out: DragonEvent[]): void {
    const { speed, ahead } = DRAGON.rocket;
    const plan = this.map.rockets[this.nextRocket];
    if (plan && this.x >= plan.meet - ahead) {
      const rocket = { id: 10000 + this.nextRocket++, x: plan.meet + (ahead * speed) / this.speed, y: plan.y };
      this.rockets.push(rocket);
      out.push({ type: 'rocket', rocket });
    }
    for (const r of this.rockets) r.x -= speed * dt;
    this.rockets = this.rockets.filter((r) => r.x > this.scroll - 60);
  }

  private collect(out: DragonEvent[]): void {
    this.map.lights.forEach((p, index) => {
      // La boca va adelante de quien la lleva.
      if (!this.lightsLeft[index] || Math.abs(p.x - this.x - 7) > 16 || Math.abs(p.y - this.y) > 13 || Math.abs(p.z - this.z) > 17) return;
      this.lightsLeft[index] = false;
      this.lights++;
      out.push({ type: 'light', index });
      if (this.carriers >= DRAGON.carriers.max || ++this.charge < DRAGON.lights.need) return;
      this.charge = 0;
      this.carriers++;
      out.push({ type: 'join', carriers: this.carriers });
    });
    this.map.coins.forEach((p, index) => {
      if (!this.coinsLeft[index] || Math.abs(p.x - this.x) > 12 || Math.abs(p.y - this.y) > 11) return;
      this.coinsLeft[index] = false;
      this.coins++;
      out.push({ type: 'coin', index });
    });
  }

  private touches(o: Fixed): boolean {
    if (this.gone.has(o.id)) return false;
    if (o.low && this.z >= DRAGON.clear) return false;
    const [rx, ry] = [o.rx + 4, o.ry + (o.kind === 'petardos' ? 0 : 3)];
    return Math.hypot((this.x - o.x) / rx, (this.y - o.y) / ry) < 1;
  }

  private collide(out: DragonEvent[]): void {
    if (this.safe > 0) return;
    const thing = this.map.things.find((o) => this.touches(o));
    if (thing) return this.hit(thing.kind, this.carrierAt(0), thing.id, out);
    for (let i = 0; i < this.carriers; i++) {
      const c = this.carrierAt(i);
      const r = c.z < DRAGON.clear && this.rockets.find((q) => Math.abs(q.x - c.x) < 8 && Math.abs(q.y - c.y) < 8);
      if (!r) continue;
      this.rockets = this.rockets.filter((q) => q !== r);
      return this.hit('buscapie', c, r.id, out);
    }
  }

  private hit(by: FixedKind | 'buscapie', at: Spot, thing: number, out: DragonEvent[]): void {
    this.gone.add(thing);
    this.hits++;
    this.safe = DRAGON.safe;
    const lost = this.carrierAt(this.carriers - 1);
    this.carriers--;
    this.charge = Math.floor(this.charge / 2);
    out.push({ type: 'hit', by, at, lost, thing });
    if (this.carriers >= DRAGON.carriers.min) return;
    this.phase = 'lost';
    out.push({ type: 'broken' });
  }
}
