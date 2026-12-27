import { RNG } from '../core/rng';
import { EXPO } from './exposicionTuning';

export interface ExpoInput {
  x: number;
  y: number;
  /** Que salte el caniche. */
  jump: boolean;
}

export type Kind = keyof (typeof EXPO.laps)[number];
export type Pose = 'dospatas' | 'echado' | 'panza' | 'pata';
/** Arriba, abajo, izquierda y derecha. */
export const POSES: readonly Pose[] = ['dospatas', 'echado', 'panza', 'pata'];

export interface Thing {
  id: number;
  kind: Kind;
  x: number;
  /** El aro, su carril; charcos y soretes, el que dejan libre; el gato, el borde donde está. */
  y: number;
  done: boolean;
  /** Los carriles que ocupan los charcos y los soretes. */
  at: number[];
}
export interface ExpoCoin {
  x: number;
  y: number;
  taken: boolean;
}

export type ExpoEvent =
  | { type: 'jump' | 'answer' | 'go' | 'win' | 'lose' }
  /** Pasó una valla o un aro. */
  | { type: 'clear'; id: number; perfect: boolean }
  | { type: 'knock' | 'miss' | 'tempt' | 'resist' | 'chase' | 'dirty' | 'slip'; id: number }
  | { type: 'coin'; index: number }
  | { type: 'show' | 'pose'; pose: Pose; index: number }
  /** Terminó la pasada frente a los jueces. */
  | { type: 'judged'; hits: number; of: number };

const total = (kind: Kind): number => EXPO.laps.reduce((n, lap) => n + lap[kind], 0);
const JUMP_POINTS = 2 * (total('valla') + total('aro'));
const ALL_POSES = EXPO.poses.reduce<number>((a, b) => a + b, 0);
export const MAX_COINS = EXPO.coins * EXPO.laps.length;
export const MAX_NOTE = 30;
/** Lo que hay que correr en cada vuelta. */
export const lapRun = (lap: number): number => (lap ? EXPO.lap : EXPO.stop - EXPO.start);

/**
 * La exposición canina: llevar al caniche de la correa. Salta cuando se lo
 * piden (ESPACIO), sigue a la mano para arriba y para abajo, y se tienta con
 * los gatos. Al final de cada vuelta repite de memoria las poses de los jueces.
 */
