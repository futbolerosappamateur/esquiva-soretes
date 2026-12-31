import { RNG } from '../core/rng';
import { CALLES, CENTRO, ESQUINAS, JUEGO } from './barredoraTuning';

export type BarredoraEvent =
  | { type: 'sweep'; x: number; y: number }
  | { type: 'coin'; x: number; y: number }
  | { type: 'turbo' }
  | { type: 'turn' }
  | { type: 'crash'; x: number; y: number }
  | { type: 'plop'; x: number; y: number }
  | { type: 'round'; n: number }
  | { type: 'start' }
  | { type: 'hurry' }
  | { type: 'win' }
  | { type: 'lose' };

/** Algo que anda por las calles. */
export interface Rodante {
  /** La calle: 0 es la de adentro. Con decimales, mientras dobla de una a otra. */
  calle: number;
  /** Por dónde va de la vuelta, en radianes: crece para el lado de las agujas del reloj. */
  a: number;
  /** Para qué lado gira. */
  giro: 1 | -1;
  /** Está doblando: para adentro (-1) o para afuera (1). 0, derecho por su calle. */
  dobla: -1 | 0 | 1;
  /** Lo que piensa hacer en la próxima esquina. */
  quiere: -1 | 0 | 1;
}
export interface Cosa {
  calle: number;
  a: number;
  x: number;
  y: number;
}

const TAU = Math.PI * 2;
const PASO = TAU / ESQUINAS.n;
const mod = (v: number) => ((v % TAU) + TAU) % TAU;
/** Cuánto falta de `a` hasta `b`, girando para el lado de las agujas. */
const falta = (a: number, b: number) => mod(b - a);

/** Las medidas de una calle, o de un punto intermedio entre dos. */
const radios = (calle: number) => {
  const i = Math.max(0, Math.min(CALLES.length - 2, Math.floor(calle)));
  const k = calle - i;
  return { rx: CALLES[i].rx + (CALLES[i + 1].rx - CALLES[i].rx) * k, ry: CALLES[i].ry + (CALLES[i + 1].ry - CALLES[i].ry) * k };
};
export const lugar = (calle: number, a: number): { x: number; y: number } => {
  const { rx, ry } = radios(calle);
  return { x: CENTRO.x + rx * Math.cos(a), y: CENTRO.y + ry * Math.sin(a) };
};
/** Para dónde mira en la pantalla. */
export function rumbo(o: Rodante): number {
  const { rx, ry } = radios(o.calle);
  if (o.dobla) return Math.atan2((CALLES[1].ry - CALLES[0].ry) * Math.sin(o.a) * o.dobla, (CALLES[1].rx - CALLES[0].rx) * Math.cos(o.a) * o.dobla);
  return Math.atan2(ry * Math.cos(o.a) * o.giro, -rx * Math.sin(o.a) * o.giro);
}

/**
 * La barredora de Parque Chas: anda sola, siempre para el mismo lado, por las
 * calles redondas. Lo único que se elige es doblar en la próxima esquina, para
 * adentro o para afuera. Hay que barrer todos los soretes sin comerse de frente
 * a los taxis perdidos, que giran al revés y también doblan.
 */
export class BarredoraRun {
  phase: 'play' | 'rest' | 'won' | 'lost' = 'play';
  time = 0;
  vuelta = 0;
  left: number = JUEGO.vueltas[0].time;
  yo: Rodante = { calle: 1, a: Math.PI / 2, giro: 1, dobla: 0, quiere: 0 };
  taxis: Rodante[] = [];
  perro: Rodante | null = null;
  soretes: Cosa[] = [];
  monedas: Cosa[] = [];
  barridos = 0;
  coins = 0;
  choques = 0;
  /** Lo que queda del turbo y del trompo. */
  turbo = 0;
  trompo = 0;
  gracia = 0;
  private cool = 0;
  private wait = 0;
  private suelta = 0;
  private dejados = 0;
  private hurried = false;
  private readonly rand: () => number;

  constructor(seed: number) {
    const rng = new RNG(seed);
    this.rand = () => rng.next();
    this.armar();
  }

