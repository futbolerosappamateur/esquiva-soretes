import { RNG } from '../core/rng';
import { SENALES, waitFor, type Kind } from './senalesTuning';

export interface SenalesInput {
  /** El cambio que se elige con las flechas (null: ninguno nuevo). */
  pick: number | null;
  press: boolean;
}
export interface Order {
  id: number;
  /** El andén al que va (0 a 3, de arriba para abajo). */
  platform: number;
  kind: Kind;
  speed: number;
  cars: number;
  coins: number;
}
export interface Train extends Order {
  /** Lo que anduvo la trompa. */
  head: number;
  /** Para dónde lo mandó cada cambio (null: todavía no pasó). */
  first: number | null;
  second: number | null;
  done: boolean;
}
export interface SenalesPigeon {
  at: number;
  left: number;
  /** Lo que le queda de vuelo, cuando ya se espantó. */
  flying: number;
}
export type SenalesEvent =
  | { type: 'pick' | 'toggle' | 'blocked' | 'shoo' | 'pigeon'; at: number }
  | { type: 'enter' | 'route'; train: Train }
  | { type: 'right' | 'wrong'; train: Train; platform: number }
  | { type: 'win' | 'lose' };

interface Point {
  x: number;
  y: number;
}
const { entry, switches, stops } = SENALES;

/** Una curva suave de un punto a otro, que sale y llega derecha. */
function bend(a: Point, b: Point, n = 24): Point[] {
  const k = (b.x - a.x) * 0.5;
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 1) / n;
    const u = 1 - t;
    return { x: u * u * u * a.x + 3 * u * u * t * (a.x + k) + 3 * u * t * t * (b.x - k) + t * t * t * b.x, y: u * u * a.y * (u + 3 * t) + t * t * b.y * (t + 3 * u) };
  });
}
const PATHS = stops.map((stop, p) => {
  const s = switches[p < 2 ? 1 : 2];
  const pts: Point[] = [entry, switches[0], ...bend(switches[0], s), ...bend(s, stop), { x: 700, y: stop.y }];
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { pts, at };
});
/** A qué distancia de la entrada están el primer cambio, el segundo y el andén. */
export const REACH = PATHS.map(({ at }) => ({ first: at[1], second: at[25], stop: at[49] }));

/** El punto del recorrido del andén `p` a la distancia `d`, y para dónde mira. */
export function pointAt(p: number, d: number): Point & { angle: number } {
  const { pts, at } = PATHS[p];
  let i = 1;
  while (i < at.length - 1 && at[i] < d) i++;
  const [a, b] = [pts[i - 1], pts[i]];
  const t = (d - at[i - 1]) / (at[i] - at[i - 1]);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: Math.atan2(b.y - a.y, b.x - a.x) };
}
/** El recorrido que sigue un tren: el que le marcaron los cambios que ya pasó. */
export const pathOf = (t: Train): number => (t.first ?? 0) * 2 + (t.second ?? 0);
export const lengthOf = (t: Order): number => t.cars * SENALES.car;

/**
 * La cabina de señales: los trenes entran por una sola vía y tres cambios los
 * reparten en cuatro andenes. Hay que dejar cada cambio listo antes de que
 * llegue el tren: con uno encima, no se mueve.
 */
