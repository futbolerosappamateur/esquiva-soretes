import { RNG } from '../core/rng';
import { BUTTONS, isOpen, MANIQUIES } from './maniquiesTuning';

/** Derecha, abajo, izquierda y arriba. */
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
export interface ManiquiesInput {
  /** Para dónde quiere ir (índice de DIRS; null: sigue como venía). */
  dir: number | null;
  sprint: boolean;
}
/** Alguien que anda por los pasillos: va del casillero (c, r) al de al lado, `t` de 0 a 1. */
export interface Walker {
  c: number;
  r: number;
  dir: number;
  t: number;
}
export interface Mannequin extends Walker {
  id: number;
  /** Lo que falta para que salga del probador (0: anda suelto). */
  wait: number;
  scared: boolean;
}
export type ManiquiesEvent =
  | { type: 'button'; c: number; r: number; pearl: boolean }
  | { type: 'hanger'; c: number; r: number }
  | { type: 'dress'; who: Mannequin; x: number; y: number; points: number }
  | { type: 'calm' | 'sprint' | 'ready' | 'hit' | 'restart' | 'win' | 'lose' }
  | { type: 'out'; who: Mannequin };

export const keyOf = (c: number, r: number): number => r * 100 + c;
export const placeOf = ({ c, r, dir, t }: Walker): { x: number; y: number } => ({ x: c + DIRS[dir][0] * t, y: r + DIRS[dir][1] * t });
const ahead = (w: Walker, dir: number): boolean => isOpen(w.c + DIRS[dir][0], w.r + DIRS[dir][1]);
const CORNERS = [[16, 0], [0, 0], [16, 10], [0, 10]] as const;

/**
 * Los maniquíes del Once: se cortó la luz en la galería y hay que juntar todos
 * los botones del piso sin que te agarren. Con una percha dorada se asustan:
 * al que tocás lo vestís y vuelve al probador.
 */