export class ExposicionRun {
  phase: 'run' | 'watch' | 'repeat' | 'bow' | 'won' | 'lost' = 'run';
  time = 0;
  coins = 0;
  lap = 0;
  /** Quien presenta. */
  x: number = EXPO.start;
  hand: number = EXPO.lane.spots[1];
  dogY: number = EXPO.lane.spots[1];
  /** Cuánto va del salto, de 0 a 1 (null: en el piso). */
  air: number | null = null;
  stun = 0;
  /** El gato que lo está tentando. */
  cat: Thing | null = null;
  readonly things: Thing[] = [];
  readonly coinSpots: ExpoCoin[] = [];
  jumpPoints = 0;
  faults = 0;
  hits = 0;
  /** Las poses de esta vuelta, y por cuál va. */
  sequence: Pose[] = [];
  index = 0;
  clock = 0;
  private lapHits = 0;
  private free = false;
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    EXPO.laps.forEach((_, lap) => this.build(lap));
  }

  get dogX(): number {
    return this.x + EXPO.leash.lead;
  }
  get kidY(): number {
    return this.hand + EXPO.lane.kid;
  }
  get z(): number {
    return this.air === null ? 0 : 4 * EXPO.jump.high * this.air * (1 - this.air);
  }
  get speed(): number {
    return this.phase === 'run' && !this.stun ? EXPO.speed[this.lap] : 0;
  }
  /** Las tres notas: salto, conducta y poses. */
  get notes(): [number, number, number] {
    return [Math.round((10 * this.jumpPoints) / JUMP_POINTS), Math.max(0, 10 - this.faults), Math.round((10 * this.hits) / ALL_POSES)];
  }
  get note(): number {
    return this.notes.reduce((a, b) => a + b, 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return 1 + Number(this.note >= EXPO.notes.two) + Number(this.note >= EXPO.notes.three);
  }
  get score(): number {
    return EXPO.points.arrive + this.note * EXPO.points.note + this.coins * 25;
  }

  step(dt: number, input: ExpoInput): ExpoEvent[] {
    const out: ExpoEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    if (this.air !== null) {
      this.air += dt / EXPO.jump.time;
      if (this.air >= 1) this.air = null;
    }
    if (this.phase === 'run') this.advance(dt, input, out);
    else this.judge(dt, input, out);
    return out;
  }

  // ---------------------------------------------------------------- la pista

  private advance(dt: number, input: ExpoInput, out: ExpoEvent[]): void {
    const { lane, leash, gato } = EXPO;
    this.stun = Math.max(0, this.stun - dt);
    if (this.stun) return;
    if (input.jump && this.air === null) {
      this.air = 0;
      out.push({ type: 'jump' });
    }
    const before = this.dogX;
    this.x += this.speed * dt;
    const cat = this.things.find((t) => t.kind === 'gato' && !t.done && t.x - this.dogX < gato.far && t.x - this.dogX > -gato.past) ?? null;
    if (cat && cat !== this.cat) out.push({ type: 'tempt', id: cat.id });
    this.cat = cat;
    const pull = cat ? Math.sign(cat.y - lane.spots[1]) * gato.pull : 0;
    this.hand = Math.min(lane.max, Math.max(lane.min, this.hand + (input.y * EXPO.hand + pull) * dt));
    this.dogY += (this.hand - this.dogY) * Math.min(1, dt * leash.follow);

    for (const t of this.things) if (!t.done) this.meet(t, before, out);
    this.coinSpots.forEach((c, index) => {
      if (c.taken || Math.abs(c.x - this.dogX) > 10 || Math.abs(c.y - this.dogY) > 11) return;
      c.taken = true;
      this.coins++;
      out.push({ type: 'coin', index });
    });
    const stop = this.lap * EXPO.lap + EXPO.stop;
    if (this.x < stop) return;
    this.x = stop;
    this.phase = 'watch';
    this.cat = null;
    this.clock = 0;
    this.index = -1;
    this.lapHits = 0;
    this.sequence = [];
    for (let i = 0; i < EXPO.poses[this.lap]; i++) {
      // Nunca dos iguales seguidas: así se distinguen al mostrarlas.
      const options = POSES.filter((p) => p !== this.sequence[i - 1]);
      this.sequence.push(options[this.rng.int(0, options.length - 1)]);
    }
  }

  private meet(t: Thing, before: number, out: ExpoEvent[]): void {
    const { charco, sorete, gato, lane, stun, faults } = EXPO;
    const { id } = t;
    const dog = this.dogX;
    const arrives = before < t.x && dog >= t.x;
    switch (t.kind) {
      case 'valla':
      case 'aro': {
        if (!arrives) return;
        t.done = true;
        const inside = t.kind === 'valla' || Math.abs(this.dogY - t.y) <= EXPO.aro.side;
        if (inside && this.z >= EXPO[t.kind].clear) {
          const perfect = Math.abs(this.air! - 0.5) <= EXPO.perfect;
          this.jumpPoints += perfect ? 2 : 1;
          out.push({ type: 'clear', id, perfect });
        } else if (t.kind === 'valla') {
          this.stun = stun.valla;
          out.push({ type: 'knock', id });
        } else out.push({ type: 'miss', id });
        return;
      }
      case 'charco':
        if (Math.abs(dog - t.x) < charco.x && this.z < 3 && t.at.some((y) => Math.abs(y - this.dogY) < charco.y)) {
          t.done = true;
          this.faults += faults.charco;
          this.stun = stun.charco;
          out.push({ type: 'dirty', id });
        }
        return;
      case 'sorete':
        if (Math.abs(this.x - t.x) < sorete.x && t.at.some((y) => Math.abs(y + lane.kid - this.kidY) < sorete.y)) {
          t.done = true;
          this.faults += faults.sorete;
          this.stun = stun.sorete;
          out.push({ type: 'slip', id });
        }
        return;
      case 'gato': {
        const edge = t.y < lane.spots[1] ? this.dogY - lane.min : lane.max - this.dogY;
        if (Math.abs(t.x - dog) < gato.near && edge < gato.edge) {
          t.done = true;
          this.cat = null;
          this.faults += faults.gato;
          this.stun = stun.gato;
          out.push({ type: 'chase', id });
        } else if (dog - t.x >= gato.past) {
          t.done = true;
          out.push({ type: 'resist', id });
        }
      }
    }
  }

  // ---------------------------------------------------------------- los jueces

  private judge(dt: number, input: ExpoInput, out: ExpoEvent[]): void {
    this.dogY += (this.hand - this.dogY) * Math.min(1, dt * EXPO.leash.follow);
    this.clock += dt;
    if (this.phase === 'watch') {
      const i = Math.floor(this.clock / EXPO.show) - 1;
      if (i <= this.index) return;
      this.index = i;
      if (i < this.sequence.length) out.push({ type: 'show', pose: this.sequence[i], index: i });
      else {
        Object.assign(this, { phase: 'repeat', index: 0, clock: 0, free: false });
        out.push({ type: 'answer' });
      }
      return;
    }
    if (this.phase === 'repeat') {
      const pose = poseOf(input);
      // Hay que soltar entre una y otra: mantener apretado no cuenta dos veces.
      const asked = this.free ? pose : null;
      this.free = pose === null;
      if (asked) {
        const right = asked === this.sequence[this.index];
        if (!right) return this.finishPoses(out);
        this.hits++;
        this.lapHits++;
        this.clock = 0;
        out.push({ type: 'pose', pose: asked, index: this.index++ });
        if (this.index === this.sequence.length) this.finishPoses(out);
      } else if (this.clock > EXPO.answer) this.finishPoses(out);
      return;
    }
    if (this.clock < EXPO.bow) return;
    if (this.lap + 1 < EXPO.laps.length) {
      this.lap++;
      this.phase = 'run';
      out.push({ type: 'go' });
      return;
    }
    this.phase = this.note >= EXPO.notes.pass ? 'won' : 'lost';
    out.push({ type: this.phase === 'won' ? 'win' : 'lose' });
  }

  private finishPoses(out: ExpoEvent[]): void {
    this.phase = 'bow';
    this.clock = 0;
    out.push({ type: 'judged', hits: this.lapHits, of: this.sequence.length });
  }

  // ---------------------------------------------------------------- armar

  private build(lap: number): void {
    const { rng } = this;
    const { lane } = EXPO;
    const kinds = (Object.entries(EXPO.laps[lap]) as [Kind, number][]).flatMap(([kind, n]) => Array<Kind>(n).fill(kind));
    do {
      for (let i = kinds.length - 1; i > 0; i--) {
        const j = rng.int(0, i);
        [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
      }
      // La primera de todas enseña a saltar, y nunca vienen dos gatos seguidos.
    } while ((lap === 0 && kinds[0] !== 'valla') || kinds.some((k, i) => k === 'gato' && kinds[i + 1] === 'gato'));
    const base = lap * EXPO.lap + EXPO.first;
    kinds.forEach((kind, i) => {
      const spot = lane.spots[rng.int(0, 2)];
      const y = kind === 'gato' ? (rng.chance(0.5) ? lane.min - 10 : lane.max + 20) : spot;
      const at = kind === 'charco' || kind === 'sorete' ? lane.spots.filter((s) => s !== spot) : [];
      this.things.push({ id: this.things.length, kind, x: base + i * EXPO.gap + rng.range(-EXPO.jitter, EXPO.jitter), y, at, done: false });
    });
    const gaps = kinds.slice(1).map((_, i) => i);
    for (let n = 0; n < EXPO.coins; n++) {
      const [i] = gaps.splice(rng.int(0, gaps.length - 1), 1);
      this.coinSpots.push({ x: base + (i + 0.5) * EXPO.gap, y: lane.spots[rng.int(0, 2)], taken: false });
    }
  }
}

/** La pose que se está pidiendo con las flechas o el joystick. */
export function poseOf({ x, y }: { x: number; y: number }): Pose | null {
  if (Math.max(Math.abs(x), Math.abs(y)) < 0.5) return null;
  if (Math.abs(y) >= Math.abs(x)) return y < 0 ? 'dospatas' : 'echado';
  return x < 0 ? 'panza' : 'pata';
}
