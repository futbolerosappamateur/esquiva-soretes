import { RNG } from '../core/rng';
import { ESPUMA, HITS, kindOf, WAVES, type Kind } from './espumaTuning';

export interface EspumaInput {
  /** De -1 a 1. */
  x: number;
  /** Apretar el pomo (un toque): salen tres chorritos seguidos. */
  fire: boolean;
}
export interface Foe {
  kind: Kind;
  /** Desde el centro de la formación. */
  dx: number;
  dy: number;
  hits: number;
}
export interface Drop {
  x: number;
  y: number;
}
export type EspumaEvent =
  | { type: 'shot' | 'wave' | 'float' | 'splat' | 'reach' | 'win' | 'lose' }
  /** Le dieron: `out`, si se fue. */
  | { type: 'hit'; foe: Foe; x: number; y: number; out: boolean }
  | { type: 'mud' | 'pop'; x: number; y: number }
  | { type: 'fence'; i: number }
  | { type: 'candy'; x: number; y: number; coins: number }
  | { type: 'clear'; dry: boolean; coins: number };

const REY = { half: 26, tall: 20 };
const half = (k: Kind) => (k === 'rey' ? REY : { half: 12, tall: 11 });

/**
 * Guerra de espuma: los soretes vienen marchando por la avenida, de punta a
 * punta y cada vez más cerca. Hay que llenarlos de espuma antes de que lleguen
 * al cordón, esquivando el barro que tiran.
 */
