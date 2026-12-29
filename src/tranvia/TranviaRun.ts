import { RNG } from '../core/rng';
import { RINGS, TRAM, type AnimalKind } from './tranviaTuning';

export interface TramInput {
  /** Para adelante acelera; para atrás frena. */
  x: number;
  /** La campana. */
  bell: boolean;
}
export interface Stop {
  id: number;
  x: number;
  state: 'wait' | 'fine' | 'ok' | 'missed';
}
export interface Animal {
  id: number;
  x: number;
  kind: AnimalKind;
  /** Campanazos que faltan para que se corra. */
  rings: number;
  gone: boolean;
}
export interface Sorete {
  id: number;
  x: number;
  crushed: boolean;
}
export interface Light {
  id: number;
  /** La línea: con rojo, la trompa no puede pasarla. */
  x: number;
  shift: number;
  passed: boolean;
}
export type LightColor = 'green' | 'amber' | 'red';
export type TramEvent =
  | { type: 'bell'; heard: boolean }
  | { type: 'away' | 'stir'; id: number }
  | { type: 'jolt'; id: number }
  | { type: 'slip'; id: number }
  | { type: 'red'; id: number }
  | { type: 'open'; id: number; fine: boolean; coins: number }
  | { type: 'close' | 'missed'; id: number }
  | { type: 'win' | 'lose' | 'late' };

export function lightAt(light: Pick<Light, 'shift'>, time: number): LightColor {
  const { green, amber, red } = TRAM.light;
  const t = (time + light.shift) % (green + amber + red);
  return t < green ? 'green' : t < green + amber ? 'amber' : 'red';
}
/** Lo que falta para que el semáforo se ponga verde (cero si ya está). */
export function untilGreen(light: Pick<Light, 'shift'>, time: number): number {
  const { green, amber, red } = TRAM.light;
  const t = (time + light.shift) % (green + amber + red);
  return t < green ? 0 : green + amber + red - t;
}

/** Lo que trae cada cuadra, de a poco. */
type Thing = 'animal' | 'light' | 'sorete' | 'dormilon';
const PLAN: readonly (readonly Thing[])[] = [[], ['animal'], ['light'], ['sorete'], ['animal', 'light'], ['dormilon', 'sorete'], ['light', 'sorete'], ['dormilon', 'light', 'sorete']];

/**
 * El tranvía del barrio: ocho paradas, y hay que clavar la trompa en la marca de
 * cada una. La campana corre a los bichos de la vía, los semáforos se respetan y
 * los soretes en los rieles hacen patinar el freno.
 */
export class TranviaRun {
  phase: 'run' | 'board' | 'jolt' | 'won' | 'lost' = 'run';
  time = 0;
  x = 0;
  v = 0;
  lives: number = TRAM.lives;
  coins = 0;
  fine = 0;
  okay = 0;
  /** Lo que queda de patinar, de subir la gente o de la frenada. */
  slip = 0;
  wait = 0;
  why: 'late' | 'lives' | null = null;
  readonly stops: Stop[] = [];
  readonly animals: Animal[] = [];
  readonly soretes: Sorete[] = [];
  readonly lights: Light[] = [];
  private bellAt = -9;

  constructor(seed: number) {
    const rng = new RNG(seed);
    let x: number = TRAM.stops.first;
    PLAN.forEach((things, i) => {
      if (i) x += rng.range(TRAM.stops.gap[0], TRAM.stops.gap[1]);
      this.stops.push({ id: i, x, state: 'wait' });
      const from = i ? this.stops[i - 1].x : 0;
      const long = x - from;
      const animal = things.find((t) => t === 'animal' || t === 'dormilon');
      const light = things.includes('light');
      if (animal) {
        const kind: AnimalKind = animal === 'dormilon' ? 'dormilon' : rng.next() < 0.5 ? 'gato' : 'paloma';
        this.animals.push({ id: this.animals.length, x: from + long * (light ? rng.range(0.32, 0.38) : rng.range(0.45, 0.58)), kind, rings: RINGS[kind], gone: false });
      }
      if (light) this.lights.push({ id: this.lights.length, x: from + long * (animal ? 0.62 : rng.range(0.42, 0.55)), shift: rng.range(0, 10), passed: false });
      if (things.includes('sorete')) this.soretes.push({ id: this.soretes.length, x: x - rng.range(70, 120), crushed: false });
    });
  }

