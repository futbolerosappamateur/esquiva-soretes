import { RNG } from '../core/rng';
import { PILAS, RECITAL as C } from './recitalTuning';

export type Regalo = 'moneda' | 'sorete' | 'eco';
export interface Caja {
  id: number;
  x: number;
  y: number;
  /** Golpes que le faltan (los bombos no se rompen). */
  golpes: number;
  clase: 'carton' | 'baul' | 'bombo';
  regalo: Regalo | null;
}
export interface Pua {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}
export interface Cosa {
  id: number;
  x: number;
  y: number;
  clase: Regalo;
}
export type RecitalEvent =
  | { type: 'saca' | 'pared' | 'start' | 'win' | 'lose' | 'pila' }
  | { type: 'guitarra'; x: number }
  | { type: 'bombo' | 'raja' | 'rompe'; caja: Caja; solo?: boolean }
  | { type: 'agarra'; cosa: Cosa }
  | { type: 'cae'; x: number };
export interface RecitalInput {
  move: number;
  target: number | null;
  saca: boolean;
}

/** La vuelta entera de «La prueba de sonido», sin nada de dibujo. */
export class RecitalRun {
  phase: 'pegada' | 'vuela' | 'fin' | 'won' | 'lost' = 'pegada';
  time = 0;
  pila = 0;
  vidas: number = C.vidas;
  coins = 0;
  rotas = 0;
  x = 240;
  cajas: Caja[] = [];
  puas: Pua[] = [];
  cosas: Cosa[] = [];
  /** Lo que le queda de resbalosa a la guitarra. */
  resbala = 0;
  /** Lo que lleva en esta parte, y desde la última caja rota. */
  t = 0;
  quieto = 0;
  private ids = 0;
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.armar();
  }

  get media(): number {
    return C.media * (this.resbala > 0 ? C.chica : 1);
  }
  get quedan(): number {
    return this.cajas.filter((c) => c.clase !== 'bombo').length;
  }
  get score(): number {
    const { win, caja, moneda, vida } = C.score;
    return this.rotas * caja + this.coins * moneda + (this.phase === 'won' ? win + this.vidas * vida : 0);
  }
  get stars(): number {
    return this.phase === 'won' ? Math.min(3, this.vidas) : 0;
  }
  /** Cuánto falta para que salga sola, de 1 a 0. */
  get apuro(): number {
    return this.phase === 'pegada' ? Math.max(0, 1 - this.t / C.espera) : 0;
  }

  step(dt: number, { move, target, saca }: RecitalInput): RecitalEvent[] {
    if (this.phase === 'won' || this.phase === 'lost') return [];
    this.time += dt;
    this.t += dt;
    this.resbala = Math.max(0, this.resbala - dt);
    this.mover(dt, move, target);
    if (this.phase === 'fin') {
      if (this.t < C.descanso) return [];
      this.pila += 1;
      this.armar();
      return [{ type: 'start' }];
    }
    const out: RecitalEvent[] = [];
    if (this.phase === 'pegada') {
      const [p] = this.puas;
      Object.assign(p, { x: this.x, y: C.guitarra - C.pua - 5 });
      if (!saca && this.t < C.espera) return this.caer(dt, out);
      // Sale apenas para el costado donde hay más lugar: nunca derechito para arriba.
      const a = (this.x > 240 ? -1 : 1) * (0.25 + 0.25 * this.rng.next());
      Object.assign(p, { vx: C.arranca * Math.sin(a), vy: -C.arranca * Math.cos(a) });
      Object.assign(this, { phase: 'vuela', t: 0, quieto: 0 });
      return [{ type: 'saca' }];
    }
    this.quieto += dt;
    for (const p of [...this.puas]) this.volar(p, dt, out);
    this.caer(dt, out);
    if (this.quieto > C.aburre && this.quedan) {
      const sueltas = this.cajas.filter((c) => c.clase !== 'bombo');
      this.pegar(sueltas[Math.floor(this.rng.next() * sueltas.length)], out, true);
    }
    if (!this.quedan) this.terminar(out);
    else if (!this.puas.length) {
      this.vidas -= 1;
      if (this.vidas > 0) this.pegarPua();
      else {
        this.phase = 'lost';
        out.push({ type: 'lose' });
      }
    }
    return out;
  }

  // ---------------------------------------------------------------- adentro

  private mover(dt: number, move: number, target: number | null): void {
    if (move) this.x += move * C.tecla * dt;
    else if (target !== null) this.x += Math.max(-C.mano * dt, Math.min(C.mano * dt, target - this.x));
    this.x = Math.max(C.izquierda + this.media, Math.min(C.derecha - this.media, this.x));
  }

  private volar(p: Pua, dt: number, out: RecitalEvent[]): void {
    p.x += p.vx * dt;
    const a = this.choca(p);
    if (a) {
      p.vx = Math.abs(p.vx) * Math.sign(p.x - a.x || 1);
      p.x = a.x + Math.sign(p.vx) * (C.ancho / 2 + C.pua);
      this.pegar(a, out);
    }
    if (p.x < C.izquierda + C.pua || p.x > C.derecha - C.pua) {
      p.vx = Math.abs(p.vx) * (p.x < 240 ? 1 : -1);
      p.x = p.x < 240 ? C.izquierda + C.pua : C.derecha - C.pua;
      out.push({ type: 'pared' });
    }
    p.y += p.vy * dt;
    const b = this.choca(p);
    if (b) {
      p.vy = Math.abs(p.vy) * Math.sign(p.y - b.y || 1);
      p.y = b.y + Math.sign(p.vy) * (C.alto / 2 + C.pua);
      this.pegar(b, out);
    }
    if (p.y < C.techo + C.pua) {
      p.vy = Math.abs(p.vy);
      p.y = C.techo + C.pua;
      out.push({ type: 'pared' });
    }
    const arriba = C.guitarra - 5;
    if (p.vy > 0 && p.y + C.pua >= arriba && p.y < C.guitarra + 5 && Math.abs(p.x - this.x) <= this.media + C.pua) {
      const k = Math.max(-1, Math.min(1, (p.x - this.x) / this.media));
      const v = Math.min(C.tope, Math.hypot(p.vx, p.vy) + C.gana);
      // Un cachito de lo que traía: dos golpes en el mismo lugar no salen iguales.
      const giro = k * C.abre + 0.12 * (p.vx / v);
      Object.assign(p, { vx: v * Math.sin(giro), vy: -v * Math.cos(giro), y: arriba - C.pua });
      out.push({ type: 'guitarra', x: p.x });
    }
    if (p.y > C.fondo) {
      this.puas = this.puas.filter((q) => q !== p);
      out.push({ type: 'cae', x: p.x });
    }
  }

  private choca(p: Pua): Caja | undefined {
    return this.cajas.find((c) => Math.abs(p.x - c.x) < C.ancho / 2 + C.pua && Math.abs(p.y - c.y) < C.alto / 2 + C.pua);
  }

  private pegar(c: Caja, out: RecitalEvent[], solo = false): void {
    if (c.clase === 'bombo') {
      out.push({ type: 'bombo', caja: c });
      return;
    }
    this.quieto = 0;
    c.golpes -= solo ? c.golpes : 1;
    if (c.golpes > 0) {
      out.push({ type: 'raja', caja: c });
      return;
    }
    this.cajas = this.cajas.filter((o) => o !== c);
    this.rotas += 1;
    if (c.regalo) this.cosas.push({ id: ++this.ids, x: c.x, y: c.y, clase: c.regalo });
    out.push({ type: 'rompe', caja: c, solo });
  }

  private caer(dt: number, out: RecitalEvent[]): RecitalEvent[] {
    for (const c of this.cosas) c.y += C.cae * dt;
    const agarra = (c: Cosa) => c.y > C.guitarra - 12 && c.y < C.guitarra + 10 && Math.abs(c.x - this.x) < this.media + 7;
    for (const c of this.cosas.filter(agarra)) {
      if (c.clase === 'moneda') this.coins += 1;
      if (c.clase === 'sorete') this.resbala = C.resbala;
      if (c.clase === 'eco') this.hacerEco();
      out.push({ type: 'agarra', cosa: c });
    }
    this.cosas = this.cosas.filter((c) => !agarra(c) && c.y < C.fondo);
    return out;
  }

  /** El eco: de la púa que va más arriba salen otras dos. */
  private hacerEco(): void {
    const p = [...this.puas].sort((a, b) => a.y - b.y)[0];
    if (!p || this.phase !== 'vuela') return;
    const v = Math.hypot(p.vx, p.vy);
    for (const a of [-0.5, 0.5]) if (this.puas.length < C.puas) this.puas.push({ id: ++this.ids, x: p.x, y: p.y, vx: v * Math.sin(a), vy: -v * Math.cos(a) });
  }

  private terminar(out: RecitalEvent[]): void {
    // Las monedas que venían cayendo no se pierden.
    for (const c of this.cosas) {
      if (c.clase !== 'moneda') continue;
      this.coins += 1;
      out.push({ type: 'agarra', cosa: c });
    }
    const ultima = this.pila === PILAS.length - 1;
    Object.assign(this, { cosas: [], puas: [], t: 0, resbala: 0, phase: ultima ? 'won' : 'fin' });
    out.push({ type: ultima ? 'win' : 'pila' });
  }

  private pegarPua(): void {
    this.puas = [{ id: ++this.ids, x: this.x, y: C.guitarra - C.pua - 5, vx: 0, vy: 0 }];
    Object.assign(this, { phase: 'pegada', t: 0, quieto: 0, resbala: 0 });
  }

  private armar(): void {
    this.cajas = PILAS[this.pila].flatMap((fila, j) =>
      [...fila].flatMap((c, i): Caja[] =>
        c === '.' ? [] : [{ id: ++this.ids, x: C.izquierda + (i + 0.5) * C.ancho, y: C.arriba + (j + 0.5) * C.alto, golpes: c === 'B' ? 2 : 1, clase: c === 'B' ? 'baul' : c === 'o' ? 'bombo' : 'carton', regalo: null }],
      ),
    );
    const libres = this.cajas.filter((c) => c.clase !== 'bombo');
    const regalos: Regalo[] = [...Array<Regalo>(C.monedas).fill('moneda'), ...Array<Regalo>(C.soretes[this.pila]).fill('sorete'), ...Array<Regalo>(C.ecos).fill('eco')];
    for (const r of regalos) libres.splice(Math.floor(this.rng.next() * libres.length), 1)[0].regalo = r;
    this.cosas = [];
    this.pegarPua();
  }
}


