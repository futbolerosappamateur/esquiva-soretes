import { RNG } from '../core/rng';
import { PICHONES, TANDAS, type Tanda } from './pichonesTuning';

export type Pichon = 'pichon' | 'gordo' | 'rapido';
export type Clase = Pichon | 'sorete' | 'moneda';

export interface Volador {
  id: number;
  clase: Clase;
  /** Cuándo sale, desde que empezó la tanda. */
  sale: number;
  /** Los pichones pasan por los tres lugares; lo que cae de arriba, por uno solo. */
  lugar: number;
  /** En cuál de sus saltos va (0: del risco al primer lugar). */
  salto: number;
}
export type PichonesEvent =
  | { type: 'jump' | 'saved' | 'fall' | 'splat' | 'miss' | 'coin' | 'coinLost'; id: number; x: number }
  | { type: 'bounce'; id: number; x: number; perfect: boolean }
  | { type: 'clear' | 'start' | 'win' | 'lose' };

export interface PichonesInput {
  /** Las teclas: de -1 a 1. */
  move?: number;
  /** El mouse o el dedo: adónde llevarla. */
  target?: number | null;
}

const { lugares, salto, cae, corre } = PICHONES;
export const esPichon = (c: Clase): c is Pichon => c !== 'sorete' && c !== 'moneda';
/** Cuándo y dónde toca la altura de la cama elástica. */
export const toques = (v: Pick<Volador, 'clase' | 'sale' | 'lugar'>): { t: number; x: number }[] =>
  esPichon(v.clase) ? lugares.map((x, i) => ({ t: v.sale + salto[v.clase as Pichon].dura * (i + 1), x })) : [{ t: v.sale + cae, x: lugares[v.lugar] }];

/** Si se llega de un toque a otro. */
const llega = (a: { t: number; x: number }, b: { t: number; x: number }, sobra: number) => a.x === b.x || Math.abs(a.t - b.t) >= Math.abs(a.x - b.x) / corre + sobra;

/** Quién sale cuándo en una tanda: siempre se puede atajar todo, aun con el teclado. */
export function programa(t: Tanda, rng: RNG): Volador[] {
  const clases: Pichon[] = rng.shuffle([...Array<Pichon>(t.pichon).fill('pichon'), ...Array<Pichon>(t.gordo).fill('gordo'), ...Array<Pichon>(t.rapido).fill('rapido')]);
  const out: Volador[] = [];
  const hay: { t: number; x: number }[] = [];
  const poner = (clase: Clase, sale: number, lugar = 0) => out.push({ id: out.length, clase, sale, lugar, salto: 0 });
  let sale = 0.8;
  for (const clase of clases) {
    while (!toques({ clase, sale, lugar: 0 }).every((q) => hay.every((h) => llega(q, h, t.sobra)))) sale += 0.05;
    poner(clase, sale);
    hay.push(...toques({ clase, sale, lugar: 0 }));
    sale += t.cada + rng.next() * 0.5;
  }
  const fin = Math.max(...hay.map((h) => h.t));
  // Lo que cae: las monedas, donde se llegue; los soretes, donde no haya que estar.
  const cosas: Clase[] = [...Array<Clase>(t.monedas).fill('moneda'), ...Array<Clase>(t.soretes).fill('sorete')];
  const abajo: { t: number; x: number }[] = [];
  for (const clase of cosas) {
    for (let k = 0; ; k++) {
      const lugar = rng.int(0, lugares.length - 1);
      const q = { t: 2.4 + rng.next() * (fin - 2.4), x: lugares[lugar] };
      // Si no aparece un hueco, se conforma con uno más justo.
      const flojo = Math.max(0, 1 - k / 400);
      const bien = clase === 'moneda' ? hay.every((h) => llega(q, h, t.sobra * flojo)) : hay.every((h) => h.x !== q.x || Math.abs(h.t - q.t) >= PICHONES.aire * flojo);
      if (!bien || abajo.some((h) => Math.abs(h.t - q.t) < 0.9 * flojo)) continue;
      poner(clase, q.t - cae, lugar);
      abajo.push(q);
      if (clase === 'moneda') hay.push(q);
      break;
    }
  }
  return out;
}