  get length(): number {
    return this.stops[this.stops.length - 1].x;
  }
  get next(): Stop | null {
    return this.stops.find((s) => s.state === 'wait') ?? null;
  }
  get left(): number {
    return Math.max(0, TRAM.time - this.time);
  }
  get lost(): number {
    return TRAM.lives - this.lives;
  }
  get braking(): number {
    return TRAM.brake * (this.slip > 0 ? TRAM.slip.brake : 1);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    const { three, two } = TRAM.stars;
    return this.lost <= three.lost && this.fine >= three.fine ? 3 : this.lost <= two.lost && this.fine >= two.fine ? 2 : 1;
  }
  get score(): number {
    const { win, fine, ok, life, second } = TRAM.score;
    if (this.phase !== 'won') return 0;
    return win + this.fine * fine + this.okay * ok + this.lives * life + Math.floor(this.left * second);
  }
  color(light: Light): LightColor {
    return lightAt(light, this.time);
  }

  step(dt: number, input: TramInput): TramEvent[] {
    const out: TramEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    if (this.left <= 0) {
      this.phase = 'lost';
      this.why = 'late';
      this.v = 0;
      return [{ type: 'late' }, { type: 'lose' }];
    }
    this.slip = Math.max(0, this.slip - dt);
    if (input.bell) this.ring(out);
    if (this.phase !== 'run') {
      this.wait -= dt;
      if (this.wait <= 0) {
        const boarding = this.phase === 'board';
        this.phase = 'run';
        if (boarding) out.push({ type: 'close', id: this.stops.filter((s) => s.state !== 'wait').length - 1 });
      }
      return out;
    }
    this.move(dt, input.x, out);
    return out;
  }

  private ring(out: TramEvent[]): void {
    const { far, near, again } = TRAM.bell;
    if (this.time - this.bellAt < again) return;
    this.bellAt = this.time;
    const close = this.animals.filter((a) => !a.gone && a.x - this.x > near && a.x - this.x < far);
    out.push({ type: 'bell', heard: close.length > 0 });
    for (const a of close) {
      a.rings--;
      a.gone = a.rings <= 0;
      out.push({ type: a.gone ? 'away' : 'stir', id: a.id });
    }
  }

  private move(dt: number, x: number, out: TramEvent[]): void {
    const push = Math.abs(x) < 0.25 ? 0 : Math.sign(x);
    const a = push > 0 ? TRAM.accel : push < 0 ? -this.braking : -TRAM.drag;
    this.v = Math.min(TRAM.speed, Math.max(0, this.v + a * dt));
    const before = this.x;
    this.x += this.v * dt;
    const crossed = (at: number) => before < at && this.x >= at;

    for (const s of this.soretes) {
      if (s.crushed || !crossed(s.x)) continue;
      s.crushed = true;
      // De a poquito no patina.
      if (this.v < 30) continue;
      this.slip = TRAM.slip.secs;
      out.push({ type: 'slip', id: s.id });
    }
    for (const animal of this.animals) {
      if (animal.gone || !crossed(animal.x - TRAM.bell.near)) continue;
      // Frena justo a tiempo: el bicho se va del susto y los pasajeros, al piso.
      animal.gone = true;
      this.jolt(out, { type: 'jolt', id: animal.id });
      return;
    }
    for (const light of this.lights) {
      if (light.passed || !crossed(light.x)) continue;
      light.passed = true;
      if (this.color(light) !== 'red') continue;
      this.jolt(out, { type: 'red', id: light.id });
      return;
    }
    const stop = this.next;
    if (!stop) return;
    const off = this.x - stop.x;
    if (off > TRAM.stops.ok) {
      stop.state = 'missed';
      out.push({ type: 'missed', id: stop.id });
      this.hurt(out);
      if (!this.lost || this.phase === 'lost') return;
      // En la última no hay dónde seguir.
      if (!this.next) this.win(out);
      return;
    }
    if (Math.abs(off) > TRAM.stops.ok || this.v > TRAM.stops.still) return;
    // Todavía no llegó a la marca y no está frenando: que siga.
    if (off < -TRAM.stops.fine && push > 0) return;
    this.v = 0;
    const fine = Math.abs(off) <= TRAM.stops.fine;
    stop.state = fine ? 'fine' : 'ok';
    if (fine) this.fine++;
    else this.okay++;
    const coins = fine ? TRAM.coins.fine : TRAM.coins.ok;
    this.coins += coins;
    this.wait = TRAM.board;
    this.phase = 'board';
    out.push({ type: 'open', id: stop.id, fine, coins });
    if (!this.next) this.win(out);
  }

  private win(out: TramEvent[]): void {
    this.phase = 'won';
    this.v = 0;
    out.push({ type: 'win' });
  }
  private jolt(out: TramEvent[], event: TramEvent): void {
    this.v = 0;
    this.phase = 'jolt';
    this.wait = TRAM.jolt;
    out.push(event);
    this.hurt(out);
  }
  private hurt(out: TramEvent[]): void {
    this.lives--;
    if (this.lives > 0) return;
    this.phase = 'lost';
    this.why = 'lives';
    this.v = 0;
    out.push({ type: 'lose' });
  }
}
