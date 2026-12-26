import { cruiseAt, PICKUPS, type DirtyWindow, type Facade, type FacadeKind, type FacadeThing } from './facade';
import { LIMPIA } from './limpiaTuning';

export interface LimpiaInput {
  /** -1 a 1: hamacarse, y frenar (arriba) o soltar la soga (abajo). */
  x: number;
  y: number;
  jump: boolean;
}

export interface LiveThing extends FacadeThing {
  awake: boolean;
  done: boolean;
  /** Segundos desde que se despertó. */
  age: number;
}

export interface LiveWindow extends DirtyWindow {
  /** 0 = sucia, 1 = limpia. */
  clean: number;
}

export type LimpiaEvent = { type: 'kick' | 'touch' | 'win' | 'snap' | 'near' } | { type: 'clean'; window: LiveWindow } | { type: 'hit'; by: FacadeKind; thing: LiveThing } | { type: 'pickup'; thing: LiveThing } | { type: 'wake'; thing: LiveThing };

const approach = (v: number, to: number, step: number): number => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));

/** La lógica del limpiavidrios, sin dibujos: la maneja la escena y la juega un robot en las pruebas. */
export class LimpiaRun {
  x: number = LIMPIA.columns[2];
  y = 0;
  z = 0;
  vx = 0;
  vz = 0;
  speed = 30;
  phase: 'down' | 'won' | 'lost' = 'down';
  time = 0;
  hits = 0;
  coins = 0;
  rope: number = LIMPIA.rope;
  /** Lo que queda de mareo, y lo que falta para poder volver a golpearse. */
  dizzy = 0;
  safe = 0;
  cleaned = 0;
  readonly things: LiveThing[];
  readonly windows: LiveWindow[];

  constructor(readonly facade: Facade) {
    this.things = facade.things.map((h) => ({ ...h, awake: h.wake === 0, done: false, age: 0 }));
    this.windows = facade.dirty.map((d) => ({ ...d, clean: 0 }));
  }

  get progress(): number {
    return Math.min(1, this.y / this.facade.length);
  }

  get off(): boolean {
    return this.z > 0 || this.vz > 0;
  }

  /** Qué parte de lo sucio quedó limpio. */
  get shine(): number {
    return this.windows.length === 0 ? 1 : this.cleaned / this.windows.length;
  }

  /** Para el ranking del especial: llegar, los vidrios, las monedas y sin golpes. */
  get score(): number {
    return Math.max(100, 1000 + this.cleaned * 150 + this.coins * 25 - this.hits * 200);
  }

  get stars(): number {
    if (this.phase !== 'won') return 0;
    return 1 + (this.shine >= LIMPIA.stars.clean ? 1 : 0) + (this.hits <= LIMPIA.stars.hits ? 1 : 0);
  }

  step(dt: number, input: LimpiaInput): LimpiaEvent[] {
    const out: LimpiaEvent[] = [];
    if (this.phase !== 'down') return out;
    this.time += dt;
    this.safe = Math.max(0, this.safe - dt);
    this.dizzy = Math.max(0, this.dizzy - dt);
    this.move(dt, this.dizzy > 0 ? { x: input.x * 0.4, y: 0, jump: false } : input, out);
    this.wipe(dt, out);
    this.moveThings(dt, out);
    this.collide(out);
    if (this.phase === 'down' && this.y >= this.facade.length) {
      this.y = this.facade.length;
      this.phase = 'won';
      out.push({ type: 'win' });
    }
    return out;
  }

  private move(dt: number, input: LimpiaInput, out: LimpiaEvent[]): void {
    const push = input.y > 0 ? 1 + (LIMPIA.drop - 1) * input.y : 1 + (1 - LIMPIA.brake) * input.y;
    const pace = cruiseAt(this.progress) * (this.dizzy > 0 ? 0.35 : push);
    this.speed = approach(this.speed, pace, LIMPIA.accel * dt);
    this.vx = approach(this.vx, input.x * LIMPIA.swing, LIMPIA.swingAccel * dt);
    this.x += this.vx * dt;
    if (this.x < LIMPIA.minX || this.x > LIMPIA.maxX) {
      this.x = Math.min(LIMPIA.maxX, Math.max(LIMPIA.minX, this.x));
      this.vx = 0;
    }
    if (input.jump && !this.off) {
      this.vz = LIMPIA.kick.v;
      out.push({ type: 'kick' });
    }
    if (this.off) {
      this.z += this.vz * dt - (LIMPIA.kick.gravity * dt * dt) / 2;
      this.vz -= LIMPIA.kick.gravity * dt;
      if (this.z <= 0 && this.vz < 0) {
        this.z = 0;
        this.vz = 0;
        out.push({ type: 'touch' });
      }
    }
    this.y += (this.speed + (this.off ? LIMPIA.kick.drop : 0)) * dt;
  }

  private wipe(dt: number, out: LimpiaEvent[]): void {
    // Separado de la pared o mareado no se limpia.
    if (this.z > LIMPIA.clear || this.dizzy > 0) return;
    for (const w of this.windows) {
      if (w.clean >= 1 || Math.abs(w.x - this.x) > LIMPIA.wipe.rx || Math.abs(w.y - this.y) > LIMPIA.wipe.ry) continue;
      w.clean = Math.min(1, w.clean + dt / LIMPIA.wipe.time);
      if (w.clean === 1) {
        this.cleaned++;
        out.push({ type: 'clean', window: w });
      }
    }
  }

  private moveThings(dt: number, out: LimpiaEvent[]): void {
    const pace = this.speed + 1;
    for (const h of this.things) {
      if (h.done) continue;
      if (!h.awake) {
        // Cae o cruza justo para encontrarse con uno a esa altura.
        if ((h.y - this.y) / pace > h.wake) continue;
        h.awake = true;
        if (h.kind === 'maceta') h.y = this.y - LIMPIA.screenY - 150;
        if (h.kind === 'paloma') h.y = this.y + pace * 1.5;
        out.push({ type: 'wake', thing: h });
      }
      h.age += dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      if (h.y < this.y - 260 || (h.vy > 0 && h.y > this.y + 260) || Math.abs(h.x - 240) > 330) h.done = true;
    }
  }

  private collide(out: LimpiaEvent[]): void {
    const { rx, ry } = LIMPIA.body;
    for (const h of this.things) {
      if (h.done || !h.awake) continue;
      if (Math.abs(h.x - this.x) > h.rx + rx || Math.abs(h.y - this.y) > h.ry + ry) continue;
      if (PICKUPS.includes(h.kind)) {
        h.done = true;
        if (h.kind === 'moneda') this.coins++;
        else this.rope = Math.min(LIMPIA.rope, this.rope + 1);
        out.push({ type: 'pickup', thing: h });
        continue;
      }
      // El postigo recién molesta cuando se abrió.
      if (this.safe > 0 || (h.low && this.z >= LIMPIA.clear) || (h.kind === 'postigo' && h.age < POSTIGO_OPENS)) continue;
      this.hits++;
      this.rope--;
      this.dizzy = LIMPIA.hit.time;
      this.safe = LIMPIA.hit.safe;
      this.z = 0;
      this.vz = 0;
      this.vx = this.x < h.x ? -120 : 120;
      if (h.kind === 'maceta') h.done = true;
      out.push({ type: 'hit', by: h.kind, thing: h });
      if (this.rope <= 0) {
        this.phase = 'lost';
        out.push({ type: 'snap' });
      }
      return;
    }
  }
}

/** Lo que tarda un postigo en abrirse: antes tiembla, para avisar. */
export const POSTIGO_OPENS = 0.8;
