import { RNG } from '../core/rng';
import { CAMINITO, COLORS, DONE_COLORS, FRONTS, NEED, colX, edgeX, type Paint } from './caminitoTuning';

export interface Cell {
  id: number;
  /** 0: la fila de la vereda. */
  floor: number;
  col: number;
  x: number;
  kind: 'chapa' | 'ventana' | 'puerta';
  color: (typeof DONE_COLORS)[number];
  /** La que hay que pintar (las demás ya estaban). */
  asked: boolean;
  /** De 0 (gris) a 1 (pintada). */
  paint: number;
  /** Lo que le falta para secarse (s). */
  fresh: number;
  /** Una paloma la arruinó. */
  spoiled: boolean;
}
export interface Can {
  color: Paint;
  x: number;
}
export interface Sorete {
  floor: number;
  x: number;
  look: number;
  done: boolean;
}
export interface Coin {
  x: number;
  y: number;
  taken: boolean;
}
export interface Pigeon {
  id: number;
  col: number;
  x: number;
  mood: 'llega' | 'avisa' | 'vuela';
  t: number;
}
export interface Drop {
  id: number;
  col: number;
  x: number;
  y: number;
}
export interface Ball {
  id: number;
  x: number;
  dir: 1 | -1;
  /** Lo que falta para que aparezca. */
  warn: number;
}
export interface Front {
  cells: Cell[];
  cans: Can[];
  /** Las escaleras de cada piso al de arriba. */
  up: number[][];
  gaps: { floor: number; x: number }[];
  soretes: Sorete[];
  coins: Coin[];
}
export type HitBy = 'sorete' | 'paloma' | 'pelota';
export type CaminitoEvent =
  | { type: 'jump' | 'land' | 'climb' | 'dry' | 'front' | 'move' | 'win' | 'late' }
  | { type: 'dip'; can: Can }
  | { type: 'painted' | 'spoiled'; cell: Cell }
  | { type: 'coin'; coin: Coin }
  | { type: 'pigeon' | 'scared'; pigeon: Pigeon }
  | { type: 'ball'; ball: Ball }
  | { type: 'hit'; by: HitBy };

export interface CaminitoInput {
  x: number;
  y: number;
  jump: boolean;
}

const { cell, floors, roller, pigeon, ball: pelota, climb } = CAMINITO;
const [LEFT, RIGHT] = [14, 466];
const START = 100;