export class SenalesRun {
  phase: 'work' | 'won' | 'lost' = 'work';
  time = 0;
  /** Para dónde manda cada cambio: 0, arriba; 1, abajo. */
  set = [0, 1, 0];
  picked = 0;
  trains: Train[] = [];
  /** Los que faltan entrar. */
  queue: Order[];
  pigeon: SenalesPigeon | null = null;
  right = 0;
  wrong = 0;
  streak = 0;
  coins = 0;
  private readonly rng: RNG;
  private nextIn = 0.6;
  private pigeonIn: number;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.queue = this.plan();
    this.pigeonIn = this.between(SENALES.pigeon.every);
  }

  get lives(): number {
    return SENALES.lives - this.wrong;
  }

  get score(): number {
    const { score } = SENALES;
    return this.right * score.train + (this.phase === 'won' ? score.win + this.lives * score.life : 0);
  }

  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.wrong <= SENALES.stars.three ? 3 : this.wrong <= SENALES.stars.two ? 2 : 1;
  }

  /** El tren que está pisando el cambio, si hay. */
  over(at: number): Train | null {
    const { before, after } = SENALES.points;
    return this.trains.find((t) => {
      if (at > 0 && t.first !== null && t.first !== at - 1) return false;
      const reach = REACH[pathOf(t)][at === 0 ? 'first' : 'second'];
      return t.head > reach - before && t.head - lengthOf(t) < reach + after;
    }) ?? null;
  }

  step(dt: number, input: SenalesInput): SenalesEvent[] {
    const events: SenalesEvent[] = [];
    if (this.phase !== 'work') return events;
    this.time += dt;
    if (input.pick !== null && input.pick !== this.picked) {
      this.picked = input.pick;
      events.push({ type: 'pick', at: this.picked });
    }
    if (input.press) events.push(this.pull(this.picked));
    this.stepPigeon(dt, events);
    this.enter(dt, events);
    for (const t of this.trains) this.move(t, dt, events);
    this.trains = this.trains.filter((t) => t.head - lengthOf(t) < REACH[pathOf(t)].stop + 130);
    if (this.wrong >= SENALES.lives) {
      this.phase = 'lost';
      events.push({ type: 'lose' });
    } else if (this.right + this.wrong >= SENALES.trains) {
      this.phase = 'won';
      events.push({ type: 'win' });
    }
    return events;
  }

  private pull(at: number): SenalesEvent {
    if (this.pigeon?.at === at && this.pigeon.flying === 0) {
      this.pigeon.flying = SENALES.pigeon.fly;
      return { type: 'shoo', at };
    }
    if (this.over(at)) return { type: 'blocked', at };
    this.set[at] = 1 - this.set[at];
    return { type: 'toggle', at };
  }

  private move(t: Train, dt: number, events: SenalesEvent[]): void {
    t.head += t.speed * dt;
    if (t.first === null && t.head >= REACH[0].first) {
      t.first = this.set[0];
      events.push({ type: 'route', train: t });
    }
    if (t.first !== null && t.second === null && t.head >= REACH[pathOf(t)].second) {
      t.second = this.set[1 + t.first];
      events.push({ type: 'route', train: t });
    }
    if (t.done || t.second === null || t.head < REACH[pathOf(t)].stop) return;
    t.done = true;
    const platform = pathOf(t);
    if (platform === t.platform) {
      this.right++;
      this.streak++;
      this.coins += t.coins;
      events.push({ type: 'right', train: t, platform });
    } else {
      this.wrong++;
      this.streak = 0;
      events.push({ type: 'wrong', train: t, platform });
    }
  }

  private enter(dt: number, events: SenalesEvent[]): void {
    this.nextIn -= dt;
    if (this.nextIn > 0 || !this.queue.length || !this.clear(this.queue[0])) return;
    const train: Train = { ...this.queue.shift()!, head: 0, first: null, second: null, done: false };
    this.trains.push(train);
    this.nextIn = waitFor(SENALES.trains - this.queue.length);
    events.push({ type: 'enter', train });
  }

  /** ¿Entra sin alcanzar al de adelante, y dando tiempo de mover cada cambio? */
  private clear(o: Order): boolean {
    const last = this.trains[this.trains.length - 1];
    if (!last) return true;
    const reach = REACH[o.platform];
    return [reach.first, reach.second, reach.stop].every((d) => {
      const leaves = (d + lengthOf(last) - last.head) / last.speed;
      return leaves < 0 || d / o.speed - leaves >= SENALES.gap;
    });
  }

  private stepPigeon(dt: number, events: SenalesEvent[]): void {
    const { pigeon } = this;
    if (pigeon) {
      if (pigeon.flying > 0) pigeon.flying = Math.max(0, pigeon.flying - dt);
      else pigeon.left -= dt;
      // Se va cuando la espantan, cuando se aburre o cuando le pasa un tren.
      if (pigeon.left <= 0 && pigeon.flying === 0) pigeon.flying = SENALES.pigeon.fly;
      else if (pigeon.flying === 0 && this.over(pigeon.at)) Object.assign(pigeon, { flying: SENALES.pigeon.fly, left: 0 });
      else if (pigeon.flying > 0) pigeon.left = 0;
      if (pigeon.flying > 0 && pigeon.flying <= dt) this.pigeon = null;
      return;
    }
    if (SENALES.trains - this.queue.length < SENALES.pigeon.from || !this.queue.length) return;
    this.pigeonIn -= dt;
    if (this.pigeonIn > 0) return;
    const at = this.rng.int(0, 2);
    if (this.over(at)) return;
    this.pigeonIn = this.between(SENALES.pigeon.every);
    this.pigeon = { at, left: SENALES.pigeon.stay, flying: 0 };
    events.push({ type: 'pigeon', at });
  }

  private plan(): Order[] {
    const { trains, express, freight, kinds } = SENALES;
    const special = new Map<number, Kind>();
    const place = (kind: Kind, { count, from }: { count: number; from: number }) => {
      // Repartidos: uno en cada tramo, y nunca dos especiales en el mismo lugar.
      const span = (trains - from) / count;
      for (let k = 0; k < count; k++) {
        let i = 0;
        do i = Math.floor(from + (k + this.rng.next()) * span); while (special.has(i));
        special.set(i, kind);
      }
    };
    place('expreso', express);
    place('carguero', freight);
    let before = -1;
    let twice = false;
    return Array.from({ length: trains }, (_, id) => {
      // A lo sumo dos seguidos al mismo andén.
      let platform = this.rng.int(0, stops.length - 1);
      while (platform === before && twice) platform = this.rng.int(0, stops.length - 1);
      twice = platform === before;
      before = platform;
      const kind = special.get(id) ?? 'comun';
      const { speed, cars, coins } = kinds[kind];
      const k = id / (trains - 1);
      return { id, platform, kind, cars, coins, speed: speed[0] + (speed[1] - speed[0]) * k };
    });
  }

  private between([a, b]: readonly [number, number] | readonly number[]): number {
    return a + (b - a) * this.rng.next();
  }
}
