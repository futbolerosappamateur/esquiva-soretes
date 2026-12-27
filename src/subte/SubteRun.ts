import { RNG } from '../core/rng';
import { GOAL, PITCH, SUBTE } from './subteTuning';

export interface SubteInput {
  x: number;
  y: number;
  jump: boolean;
}
export type HazardKind = keyof typeof SUBTE.hazards;
/** Algo quieto en el túnel, en la vía. */
export interface Hazard {
  id: number;
  kind: HazardKind;
  at: number;
}
export interface RoofSpot {
  id: number;
  x: number;
  z: number;
}
export type SubteEvent =
  | { type: 'jump' | 'land' | 'fall' | 'climb' | 'warn' | 'curve' | 'win' | 'late' }
  | { type: 'hit'; kind: HazardKind; id: number }
  | { type: 'slip' | 'coin'; id: number }
  | { type: 'station'; index: number };

/** Cuánto anduvo el tren a los `t` segundos. */
export const trackAt = (t: number): number => SUBTE.speed[0] * t + ((SUBTE.speed[1] - SUBTE.speed[0]) * t * t) / (2 * SUBTE.time);
export const stationAt = (index: number): number => SUBTE.stations.first + index * SUBTE.stations.every;

/**
 * El último subte: ir por los techos, desde la cola hasta la cabina, antes de
 * la terminal. Se corre y se salta (de un vagón a otro, o lo que viene bajo), y
 * abajo agacha: para lo que cuelga y para aguantar las curvas.
 */
export class SubteRun {
  phase: 'run' | 'won' | 'lost' = 'run';
  time = 0;
  coins = 0;
  x: number = SUBTE.start;
  /** Altura sobre el techo. */
  z = 0;
  vz = 0;
  low = false;
  stun = 0;
  safe = 0;
  /** Lo que falta para volver a subir, después de caerse entre dos vagones. */
  hang = 0;
  moving = 0;
  hits = 0;
  falls = 0;
  readonly hazards: readonly Hazard[];
  readonly poops: readonly RoofSpot[];
  readonly coinSpots: readonly RoofSpot[];
  readonly curves: readonly number[];
  /** Lo que ya chocó, lo que ya pisó y lo que ya juntó. */
  hitIds = new Set<number>();
  stepped = new Set<number>();
  taken = new Set<number>();
  private passed = 0;

  constructor(seed: number) {
    const rng = new RNG(seed);
    const { cars, stations, hazards, curves } = SUBTE;
    this.curves = curves.at.map((t) => t + rng.range(-curves.jitter, curves.jitter));
    const list: Hazard[] = [];
    // El momento en que lo cruzaría alguien que avanza a paso normal.
    let last: HazardKind | null = null;
    for (let t = 5; t < SUBTE.time; t += rng.range(SUBTE.every[0], SUBTE.every[1])) {
      const at = trackAt(t) + SUBTE.start + t * 58;
      const free = Array.from({ length: stations.count }, (_, i) => stationAt(i)).every((s) => at + hazards.techo.length < s - 40 || at > s + stations.length + 40);
      if (!free) continue;
      const options: HazardKind[] = t < 14 ? ['viga', 'valla'] : ['viga', 'valla', 'valla', 'techo'];
      let kind: HazardKind = options[rng.int(0, options.length - 1)];
      if (kind === 'techo' && last === 'techo') kind = 'valla';
      last = kind;
      list.push({ id: list.length, kind, at });
    }
    this.hazards = list;
    const poops: RoofSpot[] = [];
    const coins: RoofSpot[] = [];
    for (let car = 1; car < cars.count - 1; car++) {
      const base = car * PITCH;
      const n = car < 3 ? 1 : rng.int(1, 2);
      const spots = n === 1 ? [rng.range(80, 190)] : [rng.range(65, 100), rng.range(165, 195)];
      for (const s of spots) poops.push({ id: poops.length, x: base + s, z: 0 });
      // Las monedas marcan el salto: sobre un sorete, entre dos vagones o al ras.
      const arcs = [base + spots[0], base - cars.gap / 2, base + 130 + (n === 1 && Math.abs(spots[0] - 130) < 25 ? 60 : 0)];
      arcs.slice(0, SUBTE.coins).forEach((x, i) => coins.push({ id: coins.length, x, z: i < 2 ? 40 : 14 }));
    }
    this.poops = poops;
    this.coinSpots = coins;
  }