/** La lógica de pintar, sin dibujos: la maneja la escena y la juega un robot en las pruebas. */
export class CaminitoRun {
  phase: 'paint' | 'move' | 'won' | 'lost' = 'paint';
  time = 0;
  /** El frente que se está pintando. Las posiciones se miden desde su borde izquierdo. */
  at = 0;
  /** Al pasar al que sigue, de 0 a 1. */
  moving = 0;
  x = START;
  /** Los pies. */
  y: number = floors[0];
  vy = 0;
  floor = 0;
  grounded = true;
  climbing: { from: number; to: number; x: number; t: number } | null = null;
  /** Lo que tiene el rodillo. */
  brush: { color: Paint; coats: number; dry: number } | null = null;
  /** La chapa que está pintando ahora. */
  busy: Cell | null = null;
  dizzy = 0;
  safe = 0;
  hits = 0;
  coins = 0;
  spoils = 0;
  readonly fronts: Front[];
  pigeons: Pigeon[] = [];
  drops: Drop[] = [];
  balls: Ball[] = [];
  private readonly rng: RNG;
  private ids = 0;
  private still = 0;
  private dropReady = true;
  private nextPigeon: number;
  private nextBall: number;
  private leftFrom = { x: 0, y: 0 };

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.fronts = CAMINITO.fronts.map((_, i) => this.build(i));
    this.nextPigeon = CAMINITO.fronts[0].pigeon;
    this.nextBall = CAMINITO.fronts[0].ball;
  }

  get front(): Front {
    return this.fronts[this.at];
  }
  get left(): number {
    return Math.max(0, CAMINITO.time - this.time);
  }
  /** Las que ya están, de todas las que hay que pintar. */
  get done(): number {
    return this.fronts.reduce((n, f) => n + f.cells.filter((c) => c.asked && c.paint >= 1).length, 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return 1 + CAMINITO.stars.filter((s) => this.left >= s).length;
  }
  get score(): number {
    const { points } = CAMINITO;
    if (this.phase !== 'won') return 0;
    return Math.max(points.arrive, Math.round(points.arrive + NEED * points.chapa + this.left * points.second - this.hits * points.hit)) + this.coins * points.coin;
  }
  /** Dónde se lo ve, contando los frentes que quedaron atrás. */
  get worldX(): number {
    if (this.phase !== 'move') return this.at * 480 + this.x;
    return this.at * 480 + this.leftFrom.x + (480 + START - this.leftFrom.x) * this.moving;
  }

  private shuffle<T>(list: readonly T[]): T[] {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = this.rng.int(0, i);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  private build(index: number): Front {
    const def = CAMINITO.fronts[index];
    const colors = this.shuffle(COLORS).slice(0, def.colors);
    const cells: Cell[] = FRONTS[index].flatMap((row, r) =>
      [...row].map((ch, col) => ({
        id: this.ids++,
        floor: FRONTS[index].length - 1 - r,
        col,
        x: colX(col),
        kind: ch === 'o' ? ('ventana' as const) : ch === 'D' ? ('puerta' as const) : ('chapa' as const),
        color: this.rng.pick(DONE_COLORS),
        asked: false,
        paint: 1,
        fresh: 0,
        spoiled: false,
      })),
    );
    this.shuffle(cells.filter((c) => c.kind === 'chapa'))
      .slice(0, def.need)
      .forEach((c, i) => Object.assign(c, { asked: true, paint: 0, color: colors[i % colors.length] }));

    const up = def.up.map((ks) => ks.map(edgeX));
    const gaps = def.gaps.map(([floor, col]) => ({ floor, x: colX(col) }));
    const cans = def.cans.map((k, i) => ({ color: colors[i], x: edgeX(k) }));
    // Los soretes, lejos de donde hay que quedarse quieto: escaleras, tachos y huecos.
    const taken = (floor: number, x: number): boolean =>
      [...(up[floor] ?? []), ...(up[floor - 1] ?? []), ...(floor === 0 ? [...cans.map((c) => c.x), START] : [])].some((v) => Math.abs(v - x) < 22) || gaps.some((g) => g.floor === floor && Math.abs(g.x - x) < 46);
    const spots = this.shuffle(floors.flatMap((_, floor) => Array.from({ length: 21 }, (_, i) => ({ floor, x: 36 + i * 20 })))).filter((s) => !taken(s.floor, s.x));
    const soretes: Sorete[] = [];
    for (const s of spots) {
      if (soretes.length === def.soretes) break;
      if (soretes.some((o) => o.floor === s.floor && Math.abs(o.x - s.x) < 90)) continue;
      soretes.push({ ...s, look: soretes.length % 3, done: false });
    }
    // Las monedas cuelgan: hay que saltar para agarrarlas.
    const coins = this.shuffle(floors.flatMap((y, floor) => Array.from({ length: cell.cols }, (_, col) => ({ x: colX(col), y: y - 46, floor }))))
      .filter((c) => !soretes.some((s) => s.floor === c.floor && Math.abs(s.x - c.x) < 24) && !gaps.some((g) => g.floor === c.floor && g.x === c.x))
      .slice(0, def.coins)
      .map(({ x, y }) => ({ x, y, taken: false }));
    return { cells, cans, up, gaps, soretes, coins };
  }

  cellAt(x: number, floor: number): Cell | null {
    return this.front.cells.find((c) => c.floor === floor && Math.abs(c.x - x) <= cell.half) ?? null;
  }

  step(dt: number, input: CaminitoInput): CaminitoEvent[] {
    const out: CaminitoEvent[] = [];
    if (this.phase === 'move') this.move(dt, out);
    if (this.phase !== 'paint') return out;
    this.time += dt;
    this.dizzy = Math.max(0, this.dizzy - dt);
    this.safe = Math.max(0, this.safe - dt);
    if (this.brush && (this.brush.dry -= dt) <= 0) {
      this.brush = null;
      out.push({ type: 'dry' });
    }
    this.walk(dt, input, out);
    this.work(dt, input, out);
    this.birds(dt, out);
    this.rollBalls(dt, out);
    this.touch(out);
    if (this.front.cells.every((c) => c.paint >= 1)) this.finish(out);
    else if (this.time >= CAMINITO.time) {
      this.phase = 'lost';
      out.push({ type: 'late' });
    }
    return out;
  }

  private walk(dt: number, input: CaminitoInput, out: CaminitoEvent[]): void {
    const c = this.climbing;
    if (c) {
      c.t = Math.min(1, c.t + dt / climb.secs);
      this.x += (c.x - this.x) * Math.min(1, dt * 14);
      this.y = floors[c.from] + (floors[c.to] - floors[c.from]) * c.t;
      if (c.t === 1) {
        this.floor = c.to;
        this.climbing = null;
      }
      return;
    }
    const free = this.dizzy === 0;
    const vx = free ? Math.max(-1, Math.min(1, input.x)) * CAMINITO.walk : 0;
    this.x = Math.max(LEFT, Math.min(RIGHT, this.x + vx * dt));
    if (this.grounded) {
      if (free && input.jump) {
        this.vy = -CAMINITO.jump;
        this.grounded = false;
        out.push({ type: 'jump' });
      } else if (this.overGap()) {
        this.vy = 0;
        this.grounded = false;
      } else if (free && Math.abs(input.y) > 0.5 && Math.abs(input.y) > Math.abs(input.x)) {
        // Para arriba, por una escalera; para abajo, se descuelga donde esté.
        const near = input.y < 0 ? this.front.up[this.floor]?.find((x) => Math.abs(x - this.x) <= climb.reach) : undefined;
        if (near !== undefined) {
          this.climbing = { from: this.floor, to: this.floor + 1, x: near, t: 0 };
          out.push({ type: 'climb' });
          return;
        }
        if (input.y > 0 && this.floor > 0 && this.dropReady) {
          this.floor--;
          this.vy = 40;
          this.grounded = false;
          this.dropReady = false;
        }
      }
      // De a un piso por vez: hay que soltar la flecha para bajar otro.
      if (input.y < 0.3) this.dropReady = true;
    }
    if (this.grounded) return;
    this.vy += CAMINITO.gravity * dt;
    this.y += this.vy * dt;
    if (this.vy <= 0) return;
    // Cae por el hueco al piso de abajo (no duele).
    if (this.y >= floors[this.floor] && this.overGap()) this.floor--;
    if (this.y >= floors[this.floor]) {
      this.y = floors[this.floor];
      this.vy = 0;
      this.grounded = true;
      out.push({ type: 'land' });
    }
  }

  private overGap(): boolean {
    return this.front.gaps.some((g) => g.floor === this.floor && Math.abs(g.x - this.x) < CAMINITO.gap / 2 - 3);
  }

  private work(dt: number, input: CaminitoInput, out: CaminitoEvent[]): void {
    this.busy = null;
    for (const c of this.front.cells) c.fresh = Math.max(0, c.fresh - dt);
    if (!this.grounded || this.climbing || this.dizzy > 0) {
      this.still = 0;
      return;
    }
    // Quieto delante de un tacho, moja el rodillo.
    this.still = Math.abs(input.x) < 0.2 ? this.still + dt : 0;
    const can = this.floor === 0 && this.still >= roller.dip ? this.front.cans.find((c) => Math.abs(c.x - this.x) <= roller.reach) : undefined;
    if (can && (this.brush?.color !== can.color || this.brush.coats < roller.coats || this.brush.dry < roller.dry * 0.7)) {
      this.brush = { color: can.color, coats: roller.coats, dry: roller.dry };
      out.push({ type: 'dip', can });
    }
    const target = this.cellAt(this.x, this.floor);
    if (!target || target.paint >= 1 || this.brush?.color !== target.color) return;
    this.busy = target;
    target.paint = Math.min(1, target.paint + dt / roller.secs);
    if (target.paint < 1) return;
    target.fresh = CAMINITO.fresh;
    target.spoiled = false;
    if (--this.brush.coats === 0) this.brush = null;
    out.push({ type: 'painted', cell: target });
  }

  private birds(dt: number, out: CaminitoEvent[]): void {
    const def = CAMINITO.fronts[this.at];
    if ((this.nextPigeon -= dt) <= 0) {
      this.nextPigeon = def.pigeon;
      // Casi siempre van a lo recién pintado; si no, adonde esté quien pinta.
      const wet = this.front.cells.filter((c) => c.fresh > pigeon.arrive);
      const col = wet.length && this.rng.chance(pigeon.aim) ? this.rng.pick(wet).col : Math.max(0, Math.min(cell.cols - 1, Math.floor((this.x - cell.x0) / cell.w)));
      const p: Pigeon = { id: this.ids++, col, x: colX(col), mood: 'llega', t: 0 };
      this.pigeons.push(p);
      out.push({ type: 'pigeon', pigeon: p });
    }
    for (const p of this.pigeons) {
      p.t += dt;
      // Saltando en el piso de arriba se la espanta.
      if (p.mood !== 'vuela' && this.floor === 2 && !this.grounded && !this.climbing && Math.abs(p.x - this.x) < pigeon.scare) {
        Object.assign(p, { mood: 'vuela', t: 0 });
        this.coins++;
        out.push({ type: 'scared', pigeon: p });
      } else if (p.mood === 'llega' && p.t >= pigeon.arrive) Object.assign(p, { mood: 'avisa', t: 0 });
      else if (p.mood === 'avisa' && p.t >= pigeon.warn) {
        this.drops.push({ id: this.ids++, col: p.col, x: p.x, y: pigeon.y });
        Object.assign(p, { mood: 'vuela', t: 0 });
      }
    }
    this.pigeons = this.pigeons.filter((p) => p.mood !== 'vuela' || p.t < pigeon.leave);
    this.drops = this.drops.filter((d) => {
      const before = d.y;
      d.y += pigeon.fall * dt;
      if (this.safe === 0 && Math.abs(d.x - this.x) < 12 && d.y > this.y - 40 && d.y < this.y) {
        this.hurt('paloma', out);
        return false;
      }
      const hit = this.front.cells.find((c) => c.col === d.col && c.fresh > 0 && before < floors[c.floor] - 34 && d.y >= floors[c.floor] - 34);
      if (hit) {
        Object.assign(hit, { paint: 0, fresh: 0, spoiled: true });
        this.spoils++;
        out.push({ type: 'spoiled', cell: hit });
        return false;
      }
      return d.y < floors[0];
    });
  }

  private rollBalls(dt: number, out: CaminitoEvent[]): void {
    const every = CAMINITO.fronts[this.at].ball;
    if (every && (this.nextBall -= dt) <= 0) {
      this.nextBall = every;
      const dir = this.rng.pick([1, -1] as const);
      const b: Ball = { id: this.ids++, x: dir > 0 ? -14 : 494, dir, warn: pelota.warn };
      this.balls.push(b);
      out.push({ type: 'ball', ball: b });
    }
    for (const b of this.balls) {
      if (b.warn > 0) b.warn -= dt;
      else b.x += b.dir * pelota.speed * dt;
    }
    this.balls = this.balls.filter((b) => b.x > -20 && b.x < 500);
  }

  private touch(out: CaminitoEvent[]): void {
    const { front } = this;
    for (const c of front.coins) {
      if (c.taken || Math.abs(c.x - this.x) > 13 || Math.abs(this.y - 34 - c.y) > 9) continue;
      c.taken = true;
      this.coins++;
      out.push({ type: 'coin', coin: c });
    }
    if (this.safe > 0 || this.climbing) return;
    const low = this.y > floors[this.floor] - 6;
    const pooped = low ? front.soretes.find((s) => !s.done && s.floor === this.floor && Math.abs(s.x - this.x) < CAMINITO.sorete) : undefined;
    if (pooped) {
      pooped.done = true;
      this.hurt('sorete', out);
      return;
    }
    if (this.y > floors[0] - 10 && this.balls.some((b) => b.warn <= 0 && Math.abs(b.x - this.x) < pelota.r)) this.hurt('pelota', out);
  }

  private hurt(by: HitBy, out: CaminitoEvent[]): void {
    this.hits++;
    this.dizzy = CAMINITO.dizzy;
    this.safe = CAMINITO.dizzy + CAMINITO.safe;
    // Con el susto se le cae la pintura.
    this.brush = null;
    out.push({ type: 'hit', by });
  }

  private finish(out: CaminitoEvent[]): void {
    Object.assign(this, { pigeons: [], drops: [], balls: [], brush: null, busy: null, dizzy: 0 });
    out.push({ type: 'front' });
    if (this.at === this.fronts.length - 1) {
      this.phase = 'won';
      out.push({ type: 'win' });
      return;
    }
    this.phase = 'move';
    this.moving = 0;
    this.leftFrom = { x: this.x, y: this.y };
  }

  private move(dt: number, out: CaminitoEvent[]): void {
    this.moving = Math.min(1, this.moving + dt / CAMINITO.move);
    // Se baja del andamio de un salto, y camina.
    const t = Math.min(1, this.moving / 0.3);
    this.y = this.leftFrom.y + (floors[0] - this.leftFrom.y) * t * t;
    if (this.moving < 1) return;
    this.at++;
    const def = CAMINITO.fronts[this.at];
    Object.assign(this, { phase: 'paint', x: START, y: floors[0], vy: 0, floor: 0, grounded: true, climbing: null, still: 0, safe: 0.5, nextPigeon: def.pigeon, nextBall: def.ball });
    out.push({ type: 'move' });
  }
}
