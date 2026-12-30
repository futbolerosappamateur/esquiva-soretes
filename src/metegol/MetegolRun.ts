import { RNG } from '../core/rng';
import { JUEGO, MESA, PELOTA, VARILLAS, type Side } from './metegolTuning';

export type MetegolEvent =
  | { type: 'kick'; side: Side; x: number; y: number }
  | { type: 'swing' }
  | { type: 'block'; side: Side; x: number; y: number }
  | { type: 'wall'; x: number; y: number }
  | { type: 'goal'; side: Side }
  | { type: 'coin'; x: number; y: number }
  | { type: 'drop'; x: number; y: number }
  | { type: 'splat'; x: number; y: number }
  | { type: 'serve' }
  | { type: 'win' }
  | { type: 'lose' };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const other = (side: Side): Side => (side === 'me' ? 'rival' : 'me');
/** Para dónde ataca cada uno. */
const dirOf = (side: Side) => (side === 'me' ? 1 : -1);

/**
 * El metegol: se elige una altura y todas las varillas propias llevan ahí al
 * jugador que tengan más cerca; el botón patea. La pelota que va para el arco
 * de enfrente pasa entre los propios, que levantan los pies. Una paloma tira
 * soretes en la mesa: la pelota que los pisa se embarra y va lenta.
 */
export class MetegolRun {
  phase: 'play' | 'rest' | 'won' | 'lost' = 'play';
  time = 0;
  goals: Record<Side, number> = { me: 0, rival: 0 };
  coins = 0;
  ball = { x: 0, y: 0, vx: 0, vy: 0 };
  /** Lo que le queda de embarrada. */
  dirty = 0;
  /** Lo corrida que está cada varilla. */
  offs: number[] = VARILLAS.map(() => 0);
  /** Lo que queda de cada patada (0, los pies quietos). */
  kicking: Record<Side, number> = { me: 0, rival: 0 };
  soretes: { x: number; y: number }[] = [];
  loose: { x: number; y: number }[] = [];
  /** El último que la tocó. */
  touched: Side = 'rival';
  shots = 0;
  private cool: Record<Side, number> = { me: 0, rival: 0 };
  /** Ya le pegó con esta patada. */
  private spent: Record<Side, boolean> = { me: false, rival: false };
  private wait = 0;
  /** Hacia qué arco sale la pelota: el del que recibió el gol, que la saca. */
  private toward: Side = 'me';
  private look = 0;
  private aim: number = MESA.mid;
  private nextDrop: number = JUEGO.sorete.first;
  private nextCoin: number = JUEGO.coin.first;
  private spawned = 0;
  private readonly rand: () => number;

  constructor(seed: number) {
    const rng = new RNG(seed);
    this.rand = () => rng.next();
    this.serve();
  }