  get score(): number {
    const { sorete, coin, entero } = JUEGO.score;
    return this.barridos * sorete + this.coins * coin + (this.phase === 'won' ? (JUEGO.aguante - this.choques) * entero : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.choques <= JUEGO.stars.three ? 3 : this.choques <= JUEGO.stars.two ? 2 : 1;
  }
  /** El turbo está listo para usar. */
  get listo(): boolean {
    return this.cool <= 0;
  }

  /** `dobla`: lo que se pide para la próxima esquina (0: nada nuevo; 'derecho': se arrepintió). */
  step(dt: number, dobla: -1 | 0 | 1 | 'derecho', turbo: boolean): BarredoraEvent[] {
    const out: BarredoraEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.vuelta += 1;
        this.phase = 'play';
        this.armar();
        out.push({ type: 'start' });
      }
      return out;
    }
    this.cool -= dt;
    this.gracia -= dt;
    this.turbo = Math.max(0, this.turbo - dt);
    this.trompo = Math.max(0, this.trompo - dt);
    const { yo } = this;
    if (dobla === 'derecho') yo.quiere = 0;
    else if (dobla && !yo.dobla && this.hay(yo.calle, dobla)) yo.quiere = dobla;
    if (turbo && this.cool <= 0 && this.trompo <= 0) {
      this.cool = JUEGO.turbo.wait;
      this.turbo = JUEGO.turbo.time;
      out.push({ type: 'turbo' });
    }
    if (this.trompo <= 0 && this.mover(yo, this.turbo > 0 ? JUEGO.turbo.speed : JUEGO.barredora.speed, dt)) {
      yo.quiere = 0;
      out.push({ type: 'turn' });
    }
    const v = JUEGO.vueltas[this.vuelta];
    for (const t of this.taxis) this.manejar(t, v.speed, dt);
    this.pasear(dt, out);
    this.barrer(out);
    this.chocar(out);
    this.left -= dt;
    if (!this.hurried && this.left <= 10) {
      this.hurried = true;
      out.push({ type: 'hurry' });
    }
    if (this.choques >= JUEGO.aguante || (this.left <= 0 && this.soretes.length)) {
      this.left = Math.max(0, this.left);
      this.phase = 'lost';
      out.push({ type: 'lose' });
    } else if (!this.soretes.length) {
      const last = this.vuelta === JUEGO.vueltas.length - 1;
      this.phase = last ? 'won' : 'rest';
      this.wait = JUEGO.rest;
      out.push(last ? { type: 'win' } : { type: 'round', n: this.vuelta + 1 });
    }
    return out;
  }

  // ---------------------------------------------------------------- adentro

  private hay(calle: number, dobla: number): boolean {
    const c = Math.round(calle) + dobla;
    return c >= 0 && c < CALLES.length;
  }

  private armar(): void {
    const v = JUEGO.vueltas[this.vuelta];
    this.left = v.time;
    Object.assign(this, { hurried: false, turbo: 0, trompo: 0, cool: 0, gracia: 0, dejados: 0, suelta: JUEGO.perro.every });
    this.yo = { calle: 1, a: Math.PI / 2, giro: 1, dobla: 0, quiere: 0 };
    this.soretes = v.soretes.flatMap((n, calle) => {
      const a0 = this.rand() * TAU;
      return Array.from({ length: n }, (_, i) => this.cosa(calle, a0 + ((i + (this.rand() - 0.5) * 0.3) * TAU) / n));
    });
    // Una moneda cerca de cada punta de la vuelta, en cualquier calle.
    this.monedas = Array.from({ length: JUEGO.coins }, (_, i) => this.cosa(Math.floor(this.rand() * CALLES.length), ((i + 0.2 + this.rand() * 0.6) * TAU) / JUEGO.coins));
    // Los taxis arrancan del otro lado.
    this.taxis = Array.from({ length: v.taxis }, (_, i) => ({ calle: (i * 2 + 2) % CALLES.length, a: mod(-Math.PI / 2 + (i - (v.taxis - 1) / 2) * 1.1), giro: -1, dobla: 0, quiere: 0 }));
    this.perro = v.perro ? { calle: Math.floor(this.rand() * CALLES.length), a: mod(-Math.PI / 2 + this.rand()), giro: this.rand() < 0.5 ? 1 : -1, dobla: 0, quiere: 0 } : null;
  }
  private cosa(calle: number, a: number): Cosa {
    return { calle, a: mod(a), ...lugar(calle, a) };
  }

  /** Avanza por su calle, o de una a otra si está doblando. Devuelve true cuando empieza a doblar. */
  private mover(o: Rodante, speed: number, dt: number): boolean {
    if (o.dobla) {
      const de = o.dobla > 0 ? Math.floor(o.calle + 1e-6) : Math.ceil(o.calle - 1e-6);
      const [p, q] = [lugar(de, o.a), lugar(de + o.dobla, o.a)];
      o.calle += (o.dobla * speed * dt) / Math.hypot(p.x - q.x, p.y - q.y);
      if ((o.calle - de) * o.dobla >= 1 - 1e-6) {
        o.calle = de + o.dobla;
        o.dobla = 0;
        // Ya pasó esta esquina.
        o.a = mod(o.a + o.giro * 1e-4);
      }
      return false;
    }
    const { rx, ry } = radios(o.calle);
    const da = (speed * dt) / Math.hypot(rx * Math.sin(o.a), ry * Math.cos(o.a));
    const next = o.giro > 0 ? falta(o.a, this.esquina(o)) : falta(this.esquina(o), o.a);
    if (next <= da) {
      if (o.quiere && this.hay(o.calle, o.quiere) && this.puede(o)) {
        o.a = this.esquina(o);
        o.dobla = o.quiere;
        return true;
      }
      o.a = mod(o.a + o.giro * (da + 1e-4));
      if (o !== this.yo) this.pensar(o);
      return false;
    }
    o.a = mod(o.a + o.giro * da);
    return false;
  }
  /** La próxima esquina que va a cruzar. */
  esquina(o: Rodante): number {
    const k = (o.a - ESQUINAS.first) / PASO;
    return mod(ESQUINAS.first + (o.giro > 0 ? Math.floor(k) + 1 : Math.ceil(k) - 1) * PASO);
  }

  /** Un taxi no se cruza si venís muy cerca: sería imposible esquivarlo. */
  private puede(o: Rodante): boolean {
    if (o === this.yo || o === this.perro) return true;
    return Math.abs(this.yo.calle - (o.calle + o.quiere)) > 0.9 || falta(this.yo.a, o.a) > JUEGO.taxi.aire;
  }
  /** En cada esquina decide lo que va a hacer en la que viene: se ve por el guiño. */
  private pensar(o: Rodante): void {
    const { busca, pasea } = JUEGO.taxi;
    const azar = this.rand();
    const hacia = Math.sign(Math.round(this.yo.calle) - o.calle) as -1 | 0 | 1;
    o.quiere = 0;
    if (o !== this.perro && azar < busca) o.quiere = hacia;
    else if (azar < busca + pasea) o.quiere = this.rand() < 0.5 ? 1 : -1;
    if (!this.hay(o.calle, o.quiere)) o.quiere = 0;
  }
  private manejar(t: Rodante, speed: number, dt: number): void {
    const doblaba = t.dobla;
    this.mover(t, speed, dt);
    if (doblaba && !t.dobla) this.pensar(t);
  }

  private pasear(dt: number, out: BarredoraEvent[]): void {
    const { perro } = this;
    if (!perro) return;
    this.manejar(perro, JUEGO.perro.speed, dt);
    this.suelta -= dt;
    if (this.suelta > 0 || perro.dobla || this.dejados >= JUEGO.perro.tope) return;
    // Nunca encima de otro, ni adelante de la barredora.
    const c = this.cosa(perro.calle, perro.a);
    const yo = lugar(this.yo.calle, this.yo.a);
    if (Math.hypot(yo.x - c.x, yo.y - c.y) < 50 || this.soretes.some((s) => Math.hypot(s.x - c.x, s.y - c.y) < 15)) return;
    this.suelta = JUEGO.perro.every;
    this.dejados += 1;
    this.soretes.push(c);
    out.push({ type: 'plop', x: c.x, y: c.y });
  }

  private barrer(out: BarredoraEvent[]): void {
    const { x, y } = lugar(this.yo.calle, this.yo.a);
    const near = (c: Cosa) => Math.hypot(c.x - x, c.y - y) < JUEGO.barredora.r;
    for (const s of this.soretes.filter(near)) {
      this.barridos += 1;
      out.push({ type: 'sweep', x: s.x, y: s.y });
    }
    for (const m of this.monedas.filter(near)) {
      this.coins += 1;
      out.push({ type: 'coin', x: m.x, y: m.y });
    }
    this.soretes = this.soretes.filter((c) => !near(c));
    this.monedas = this.monedas.filter((c) => !near(c));
  }

  private chocar(out: BarredoraEvent[]): void {
    if (this.gracia > 0) return;
    const p = lugar(this.yo.calle, this.yo.a);
    for (const t of this.taxis) {
      const q = lugar(t.calle, t.a);
      if (Math.hypot(p.x - q.x, p.y - q.y) >= JUEGO.taxi.r) continue;
      this.choques += 1;
      this.trompo = JUEGO.choque.time;
      this.turbo = 0;
      this.gracia = JUEGO.choque.time + JUEGO.choque.gracia;
      out.push({ type: 'crash', x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
      return;
    }
  }
}
