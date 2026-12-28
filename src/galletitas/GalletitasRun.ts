import { RNG } from '../core/rng';
import { ENDS, FLOORS, GALLETITAS, GOLD_COINS, isGolden } from './galletitasTuning';

export interface GalletitasInput {
  /** -1, 0 o 1. */
  x: number;
  /** -1 (sube), 0 o 1 (baja). */
  y: number;
  /** Espantar a la paloma de este piso (un toque). */
  act: boolean;
}
export interface Tin {
  id: number;
  /** En qué cinta va (0, la de abajo). */
  belt: number;
  /** Cuánto lleva recorrido de esa cinta (0 a 1). */
  pos: number;
  /** Lo que lleva tambaleando en la punta. */
  edge: number;
  golden: boolean;
  dirty: boolean;
  /** Ninguna vez llegó a tambalear. */
  neat: boolean;
}
/** Un lugar donde pararse: el lado (0, izquierda; 1, derecha) y el piso. */
export interface Place {
  side: 0 | 1;
  floor: number;
}
export interface Pigeon {
  belt: number;
  /** Negativo: todavía viene volando. */
  age: number;
}
export type GalletitasEvent =
  | { type: 'step' | 'whiff' | 'leave' | 'arrive' | 'win' | 'lose' }
  | { type: 'out' | 'edge' | 'dirty' | 'break'; tin: Tin }
  /** `last`: de la cinta de arriba, al camión. */
  | { type: 'catch'; tin: Tin; from: Place; last: boolean }
  | { type: 'pigeon' | 'shoo' | 'bored'; belt: number };

const { shifts, pigeon: PIGEON } = GALLETITAS;

/**
 * La fábrica de galletitas: tres cintas que suben en zigzag. En cada punta hay
 * que estar para pasar la lata a la de arriba, y de la última, al camión. Si no
 * hay nadie, tambalea un rato y se cae. Las palomas que entran las ensucian.
 */
export class GalletitasRun {
  phase: 'work' | 'won' | 'lost' = 'work';
  time = 0;
  shift = 0;
  at: Place = { side: 0, floor: 0 };
  /** Adónde va, y cuánto le falta (0: está parado en `at`). */
  to: Place | null = null;
  left = 0;
  total = 0;
  /** Lo que le queda de pasar una lata. */
  busy = 0;
  tins: Tin[] = [];
  pigeon: Pigeon | null = null;
  /** Las que todavía no salieron del horno, en este turno. */
  coming: number = shifts[0].tins;
  /** Lo que falta para que llegue el otro camión (0: hay uno esperando). */
  away = 0;
  loaded = 0;
  broken = 0;
  dirty = 0;
  shooed = 0;
  neats = 0;
  coins = 0;
  private readonly rng: RNG;
  private next: number = shifts[0].first;
  private made = 0;
  private visits: number[] = [];
  private shiftTime = 0;

  constructor(seed: number) {
    this.rng = new RNG(seed);
  }

