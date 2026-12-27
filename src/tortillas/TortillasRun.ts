import { RNG } from '../core/rng';
import { TORTILLAS } from './tortillasTuning';

export interface TortillasInput {
  /** -1, 0 o 1. */
  x: number;
  /** Poner, dar vuelta, sacar o tirar, según lo que haya (un toque). */
  act: boolean;
  /** Ponerle queso (vale cuando se empieza a apretar). */
  up: boolean;
}
export interface Tortilla {
  id: number;
  /** El lado que mira a las brasas: 0, el primero; 1, ya se dio vuelta. */
  side: 0 | 1;
  /** Cuánto lleva de ese lado (1: a punto). */
  done: number;
  cheese: boolean;
  /** El primer lado salió justo a punto. */
  perfect: boolean;
}
export type Look = 'cruda' | 'lista' | 'pasada' | 'quemada';
export interface Plate {
  cheese: boolean;
  perfect: boolean;
}
export interface Passenger {
  id: number;
  place: number;
  /** Lo que le falta recibir: cada una, con queso o sin. */
  order: boolean[];
  patience: number;
  /** Lo que le queda de paciencia (s). */
  left: number;
}
export type TortillasEvent =
  | { type: 'move' | 'nope' | 'full' | 'leave' | 'arrive' | 'win' | 'lose' }
  | { type: 'put' | 'flip' | 'cheese' | 'burn' | 'break' | 'toss'; spot: number; perfect?: boolean }
  /** `to` null: quedó en la bandeja. */
  | { type: 'take'; spot: number; plate: Plate; to: Passenger | null }
  /** Le tocó una de la bandeja. */
  | { type: 'pass'; plate: Plate; to: Passenger }
  | { type: 'come' | 'miss'; who: Passenger }
  | { type: 'done'; who: Passenger; happy: boolean };

const { heat, slide, trains } = TORTILLAS;
export const lookOf = (t: Tortilla): Look => (t.done >= TORTILLAS.burnt ? 'quemada' : t.done > TORTILLAS.perfect ? 'pasada' : t.done >= 1 ? 'lista' : 'cruda');

/**
 * Tortillas a la parrilla: el puesto de la estación en hora pico. Cada una se
 * pone, se da vuelta y se saca a tiempo (antes se rompe, después se quema), y
 * hay que servirlas antes de que a cada pasajero se le vaya el tren.
 */
export class TortillasRun {
  phase: 'cook' | 'won' | 'lost' = 'cook';
  time = 0;
  train = 0;
  /** El lugar de la parrilla que se está atendiendo. */
  at = 2;
  spots: (Tortilla | null)[] = heat.map(() => null);
  tray: Plate[] = [];
  people: Passenger[] = [];
  /** Los de este tren que todavía no llegaron. */
  coming: number = trains[0].people;
  /** Lo que falta para que llegue el otro tren (0: hay uno en el andén). */
  away = 0;
  served = 0;
  happy = 0;
  sold = 0;
  perfects = 0;
  lost = 0;
  spoiled = 0;
  private readonly rng: RNG;
  private next: number = trains[0].first;
  private made = 0;
  private held = 0;
  private repeat = 0;
  private lifted = true;

  constructor(seed: number) {
    this.rng = new RNG(seed);
  }

