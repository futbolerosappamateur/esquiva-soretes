import { RNG } from '../core/rng';
import { awaySecs, ESTATUA, lookSecs } from './estatuaTuning';

export interface Pigeon {
  id: number;
  spot: number;
  /** Cuándo cae lo suyo, desde que el público mira. */
  at: number;
  /** A dónde se cambia en medio del descuido (null: se queda). */
  feint: number | null;
  done: boolean;
}
export type EstatuaEvent =
  | { type: 'away' | 'warn' | 'look' | 'step' | 'caught' | 'clap' | 'gift' | 'thanks' | 'bow' | 'win' | 'lose' }
  | { type: 'pigeons' | 'feint' }
  | { type: 'splat' | 'plop'; pigeon: Pigeon };
export interface EstatuaInput {
  x: number;
  press: boolean;
}

/**
 * La estatua viviente: moverse sólo cuando nadie mira. Las palomas se acomodan
 * mientras el público se distrae y lo suyo cae cuando ya está mirando: hay que
 * haberse corrido antes. Cuando dejan una moneda, se agradece con una reverencia.
 */
export class EstatuaRun {
  phase: 'show' | 'won' | 'lost' = 'show';
  time = 0;
  round = 0;
  watching = false;
  /** Segundos desde que empezó la mirada (o el descuido). */
  t = 0;
  spot = 1;
  /** El lugar de donde viene, mientras da el paso. */
  from = 1;
  moving = 0;
  bow = 0;
  lives: number = ESTATUA.lives;
  claps = 0;
  coins = 0;
  thanks = 0;
  stains = 0;
  pigeons: Pigeon[] = [];
  /** Cuándo dejan la moneda en esta mirada (null: nadie), y si ya se agradeció. */
  gift: { at: number; state: 'comes' | 'waits' | 'thanked' | 'gone' } | null = null;
  /** En esta mirada ya se movió o lo mancharon. */
  spoiled = false;
  private held = 0;
  private ids = 0;
  private readonly rng: RNG;
  private readonly gifts: ReadonlySet<number>;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    const rounds = Array.from({ length: ESTATUA.rounds - ESTATUA.gift.from }, (_, i) => i + ESTATUA.gift.from);
    for (let i = rounds.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng.next() * (i + 1));
      [rounds[i], rounds[j]] = [rounds[j], rounds[i]];
    }
    this.gifts = new Set(rounds.slice(0, ESTATUA.gift.count));
  }

  get away(): number {
    return awaySecs(this.round);
  }
  get look(): number {
    return lookSecs(this.round);
  }
  /** Lo que ve quien juega: distraídos, por darse vuelta o mirando. */
  get eyes(): 'shut' | 'half' | 'open' {
    if (this.watching) return 'open';
    return this.t >= this.away - ESTATUA.warn ? 'half' : 'shut';
  }
  /** Dónde está parada, entre 0 y 2, con el paso a medias. */
  get at(): number {
    const k = 1 - this.moving / ESTATUA.step;
    return this.from + (this.spot - this.from) * k;
  }
  get stars(): number {
    return this.phase === 'won' ? 1 + ESTATUA.stars.filter((n) => this.claps >= n).length : 0;
  }
  get score(): number {
    const { win, clap, thanks, life } = ESTATUA.points;
    const base = (this.claps - this.thanks) * clap + this.thanks * thanks;
    return base + (this.phase === 'won' ? win + this.lives * life : 0);
  }

  step(dt: number, input: EstatuaInput): EstatuaEvent[] {
    const out: EstatuaEvent[] = [];
    if (this.phase !== 'show') return out;
    this.time += dt;
    const before = this.t;
    this.t += dt;
    const crossed = (at: number): boolean => before < at && this.t >= at;
    this.moving = Math.max(0, this.moving - dt);
    this.bow = Math.max(0, this.bow - dt);
    this.act(dt, input, out);
    if (this.watching) this.watch(crossed, out);
    else this.distract(crossed, out);
    if (this.lives <= 0) {
      this.phase = 'lost';
      out.push({ type: 'lose' });
    }
    return out;
  }

  private act(dt: number, input: EstatuaInput, out: EstatuaEvent[]): void {
    const dir = Math.abs(input.x) > 0.5 ? Math.sign(input.x) : 0;
    this.held = dir ? this.held - dt : 0;
    const to = Math.min(ESTATUA.spots - 1, Math.max(0, this.spot + dir));
    if (dir && this.held <= 0 && this.moving <= 0) {
      this.held = ESTATUA.repeat;
      if (to !== this.spot) {
        this.from = this.spot;
        this.spot = to;
        this.moving = ESTATUA.step;
        out.push({ type: 'step' });
        this.seen(out);
      }
    }
    if (!input.press || this.bow > 0) return;
    this.bow = ESTATUA.bow;
    if (this.gift?.state === 'waits') {
      this.gift.state = 'thanked';
      this.thanks++;
      this.claps++;
      this.coins++;
      out.push({ type: 'thanks' });
    } else {
      out.push({ type: 'bow' });
      this.seen(out);
    }
  }

  /** Se movió: si el público está mirando, lo pescaron (una vez por mirada). */
  private seen(out: EstatuaEvent[]): void {
    if (!this.watching || this.t < ESTATUA.grace || this.spoiled) return;
    this.spoiled = true;
    this.lives--;
    out.push({ type: 'caught' });
  }

  private distract(crossed: (at: number) => boolean, out: EstatuaEvent[]): void {
    const { pigeon, warn } = ESTATUA;
    if (crossed(pigeon.show)) {
      this.pigeons = this.flock();
      out.push({ type: 'pigeons' });
    }
    if (crossed(this.away * pigeon.feint.at)) {
      const p = this.pigeons.find((q) => q.feint !== null);
      if (p) {
        p.spot = p.feint!;
        out.push({ type: 'feint' });
      }
    }
    if (crossed(this.away - warn)) out.push({ type: 'warn' });
    if (this.t < this.away) return;
    this.watching = true;
    this.t = 0;
    this.spoiled = false;
    const [a, b] = ESTATUA.gift.at;
    this.gift = this.gifts.has(this.round) ? { at: this.look * this.rng.range(a, b), state: 'comes' } : null;
    out.push({ type: 'look' });
  }

  private flock(): Pigeon[] {
    const { rng, round } = this;
    const { maybeTwo, two, feint, aimed, first, before } = ESTATUA.pigeon;
    const count = round >= two || (round >= maybeTwo && rng.chance(0.5)) ? 2 : 1;
    const spots = [0, 1, 2];
    // La primera casi siempre le apunta a la estatua.
    const target = rng.chance(aimed) ? this.spot : Math.floor(rng.next() * 3);
    const others = spots.filter((s) => s !== target);
    if (rng.chance(0.5)) others.reverse();
    const taken = [target, others[0]].slice(0, count);
    const free = spots.filter((s) => !taken.includes(s));
    const changes = round >= feint.from && rng.chance(feint.chance);
    return taken.map((spot, i) => ({
      id: this.ids++,
      spot,
      at: rng.range(first, this.look - before),
      feint: changes && i === taken.length - 1 ? free[Math.floor(rng.next() * free.length)] : null,
      done: false,
    }));
  }

  private watch(crossed: (at: number) => boolean, out: EstatuaEvent[]): void {
    for (const p of this.pigeons) {
      if (p.done || !crossed(p.at)) continue;
      p.done = true;
      const hit = Math.abs(this.at - p.spot) < 0.5;
      if (hit) {
        this.stains++;
        // Una sola vida por mirada: si ya se arruinó, no se cobra dos veces.
        if (!this.spoiled) this.lives--;
        this.spoiled = true;
      }
      out.push({ type: hit ? 'splat' : 'plop', pigeon: p });
    }
    const { gift } = this;
    if (gift?.state === 'comes' && this.t >= gift.at) {
      gift.state = 'waits';
      out.push({ type: 'gift' });
    } else if (gift?.state === 'waits' && this.t >= gift.at + ESTATUA.gift.window) gift.state = 'gone';
    if (this.t < this.look || this.lives <= 0) return;
    if (!this.spoiled) {
      this.claps++;
      this.coins++;
      out.push({ type: 'clap' });
    }
    this.watching = false;
    this.t = 0;
    this.pigeons = [];
    this.gift = null;
    this.round++;
    if (this.round < ESTATUA.rounds) out.push({ type: 'away' });
    else {
      this.phase = 'won';
      out.push({ type: 'win' });
    }
  }
}
