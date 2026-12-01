import type { RNG } from '../../core/rng';
import { TRAFFIC_TUNING, type LaneDef } from '../../data/traffic';

/**
 * Tránsito de la calle que corre junto a la vereda, sin gráficos (se prueba
 * sin Phaser). Dos carriles con sentidos opuestos; todos los autos circulan
 * (no hay estacionados).
 *
 * Sólo se simula una ventana alrededor de la cámara: los autos entran por el
 * borde de donde vienen (fuera de la pantalla), y cuando la cámara avanza, en
 * la calle que se descubre también aparecen los que ya venían circulando.
 * Salen por cualquier lado y desaparecen lejos de la pantalla. La cantidad
 * sigue un ritmo con ratos tranquilos y ratos con varios autos seguidos.
 *
 * En las esquinas con semáforo frenan antes de la calle que cruza y esperan si
 * los autos de la transversal todavía ocupan su carril.
 */

/** Luz para los autos de esta calle. */
export type MainSignal = 'green' | 'yellow' | 'red';

/** Una esquina por la que pasa la calle: la calzada de la transversal (x0 a x1) y su semáforo. */
export interface StreetIntersection {
  x0: number;
  x1: number;
  /** null: sin semáforo (se pasa de largo). */
  signal(): MainSignal | null;
  /** ¿Hay autos de la transversal ocupando esta franja de profundidad (y)? */
  crossBusy(y0: number, y1: number): boolean;
}

/** Lo que el tránsito necesita saber de un modelo para hacerlo circular. */
export interface StreetCarSpec {
  modelId: string;
  /** Largo (unidades): la distancia entre autos se mide de paragolpes a paragolpes. */
  length: number;
  /** Multiplicador de velocidad del tipo de auto. */
  speedFactor: number;
}

export interface StreetCar {
  id: number;
  modelId: string;
  lane: number;
  dir: 1 | -1;
  /** Centro del auto (x del mundo). */
  x: number;
  length: number;
  speed: number;
  cruise: number;
  /** Aceleración suavizada (para inclinar la carrocería al frenar y al arrancar). */
  accel: number;
  /** Distancia recorrida (para hacer girar las ruedas y el traqueteo). */
  odometer: number;
  /** Segundos que lleva parado. */
  stopped: number;
  /** Acontecimiento especial: no frena en las esquinas (sólo sale con el camino libre). */
  special: boolean;
  /** Esquina en la que ya se metió (o que decidió cruzar con el amarillo): no frena ahí. */
  committed: StreetIntersection | null;
  decided: StreetIntersection | null;
}

export interface StreetTrafficOptions {
  lanes: LaneDef[];
  /** Multiplicador de la cantidad de autos (barrio × nivel × ambientación). */
  density: number;
  rng: RNG;
  /** Elige el modelo del próximo auto de un carril (null: ninguno disponible todavía). */
  pickModel(lane: number): StreetCarSpec | null;
  intersections: StreetIntersection[];
  /** Prueba de dos autos: exactamente uno por carril, sin tránsito al azar. */
  testPair?: boolean;
}

/** Franja de profundidad que ocupa un auto de un carril (para no chocar con los de la transversal). */
export function laneBand(lane: LaneDef): [number, number] {
  return [lane.baseY - 18, lane.baseY + 2];
}

export class StreetTraffic {
  readonly cars: StreetCar[] = [];
  /** Carriles reservados por un acontecimiento especial: no entra nadie más. */
  readonly reserved = new Set<number>();
  /** Modelo pedido para el próximo auto de un carril (la Kombi), con su velocidad si la trae. */
  private readonly queued = new Map<number, { modelId: string; cruise?: number }>();
  private readonly rhythm: { busy: boolean; left: number }[];
  private readonly testWait: number[];
  private prevLeft: number | null = null;
  private nextId = 1;

  constructor(private readonly opts: StreetTrafficOptions) {
    const t = TRAFFIC_TUNING.rhythm;
    this.rhythm = opts.lanes.map(() => {
      const busy = opts.rng.chance(0.45);
      const [a, b] = busy ? t.busy.duration : t.calm.duration;
      return { busy, left: opts.rng.range(a, b) };
    });
    this.testWait = opts.lanes.map((_, i) => 0.4 + i * 1.1);
  }

  get lanes(): LaneDef[] {
    return this.opts.lanes;
  }

