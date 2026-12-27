import { RNG } from '../core/rng';
import { RULE } from './rulemanesTuning';

export interface RuleSpot {
  x: number;
  /** Altura sobre el pasto. */
  z: number;
}
export type RuleEvent =
  | { type: 'takeoff' | 'hop' | 'win' | 'late' }
  | { type: 'land'; quality: 'perfect' | 'soft' | 'hard'; air: number }
  | { type: 'coin' | 'poop'; id: number }
  /** Un rival cruzó la llegada. */
  | { type: 'rival'; place: number }
  | { type: 'pass'; rival: number; ahead: boolean };

/** La barranca: subidas y bajadas suaves, que en total van para abajo. La altura crece para arriba. */
export class Hills {
  private readonly nodes: { x: number; y: number }[];

  constructor(rng: RNG) {
    const { flat, half, high, drop } = RULE.hills;
    this.nodes = [{ x: -600, y: 0 }, { x: flat, y: 0 }];
    let x: number = flat;
    for (let up = false; x < RULE.length - 260; up = !up) {
      x += rng.range(half[0], half[1]);
      this.nodes.push({ x, y: -(x - flat) * drop + (up ? 1 : -1) * rng.range(high[0], high[1]) });
    }
    const y = -(x + 200 - flat) * drop;
    this.nodes.push({ x: x + 200, y }, { x: RULE.length + 1500, y });
  }

  /** Las crestas y los valles de verdad (sin las puntas llanas). */
  get turns(): readonly { x: number; y: number }[] {
    return this.nodes.slice(2, -2);
  }
  private segment(x: number): [{ x: number; y: number }, { x: number; y: number }] {
    const { nodes } = this;
    let i = 1;
    while (i < nodes.length - 1 && nodes[i].x < x) i++;
    return [nodes[i - 1], nodes[i]];
  }
  height(x: number): number {
    const [a, b] = this.segment(x);
    const t = Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x)));
    return a.y + ((b.y - a.y) * (1 - Math.cos(Math.PI * t))) / 2;
  }
  slope(x: number): number {
    const [a, b] = this.segment(x);
    const t = Math.min(1, Math.max(0, (x - a.x) / (b.x - a.x)));
    return ((b.y - a.y) * Math.PI * Math.sin(Math.PI * t)) / (2 * (b.x - a.x));
  }
}

/**
 * La carrera de carritos de rulemanes: bajar la barranca con un solo botón.
 * Haciendo peso en las bajadas se agarra velocidad; al soltar, el carrito salta,
 * y viniendo rápido vuela. Caer en bajada conserva la velocidad; en subida, la clava.
 */
export class RulemanesRun {
  phase: 'race' | 'won' | 'lost' = 'race';
  time = 0;
  coins = 0;
  x: number = RULE.start;
  y: number;
  vx: number = RULE.speed.min;
  vy = 0;
  grounded = true;
  air = 0;
  hold = false;
  /** Hace cuánto que viene haciendo peso. */
  charge = 0;
  /** Lo que falta para que la rueda se limpie. */
  sticky = 0;
  poopsHit = 0;
  perfects = 0;
  readonly hills: Hills;
  readonly coinSpots: readonly RuleSpot[];
  readonly poops: readonly RuleSpot[];
  readonly taken = new Set<number>();
  readonly stepped = new Set<number>();
  private readonly wobble: number[];
  private arrived = 0;
  private ahead: boolean[] = RULE.rivals.map(() => false);

  constructor(seed: number) {
    const rng = new RNG(seed);
    this.hills = new Hills(rng);
    this.y = this.hills.height(this.x);
    this.wobble = RULE.rivals.map(() => rng.range(0, 6));
    const { turns } = this.hills;
    const poops: RuleSpot[] = [];
    // Los soretes, un poco antes de las crestas: quien viene rápido les pasa por arriba.
    for (let i = 3; i < turns.length - 1; i += 2 * rng.int(RULE.poop.every[0] - 1, RULE.poop.every[1] - 1)) poops.push({ x: turns[i].x + rng.range(RULE.poop.at[0], RULE.poop.at[1]), z: 0 });
    this.poops = poops;
    // Las monedas, de a tres: en el fondo de un valle o en el aire, después de una cresta.
    const groups = RULE.coins / 3;
    this.coinSpots = Array.from({ length: groups }, (_, g) => {
      const i = 2 + Math.floor((g * (turns.length - 4)) / groups);
      const high = i % 2 === 1;
      return [-1, 0, 1].map((k) => ({ x: turns[i].x + (high ? 46 : 0) + k * 24, z: high ? 42 - 6 * k * k : 10 }));
    }).flat();
  }

