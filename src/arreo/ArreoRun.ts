import { RNG } from '../core/rng';
import { bordes, CORRAL, JUEGO, MANGA, POTRERO, SALIDA, TRANQUERA, VACAS, type Tipo } from './arreoTuning';

export type ArreoEvent =
  | { type: 'bark' }
  | { type: 'moo'; x: number; y: number }
  | { type: 'in'; x: number; y: number }
  | { type: 'plop'; x: number; y: number }
  | { type: 'slip'; x: number; y: number }
  | { type: 'round'; n: number }
  | { type: 'start' }
  | { type: 'hurry' }
  | { type: 'win' }
  | { type: 'lose' };

export interface Vaca {
  tipo: Tipo;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Para dónde mira. */
  dir: 1 | -1;
  /** Está escapando. */
  susto: boolean;
  /** Ya entró: va a su lugar del corral. */
  dentro: { x: number; y: number } | null;
}
type Punto = { x: number; y: number };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/**
 * El arreo: se maneja a la perra ovejera. Las vacas escapan para el lado
 * contrario, así que hay que darles la vuelta y empujarlas hacia la tranquera.
 * El botón ladra: las de cerca salen corriendo. Van dejando soretes por todo
 * el potrero; la perra que pisa uno patina.
 */
export class ArreoRun {
  phase: 'play' | 'rest' | 'won' | 'lost' = 'play';
  time = 0;
  tanda = 0;
  left: number = JUEGO.tandas[0].time;
  perra = { x: JUEGO.perro.x as number, y: JUEGO.perro.y as number, vx: 0, vy: 0, dir: 1 as 1 | -1 };
  vacas: Vaca[] = [];
  soretes: Punto[] = [];
  /** Lo que queda del ladrido y del resbalón. */
  barking = 0;
  slipping = 0;
  pisados = 0;
  guardadas = 0;
  private cool = 0;
  private grace = 0;
  private wait = 0;
  private hurried = false;
  /** Lo que cada vaca hace cuando está tranquila, y cuándo le toca dejar otro. */
  private mente = new Map<Vaca, { change: number; wx: number; wy: number; drop: number }>();
  private readonly rand: () => number;

  constructor(seed: number) {
    const rng = new RNG(seed);
    this.rand = () => rng.next();
    this.soltar();
  }