  /** Autos por segundo que entran por un carril ahora (según el ritmo). */
  rate(lane: number): number {
    const t = TRAFFIC_TUNING;
    const r = this.rhythm[lane];
    return t.baseRate * this.opts.density * (r.busy ? t.rhythm.busy.factor : t.rhythm.calm.factor);
  }

  private get meanSpeed(): number {
    const [a, b] = TRAFFIC_TUNING.speed;
    return (a + b) / 2;
  }

  /** Al empezar el nivel la calle ya tiene autos circulando (según el ritmo de cada carril). */
  populate(left: number, right: number): void {
    if (this.opts.testPair) return;
    const t = TRAFFIC_TUNING;
    const x0 = left - t.spawnMargin;
    const x1 = right + t.spawnMargin;
    this.opts.lanes.forEach((_, lane) => {
      const perUnit = this.rate(lane) / this.meanSpeed;
      let x = x0 + this.expGap(perUnit);
      while (x < x1) {
        this.trySpawn(lane, x, false);
        x += this.expGap(perUnit);
      }
    });
    this.prevLeft = left;
  }

  /** Separación al azar entre autos (distribución exponencial: grupos y huecos naturales). */
  private expGap(perUnit: number): number {
    return -Math.log(1 - this.opts.rng.next() * 0.999) / Math.max(1e-6, perUnit);
  }

  /** ¿No hay ningún auto en ese tramo del carril? */
  laneClear(lane: number, x0: number, x1: number): boolean {
    return !this.cars.some((c) => c.lane === lane && c.x + c.length / 2 > x0 && c.x - c.length / 2 < x1);
  }

  /** El próximo auto que entre por ese carril será de este modelo (y, si se indica, irá a esa velocidad). */
  queueModel(lane: number, modelId: string, cruise?: number): void {
    this.queued.set(lane, { modelId, cruise });
  }

  isQueued(lane: number): boolean {
    return this.queued.has(lane);
  }

  /** Mete un auto de un acontecimiento especial (quien lo llama ya revisó que el camino esté libre). */
  injectSpecial(spec: StreetCarSpec, lane: number, x: number, speed: number, cruise = speed): StreetCar {
    const car = this.makeCar(spec, lane, x, cruise);
    car.speed = speed;
    car.special = true;
    this.cars.push(car);
    return car;
  }

  remove(car: StreetCar): void {
    const i = this.cars.indexOf(car);
    if (i >= 0) this.cars.splice(i, 1);
  }

  private makeCar(spec: StreetCarSpec, lane: number, x: number, cruise?: number): StreetCar {
    const [a, b] = TRAFFIC_TUNING.speed;
    const c = cruise ?? this.opts.rng.range(a, b) * spec.speedFactor;
    return {
      id: this.nextId++,
      modelId: spec.modelId,
      lane,
      dir: this.opts.lanes[lane].dir,
      x,
      length: spec.length,
      speed: c,
      cruise: c,
      accel: 0,
      odometer: this.opts.rng.range(0, 1000),
      stopped: 0,
      special: false,
      committed: null,
      decided: null,
    };
  }

  /**
   * Intenta poner un auto con centro aproximado en x. `entering`: entra por el
   * borde de donde viene (si el de adelante está muy cerca, espera).
   */
  private trySpawn(lane: number, x: number, entering: boolean, picked?: StreetCarSpec | null): StreetCar | null {
    if (this.reserved.has(lane)) return null;
    const queued = this.queued.get(lane);
    const spec = queued ? (this.specLookup?.(queued.modelId) ?? null) : (picked ?? this.opts.pickModel(lane));
    if (!spec) return null;
    const half = spec.length / 2;
    const gap = TRAFFIC_TUNING.minGap + 24;
    for (const c of this.cars) {
      if (c.lane !== lane) continue;
      if (Math.abs(c.x - x) < half + c.length / 2 + gap) return null;
    }
    const car = this.makeCar(spec, lane, x, queued?.cruise);
    if (entering) {
      // Si el de adelante va más despacio (o está parado), entra a su ritmo.
      const ahead = this.leaderOf(car);
      if (ahead) car.speed = Math.min(car.cruise, ahead.speed + 15);
    }
    if (queued) this.queued.delete(lane);
    this.cars.push(car);
    return car;
  }

  /** Para pedir modelos por nombre (la Kombi): lo completa quien arma el tránsito. */
  specLookup?: (modelId: string) => StreetCarSpec | null;

