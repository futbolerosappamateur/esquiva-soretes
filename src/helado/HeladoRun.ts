import { RNG } from '../core/rng';
import { BOCHA, CONO, CUCHARA, GUSTOS, JUEGO, PEDIDOS } from './heladoTuning';

/** Lo que trae la cuchara: un gusto, la cereza del final o un sorete disfrazado. */
export type Carga = number | 'cereza' | 'sorete';
export type HeladoEvent =
  | { type: 'drop' }
  | { type: 'land'; perfect: boolean; coin: boolean }
  | { type: 'miss'; x: number; what: Carga }
  | { type: 'dodge'; x: number | null }
  | { type: 'yuck' }
  | { type: 'topple'; from: number }
  | { type: 'melt' }
  | { type: 'served' }
  | { type: 'next' }
  | { type: 'win' }
  | { type: 'lose' };

/**
 * La torre de helado: la cuchara va y viene, y hay que soltar cada bocha justo
 * arriba de la anterior. Si la torre se tuerce mucho, se cae la punta; y si la
 * cuchara trae un sorete, se lo deja pasar (o se lo tira al costado).
 */
export class HeladoRun {
  phase: 'swing' | 'fall' | 'wait' | 'rest' | 'won' | 'lost' = 'swing';
  pedidoN = 0;
  time = 0;
  coins = 0;
  lives: number = JUEGO.vidas;
  /** Lo que queda antes de que se derrita. */
  left = 0;
  /** La torre, de abajo para arriba: el gusto y lo corrida que está del medio del cucurucho. */
  tower: { gusto: number; off: number }[] = [];
  /** La cereza, ya puesta. */
  cherry: { off: number } | null = null;
  load: Carga = 0;
  spoonX: number = CONO.x;
  ball = { x: 0, y: 0, vy: 0 };
  perfects = 0;
  dodged = 0;
  private points = 0;
  private swing = 0;
  private wait = 0;
  private held = 0;
  /** Las alturas donde ya se pagó, para que rehacer lo caído no sume dos veces. */
  private paid = 0;
  private coined = new Set<number>();
  /** Las bochas antes de las que viene un sorete. */
  private traps = new Set<number>();
  private readonly rand: () => number;

  constructor(seed: number) {
    const rng = new RNG(seed);
    this.rand = () => rng.next();
    this.start();
  }

