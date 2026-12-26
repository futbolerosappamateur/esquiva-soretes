import { RNG } from '../core/rng';
import { GATO } from './gatoTuning';

export type SpotKind = keyof typeof GATO.half;
/** Un apoyo: se sube desde abajo y se pisa desde arriba. */
export interface Spot {
  id: number;
  kind: SpotKind;
  x: number;
  h: number;
  /** El centro, para los que se mueven. */
  home: number;
  /** Sólo la cornisa floja: lo pisado, y lo que falta para que vuelva (0: está). */
  worn: number;
  gone: number;
}
export interface Pot {
  id: number;
  look: number;
  x: number;
  h: number;
  /** Lo que falta para que caiga. */
  warn: number;
  v: number;
}
export interface Coin {
  id: number;
  x: number;
  h: number;
  taken: boolean;
}
export interface GatoInput {
  /** -1 a 1: para dónde se corre. */
  x: number;
  jump: boolean;
}
export type GatoEvent =
  | { type: 'jump' | 'land' | 'bounce' | 'hurt' | 'late' | 'win' }
  | { type: 'crumble'; spot: Spot }
  | { type: 'pot' | 'smash'; pot: Pot }
  | { type: 'coin'; coin: Coin };

const { wall, body, half } = GATO;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

/** La lógica de la trepada, sin dibujos: la maneja la escena y la juega un robot en las pruebas. */
export class GatoRun {
  x = 90;
  h = 0;
  vx = 0;
  vh = 0;
  facing: 1 | -1 = 1;
  phase: 'climb' | 'won' | 'lost' = 'climb';
  time = 0;
  coins = 0;
  hits = 0;
  stun = 0;
  safe = 0;
  /** Lo más alto que se llegó. */
  best = 0;
  /** Dónde está parado (null: en el aire; 'patio', abajo de todo). */
  on: Spot | 'patio' | null = 'patio';
  /** El camino, de abajo hacia arriba: cada uno se alcanza desde el anterior. */
  readonly path: Spot[] = [];
  readonly spots: Spot[] = [];
  readonly coinSpots: Coin[] = [];
  /** Dónde espera el gato. */
  readonly cat: { x: number; h: number };
  pots: Pot[] = [];
  private readonly rng: RNG;
  private ids = 0;
  private nextPot = 4;
  /** Se perdona saltar un poquito tarde (ya cayendo) o temprano (antes de tocar). */
  private late = 0;
  private early = 0;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.build();
    this.cat = { x: 240, h: GATO.top };
  }

  get left(): number {
    return Math.max(0, GATO.time - this.time);
  }

  get stars(): number {
    if (this.phase !== 'won') return 0;
    return 1 + Number(this.left >= GATO.stars.left) + Number(this.hits <= GATO.stars.hits);
  }

  get score(): number {
    const base = this.coins * 25 - this.hits * 60 + Math.floor((Math.min(this.best, GATO.top) / GATO.top) * 1000);
    return Math.max(100, Math.round(base + (this.phase === 'won' ? 1000 + this.left * 25 : 0)));
  }

  private add(kind: SpotKind, x: number, h: number): Spot {
    const r = half[kind] + (kind === 'andamio' ? GATO.swing.reach : 0);
    const at = clamp(x, wall.min + r, wall.max - r);
    const spot: Spot = { id: ++this.ids, kind, x: at, h, home: at, worn: 0, gone: 0 };
    this.spots.push(spot);
    return spot;
  }

  private build(): void {
    const { rng } = this;
    const { step, top } = GATO;
    let prev: Pick<Spot, 'kind' | 'home' | 'h'> = { kind: 'balcon', home: 120, h: 0 };
    let side: 1 | -1 = 1;
    for (let n = 0; ; n++) {
      const [lo, hi] = prev.kind === 'soga' ? step.bounceUp : step.up;
      const h = prev.h + rng.range(lo, hi);
      if (h > top - 34) {
        // El último, un balcón a un salto de la azotea.
        if (top - prev.h > 55) this.path.push(this.add('balcon', prev.home + side * 40, top - 44));
        break;
      }
      // Más arriba, más difícil. Cada tanto, un balcón para respirar; nunca dos raros seguidos.
      const high = h / top;
      const odd = prev.kind !== 'balcon' && prev.kind !== 'aire';
      const roll = rng.range(0, 1);
      let kind: SpotKind = 'balcon';
      if (n > 1 && !odd) kind = roll < 0.2 ? 'soga' : roll < 0.28 + high * 0.2 ? 'cornisa' : roll < 0.42 + high * 0.36 ? 'andamio' : roll < 0.8 ? 'aire' : 'balcon';
      else if (n > 1 && roll < 0.4) kind = 'aire';
      const near = half[prev.kind] + half[kind];
      // Va zigzagueando, y cambia de lado antes de tocar la pared.
      if (prev.home > 350) side = -1;
      else if (prev.home < 130) side = 1;
      else if (rng.range(0, 1) < 0.3) side = side > 0 ? -1 : 1;
      const spot = this.add(kind, prev.home + side * (near + rng.range(-near * 0.35, step.gap)), h);
      this.path.push(spot);
      // Una moneda encima, o un aire del otro lado con dos.
      if (n % 2) this.coin(spot.home, h + 24);
      else if (n % 6 === 0 && n > 0) {
        const far = spot.home > 240 ? spot.home - 130 : spot.home + 130;
        const extra = this.add('aire', far, h - 8);
        this.coin(extra.x - 8, extra.h + 24);
        this.coin(extra.x + 8, extra.h + 24);
      }
      prev = spot;
    }
  }

  private coin(x: number, h: number): void {
    this.coinSpots.push({ id: ++this.ids, x, h, taken: false });
  }

  step(dt: number, input: GatoInput): GatoEvent[] {
    const out: GatoEvent[] = [];
    if (this.phase !== 'climb') return out;
    this.time += dt;
    this.stun = Math.max(0, this.stun - dt);
    this.safe = Math.max(0, this.safe - dt);
    this.moveSpots(dt, out);
    this.move(dt, input, out);
    this.movePots(dt, out);
    for (const c of this.coinSpots) {
      if (c.taken || Math.abs(c.x - this.x) > GATO.coin.reach || Math.abs(c.h - this.h - body.tall / 2) > GATO.coin.reach + body.tall / 2) continue;
      c.taken = true;
      this.coins++;
      out.push({ type: 'coin', coin: c });
    }
    this.best = Math.max(this.best, this.h);
    if (this.h >= GATO.top && this.on === null && this.vh <= 0) {
      this.h = GATO.top;
      this.vh = 0;
      this.phase = 'won';
      out.push({ type: 'win' });
    } else if (this.left === 0) {
      this.phase = 'lost';
      out.push({ type: 'late' });
    }
    return out;
  }

  private moveSpots(dt: number, out: GatoEvent[]): void {
    for (const s of this.spots) {
      if (s.kind === 'andamio') {
        const x = s.home + GATO.swing.reach * Math.sin(this.time * GATO.swing.speed + s.id);
        if (this.on === s) this.x += x - s.x;
        s.x = x;
      } else if (s.kind === 'cornisa') {
        if (s.gone > 0) {
          s.gone = Math.max(0, s.gone - dt);
          continue;
        }
        if (this.on === s) s.worn += dt;
        if (s.worn < GATO.loose.hold) continue;
        s.worn = 0;
        s.gone = GATO.loose.back;
        if (this.on === s) this.on = null;
        out.push({ type: 'crumble', spot: s });
      }
    }
  }

  private move(dt: number, input: GatoInput, out: GatoEvent[]): void {
    const { run, jump } = GATO;
    const free = this.stun === 0;
    const want = free ? clamp(input.x, -1, 1) * run.speed : 0;
    if (free && Math.abs(input.x) > 0.25) this.facing = input.x > 0 ? 1 : -1;
    this.vx += (want - this.vx) * (1 - Math.exp(-(this.on ? run.accel : run.air) * dt));
    this.x = clamp(this.x + this.vx * dt, wall.min + body.half, wall.max - body.half);
    this.early = input.jump ? jump.early : Math.max(0, this.early - dt);
    // Se terminó el apoyo.
    if (this.on && this.on !== 'patio' && Math.abs(this.x - this.on.x) > half[this.on.kind] + body.half * 0.6) this.on = null;
    this.late = this.on ? jump.late : Math.max(0, this.late - dt);
    if (free && this.early > 0 && this.late > 0) {
      this.on = null;
      this.early = this.late = 0;
      this.vh = jump.speed;
      out.push({ type: 'jump' });
    }
    if (this.on) return;
    const before = this.h;
    this.vh = Math.max(-jump.fall, this.vh - jump.gravity * dt);
    this.h += this.vh * dt;
    if (this.vh > 0) return;
    if (this.h <= 0) return this.land('patio', 0, out);
    // Sólo se pisa cayendo, y desde arriba.
    const under = this.spots.find((s) => s.gone === 0 && s.h <= before + 0.01 && s.h >= this.h && Math.abs(this.x - s.x) <= half[s.kind] + body.half * 0.6);
    if (under) this.land(under, under.h, out);
  }

  private land(on: Spot | 'patio', h: number, out: GatoEvent[]): void {
    this.h = h;
    if (on !== 'patio' && on.kind === 'soga' && this.stun === 0) {
      this.vh = GATO.bounce;
      out.push({ type: 'bounce' });
      return;
    }
    this.vh = 0;
    this.on = on;
    out.push({ type: 'land' });
  }

  private movePots(dt: number, out: GatoEvent[]): void {
    const { pot } = GATO;
    this.nextPot -= dt;
    if (this.nextPot <= 0) {
      const [slow, fast] = pot.every;
      this.nextPot = slow + (fast - slow) * Math.min(1, this.h / GATO.top) + this.rng.range(0, 0.8);
      // Desde una ventana de más arriba, cerca de donde está.
      if (this.h < GATO.top - 170) {
        const p: Pot = { id: ++this.ids, look: this.rng.int(0, 2), x: clamp(this.x + this.rng.range(-36, 36), wall.min + 12, wall.max - 12), h: this.h + 150, warn: pot.warn, v: 0 };
        this.pots.push(p);
        out.push({ type: 'pot', pot: p });
      }
    }
    for (const p of [...this.pots]) {
      if (p.warn > 0) {
        p.warn = Math.max(0, p.warn - dt);
        continue;
      }
      p.v += pot.gravity * dt;
      p.h -= p.v * dt;
      const hit = this.safe === 0 && Math.abs(p.x - this.x) < pot.half + body.half && p.h < this.h + body.tall && p.h > this.h;
      if (hit) {
        this.hits++;
        this.stun = pot.stun;
        this.safe = pot.safe;
        this.vh = Math.min(this.vh, 0);
        out.push({ type: 'hurt' });
      }
      if (!hit && p.h > Math.max(0, this.h - 190)) continue;
      this.pots.splice(this.pots.indexOf(p), 1);
      out.push({ type: 'smash', pot: p });
    }
  }
}