  get lives(): number {
    return Math.max(0, TORTILLAS.lives - this.lost);
  }
  get coins(): number {
    return this.served + this.happy;
  }
  get score(): number {
    const { score } = TORTILLAS;
    return this.sold * score.tortilla + this.perfects * score.perfect + this.served * score.person + (this.phase === 'won' ? score.win + this.lives * score.life : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    const { three, two } = TORTILLAS.stars;
    const within = (s: { lost: number; spoiled: number }) => this.lost <= s.lost && this.spoiled <= s.spoiled;
    return within(three) ? 3 : within(two) ? 2 : 1;
  }
  /** Los que faltan atender de este tren. */
  get remaining(): number {
    return this.coming + this.people.length;
  }

  step(dt: number, input: TortillasInput): TortillasEvent[] {
    if (this.phase !== 'cook') return [];
    this.time += dt;
    const out: TortillasEvent[] = [];
    this.shift(dt, Math.sign(input.x), out);
    if (input.act) this.act(out);
    if (input.up && this.lifted) this.addCheese(out);
    this.lifted = !input.up;
    this.cook(dt, out);
    this.wait(dt, out);
    if (this.phase === 'cook') this.traffic(dt, out);
    return out;
  }

  // ---------------------------------------------------------------- la parrilla

  private shift(dt: number, x: number, out: TortillasEvent[]): void {
    if (x !== this.held) {
      this.held = x;
      this.repeat = slide.wait;
    } else {
      this.repeat -= dt;
      if (this.repeat > 0) return;
      this.repeat += slide.every;
    }
    const to = Math.min(heat.length - 1, Math.max(0, this.at + x));
    if (to === this.at) return;
    this.at = to;
    out.push({ type: 'move' });
  }

  private act(out: TortillasEvent[]): void {
    const spot = this.at;
    const t = this.spots[spot];
    if (!t) {
      this.spots[spot] = { id: this.made++, side: 0, done: 0, cheese: false, perfect: false };
      out.push({ type: 'put', spot });
      return;
    }
    const look = lookOf(t);
    if (look === 'quemada') {
      this.spots[spot] = null;
      out.push({ type: 'toss', spot });
    } else if (t.done < TORTILLAS.settle) {
      out.push({ type: 'nope' });
    } else if (look === 'cruda') {
      this.spots[spot] = null;
      this.spoiled++;
      out.push({ type: 'break', spot });
    } else if (t.side === 0) {
      Object.assign(t, { side: 1, done: 0, perfect: look === 'lista' });
      out.push({ type: 'flip', spot, perfect: t.perfect });
    } else this.take(spot, { cheese: t.cheese, perfect: t.perfect && look === 'lista' }, out);
  }

  private take(spot: number, plate: Plate, out: TortillasEvent[]): void {
    const to = this.wanting(plate.cheese);
    if (!to && this.tray.length >= TORTILLAS.tray) {
      out.push({ type: 'full' });
      return;
    }
    this.spots[spot] = null;
    out.push({ type: 'take', spot, plate, to });
    if (to) this.give(to, plate, out);
    else this.tray.push(plate);
  }

  private addCheese(out: TortillasEvent[]): void {
    const t = this.spots[this.at];
    if (!t || t.side === 0 || t.cheese || lookOf(t) === 'quemada') {
      out.push({ type: 'nope' });
      return;
    }
    t.cheese = true;
    out.push({ type: 'cheese', spot: this.at });
  }

  private cook(dt: number, out: TortillasEvent[]): void {
    this.spots.forEach((t, spot) => {
      if (!t || lookOf(t) === 'quemada') return;
      t.done += (dt * heat[spot]) / TORTILLAS.side;
      if (lookOf(t) !== 'quemada') return;
      this.spoiled++;
      out.push({ type: 'burn', spot });
    });
  }

  // ---------------------------------------------------------------- los pasajeros

  /** De los que quieren una así, el que está más apurado. */
  private wanting(cheese: boolean): Passenger | null {
    return this.people.filter((p) => p.order.includes(cheese)).sort((a, b) => a.left - b.left)[0] ?? null;
  }

  private give(who: Passenger, plate: Plate, out: TortillasEvent[]): void {
    who.order.splice(who.order.indexOf(plate.cheese), 1);
    this.sold++;
    if (plate.perfect) this.perfects++;
    if (who.order.length) return;
    const happy = who.left > who.patience * 0.4;
    this.people = this.people.filter((p) => p !== who);
    this.served++;
    if (happy) this.happy++;
    out.push({ type: 'done', who, happy });
  }

  private wait(dt: number, out: TortillasEvent[]): void {
    for (const who of [...this.people]) {
      who.left -= dt;
      if (who.left > 0) continue;
      this.people = this.people.filter((p) => p !== who);
      this.lost++;
      out.push({ type: 'miss', who });
      if (this.lives > 0) continue;
      this.phase = 'lost';
      out.push({ type: 'lose' });
      return;
    }
  }

  private traffic(dt: number, out: TortillasEvent[]): void {
    if (this.away > 0) {
      this.away -= dt;
      if (this.away > 0) return;
      this.away = 0;
      this.train++;
      this.coming = trains[this.train].people;
      this.next = trains[this.train].first;
      out.push({ type: 'arrive' });
      return;
    }
    if (this.coming > 0) {
      this.next -= dt;
      if (this.next <= 0 && this.people.length < TORTILLAS.places) this.come(out);
    } else if (!this.people.length) {
      if (this.train + 1 < trains.length) {
        this.away = TORTILLAS.leave;
        out.push({ type: 'leave' });
      } else {
        this.phase = 'won';
        out.push({ type: 'win' });
      }
    }
  }

  private come(out: TortillasEvent[]): void {
    const { gap, patience, double, cheese } = trains[this.train];
    const taken = new Set(this.people.map((p) => p.place));
    const place = Array.from({ length: TORTILLAS.places }, (_, i) => i).find((i) => !taken.has(i))!;
    const order = Array.from({ length: this.rng.chance(double) ? 2 : 1 }, () => this.rng.chance(cheese));
    const who: Passenger = { id: this.made++, place, order, patience, left: patience };
    this.people.push(who);
    this.coming--;
    this.next = gap;
    out.push({ type: 'come', who });
    // Lo que ya estaba hecho va para quien lo pide.
    for (const plate of [...this.tray]) {
      if (!who.order.includes(plate.cheese)) continue;
      this.tray.splice(this.tray.indexOf(plate), 1);
      out.push({ type: 'pass', plate, to: who });
      this.give(who, plate, out);
    }
  }
}