  get pedido(): (typeof PEDIDOS)[number] {
    return PEDIDOS[this.pedidoN];
  }
  get lost(): number {
    return JUEGO.vidas - this.lives;
  }
  get score(): number {
    return this.points + this.coins * JUEGO.score.coin + (this.phase === 'won' ? (this.lives - 1) * JUEGO.score.vida : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.lost <= JUEGO.stars.three ? 3 : this.lost <= JUEGO.stars.two ? 2 : 1;
  }
  /** Lo que se corre por el bamboleo a la altura `n` (0, el borde del cucurucho). */
  sway(n: number): number {
    const top = this.tower.length;
    if (!top) return 0;
    const amp = JUEGO.baile.lean * Math.abs(this.tower[top - 1].off) + JUEGO.baile.tall * top;
    return amp * Math.sin(this.time * JUEGO.baile.speed) * (n / top) ** 1.5;
  }
  /** El centro de la bocha `i`. */
  spot(i: number): { x: number; y: number } {
    return { x: CONO.x + this.tower[i].off + this.sway(i + 1), y: CONO.y - 8 - i * BOCHA.step };
  }
  /** Dónde se apoya la próxima. */
  get target(): { x: number; y: number } {
    const n = this.tower.length;
    return { x: n ? this.spot(n - 1).x : CONO.x, y: CONO.y - 8 - n * BOCHA.step };
  }

  step(dt: number, press: boolean): HeladoEvent[] {
    const out: HeladoEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.pedidoN += 1;
        this.start();
        out.push({ type: 'next' });
      }
      return out;
    }
    this.left -= dt;
    if (this.left <= 0) {
      this.left = JUEGO.perdon;
      out.push({ type: 'melt' });
      this.hurt(out);
      if ((this.phase as string) === 'lost') return out;
    }
    this.swing += this.pedido.speed * dt;
    this.spoonX = CONO.x + CUCHARA.side * Math.cos(this.swing);
    if (this.phase === 'wait') {
      this.wait -= dt;
      if (this.wait <= 0) this.serve();
    } else if (this.phase === 'swing') {
      this.held += dt;
      if (press) {
        this.phase = 'fall';
        this.ball = { x: this.spoonX, y: CUCHARA.y, vy: JUEGO.fall.from };
        out.push({ type: 'drop' });
      } else if (this.load === 'sorete' && this.held >= JUEGO.sorete) this.dodge(null, out);
    } else this.fall(dt, out);
    return out;
  }

  // ---------------------------------------------------------------- adentro

  private start(): void {
    this.tower = [];
    this.cherry = null;
    this.paid = 0;
    this.coined.clear();
    this.traps.clear();
    // Nunca antes de la primera: primero se aprende a soltar.
    while (this.traps.size < this.pedido.soretes) this.traps.add(1 + Math.floor(this.rand() * (this.pedido.bochas - 1)));
    this.left = this.pedido.time;
    this.swing = this.rand() < 0.5 ? 0 : Math.PI;
    this.spoonX = CONO.x + CUCHARA.side * Math.cos(this.swing);
    this.serve();
  }
  /** Lo que sigue en la cuchara. */
  private serve(): void {
    const n = this.tower.length;
    this.phase = 'swing';
    this.held = 0;
    if (this.traps.delete(n)) this.load = 'sorete';
    else if (n >= this.pedido.bochas) this.load = 'cereza';
    else {
      const last = this.tower[n - 1]?.gusto;
      do this.load = Math.floor(this.rand() * GUSTOS);
      while (this.load === last);
    }
  }
  private again(): void {
    this.phase = 'wait';
    this.wait = JUEGO.otra;
  }
  private hurt(out: HeladoEvent[]): void {
    this.lives -= 1;
    if (this.lives > 0) return;
    this.phase = 'lost';
    out.push({ type: 'lose' });
  }
  private dodge(x: number | null, out: HeladoEvent[]): void {
    this.dodged += 1;
    this.points += JUEGO.score.sorete;
    out.push({ type: 'dodge', x });
    this.again();
  }

  private fall(dt: number, out: HeladoEvent[]): void {
    const b = this.ball;
    const was = b.y;
    b.vy += JUEGO.fall.gravity * dt;
    b.y += b.vy * dt;
    const { x, y } = this.target;
    // Pasó por la altura de la punta: o se apoya, o sigue de largo.
    if (was < y && b.y >= y && Math.abs(b.x - x) <= JUEGO.agarra) this.land(b.x - x, out);
    else if (b.y >= CONO.floor) {
      if (this.load === 'sorete') return this.dodge(b.x, out);
      out.push({ type: 'miss', x: b.x, what: this.load });
      this.again();
      this.hurt(out);
    }
  }

  private land(dx: number, out: HeladoEvent[]): void {
    const { load } = this;
    if (load === 'sorete') {
      out.push({ type: 'yuck' });
      this.again();
      this.hurt(out);
      return;
    }
    const n = this.tower.length;
    const perfect = Math.abs(dx) <= JUEGO.perfecta;
    const off = (n ? this.tower[n - 1].off : 0) + (perfect ? 0 : dx);
    if (load === 'cereza') this.cherry = { off };
    else this.tower.push({ gusto: load, off });
    const coin = perfect && !this.coined.has(n);
    if (n >= this.paid) {
      this.paid = n + 1;
      this.points += JUEGO.score.bocha;
    }
    if (perfect) this.perfects += 1;
    if (coin) {
      this.coined.add(n);
      this.coins += 1;
      this.points += JUEGO.score.perfecta;
    }
    out.push({ type: 'land', perfect, coin });
    if (load === 'cereza') return this.finish(out);
    this.again();
    if (Math.abs(off) <= JUEGO.limite) return;
    const from = Math.max(0, this.tower.length - JUEGO.derrumbe);
    out.push({ type: 'topple', from });
    this.tower.length = from;
    this.hurt(out);
  }

  private finish(out: HeladoEvent[]): void {
    this.points += JUEGO.score.pedido;
    out.push({ type: 'served' });
    if (this.pedidoN + 1 < PEDIDOS.length) {
      this.phase = 'rest';
      this.wait = JUEGO.rest;
    } else {
      this.phase = 'won';
      out.push({ type: 'win' });
    }
  }
}