  get score(): number {
    const { gol, coin, valla } = JUEGO.score;
    return this.goals.me * gol + this.coins * coin + (this.phase === 'won' ? (JUEGO.goles - this.goals.rival) * valla : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.goals.rival <= JUEGO.stars.three ? 3 : this.goals.rival <= JUEGO.stars.two ? 2 : 1;
  }
  /** Las alturas de los jugadores de la varilla `i`. */
  men(i: number): number[] {
    const { men, gap } = VARILLAS[i];
    return Array.from({ length: men }, (_, k) => MESA.mid + (k - (men - 1) / 2) * gap + this.offs[i]);
  }

  /** `aim`: la altura a la que se quieren los jugadores. */
  step(dt: number, aim: number, kick: boolean): MetegolEvent[] {
    const out: MetegolEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    this.slide('me', aim, JUEGO.speed, dt);
    for (const side of ['me', 'rival'] as const) {
      this.kicking[side] = Math.max(0, this.kicking[side] - dt);
      this.cool[side] -= dt;
    }
    if (kick && this.swing('me')) out.push({ type: 'swing' });
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.phase = 'play';
        this.serve();
        out.push({ type: 'serve' });
      }
      return out;
    }
    this.think(dt);
    this.scatter(out);
    this.move(dt, out);
    return out;
  }

  // ---------------------------------------------------------------- adentro

  private serve(): void {
    const a = (this.rand() - 0.5) * 1.6;
    const d = -dirOf(this.toward);
    this.ball = { x: (MESA.x0 + MESA.x1) / 2, y: MESA.mid + (this.rand() - 0.5) * 60, vx: d * JUEGO.serve * Math.cos(a), vy: JUEGO.serve * Math.sin(a) };
    this.dirty = 0;
  }

  /** Cada varilla lleva a `aim` al jugador que le quede más cerca. */
  private slide(side: Side, aim: number, speed: number, dt: number): void {
    VARILLAS.forEach((v, i) => {
      if (v.side !== side) return;
      let best = this.offs[i];
      let cost = Infinity;
      for (let k = 0; k < v.men; k++) {
        const want = aim - MESA.mid - (k - (v.men - 1) / 2) * v.gap;
        const off = clamp(want, -v.range, v.range);
        // Primero, el que llega; entre los que llegan, el que se mueve menos.
        const c = Math.abs(want - off) * 4 + Math.abs(off - this.offs[i]);
        if (c < cost) [best, cost] = [off, c];
      }
      const run = speed * dt * (side === 'rival' && v.men === 1 ? JUEGO.arquero : 1);
      this.offs[i] += clamp(best - this.offs[i], -run, run);
    });
  }

  private swing(side: Side): boolean {
    if (this.cool[side] > 0) return false;
    this.cool[side] = JUEGO.patada.wait;
    this.kicking[side] = JUEGO.patada.time;
    this.spent[side] = false;
    return true;
  }

  /** El otro equipo: mira cada tanto, le pifia un poco y patea cuando la tiene. */
  private think(dt: number): void {
    const r = JUEGO.rival[Math.min(this.goals.me, JUEGO.rival.length - 1)];
    this.look -= dt;
    if (this.look <= 0) {
      this.look = r.look;
      this.aim = this.ball.y + (this.rand() * 2 - 1) * r.error;
    }
    this.slide('rival', this.aim, r.speed, dt);
    if (this.reach('rival') && this.rand() < r.eager * dt) this.swing('rival');
  }

  /** El jugador que puede patearla, y lo corrida que la tiene. */
  private reach(side: Side): { x: number; dy: number } | null {
    const { x, y } = this.ball;
    for (let i = 0; i < VARILLAS.length; i++) {
      if (VARILLAS[i].side !== side || Math.abs(VARILLAS[i].x - x) > JUEGO.pie.x) continue;
      for (const m of this.men(i)) if (Math.abs(m - y) <= JUEGO.pie.y) return { x: VARILLAS[i].x, dy: y - m };
    }
    return null;
  }

  /** La paloma y las monedas. Caen entre varilla y varilla, para que se vean. */
  private scatter(out: MetegolEvent[]): void {
    const spot = () => ({ x: MESA.x0 + ((MESA.x1 - MESA.x0) * (2 + Math.floor(this.rand() * 5))) / 8, y: MESA.y0 + 20 + this.rand() * (MESA.y1 - MESA.y0 - 40) });
    const free = (p: { x: number; y: number }) => [...this.soretes, ...this.loose, this.ball].every((o) => Math.hypot(o.x - p.x, o.y - p.y) > 26);
    if (this.time >= this.nextDrop) {
      this.nextDrop = this.time + JUEGO.sorete.every;
      const p = spot();
      if (this.soretes.length < JUEGO.sorete.max && free(p)) {
        this.soretes.push(p);
        out.push({ type: 'drop', ...p });
      }
    }
    if (this.time >= this.nextCoin) {
      this.nextCoin = this.time + JUEGO.coin.every;
      const p = spot();
      if (this.loose.length < JUEGO.coin.max && this.spawned < JUEGO.coin.total && free(p)) {
        this.spawned += 1;
        this.loose.push(p);
      }
    }
  }

  private move(dt: number, out: MetegolEvent[]): void {
    const b = this.ball;
    this.dirty = Math.max(0, this.dirty - dt);
    this.shoot(out);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    this.blocks(out);
    this.pick(out);
    // Las barandas.
    const [top, bottom] = [MESA.y0 + PELOTA.r, MESA.y1 - PELOTA.r];
    if (b.y < top || b.y > bottom) {
      b.y = clamp(b.y, top, bottom);
      b.vy = (b.y === top ? 1 : -1) * Math.abs(b.vy) * JUEGO.rebote.wall;
      out.push({ type: 'wall', x: b.x, y: b.y });
    }
    const [left, right] = [MESA.x0 + PELOTA.r, MESA.x1 - PELOTA.r];
    if (b.x < left || b.x > right) {
      const side: Side = b.x > right ? 'me' : 'rival';
      if (Math.abs(b.y - MESA.mid) <= MESA.arco - 3) return this.goal(side, out);
      b.x = clamp(b.x, left, right);
      b.vx = -dirOf(side) * Math.abs(b.vx) * JUEGO.rebote.wall;
      out.push({ type: 'wall', x: b.x, y: b.y });
    }
    this.pace(dt);
  }

  /** Se frena de a poco, pero nunca se queda dormida entre dos varillas. */
  private pace(dt: number): void {
    const b = this.ball;
    const k = Math.exp(-PELOTA.drag * dt);
    b.vx *= k;
    b.vy *= k;
    const slow = this.dirty > 0;
    const minX = slow ? PELOTA.minX / 2 : PELOTA.minX;
    if (Math.abs(b.vx) < minX) b.vx = minX * (b.vx < 0 || (b.vx === 0 && this.rand() < 0.5) ? -1 : 1);
    const v = Math.hypot(b.vx, b.vy);
    const s = clamp(v, slow ? JUEGO.sorete.speed : PELOTA.min, PELOTA.max) / v;
    b.vx *= s;
    b.vy *= s;
  }

  private shoot(out: MetegolEvent[]): void {
    for (const side of ['me', 'rival'] as const) {
      if (this.kicking[side] <= 0 || this.spent[side]) continue;
      const hit = this.reach(side);
      if (!hit) continue;
      this.spent[side] = true;
      const { tiro, pie } = JUEGO;
      const power = this.dirty > 0 ? tiro.dirty : tiro[side];
      const a = side === 'me' ? (hit.dy / pie.y) * tiro.angle : (this.rand() * 2 - 1) * tiro.angle * 0.7;
      Object.assign(this.ball, { vx: dirOf(side) * power * Math.cos(a), vy: power * Math.sin(a) });
      this.touched = side;
      if (side === 'me') this.shots += 1;
      out.push({ type: 'kick', side, x: this.ball.x, y: this.ball.y });
    }
  }

  /** El cuerpo ataja sólo lo que viene en contra. */
  private blocks(out: MetegolEvent[]): void {
    const b = this.ball;
    const R = JUEGO.cuerpo + PELOTA.r;
    for (let i = 0; i < VARILLAS.length; i++) {
      const { side, x } = VARILLAS[i];
      const d = dirOf(side);
      if (b.vx * d > 0 || Math.abs(b.x - x) > R) continue;
      for (const m of this.men(i)) {
        const dy = b.y - m;
        if (Math.hypot(b.x - x, dy) > R) continue;
        b.vx = d * Math.max(PELOTA.minX, Math.abs(b.vx) * JUEGO.rebote.man);
        b.vy = b.vy * JUEGO.rebote.man + dy * 7;
        this.touched = side;
        out.push({ type: 'block', side, x: b.x, y: b.y });
        return;
      }
    }
  }

  private pick(out: MetegolEvent[]): void {
    const b = this.ball;
    const on = (r: number) => (p: { x: number; y: number }) => Math.hypot(p.x - b.x, p.y - b.y) < r + PELOTA.r;
    const bad = this.soretes.findIndex(on(JUEGO.sorete.r));
    if (bad >= 0) {
      const [p] = this.soretes.splice(bad, 1);
      const a = (this.rand() - 0.5) * 2;
      Object.assign(b, { vx: Math.sign(b.vx || 1) * JUEGO.sorete.speed * Math.cos(a), vy: JUEGO.sorete.speed * Math.sin(a) });
      this.dirty = JUEGO.sorete.dirty;
      out.push({ type: 'splat', ...p });
    }
    if (this.touched !== 'me') return;
    const good = this.loose.findIndex(on(JUEGO.coin.r));
    if (good < 0) return;
    const [p] = this.loose.splice(good, 1);
    this.coins += 1;
    out.push({ type: 'coin', ...p });
  }

  private goal(side: Side, out: MetegolEvent[]): void {
    this.goals[side] += 1;
    if (side === 'me') this.coins += 1;
    out.push({ type: 'goal', side });
    if (this.goals[side] >= JUEGO.goles) {
      this.phase = side === 'me' ? 'won' : 'lost';
      out.push({ type: side === 'me' ? 'win' : 'lose' });
      return;
    }
    this.phase = 'rest';
    this.wait = JUEGO.rest;
    this.toward = other(side);
  }
}