  get speed(): number {
    return Math.hypot(this.vx, this.vy);
  }
  /** Lo que se inclina el carrito (radianes, positivo subiendo). */
  get tilt(): number {
    return this.grounded ? Math.atan(this.hills.slope(this.x)) : Math.atan2(this.vy, this.vx) * 0.7;
  }
  get high(): number {
    return this.y - this.hills.height(this.x);
  }
  rivalX(i: number, time = this.time): number {
    const T = RULE.rivals[i];
    const u = Math.min(1.12, time / T);
    // Arrancan despacio, se apuran y aflojan un poco, cada cual a su ritmo.
    const w = Math.sin(u * 17 + this.wobble[i]) - Math.sin(this.wobble[i]) * (1 - u) - Math.sin(17 + this.wobble[i]) * u;
    return RULE.start + 14 * (i + 1) * (1 - Math.min(1, u * 8)) + (RULE.length - RULE.start) * (u - 0.012 * Math.sin(Math.PI * Math.min(1, u))) + 46 * w * Math.sin(Math.PI * Math.min(1, u));
  }
  /** En qué puesto va (1 es primero). */
  get place(): number {
    if (this.phase === 'won') return 1 + this.arrived;
    return 1 + RULE.rivals.filter((_, i) => this.rivalX(i) > this.x).length;
  }
  get stars(): number {
    return this.phase === 'won' ? Math.max(1, 4 - this.place) : 0;
  }
  get left(): number {
    return Math.max(0, RULE.rivals[RULE.rivals.length - 1] - this.time);
  }
  get score(): number {
    return RULE.points.arrive + Math.floor(this.left * RULE.points.second) + this.coins * 25;
  }

  step(dt: number, input: { hold: boolean }): RuleEvent[] {
    const out: RuleEvent[] = [];
    if (this.phase !== 'race') return out;
    this.time += dt;
    this.sticky = Math.max(0, this.sticky - dt);
    if (this.hold && !input.hold && this.grounded && this.charge >= RULE.hop.charge) {
      this.grounded = false;
      this.air = 0;
      this.vy += RULE.hop.up;
      out.push({ type: 'hop' });
    }
    this.hold = input.hold;
    this.charge = this.hold ? this.charge + dt : 0;
    this.move(dt, out);
    this.touch(out);
    if (this.x >= RULE.length) {
      this.phase = 'won';
      out.push({ type: 'win' });
      return out;
    }
    RULE.rivals.forEach((T, i) => {
      if (this.arrived === i && this.time >= T) out.push({ type: 'rival', place: ++this.arrived });
      const ahead = this.x > this.rivalX(i) + (this.ahead[i] ? -12 : 12);
      if (ahead !== this.ahead[i] && this.time > 2) out.push({ type: 'pass', rival: i, ahead });
      this.ahead[i] = ahead;
    });
    if (this.arrived === RULE.rivals.length) {
      this.phase = 'lost';
      out.push({ type: 'late' });
    }
    return out;
  }

  private move(dt: number, out: RuleEvent[]): void {
    const { speed, landing } = RULE;
    const g = RULE.gravity * (this.hold ? RULE.weight : 1);
    const { hills } = this;
    if (this.grounded) {
      // Sobre el pasto sólo empuja la pendiente.
      const m = hills.slope(this.x);
      const k = Math.hypot(1, m);
      let v = this.vx * k;
      v += ((-g * m) / k) * dt;
      v *= Math.exp(-(this.sticky > 0 ? RULE.poop.stickyDrag : RULE.drag) * dt);
      if (v < speed.min) v = Math.min(speed.min, v + speed.push * 5 * dt);
      v = Math.min(speed.max, Math.max(24, v));
      this.vx = v / k;
      this.vy = this.vx * m;
      this.x += this.vx * dt;
      // ¿El piso se va para abajo más rápido de lo que cae?
      const ground = hills.height(this.x);
      const fall = this.y + this.vy * dt - 0.5 * g * dt * dt;
      if (fall > ground + 0.02 && !this.hold) {
        this.grounded = false;
        this.air = 0;
        this.y = fall;
        this.vy -= g * dt;
        out.push({ type: 'takeoff' });
      } else this.y = ground;
      return;
    }
    this.air += dt;
    this.vy -= g * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const ground = hills.height(this.x);
    if (this.y > ground) return;
    this.y = ground;
    this.grounded = true;
    const m = hills.slope(this.x);
    const k = Math.hypot(1, m);
    // Lo que va para el lado del piso queda; del resto, que es el golpe, se perdona una parte.
    const straight = (this.vx + this.vy * m) / k;
    const bump = Math.abs(-this.vx * m + this.vy) / k;
    const quality = bump > landing.hard ? 'hard' : bump < landing.soft && this.air > landing.air && m < 0 ? 'perfect' : 'soft';
    const along = straight + (quality === 'hard' ? 0 : Math.max(0, this.speed - straight) * landing.forgive);
    const v = Math.min(speed.max, Math.max(24, along) * (quality === 'hard' ? 0.8 : 1) + (quality === 'perfect' ? landing.boost : 0));
    if (quality === 'perfect') this.perfects++;
    this.vx = v / k;
    this.vy = this.vx * m;
    if (this.air > 0.12) out.push({ type: 'land', quality, air: this.air });
  }

  private touch(out: RuleEvent[]): void {
    const { poop } = RULE;
    this.coinSpots.forEach((c, id) => {
      if (this.taken.has(id) || Math.abs(c.x - this.x) > 14 || Math.abs(c.z - this.high - 10) > 17) return;
      this.taken.add(id);
      this.coins++;
      out.push({ type: 'coin', id });
    });
    this.poops.forEach((p, id) => {
      if (this.stepped.has(id) || Math.abs(p.x - this.x) > poop.reach || this.high > poop.high) return;
      this.stepped.add(id);
      this.poopsHit++;
      this.sticky = poop.sticky;
      this.vx *= poop.keep;
      this.vy *= poop.keep;
      out.push({ type: 'poop', id });
    });
  }
}