export class EspumaRun {
  /** `war`: se juega; `rest`: entre pasada y pasada. */
  phase: 'war' | 'rest' | 'won' | 'lost' = 'war';
  time = 0;
  wave = 0;
  x = 240;
  /** Para dónde se mueve, para el dibujo. */
  going = 0;
  foes: Foe[] = [];
  /** El centro de la formación, arriba de todo. */
  at = { x: 240, y: ESPUMA.top as number };
  dir = 1;
  shots: Drop[] = [];
  muds: Drop[] = [];
  /** Los golpes que aguanta todavía cada valla. */
  fences: number[] = [];
  /** La carroza, si está cruzando. */
  float: { x: number; dir: number } | null = null;
  safe = 0;
  faults = 0;
  drys = 0;
  coins = 0;
  private points = 0;
  private total = 0;
  private dry = true;
  private floated = false;
  private clock = 0;
  private wait = 0;
  private cool = 0;
  /** Los chorritos que faltan salir. */
  private burst = 0;
  private nextMud = 0;
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.build();
  }

  get lives(): number {
    return Math.max(0, ESPUMA.lives - this.faults);
  }
  get score(): number {
    return this.points + (this.phase === 'won' ? ESPUMA.score.win + this.lives * ESPUMA.score.life : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.faults <= ESPUMA.stars.three ? 3 : this.faults <= ESPUMA.stars.two ? 2 : 1;
  }
  /** Lo que marcha la formación por segundo: cuantos menos quedan, más apurados. */
  get pace(): number {
    const { speed, rush } = WAVES[this.wave];
    return speed + rush * (1 - this.foes.length / this.total);
  }
  place(f: Foe): Drop {
    return { x: this.at.x + f.dx, y: this.at.y + f.dy };
  }

  private build(): void {
    const { rows, tanda, mud } = WAVES[this.wave];
    const mid = (rows[0].length - 1) / 2;
    this.foes = rows.flatMap((row, r) => [...row].flatMap((ch, i) => { const kind = kindOf(ch); return kind ? [{ kind, dx: (i - mid) * ESPUMA.gap.x, dy: r * ESPUMA.gap.y + (kind === 'rey' ? 14 : 0), hits: HITS[kind] }] : []; }));
    this.total = this.foes.length;
    if (!this.wave || WAVES[this.wave - 1].tanda !== tanda) this.fences = ESPUMA.fences.at.map(() => ESPUMA.fences.hits);
    this.dir = this.rng.chance(0.5) ? 1 : -1;
    Object.assign(this, { at: { x: 240, y: ESPUMA.top }, burst: 0, shots: [], muds: [], float: null, floated: false, dry: true, clock: 0, nextMud: mud + 0.8 });
  }

  step(dt: number, input: EspumaInput): EspumaEvent[] {
    if (this.phase === 'won' || this.phase === 'lost') return [];
    const out: EspumaEvent[] = [];
    const { me } = ESPUMA;
    this.time += dt;
    this.safe = Math.max(0, this.safe - dt);
    this.going = Math.max(-1, Math.min(1, input.x));
    this.x = Math.max(me.min, Math.min(me.max, this.x + this.going * me.speed * dt));
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.wave++;
        this.build();
        this.phase = 'war';
        out.push({ type: 'wave' });
      }
      return out;
    }
    this.clock += dt;
    this.cool -= dt;
    if (input.fire) this.burst = ESPUMA.shot.burst;
    if (this.burst > 0 && this.cool <= 0) {
      this.burst--;
      this.cool = ESPUMA.shot.every;
      this.shots.push({ x: this.x + 5, y: me.y - 34 });
      out.push({ type: 'shot' });
    }
    this.march(dt, out);
    this.rollFloat(dt, out);
    this.fly(dt, out);
    this.fall(dt, out);
    if (!this.foes.length) this.clear(out);
    return out;
  }

  private march(dt: number, out: EspumaEvent[]): void {
    const { edge, down, line, back, top } = ESPUMA;
    this.at.x += this.dir * this.pace * dt;
    const side = Math.max(...this.foes.map((f) => this.dir * f.dx + half(f.kind).half));
    const limit = this.dir > 0 ? edge.max : edge.min;
    const over = (this.at.x + this.dir * side - limit) * this.dir;
    if (over > 0) {
      this.at.x -= over * this.dir;
      this.dir = -this.dir;
      this.at.y += down;
    }
    if (Math.max(...this.foes.map((f) => this.place(f).y + half(f.kind).tall)) < line) return;
    // Llegaron al cordón.
    this.at.y = Math.max(top, this.at.y - back);
    out.push({ type: 'reach' });
    this.fault(out);
  }

  /** La carroza cruza una vez por pasada. */
  private rollFloat(dt: number, out: EspumaEvent[]): void {
    const { from, speed } = ESPUMA.float;
    if (!this.floated && this.clock >= from) {
      const dir = this.rng.chance(0.5) ? 1 : -1;
      this.floated = true;
      this.float = { x: 240 - dir * 270, dir };
      out.push({ type: 'float' });
    }
    if (!this.float) return;
    this.float.x += this.float.dir * speed * dt;
    if (Math.abs(this.float.x - 240) > 275) this.float = null;
  }

  private fly(dt: number, out: EspumaEvent[]): void {
    const { shot, float, score, coins } = ESPUMA;
    this.shots = this.shots.filter((s) => {
      s.y -= shot.speed * dt;
      const mud = this.muds.findIndex((m) => Math.abs(m.x - s.x) < 9 && Math.abs(m.y - s.y) < 9);
      if (mud >= 0) {
        const { x, y } = this.muds.splice(mud, 1)[0];
        out.push({ type: 'pop', x, y });
        return false;
      }
      const foe = this.foes.find((f) => { const p = this.place(f); const h = half(f.kind); return Math.abs(p.x - s.x) < h.half + 1 && Math.abs(p.y - s.y) < h.tall; });
      if (foe) {
        const { x, y } = this.place(foe);
        foe.hits--;
        if (!foe.hits) {
          this.foes.splice(this.foes.indexOf(foe), 1);
          this.points += score[foe.kind];
          if (foe.kind === 'rey') this.coins += coins.rey;
        }
        out.push({ type: 'hit', foe, x, y, out: !foe.hits });
        return false;
      }
      if (this.float && Math.abs(this.float.x - s.x) < float.half && Math.abs(float.y - s.y) < 10) {
        out.push({ type: 'candy', x: this.float.x, y: float.y, coins: coins.float });
        this.points += score.float;
        this.coins += coins.float;
        this.float = null;
        return false;
      }
      return s.y > 26;
    });
  }

  private fall(dt: number, out: EspumaEvent[]): void {
    const { mud: ball, me, fences } = ESPUMA;
    const { mud, fall } = WAVES[this.wave];
    this.nextMud -= dt;
    if (this.nextMud <= 0 && this.foes.length) {
      this.nextMud = mud * (0.7 + 0.6 * this.rng.next());
      // Tira el de más abajo de una columna; la mitad de las veces, la más cercana a quien juega.
      const near = [...this.foes].sort((a, b) => Math.abs(this.place(a).x - this.x) - Math.abs(this.place(b).x - this.x));
      const from = this.rng.chance(0.5) ? near[0] : this.rng.pick(this.foes);
      const low = this.foes.filter((f) => Math.abs(f.dx - from.dx) < 6).sort((a, b) => b.dy - a.dy)[0];
      const { x, y } = this.place(low);
      this.muds.push({ x, y: y + 8 });
      if (low.kind === 'rey') this.muds.push({ x: x - 30, y }, { x: x + 30, y });
      out.push({ type: 'mud', x, y });
    }
    this.muds = this.muds.filter((m) => {
      m.y += fall * dt;
      const i = fences.at.findIndex((x, k) => this.fences[k] > 0 && Math.abs(x - m.x) < fences.half && Math.abs(m.y - fences.y) < 5);
      if (i >= 0) {
        this.fences[i]--;
        out.push({ type: 'fence', i });
        return false;
      }
      if (this.safe <= 0 && Math.abs(m.x - this.x) < me.half + ball.half && m.y > me.y - me.tall && m.y < me.y) {
        out.push({ type: 'splat' });
        this.fault(out);
        return false;
      }
      return m.y < me.y + 4;
    });
  }

  private fault(out: EspumaEvent[]): void {
    this.faults++;
    this.dry = false;
    this.safe = ESPUMA.safe;
    if (this.lives > 0 || this.phase === 'lost') return;
    this.phase = 'lost';
    out.push({ type: 'lose' });
  }

  private clear(out: EspumaEvent[]): void {
    if (this.phase !== 'war') return;
    const { score, coins } = ESPUMA;
    const paid = coins.wave + (this.dry ? coins.dry : 0);
    this.coins += paid;
    if (this.dry) {
      this.drys++;
      this.points += score.dry;
    }
    out.push({ type: 'clear', dry: this.dry, coins: paid });
    if (this.wave === WAVES.length - 1) {
      this.phase = 'won';
      out.push({ type: 'win' });
      return;
    }
    Object.assign(this, { phase: 'rest', wait: ESPUMA.rest, shots: [], muds: [], float: null });
  }
}
