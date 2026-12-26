import { cruiseAt, HARD, PICKUPS, type Course, type Hazard, type HazardKind } from './motoCourse';
import { MOTO } from './motoTuning';

export interface MotoInput {
  /** -1 a 1: frenar o acelerar, y arriba o abajo. */
  x: number;
  y: number;
  jump: boolean;
}

/** Algo de la calle, ya en movimiento. */
export interface LiveHazard extends Hazard {
  awake: boolean;
  /** Ya chocó, se juntó o quedó atrás. */
  done: boolean;
}

export type MotoEvent = { type: 'jump' | 'ramp' | 'land' | 'slip' | 'bump' | 'near' | 'up' | 'win' | 'cold' } | { type: 'crash'; by: HazardKind } | { type: 'pickup'; hazard: LiveHazard };

export type MotoPhase = 'ride' | 'down' | 'won' | 'lost';

const approach = (v: number, to: number, step: number): number => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));

/** La lógica del nivel de la moto, sin dibujos: la maneja la escena y la juega un robot en las pruebas. */
export class MotoRun {
  x = 0;
  y: number = MOTO.lanes[2];
  z = 0;
  vz = 0;
  vy = 0;
  speed = 120;
  phase: MotoPhase = 'ride';
  /** Segundos que le quedan al pedido antes de enfriarse. */
  heat: number = MOTO.heat.total;
  time = 0;
  falls = 0;
  coins = 0;
  /** Lo que falta para levantarse, y para volver a poder chocar. */
  down = 0;
  safe = 0;
  slip = 0;
  /** El último sacudón o choque: hasta que pasa, no acelera. */
  readonly hazards: LiveHazard[];

  constructor(readonly course: Course) {
    this.hazards = course.hazards.map((h) => ({ ...h, awake: h.wake === 0, done: false }));
  }

  get progress(): number {
    return Math.min(1, this.x / this.course.length);
  }

  get airborne(): boolean {
    return this.z > 0 || this.vz > 0;
  }

  /** Para el ranking del especial: llegar, con cuánto calor, las monedas y sin golpes. */
  get score(): number {
    return Math.max(100, 1000 + Math.round(this.heat * 100) + this.coins * 25 - this.falls * 150);
  }

  get stars(): number {
    if (this.phase !== 'won') return 0;
    const quick = this.heat >= MOTO.stars.spare;
    return 1 + (quick ? 1 : 0) + (quick && this.falls <= MOTO.stars.falls ? 1 : 0);
  }

  step(dt: number, input: MotoInput): MotoEvent[] {
    const out: MotoEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    this.heat = Math.max(0, this.heat - dt);
    if (this.heat === 0) {
      this.phase = 'lost';
      return [{ type: 'cold' }];
    }
    this.moveHazards(dt);
    if (this.phase === 'down') {
      this.speed = approach(this.speed, 0, 500 * dt);
      this.x += this.speed * dt;
      this.down -= dt;
      if (this.down <= 0) {
        this.phase = 'ride';
        this.safe = MOTO.crash.safe;
        this.speed = cruiseAt(this.progress) * MOTO.crash.restart;
        out.push({ type: 'up' });
      }
      return out;
    }
    this.safe = Math.max(0, this.safe - dt);
    this.slip = Math.max(0, this.slip - dt);
    this.ride(dt, input, out);
    this.collide(out);
    if (this.phase === 'ride' && this.x >= this.course.length) {
      this.phase = 'won';
      out.push({ type: 'win' });
    }
    return out;
  }

  private ride(dt: number, input: MotoInput, out: MotoEvent[]): void {
    const slipping = this.slip > 0;
    const push = input.x > 0 ? 1 + (MOTO.gas - 1) * input.x : 1 + (1 - MOTO.brake) * input.x;
    // En el aire no se acelera ni se frena.
    if (!this.airborne) this.speed = approach(this.speed, cruiseAt(this.progress) * push * (slipping ? MOTO.slip.slow : 1), MOTO.accel * dt);
    const control = slipping ? MOTO.slip.control : this.airborne ? 0.7 : 1;
    this.vy = approach(this.vy, input.y * MOTO.steer * control, MOTO.steerAccel * dt);
    const { minY, maxY } = MOTO.road;
    this.y += this.vy * dt;
    if (this.y < minY || this.y > maxY) {
      this.y = Math.min(maxY, Math.max(minY, this.y));
      this.vy = 0;
    }
    if (input.jump && !this.airborne) {
      this.vz = MOTO.jump.v;
      out.push({ type: 'jump' });
    }
    if (this.airborne) {
      this.z += this.vz * dt - (MOTO.jump.gravity * dt * dt) / 2;
      this.vz -= MOTO.jump.gravity * dt;
      if (this.z <= 0 && this.vz < 0) {
        this.z = 0;
        this.vz = 0;
        out.push({ type: 'land' });
      }
    }
    this.x += this.speed * dt;
  }

  private moveHazards(dt: number): void {
    for (const h of this.hazards) {
      if (h.done) continue;
      if (!h.awake) {
        if (h.x - this.x > h.wake) continue;
        h.awake = true;
      }
      h.x += h.vx * dt;
      h.y += h.vy * dt;
    }
  }

  private collide(out: MotoEvent[]): void {
    const { half, ry } = MOTO.body;
    for (const h of this.hazards) {
      if (h.done || !h.awake) continue;
      const dx = Math.abs(h.x - this.x);
      const dy = Math.abs(h.y - this.y);
      if (h.x < this.x - 200) {
        h.done = true;
        continue;
      }
      if (dx > h.rx + half) continue;
      const pickup = PICKUPS.includes(h.kind);
      if (dy > h.ry + ry) {
        // Pasó finito al lado de un auto.
        if ((h.kind === 'auto' || h.kind === 'doble') && dy < h.ry + ry + 7 && dx < 6 && this.safe === 0) {
          h.done = h.kind === 'doble';
          out.push({ type: 'near' });
        }
        continue;
      }
      if (pickup) {
        h.done = true;
        if (h.kind === 'moneda') this.coins++;
        else this.heat = Math.min(MOTO.heat.total, this.heat + MOTO.heat.flame);
        out.push({ type: 'pickup', hazard: h });
      } else if (h.kind === 'rampa') {
        // Se sube si viene derecho por abajo, y la moto ya pasó la mitad.
        if (!this.airborne && this.x > h.x) {
          h.done = true;
          this.vz = MOTO.ramp.v;
          out.push({ type: 'ramp' });
        }
      } else if (this.safe > 0 || (h.low && this.z >= MOTO.clear)) continue;
      else if (h.kind === 'zanja' && dx > h.rx) continue;
      else if (HARD.includes(h.kind)) {
        h.done = h.low;
        this.phase = 'down';
        this.falls++;
        this.down = MOTO.crash.down;
        this.z = 0;
        this.vz = 0;
        this.vy = 0;
        // De la zanja sale por adelante; contra un auto, frena en seco.
        this.speed = h.low ? this.speed * 0.6 : 0;
        out.push({ type: 'crash', by: h.kind });
        return;
      } else if (h.kind === 'sorete') {
        h.done = true;
        this.slip = MOTO.slip.time;
        out.push({ type: 'slip' });
      } else {
        h.done = true;
        this.speed *= MOTO.bump.slow;
        out.push({ type: 'bump' });
      }
    }
  }
}