export class ManiquiesRun {
  phase: 'play' | 'won' | 'lost' = 'play';
  time = 0;
  me: Walker = this.atStart();
  moving = false;
  mannequins: Mannequin[] = [];
  /** Los que quedan en el piso: casillero → si es de nácar. */
  buttons = new Map<number, boolean>();
  hangers = new Set<number>(MANIQUIES.hangers.map(([c, r]) => keyOf(c, r)));
  /** Lo que queda de miedo. */
  fear = 0;
  hits = 0;
  dressed = 0;
  coins = 0;
  points = 0;
  /** Lo que queda del pique, y lo que falta para el otro. */
  running = 0;
  tired = 0;
  /** El respiro después de un susto: nadie se mueve. */
  grace = 0;
  private want: number | null = null;
  private chain = 0;
  private mode = 0;
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    const shift = this.rng.int(0, MANIQUIES.pearl - 1);
    BUTTONS.forEach(([c, r], i) => this.buttons.set(keyOf(c, r), (i + shift) % MANIQUIES.pearl === 0));
    this.gather();
  }

  get lives(): number {
    return MANIQUIES.lives - this.hits;
  }

  get score(): number {
    const { score } = MANIQUIES;
    return this.points + (this.phase === 'won' ? score.win + this.lives * score.life : 0);
  }

  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.hits <= MANIQUIES.stars.three ? 3 : this.hits <= MANIQUIES.stars.two ? 2 : 1;
  }

  /** ¿Persiguen, o cada uno se va para su rincón? */
  get chasing(): boolean {
    const [rest, chase] = MANIQUIES.chase.modes;
    return this.mode % (rest + chase) >= rest;
  }

  private atStart(): Walker {
    return { c: MANIQUIES.start[0], r: MANIQUIES.start[1], dir: 0, t: 0 };
  }

  /** Todos al probador. */
  private gather(): void {
    const [c, r] = MANIQUIES.home;
    this.mannequins = MANIQUIES.chase.out.map((wait, id) => ({ id, c, r, dir: 3, t: 0, wait, scared: false }));
  }

  step(dt: number, input: ManiquiesInput): ManiquiesEvent[] {
    const events: ManiquiesEvent[] = [];
    if (this.phase !== 'play') return events;
    this.time += dt;
    if (input.dir !== null) this.want = input.dir;
    if (this.grace > 0) {
      this.grace -= dt;
      if (this.grace <= 0) {
        this.grace = 0;
        this.me = this.atStart();
        this.moving = false;
        this.want = input.dir;
        this.gather();
        this.mode = 0;
        events.push({ type: 'restart' });
      }
      return events;
    }
    this.mode += dt;
    this.stepSprint(dt, input.sprint, events);
    this.walk(dt, events);
    if (this.fear > 0) {
      this.fear = Math.max(0, this.fear - dt);
      if (this.fear === 0) {
        for (const m of this.mannequins) m.scared = false;
        events.push({ type: 'calm' });
      }
    }
    for (const m of this.mannequins) this.roll(m, dt, events);
    if (!this.buttons.size) {
      this.phase = 'won';
      events.push({ type: 'win' });
      return events;
    }
    this.meet(events);
    return events;
  }

  private stepSprint(dt: number, press: boolean, events: ManiquiesEvent[]): void {
    const { time, rest } = MANIQUIES.sprint;
    if (this.running > 0) this.running = Math.max(0, this.running - dt);
    else if (this.tired > 0) {
      this.tired = Math.max(0, this.tired - dt);
      if (this.tired === 0) events.push({ type: 'ready' });
    } else if (press) {
      this.running = time;
      this.tired = rest;
      events.push({ type: 'sprint' });
    }
  }

  private walk(dt: number, events: ManiquiesEvent[]): void {
    const { me } = this;
    let left = dt * MANIQUIES.speed * (this.running > 0 ? MANIQUIES.sprint.factor : 1);
    // Darse vuelta se puede en cualquier lado.
    if (this.want !== null && me.t > 0 && this.want === (me.dir + 2) % 4) turnBack(me);
    while (left > 0) {
      if (me.t === 0) {
        if (this.want !== null && ahead(me, this.want)) me.dir = this.want;
        this.moving = (this.want !== null || this.moving) && ahead(me, me.dir);
        if (!this.moving) return;
      }
      const go = Math.min(left, 1 - me.t);
      me.t += go;
      left -= go;
      // Con pasar la mitad alcanza para juntar lo que hay adelante.
      if (me.t >= 0.5) this.pick(me.c + DIRS[me.dir][0], me.r + DIRS[me.dir][1], events);
      if (me.t < 1 - 1e-9) return;
      arrive(me);
    }
  }

  private pick(c: number, r: number, events: ManiquiesEvent[]): void {
    const key = keyOf(c, r);
    const pearl = this.buttons.get(key);
    if (pearl !== undefined) {
      this.buttons.delete(key);
      this.points += MANIQUIES.score.button;
      if (pearl) this.coins++;
      events.push({ type: 'button', c, r, pearl });
    }
    if (this.hangers.delete(key)) {
      this.fear = MANIQUIES.hanger.time;
      this.chain = 0;
      for (const m of this.mannequins) {
        if (m.wait > 0) continue;
        if (!m.scared && m.t > 0 && isOpen(m.c, m.r)) turnBack(m);
        m.scared = true;
      }
      events.push({ type: 'hanger', c, r });
    }
  }

  private roll(m: Mannequin, dt: number, events: ManiquiesEvent[]): void {
    if (m.wait > 0) {
      m.wait = Math.max(0, m.wait - dt);
      if (m.wait === 0) events.push({ type: 'out', who: m });
      return;
    }
    const [slow, fast] = MANIQUIES.chase.speed;
    let left = dt * (m.scared ? MANIQUIES.hanger.speed : slow + (fast - slow) * (1 - this.buttons.size / BUTTONS.length));
    while (left > 0) {
      const go = Math.min(left, 1 - m.t);
      m.t += go;
      left -= go;
      if (m.t < 1 - 1e-9) return;
      arrive(m);
      m.dir = this.choose(m);
    }
  }

  /** En cada cruce, el pasillo que más lo acerca a lo que busca; nunca vuelve para atrás. */
  private choose(m: Mannequin): number {
    const ways = [0, 1, 2, 3].filter((d) => d !== (m.dir + 2) % 4 && ahead(m, d));
    if (ways.length === 1) return ways[0];
    if (m.scared || (m.id === 3 && this.rng.chance(0.5))) return this.rng.pick(ways);
    const [x, y] = this.target(m);
    const far = (d: number) => Math.hypot(m.c + DIRS[d][0] - x, m.r + DIRS[d][1] - y);
    return ways.reduce((a, b) => (far(b) < far(a) - 1e-9 ? b : a));
  }

  /** Cada uno con su maña: uno va derecho, otro se adelanta, otro se arrima de lejos y el último duda. */
  private target(m: Mannequin): readonly [number, number] {
    const { me } = this;
    if (!this.chasing) return CORNERS[m.id];
    if (m.id === 1) return [me.c + DIRS[me.dir][0] * 3, me.r + DIRS[me.dir][1] * 3];
    if (m.id === 2 && Math.hypot(m.c - me.c, m.r - me.r) < 4) return CORNERS[2];
    return [me.c, me.r];
  }

  private meet(events: ManiquiesEvent[]): void {
    const me = placeOf(this.me);
    for (const m of this.mannequins) {
      if (m.wait > 0) continue;
      const p = placeOf(m);
      if (Math.hypot(p.x - me.x, p.y - me.y) > MANIQUIES.touch) continue;
      if (m.scared) {
        const points = MANIQUIES.score.dress * ++this.chain;
        this.points += points;
        this.dressed++;
        this.coins++;
        events.push({ type: 'dress', who: m, ...p, points });
        Object.assign(m, { c: MANIQUIES.home[0], r: MANIQUIES.home[1], dir: 3, t: 0, wait: MANIQUIES.hanger.back, scared: false });
        continue;
      }
      this.hits++;
      this.fear = 0;
      this.running = 0;
      this.tired = 0;
      if (this.lives <= 0) {
        this.phase = 'lost';
        events.push({ type: 'hit' }, { type: 'lose' });
      } else {
        this.grace = MANIQUIES.grace;
        events.push({ type: 'hit' });
      }
      return;
    }
  }
}

function arrive(w: Walker): void {
  w.c += DIRS[w.dir][0];
  w.r += DIRS[w.dir][1];
  w.t = 0;
}
function turnBack(w: Walker): void {
  const t = 1 - w.t;
  arrive(w);
  w.dir = (w.dir + 2) % 4;
  w.t = t;
}
