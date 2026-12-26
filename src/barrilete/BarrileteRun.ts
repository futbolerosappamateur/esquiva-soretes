import { RNG } from '../core/rng';
import { BARRILETE } from './barrileteTuning';

export type LegKind = keyof typeof BARRILETE.leg;
/** Un tramo del camino: qué hay y por qué altura se pasa. */
export interface Leg {
  kind: LegKind;
  x: number;
  h: number;
}
/** Árbol: `h` es la punta de la copa. Nube: `h` es la panza. Las dos siguen hasta el borde. */
export interface Block {
  id: number;
  kind: 'arbol' | 'nube';
  look: number;
  x: number;
  h: number;
}
export interface Flyer {
  id: number;
  kind: 'paloma' | 'avion';
  x: number;
  h: number;
  /** La altura del medio, para la que aletea. */
  home: number;
  /** Sólo el avión: lo que falta para que aparezca. */
  warn: number;
}
export interface Gust {
  x: number;
  dir: 1 | -1;
}
export interface Prize {
  id: number;
  kind: 'moneda' | 'mono';
  x: number;
  h: number;
  taken: boolean;
}
export type HitBy = Block['kind'] | Flyer['kind'] | 'pasto';
export type BarrileteEvent =
  | { type: 'win' | 'cut' }
  | { type: 'gust'; gust: Gust }
  | { type: 'warn'; flyer: Flyer }
  | { type: 'hit'; by: HitBy }
  | { type: 'prize'; prize: Prize };

const { kite, bows, leg, arbol, nube, paloma, avion, rafaga } = BARRILETE;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