  get coins(): number {
    return this.guardadas;
  }
  get score(): number {
    const { vaca, coin, limpio, limpios } = JUEGO.score;
    return this.guardadas * (vaca + coin) + (this.phase === 'won' ? Math.max(0, limpios - this.pisados) * limpio : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.pisados <= JUEGO.stars.three ? 3 : this.pisados <= JUEGO.stars.two ? 2 : 1;
  }
  get faltan(): number {
    return this.vacas.filter((v) => !v.dentro).length;
  }

  /** `mx`, `my`: para dónde va la perra (hasta 1). */
  step(dt: number, mx: number, my: number, bark: boolean): ArreoEvent[] {
    const out: ArreoEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    this.cool -= dt;
    this.grace -= dt;
    this.barking = Math.max(0, this.barking - dt);
    this.runDog(dt, mx, my);
    if (bark && this.cool <= 0 && this.slipping <= 0) {
      this.cool = JUEGO.ladrido.wait;
      this.barking = JUEGO.ladrido.time;
      out.push({ type: 'bark' });
    }
    for (const v of this.vacas) this.walk(v, dt, out);
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.tanda += 1;
        this.phase = 'play';
        this.left = JUEGO.tandas[this.tanda].time;
        this.hurried = false;
        this.soltar();
        out.push({ type: 'start' });
      }
      return out;
    }
    this.tread(out);
    this.left -= dt;
    if (!this.hurried && this.left <= 10) {
      this.hurried = true;
      out.push({ type: 'hurry' });
    }
    if (this.faltan === 0) {
      const last = this.tanda === JUEGO.tandas.length - 1;
      this.phase = last ? 'won' : 'rest';
      this.wait = JUEGO.rest;
      out.push(last ? { type: 'win' } : { type: 'round', n: this.tanda + 1 });
    } else if (this.left <= 0) {
      this.left = 0;
      this.phase = 'lost';
      out.push({ type: 'lose' });
    }
    return out;
  }

  // ---------------------------------------------------------------- adentro

  /** Las vacas de la tanda, repartidas y lejos de la perra. */
  private soltar(): void {
    this.vacas = [];
    this.mente.clear();
    for (const tipo of JUEGO.tandas[this.tanda].vacas) {
      let p = { x: 0, y: 0 };
      for (let k = 0; k < 40; k++) {
        p = { x: SALIDA.x0 + this.rand() * (SALIDA.x1 - SALIDA.x0), y: SALIDA.y0 + this.rand() * (SALIDA.y1 - SALIDA.y0) };
        if ([...this.vacas, this.perra].every((o) => Math.hypot(o.x - p.x, o.y - p.y) > 40)) break;
      }
      const v: Vaca = { tipo, ...p, vx: 0, vy: 0, dir: this.rand() < 0.5 ? 1 : -1, susto: false, dentro: null };
      this.vacas.push(v);
      this.mente.set(v, { change: 0, wx: 0, wy: 0, drop: this.entre(JUEGO.sorete.min, JUEGO.sorete.max) * (0.4 + this.rand() * 0.6) });
    }
  }
  private entre(a: number, b: number): number {
    return a + this.rand() * (b - a);
  }

  private runDog(dt: number, mx: number, my: number): void {
    const d = this.perra;
    if (this.slipping > 0) {
      // Patina para donde venía.
      this.slipping = Math.max(0, this.slipping - dt);
      const k = Math.exp(-2.6 * dt);
      d.vx *= k;
      d.vy *= k;
    } else {
      const l = Math.max(1, Math.hypot(mx, my));
      const k = Math.min(1, 14 * dt);
      d.vx += ((mx / l) * JUEGO.perro.speed - d.vx) * k;
      d.vy += ((my / l) * JUEGO.perro.speed - d.vy) * k;
      if (Math.abs(d.vx) > 12) d.dir = d.vx > 0 ? 1 : -1;
    }
    const { r } = JUEGO.perro;
    d.x = clamp(d.x + d.vx * dt, POTRERO.x0 - 8 + r, POTRERO.x1 - r);
    const [top, bottom] = bordes(d.x);
    d.y = clamp(d.y + d.vy * dt, top - 8 + r, bottom);
  }

  private walk(v: Vaca, dt: number, out: ArreoEvent[]): void {
    const { corre, ladrido, miedo, r } = VACAS[v.tipo];
    if (v.dentro) {
      // Se acomoda en su lugar.
      const [dx, dy] = [v.dentro.x - v.x, v.dentro.y - v.y];
      const d = Math.hypot(dx, dy);
      const go = Math.min(d, 46 * dt);
      if (d > 1) [v.x, v.y] = [v.x + (dx / d) * go, v.y + (dy / d) * go];
      [v.vx, v.vy, v.susto] = [d > 1 ? (dx / d) * 46 : 0, 0, false];
      return;
    }
    const m = this.mente.get(v)!;
    let [wx, wy] = [0, 0];
    // El susto: para el lado contrario de la perra.
    const [ax, ay] = [v.x - this.perra.x, v.y - this.perra.y];
    const d = Math.hypot(ax, ay) || 1;
    const loud = this.barking > 0 && d < JUEGO.ladrido.r;
    const was = v.susto;
    v.susto = loud || d < miedo;
    if (v.susto) {
      const fear = loud ? ladrido : corre * Math.min(1, ((miedo - d) / miedo) * 2.4 + 0.25);
      wx = (ax / d) * fear;
      wy = (ay / d) * fear;
      if (!was && this.rand() < 0.35) out.push({ type: 'moo', x: v.x, y: v.y });
    } else {
      m.change -= dt;
      if (m.change <= 0) {
        m.change = this.entre(1.2, 3.6);
        const a = this.rand() * Math.PI * 2;
        const go = this.rand() < 0.55 ? JUEGO.calma : 0;
        [m.wx, m.wy] = [Math.cos(a) * go, Math.sin(a) * go * 0.7];
      }
      [wx, wy] = [m.wx, m.wy];
    }
    // No se pisan entre ellas, y no les gusta quedar contra el alambrado.
    for (const o of this.vacas) {
      if (o === v || o.dentro) continue;
      const [ox, oy] = [v.x - o.x, v.y - o.y];
      const q = Math.hypot(ox, oy) || 1;
      const near = r + VACAS[o.tipo].r;
      if (q < near) [wx, wy] = [wx + (ox / q) * 46 * (1 - q / near), wy + (oy / q) * 46 * (1 - q / near)];
    }
    const { x, mid } = TRANQUERA;
    const [top, bottom] = bordes(v.x);
    const push = (gap: number) => Math.max(0, 1 - gap / 34) * 50;
    wx += push(v.x - POTRERO.x0);
    wy += push(v.y - top) - push(bottom - v.y);
    // Adentro de la manga huelen la comida.
    if (v.x > MANGA + 22) [wx, wy] = [wx + 26, wy + clamp(mid - v.y, -14, 14)];

    const k = Math.min(1, 5 * dt);
    v.vx += (wx - v.vx) * k;
    v.vy += (wy - v.vy) * k;
    v.x = Math.max(POTRERO.x0, v.x + v.vx * dt);
    const [up, down] = bordes(v.x);
    v.y = clamp(v.y + v.vy * dt, up, down);
    if (Math.abs(v.vx) > 4) v.dir = v.vx > 0 ? 1 : -1;
    if (v.x > x + 4) return this.enter(v, out);
    m.drop -= dt * (v.susto ? JUEGO.sorete.apuro : 1);
    if (m.drop <= 0 && this.phase === 'play') this.drop(v, m, out);
  }

  private enter(v: Vaca, out: ArreoEvent[]): void {
    const n = this.vacas.filter((o) => o.dentro).length;
    v.dentro = { x: n % 2 ? CORRAL.x0 + 10 : CORRAL.x1 - 6, y: CORRAL.y0 + 14 + n * 25 };
    this.guardadas += 1;
    out.push({ type: 'in', x: v.x, y: v.y });
  }

  private drop(v: Vaca, m: { drop: number }, out: ArreoEvent[]): void {
    m.drop = this.entre(JUEGO.sorete.min, JUEGO.sorete.max);
    const p = { x: Math.max(POTRERO.x0 + 6, v.x - v.dir * 16), y: v.y + 1 };
    // Nunca en la manga (no habría por dónde pasar), encimados ni justo abajo de la perra.
    if (p.x > MANGA || this.soretes.some((o) => Math.hypot(o.x - p.x, o.y - p.y) < 20)) return;
    if (Math.hypot(p.x - this.perra.x, p.y - this.perra.y) < 26) return;
    this.soretes.push(p);
    if (this.soretes.length > JUEGO.sorete.tope) this.soretes.shift();
    out.push({ type: 'plop', ...p });
  }

  private tread(out: ArreoEvent[]): void {
    if (this.slipping > 0 || this.grace > 0) return;
    const i = this.soretes.findIndex((p) => Math.hypot(p.x - this.perra.x, (p.y - this.perra.y) * 1.3) < JUEGO.sorete.r + 3);
    if (i < 0) return;
    const [p] = this.soretes.splice(i, 1);
    this.pisados += 1;
    this.slipping = JUEGO.resbalon.time;
    this.grace = JUEGO.resbalon.time + JUEGO.resbalon.gracia;
    out.push({ type: 'slip', ...p });
  }
}