  private leaderOf(car: StreetCar): StreetCar | null {
    let best: StreetCar | null = null;
    const s = car.dir * car.x;
    for (const c of this.cars) {
      if (c === car || c.lane !== car.lane) continue;
      const cs = c.dir * c.x;
      if (cs > s && (!best || cs < best.dir * best.x)) best = c;
    }
    return best;
  }

  update(dt: number, left: number, right: number): void {
    const t = TRAFFIC_TUNING;
    const rng = this.opts.rng;
    const moved = this.prevLeft === null ? 0 : Math.max(0, left - this.prevLeft);
    this.prevLeft = left;

    // 1) Ritmo de cada carril.
    this.rhythm.forEach((r) => {
      r.left -= dt;
      if (r.left > 0) return;
      r.busy = !r.busy;
      const [a, b] = r.busy ? t.rhythm.busy.duration : t.rhythm.calm.duration;
      r.left = rng.range(a, b);
    });

    // 2) Autos nuevos.
    this.opts.lanes.forEach((_, i) => {
      if (this.opts.testPair) {
        if (this.cars.some((c) => c.lane === i)) return;
        this.testWait[i] -= dt;
        if (this.testWait[i] > 0) return;
        this.testWait[i] = 0.8;
        this.spawnAtEntry(i, left, right);
        return;
      }
      // Por el borde de donde vienen (o por el que la cámara deja atrás, si van más rápido que ella).
      if (rng.chance(this.rate(i) * dt) || this.queued.has(i)) this.spawnAtEntry(i, left, right);
      // En la calle que se descubre al avanzar: los que ya venían circulando por ahí.
      if (moved > 0 && !this.queued.has(i) && rng.chance((this.rate(i) / this.meanSpeed) * moved)) {
        const spec = this.opts.pickModel(i);
        if (spec) this.trySpawn(i, right + t.spawnMargin * 0.4 + spec.length / 2 + rng.range(0, moved), false, spec);
      }
    });

    // 3) Movimiento, carril por carril, del de adelante al de atrás.
    this.opts.lanes.forEach((lane, i) => this.drive(dt, lane, i));

    // 4) Los que quedaron lejos de la pantalla se van.
    for (let k = this.cars.length - 1; k >= 0; k--) {
      const c = this.cars[k];
      if (c.x + c.length / 2 < left - t.despawnMargin || c.x - c.length / 2 > right + t.despawnMargin) this.cars.splice(k, 1);
    }
  }

  /** Entra un auto por el borde de donde viene ese carril (fuera de la pantalla). */
  private spawnAtEntry(i: number, left: number, right: number): void {
    if (this.reserved.has(i)) return;
    const lane = this.opts.lanes[i];
    const m = TRAFFIC_TUNING.spawnMargin;
    const queued = this.queued.get(i);
    const spec = queued ? (this.specLookup?.(queued.modelId) ?? null) : this.opts.pickModel(i);
    if (!spec) return;
    // Con el paragolpes de adelante fuera de la pantalla.
    const x = lane.dir === 1 ? left - m * 0.4 - spec.length / 2 : right + m * 0.4 + spec.length / 2;
    this.trySpawn(i, x, true, spec);
  }