  get lives(): number {
    return Math.max(0, GALLETITAS.lives - this.broken);
  }
  get score(): number {
    const { score } = GALLETITAS;
    return this.loaded * score.tin + this.neats * score.neat + this.shooed * score.shoo + (this.phase === 'won' ? score.win + this.lives * score.life : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    const { three, two } = GALLETITAS.stars;
    const within = (s: { broken: number; dirty: number }) => this.broken <= s.broken && this.dirty <= s.dirty;
    return within(three) ? 3 : within(two) ? 2 : 1;
  }
  get remaining(): number {
    return this.coming + this.tins.length;
  }

  step(dt: number, input: GalletitasInput): GalletitasEvent[] {
    if (this.phase !== 'work') return [];
    this.time += dt;
    const out: GalletitasEvent[] = [];
    this.walk(dt, Math.sign(input.x), Math.sign(input.y), out);
    if (input.act) this.shoo(out);
    this.fly(dt, out);
    this.roll(dt, out);
    if (this.phase === 'work') this.grab(out);
    if (this.phase === 'work') this.produce(dt, out);
    return out;
  }

  // ---------------------------------------------------------------- quien trabaja

  private walk(dt: number, x: number, y: number, out: GalletitasEvent[]): void {
    if (this.busy > 0) {
      this.busy -= dt;
      return;
    }
    if (this.to) {
      this.left -= dt;
      if (this.left > 0) return;
      this.at = this.to;
      this.to = null;
      this.left = 0;
      return;
    }
    const side = x < 0 ? 0 : x > 0 ? 1 : this.at.side;
    const floor = Math.min(FLOORS - 1, Math.max(0, this.at.floor - y));
    if (side !== this.at.side) this.go({ side, floor: this.at.floor }, GALLETITAS.cross, out);
    else if (floor !== this.at.floor) this.go({ side, floor }, GALLETITAS.climb, out);
  }

  private go(to: Place, secs: number, out: GalletitasEvent[]): void {
    this.to = to;
    this.left = this.total = secs;
    out.push({ type: 'step' });
  }

  private grab(out: GalletitasEvent[]): void {
    const { side, floor } = this.at;
    if (this.to || this.busy > 0 || ENDS[floor] !== side) return;
    const tin = this.tins.filter((t) => t.belt === floor && t.pos >= GALLETITAS.reach).sort((a, b) => b.pos + b.edge - a.pos - a.edge)[0];
    if (!tin) return;
    this.busy = GALLETITAS.lift;
    const last = floor === FLOORS - 1;
    out.push({ type: 'catch', tin, from: { side, floor }, last });
    if (!last) {
      Object.assign(tin, { belt: floor + 1, pos: 0, edge: 0 });
      return;
    }
    this.tins = this.tins.filter((t) => t !== tin);
    this.loaded++;
    if (tin.dirty) return;
    this.coins += tin.golden ? GOLD_COINS : 1;
    if (tin.neat) this.neats++;
  }

  // ---------------------------------------------------------------- las cintas

  private roll(dt: number, out: GalletitasEvent[]): void {
    for (const tin of [...this.tins]) {
      if (tin.pos < 1) {
        tin.pos = Math.min(1, tin.pos + dt / shifts[this.shift].belt);
        if (tin.pos === 1) {
          tin.neat = false;
          out.push({ type: 'edge', tin });
        }
        continue;
      }
      tin.edge += dt;
      if (tin.edge < GALLETITAS.teeter) continue;
      this.tins = this.tins.filter((t) => t !== tin);
      this.broken++;
      out.push({ type: 'break', tin });
      if (this.lives > 0) continue;
      this.phase = 'lost';
      out.push({ type: 'lose' });
      return;
    }
  }

  private produce(dt: number, out: GalletitasEvent[]): void {
    if (this.away > 0) {
      this.away -= dt;
      if (this.away > 0) return;
      this.away = 0;
      this.shift++;
      this.shiftTime = 0;
      const { tins, first, gap, pigeons } = shifts[this.shift];
      this.coming = tins;
      this.next = first;
      // Una paloma en cada pedazo del turno, así no se juntan.
      const span = (tins * gap) / pigeons;
      this.visits = Array.from({ length: pigeons }, (_, i) => span * (i + 0.15 + 0.4 * this.rng.next()) + 2);
      out.push({ type: 'arrive' });
      return;
    }
    this.shiftTime += dt;
    const { tins, gap } = shifts[this.shift];
    if (this.coming > 0) {
      this.next -= dt;
      if (this.next > 0) return;
      const tin: Tin = { id: this.made++, belt: 0, pos: 0, edge: 0, golden: isGolden(tins - this.coming, tins), dirty: false, neat: true };
      this.coming--;
      this.tins.push(tin);
      this.next += gap * (1 + GALLETITAS.jitter * (2 * this.rng.next() - 1));
      out.push({ type: 'out', tin });
    } else if (!this.tins.length) {
      this.pigeon = null;
      this.visits = [];
      if (this.shift + 1 < shifts.length) {
        this.away = GALLETITAS.leave;
        out.push({ type: 'leave' });
      } else {
        this.phase = 'won';
        out.push({ type: 'win' });
      }
    }
  }

  // ---------------------------------------------------------------- las palomas

  private fly(dt: number, out: GalletitasEvent[]): void {
    if (!this.pigeon) {
      if (this.visits.length && this.shiftTime >= this.visits[0]) {
        this.visits.shift();
        this.pigeon = { belt: this.rng.int(0, FLOORS - 1), age: -PIGEON.warn };
        out.push({ type: 'pigeon', belt: this.pigeon.belt });
      }
      return;
    }
    const bird = this.pigeon;
    bird.age += dt;
    if (bird.age < 0) return;
    if (bird.age > PIGEON.stay) {
      this.pigeon = null;
      out.push({ type: 'bored', belt: bird.belt });
      return;
    }
    for (const tin of this.tins) {
      if (tin.dirty || tin.belt !== bird.belt || Math.abs(tin.pos - PIGEON.at) > PIGEON.near) continue;
      tin.dirty = true;
      this.dirty++;
      out.push({ type: 'dirty', tin });
    }
  }

  private shoo(out: GalletitasEvent[]): void {
    const bird = this.pigeon;
    if (!bird || this.at.floor !== bird.belt || (this.to && this.to.floor !== bird.belt)) {
      out.push({ type: 'whiff' });
      return;
    }
    this.pigeon = null;
    this.shooed++;
    out.push({ type: 'shoo', belt: bird.belt });
  }
}