/** La lógica del vuelo, sin dibujos: la maneja la escena y la juega un robot en las pruebas. */
export class BarrileteRun {
  /** Lo que avanzó el barrilete. */
  x = 0;
  h: number = kite.start;
  vh = 0;
  phase: 'fly' | 'won' | 'lost' = 'fly';
  time = 0;
  coins = 0;
  hits = 0;
  bows: number = bows.start;
  safe = 0;
  /** El piolín está tirante. */
  pulling = false;
  /** Hasta dónde hay que llegar. */
  readonly length: number;
  readonly legs: Leg[] = [];
  readonly blocks: Block[] = [];
  readonly gusts: Gust[] = [];
  readonly prizes: Prize[] = [];
  flyers: Flyer[] = [];
  private readonly rng: RNG;
  private ids = 0;
  /** Dónde se largan los aviones que faltan. */
  private readonly planes: number[] = [];
  private inGust: Gust | null = null;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.length = this.build();
  }

  get speed(): number {
    const [slow, fast] = BARRILETE.speed;
    return slow + (fast - slow) * clamp(this.x / this.length, 0, 1);
  }

  get totalCoins(): number {
    return this.prizes.filter((p) => p.kind === 'moneda').length;
  }

  get stars(): number {
    if (this.phase !== 'won') return 0;
    return 1 + Number(this.bows >= BARRILETE.stars.bows) + Number(this.coins >= Math.ceil(this.totalCoins * BARRILETE.stars.coins));
  }

  get score(): number {
    const base = this.coins * 25 + Math.floor(Math.min(1, this.x / this.length) * 1000);
    return Math.round(base + (this.phase === 'won' ? 1000 + this.bows * bows.points : 0));
  }

  private build(): number {
    const { rng } = this;
    let x = 330;
    let prev = kite.start as number;
    let last: LegKind = 'arbol';
    for (let n = 0; n < BARRILETE.legs; n++) {
      const t = n / (BARRILETE.legs - 1);
      const kind = this.pick(n, t, last);
      const gap = BARRILETE.gap[0] + (BARRILETE.gap[1] - BARRILETE.gap[0]) * t;
      // Por dónde se pasa: ni muy lejos de donde venía, ni donde el estorbo quedaría sin dibujo.
      const [lo, hi] = kind === 'arbol' ? [arbol.min + gap / 2, arbol.max + gap / 2] : kind === 'nube' ? [nube.min - gap / 2, nube.max - gap / 2] : kind === 'ambos' ? [arbol.min + gap / 2, nube.max - gap / 2] : [55, 140];
      const want = prev + rng.range(-BARRILETE.climb, BARRILETE.climb);
      const h = clamp(clamp(want, lo, hi), prev - BARRILETE.climb - 14, prev + BARRILETE.climb + 14);
      const mid = x + leg[kind] / 2;
      this.legs.push({ kind, x: mid, h });
      if (kind === 'arbol' || kind === 'ambos') this.blocks.push({ id: ++this.ids, kind: 'arbol', look: rng.int(0, 2), x: mid, h: h - gap / 2 });
      if (kind === 'nube' || kind === 'ambos') this.blocks.push({ id: ++this.ids, kind: 'nube', look: rng.int(0, 1), x: mid, h: h + gap / 2 });
      if (kind === 'palomas') {
        // Una arriba y otra abajo del paso.
        const open = gap / 2 + paloma.bob + 4;
        this.bird(mid, h + open);
        this.bird(mid + 16, h - open);
      }
      if (kind === 'avion') this.planes.push(x - 20);
      if (kind === 'rafaga') this.gusts.push({ x: mid, dir: h > 125 ? -1 : h < 70 ? 1 : rng.range(0, 1) < 0.5 ? 1 : -1 });
      // Cada nueve tramos, un moño; en el resto, monedas que marcan el camino.
      if (n % 9 === 5) this.prize('mono', mid, h);
      else if (kind !== 'avion') this.prize('moneda', mid, h);
      if (n % 2) this.prize('moneda', x, (prev + h) / 2);
      x += leg[kind];
      prev = h;
      last = kind;
    }
    return x + BARRILETE.tail;
  }

  private pick(n: number, t: number, last: LegKind): LegKind {
    // De a una por vez, para aprenderlas; después, mezcladas.
    const lesson: LegKind[] = ['arbol', 'nube', 'arbol', 'ambos', 'rafaga', 'arbol', 'palomas', 'nube', 'avion'];
    if (n < lesson.length) return lesson[n];
    const calm = last === 'avion' || last === 'rafaga';
    const roll = this.rng.range(0, 1);
    if (!calm && roll < 0.15) return 'avion';
    if (!calm && roll < 0.32) return 'rafaga';
    if (last !== 'palomas' && roll < 0.5) return 'palomas';
    return roll < 0.68 - 0.1 * t ? 'arbol' : roll < 0.82 - 0.12 * t ? 'nube' : 'ambos';
  }

  private bird(x: number, h: number): void {
    // La que quedaría en el pasto o fuera de la pantalla, no va: cerraría el paso.
    if (h < 12 + paloma.bob || h > 190) return;
    this.flyers.push({ id: ++this.ids, kind: 'paloma', x, h, home: h, warn: 0 });
  }

  private prize(kind: Prize['kind'], x: number, h: number): void {
    this.prizes.push({ id: ++this.ids, kind, x, h: clamp(h, 26, 170), taken: false });
  }

  step(dt: number, pull: boolean): BarrileteEvent[] {
    const out: BarrileteEvent[] = [];
    if (this.phase !== 'fly') return out;
    this.time += dt;
    this.safe = Math.max(0, this.safe - dt);
    this.pulling = pull;
    this.x += this.speed * dt;
    this.fly(dt, pull, out);
    this.moveFlyers(dt, out);
    for (const p of this.prizes) {
      if (p.taken || Math.hypot(p.x - this.x, p.h - this.h) > BARRILETE.reach) continue;
      p.taken = true;
      if (p.kind === 'moneda') this.coins++;
      else this.bows = Math.min(bows.max, this.bows + 1);
      out.push({ type: 'prize', prize: p });
    }
    const by = this.safe === 0 ? this.touching() : null;
    if (by) this.hit(by, out);
    if (this.phase === 'fly' && this.x >= this.length) {
      this.x = this.length;
      this.phase = 'won';
      out.push({ type: 'win' });
    }
    return out;
  }

  private fly(dt: number, pull: boolean, out: BarrileteEvent[]): void {
    const gust = this.gusts.find((g) => Math.abs(g.x - this.x) < rafaga.half) ?? null;
    if (gust && gust !== this.inGust) out.push({ type: 'gust', gust });
    this.inGust = gust;
    this.vh += ((pull ? kite.up : -kite.down) + (gust ? gust.dir * rafaga.push : 0)) * dt;
    this.vh = clamp(this.vh, -kite.maxDown, kite.maxUp);
    this.h += this.vh * dt;
    if (this.h > kite.max) {
      this.h = kite.max;
      this.vh = Math.min(0, this.vh);
    } else if (this.h < kite.min) {
      // El pasto lo hace picar para arriba.
      this.h = kite.min;
      this.vh = kite.maxUp;
      if (this.safe === 0) this.hit('pasto', out);
    }
  }

  private moveFlyers(dt: number, out: BarrileteEvent[]): void {
    while (this.planes.length && this.x >= this.planes[0]) {
      this.planes.shift();
      const f: Flyer = { id: ++this.ids, kind: 'avion', x: this.x + avion.from, h: this.h, home: this.h, warn: avion.warn };
      this.flyers.push(f);
      out.push({ type: 'warn', flyer: f });
    }
    for (const f of this.flyers) {
      if (f.kind === 'paloma') {
        // Aletea en su lugar hasta que se la tiene cerca; ahí se viene.
        if (f.x - this.x < 150) f.x -= paloma.speed * dt;
        f.h = f.home + paloma.bob * Math.sin(this.time * paloma.pace + f.id);
      } else if (f.warn > 0) {
        f.warn = Math.max(0, f.warn - dt);
        f.x = this.x + avion.from;
      } else f.x -= avion.speed * dt;
    }
    this.flyers = this.flyers.filter((f) => f.x > this.x - 260);
  }

  /** Contra qué choca el barrilete ahora (null: contra nada). */
  touching(): HitBy | null {
    for (const b of this.blocks) {
      const shape = b.kind === 'arbol' ? arbol : nube;
      const off = Math.abs(b.x - this.x) / shape.half;
      if (off > 1) continue;
      // La copa y la panza son redondas: en las puntas hay más lugar.
      const give = shape.round * off * off;
      if (b.kind === 'arbol' ? this.h - kite.r < b.h - give : this.h + kite.r > b.h + give) return b.kind;
    }
    for (const f of this.flyers) {
      if (f.warn > 0) continue;
      const [w, t] = f.kind === 'avion' ? [avion.half, avion.tall] : [paloma.r, paloma.r];
      if (Math.abs(f.x - this.x) < w + kite.r - 2 && Math.abs(f.h - this.h) < t + kite.r - 2) return f.kind;
    }
    return null;
  }

  private hit(by: HitBy, out: BarrileteEvent[]): void {
    this.hits++;
    this.bows--;
    this.safe = bows.safe;
    out.push({ type: 'hit', by });
    if (this.bows > 0) return;
    this.phase = 'lost';
    out.push({ type: 'cut' });
  }
}