  private drive(dt: number, lane: LaneDef, i: number): void {
    const t = TRAFFIC_TUNING;
    const dir = lane.dir;
    const [y0, y1] = laneBand(lane);
    const inLane = this.cars.filter((c) => c.lane === i).sort((a, b) => b.dir * b.x - a.dir * a.x);
    let leader: StreetCar | null = null;
    /**
     * Dónde va a terminar parado el paragolpes del próximo auto si la fila de
     * adelante frena (en un semáforo): Infinity si nadie va a frenar.
     */
    let queueFront = Infinity;
    for (const car of inLane) {
      const s = dir * car.x;
      const front = s + car.length / 2;
      let desired = car.cruise;
      if (leader) {
        const gap = dir * leader.x - leader.length / 2 - front;
        desired = Math.min(desired, Math.max(0, (gap - t.minGap) / t.headway));
      }

      // La próxima esquina con semáforo.
      let stopAt: number | null = null;
      if (!car.special) {
        const inter = this.nextIntersection(car, front);
        if (inter) {
          const stopS = dir === 1 ? inter.x0 - t.stopMargin : -(inter.x1 + t.stopMargin);
          const dist = stopS - front;
          const signal = inter.signal();
          if (signal === 'green' && car.decided === inter) car.decided = null;
          if (car.committed !== inter && signal !== null) {
            // Amarillo (o un rojo de golpe, cuando el semáforo se sincroniza con la llegada del
            // pibe): si ya no llega a frenar sin clavarse, pasa. Si no, frena.
            if (signal !== 'green' && car.decided !== inter) {
              car.decided = inter;
              const brake = (car.speed * car.speed) / (2 * t.decel);
              if (brake > dist + 1) car.committed = inter;
            }
            const busy = inter.crossBusy(y0, y1);
            // No se bloquea la esquina: si la fila de adelante lo dejaría parado adentro, espera antes.
            const exitS = dir === 1 ? inter.x1 : -inter.x0;
            const blocked = dist > -0.5 && queueFront - car.length < exitS + 0.5;
            const mustStop = car.committed !== inter && (signal === 'red' || signal === 'yellow' || busy || blocked);
            if (mustStop && dist > -0.5) {
              stopAt = stopS;
              desired = Math.min(desired, Math.sqrt(2 * t.decel * Math.max(0, dist - 0.5)));
            } else if (!mustStop && dist < 0) {
              // Ya está entrando a la calle que cruza: termina de pasar aunque cambie la luz.
              car.committed = inter;
            }
          }
        }
      }
      // Dónde va a quedar parado (por un semáforo más adelante o por la fila), para el que viene atrás.
      const willStop = Math.min(stopAt ?? (car.special ? Infinity : this.firstStopAhead(car, front, y0, y1)), queueFront);
      queueFront = willStop === Infinity ? Infinity : willStop - car.length - t.minGap;

      const before = car.speed;
      if (desired > car.speed) car.speed = Math.min(desired, car.speed + t.accel * dt);
      else car.speed = Math.max(desired, car.speed - t.hardDecel * dt);
      let ns = s + car.speed * dt;
      // Restricciones duras: nunca pasar la línea en rojo ni meterse en el de adelante.
      if (stopAt !== null && ns + car.length / 2 > stopAt) {
        ns = Math.max(s, stopAt - car.length / 2);
        car.speed = 0;
      }
      if (leader) {
        const limit = dir * leader.x - leader.length / 2 - t.minGap * 0.5 - car.length / 2;
        if (ns > limit) {
          ns = Math.max(s, limit);
          car.speed = Math.min(car.speed, leader.speed);
        }
      }
      const real = (ns - s) / Math.max(dt, 1e-6);
      car.x = dir * ns;
      car.odometer += Math.abs(ns - s);
      const a = (real - before) / Math.max(dt, 1e-6);
      car.accel += (a - car.accel) * (1 - Math.exp(-dt * 6));
      car.stopped = car.speed < 1 ? car.stopped + dt : 0;
      leader = car;
    }
  }

  /**
   * Línea de frenado de la primera esquina de más adelante en la que este auto
   * va a tener que frenar (Infinity si tiene todo en verde): sirve para saber
   * dónde va a terminar la fila, aunque el auto todavía esté cruzando otra esquina.
   */
  private firstStopAhead(car: StreetCar, front: number, y0: number, y1: number): number {
    let best = Infinity;
    for (const inter of this.opts.intersections) {
      if (inter === car.committed) continue;
      const stopS = car.dir === 1 ? inter.x0 - TRAFFIC_TUNING.stopMargin : -(inter.x1 + TRAFFIC_TUNING.stopMargin);
      if (stopS < front - 0.5 || stopS >= best) continue;
      const signal = inter.signal();
      if (signal === null || (signal === 'green' && !inter.crossBusy(y0, y1))) continue;
      best = stopS;
    }
    return best;
  }

  /** Primera esquina con semáforo que el auto todavía no pasó. */
  private nextIntersection(car: StreetCar, front: number): StreetIntersection | null {
    let best: StreetIntersection | null = null;
    let bestS = Infinity;
    for (const inter of this.opts.intersections) {
      // Coordenada (en el sentido de circulación) de la línea de frenado y del final de la calzada.
      const stopS = car.dir === 1 ? inter.x0 - TRAFFIC_TUNING.stopMargin : -(inter.x1 + TRAFFIC_TUNING.stopMargin);
      const exitS = car.dir === 1 ? inter.x1 : -inter.x0;
      // Ya la cruzó entera: no cuenta.
      if (front - car.length > exitS) continue;
      if (stopS < bestS && front - car.length <= exitS) {
        bestS = stopS;
        best = inter;
      }
    }
    if (best && car.committed && car.committed !== best) car.committed = null;
    return best;
  }
}