  get speed(): number {
    return SUBTE.speed[0] + ((SUBTE.speed[1] - SUBTE.speed[0]) * this.time) / SUBTE.time;
  }
  get track(): number {
    return trackAt(this.time);
  }
  get left(): number {
    return Math.max(0, SUBTE.time - this.time);
  }
  /** La curva: avisando, tirando o nada. */
  get curve(): 'warn' | 'push' | null {
    const { warn, time } = SUBTE.curves;
    const c = this.curves.find((t) => this.time >= t - warn && this.time < t + time);
    return c === undefined ? null : this.time < c ? 'warn' : 'push';
  }
  get car(): number {
    return Math.min(SUBTE.cars.count - 1, Math.max(0, Math.floor(this.x / PITCH)));
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return 1 + Number(this.left >= SUBTE.stars.two) + Number(this.left >= SUBTE.stars.three);
  }
  get score(): number {
    return SUBTE.points.arrive + Math.floor(this.left * SUBTE.points.second) + this.coins * 25;
  }
  /** Dónde está sobre el tren algo que cuelga del túnel. */
  hazardX(h: Hazard): number {
    return h.at - this.track;
  }
  overGap(x = this.x): boolean {
    const u = ((x % PITCH) + PITCH) % PITCH;
    return x > 0 && u > SUBTE.cars.length + 2 && u < PITCH - 2;
  }

  step(dt: number, input: SubteInput): SubteEvent[] {
    const out: SubteEvent[] = [];
    if (this.phase !== 'run') return out;
    const before = this.curve;
    this.time += dt;
    if (this.curve !== before && this.curve) out.push({ type: this.curve === 'warn' ? 'warn' : 'curve' });
    while (this.passed < SUBTE.stations.count && this.track + this.x + 200 > stationAt(this.passed)) out.push({ type: 'station', index: this.passed++ });
    if (this.left <= 0) {
      this.phase = 'lost';
      out.push({ type: 'late' });
      return out;
    }
    this.safe = Math.max(0, this.safe - dt);
    if (this.hang > 0) {
      this.hang -= dt;
      if (this.hang <= 0) {
        this.hang = 0;
        this.safe = SUBTE.hit.safe;
        out.push({ type: 'climb' });
      }
      return out;
    }
    this.move(dt, input, out);
    this.touch(out);
    if (this.phase === 'run' && this.x >= GOAL && this.z === 0) {
      this.phase = 'won';
      out.push({ type: 'win' });
    }
    return out;
  }

  private move(dt: number, input: SubteInput, out: SubteEvent[]): void {
    const { run, crawl, jump, cars, curves } = SUBTE;
    this.stun = Math.max(0, this.stun - dt);
    const ground = this.z <= 0 && this.vz <= 0;
    const free = !this.stun;
    this.low = free && ground && input.y > 0.4;
    if (free && ground && input.jump && !this.low) {
      this.vz = jump.speed;
      out.push({ type: 'jump' });
    }
    this.moving = free ? (Math.abs(input.x) < 0.2 ? 0 : input.x) * (this.low ? crawl : run) : 0;
    let v = this.moving;
    if (this.curve === 'push' && !this.low) v -= curves.push;
    this.x = Math.min(GOAL + 40, Math.max(6, this.x + v * dt));
    if (this.vz !== 0 || this.z > 0) {
      this.vz -= jump.gravity * dt;
      this.z += this.vz * dt;
      if (this.z <= 0) {
        this.z = 0;
        this.vz = 0;
        if (!this.overGap()) out.push({ type: 'land' });
      }
    }
    if (this.z > 0 || !this.overGap()) return;
    // Se cayó entre dos vagones: queda colgando y vuelve a subir de este lado.
    this.x = Math.floor(this.x / PITCH) * PITCH + cars.length - 32;
    this.hang = SUBTE.fall;
    this.low = false;
    this.stun = 0;
    this.falls++;
    out.push({ type: 'fall' });
  }

  private touch(out: SubteEvent[]): void {
    const { body, hazards, hit, slip } = SUBTE;
    const top = this.z + (this.low ? body.low : body.tall);
    this.coinSpots.forEach(({ id, x, z }) => {
      if (this.taken.has(id) || Math.abs(x - this.x) > 11 || z < this.z - 8 || z > top + 6) return;
      this.taken.add(id);
      this.coins++;
      out.push({ type: 'coin', id });
    });
    if (this.safe) return;
    for (const h of this.hazards) {
      const { length, from, to } = hazards[h.kind];
      const x = this.hazardX(h);
      if (this.hitIds.has(h.id) || this.x + body.half < x || this.x - body.half > x + length || top <= from || this.z >= to) continue;
      this.hitIds.add(h.id);
      this.hits++;
      this.stun = hit.stun;
      this.safe = hit.safe;
      this.vz = 0;
      this.z = 0;
      // Lo tira para atrás, pero nunca al hueco: cae del mismo vagón.
      const base = Math.floor(this.x / PITCH) * PITCH;
      this.x = Math.max(base + 8, Math.min(base + SUBTE.cars.length - 6, this.x - hit.back));
      out.push({ type: 'hit', kind: h.kind, id: h.id });
      return;
    }
    if (this.stun) return;
    for (const { id, x } of this.poops) {
      if (this.stepped.has(id) || Math.abs(x - this.x) > slip.half || this.z > slip.clear) continue;
      this.stepped.add(id);
      this.stun = slip.stun;
      this.vz = 0;
      this.z = 0;
      out.push({ type: 'slip', id });
      return;
    }
  }
}