/** La vuelta entera de «Los pichones saltarines», sin nada de dibujo. */
export class PichonesRun {
  phase: 'play' | 'rest' | 'won' | 'lost' = 'play';
  time = 0;
  tanda = 0;
  /** El reloj de la tanda. */
  reloj = 0;
  x: number = lugares[0];
  vidas: number = PICHONES.vidas;
  salvados = 0;
  coins = 0;
  /** Los que faltan salir o están en el aire. */
  voladores: Volador[] = [];
  private puntos = 0;
  private wait = 0;
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.voladores = programa(TANDAS[0], this.rng);
  }

  get tropiezos(): number {
    return PICHONES.vidas - this.vidas;
  }
  get score(): number {
    return this.puntos + (this.phase === 'won' ? this.vidas * PICHONES.score.vida : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.tropiezos <= PICHONES.stars.three ? 3 : this.tropiezos <= PICHONES.stars.two ? 2 : 1;
  }
  get enElAire(): Volador[] {
    return this.voladores.filter((v) => v.sale <= this.reloj);
  }
  get faltan(): number {
    return this.voladores.filter((v) => esPichon(v.clase)).length;
  }

  /** Dónde está ahora, y cuánto lleva del salto (de 0 a 1). */
  where(v: Volador): { x: number; y: number; k: number } {
    const { risco, nido, lona } = PICHONES;
    if (!esPichon(v.clase)) {
      const k = (this.reloj - v.sale) / cae;
      return { x: lugares[v.lugar], y: -16 + (lona + 16) * k * k, k };
    }
    const { dura, alto } = salto[v.clase];
    const k = (this.reloj - v.sale) / dura - v.salto;
    const a = v.salto === 0 ? risco : { x: lugares[v.salto - 1], y: lona };
    const b = v.salto === lugares.length ? nido : { x: lugares[v.salto], y: lona };
    // El primero y el último arrancan o terminan más arriba: no hace falta que suban tanto.
    const h = v.salto === 0 || v.salto === lugares.length ? alto * 0.55 : alto;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - 4 * h * k * (1 - k), k };
  }

  step(dt: number, input: PichonesInput = {}): PichonesEvent[] {
    const out: PichonesEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    this.walk(dt, input);
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.phase = 'play';
        this.tanda += 1;
        this.reloj = 0;
        this.voladores = programa(TANDAS[this.tanda], this.rng);
        out.push({ type: 'start' });
      }
      return out;
    }
    const antes = this.reloj;
    this.reloj += dt;
    for (const v of [...this.voladores]) {
      if (v.sale > antes && v.sale <= this.reloj && esPichon(v.clase)) out.push({ type: 'jump', id: v.id, x: PICHONES.risco.x });
      if (v.sale <= this.reloj) this.land(v, out);
      if (this.vidas === 0) {
        this.phase = 'lost';
        out.push({ type: 'lose' });
        return out;
      }
    }
    if (!this.voladores.length) this.clear(out);
    return out;
  }

  // ---------------------------------------------------------------- adentro

  private walk(dt: number, { move = 0, target = null }: PichonesInput): void {
    if (move) this.x += move * corre * dt;
    else if (target !== null) this.x += Math.max(-PICHONES.sigue * dt, Math.min(PICHONES.sigue * dt, target - this.x));
    this.x = Math.max(PICHONES.desde, Math.min(PICHONES.hasta, this.x));
  }

  private land(v: Volador, out: PichonesEvent[]): void {
    const { score } = PICHONES;
    if (!esPichon(v.clase)) {
      const [q] = toques(v);
      if (this.reloj < q.t) return;
      const ataja = Math.abs(this.x - q.x) <= PICHONES.medio;
      this.gone(v);
      if (v.clase === 'moneda') {
        if (ataja) this.coins += 1;
        out.push({ type: ataja ? 'coin' : 'coinLost', id: v.id, x: q.x });
      } else {
        if (ataja) this.vidas -= 1;
        out.push({ type: ataja ? 'splat' : 'miss', id: v.id, x: q.x });
      }
      return;
    }
    const { dura } = salto[v.clase];
    if (this.reloj < v.sale + dura * (v.salto + 1)) return;
    if (v.salto === lugares.length) {
      this.gone(v);
      this.salvados += 1;
      this.puntos += score.llega;
      out.push({ type: 'saved', id: v.id, x: PICHONES.nido.x });
      return;
    }
    const x = lugares[v.salto];
    const lejos = Math.abs(this.x - x);
    if (lejos > PICHONES.medio) {
      this.gone(v);
      this.vidas -= 1;
      out.push({ type: 'fall', id: v.id, x });
      return;
    }
    v.salto += 1;
    const perfect = lejos <= PICHONES.perfecto;
    if (perfect) this.puntos += score.perfecto;
    out.push({ type: 'bounce', id: v.id, x, perfect });
  }

  private gone(v: Volador): void {
    this.voladores.splice(this.voladores.indexOf(v), 1);
  }

  private clear(out: PichonesEvent[]): void {
    out.push({ type: 'clear' });
    if (this.tanda === TANDAS.length - 1) {
      this.phase = 'won';
      out.push({ type: 'win' });
    } else {
      this.phase = 'rest';
      this.wait = PICHONES.rest;
    }
  }
}

/** El próximo lugar donde hay que estar (`null`: ninguno a la vista). */
export function proximo(run: PichonesRun): { t: number; x: number } | null {
  let best: { t: number; x: number } | null = null;
  for (const v of run.enElAire) {
    if (v.clase === 'sorete') continue;
    const q = esPichon(v.clase) ? toques(v)[v.salto] : toques(v)[0];
    if (q && (!best || q.t < best.t)) best = q;
  }
  return best;
}
