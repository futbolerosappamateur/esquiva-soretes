import { RNG } from '../core/rng';
import { CANTERO, CANTEROS, type Cantero } from './canteroTuning';

export const SORETE = -1;
/** 0 arriba, 1 derecha, 2 abajo, 3 izquierda. */
export type Lado = 0 | 1 | 2 | 3;
export interface Planta {
  id: number;
  /** Cuál de las PLANTAS es (SORETE: un sorete). */
  k: number;
  c: number;
}
export type CanteroEvent =
  | { type: 'mueve'; viajes: { id: number; a: number }[] }
  /** Dos iguales se juntaron: `id` queda y crece, `otra` desaparece. */
  | { type: 'crece'; id: number; otra: number; k: number; c: number }
  | { type: 'abona'; id: number; c: number }
  | { type: 'nace'; planta: Planta }
  | { type: 'poda'; ids: number[]; por: 'agua' | 'lleno' }
  | { type: 'done' | 'start' | 'nada' | 'win' }
  | { type: 'lose'; por: 'agua' | 'lleno' };

/** La vuelta entera de «El cantero mágico», sin nada de dibujo. */
export class CanteroRun {
  phase: 'juega' | 'fin' | 'won' | 'lost' = 'juega';
  time = 0;
  cantero = 0;
  plantas: Planta[] = [];
  agua = 0;
  vidas: number = CANTERO.vidas;
  coins = 0;
  /** La planta más grande que se logró en este cantero. */
  mejor = 0;
  private quieto = 0;
  private t = 0;
  private ids = 0;
  private pasos = 0;
  private caidos = 0;
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.open(0);
  }

  get nivel(): Cantero {
    return CANTEROS[this.cantero];
  }
  get ganados(): number {
    return this.phase === 'won' ? CANTEROS.length : this.cantero + (this.phase === 'fin' ? 1 : 0);
  }
  get score(): number {
    const { win, cantero, vida, abono } = CANTERO.score;
    return this.ganados * cantero + this.coins * abono + (this.phase === 'won' ? win + this.vidas * vida : 0);
  }
  /** Una estrella por cada regadera que quedó. */
  get stars(): number {
    return this.phase === 'won' ? this.vidas : 0;
  }
  /** Si ya se puede mover de nuevo. */
  get lista(): boolean {
    return this.phase === 'juega' && this.quieto <= 0;
  }

  /** Cómo quedaría todo si se mueve para un lado (null: no se mueve nada). */
  simular(lado: Lado, plantas: readonly Planta[] = this.plantas): { viajes: { id: number; a: number }[]; juntas: { id: number; otra: number; c: number; k: number }[] } | null {
    const { ancho: w, alto: h } = this.nivel;
    const en = new Map(plantas.map((p) => [p.c, p]));
    const vertical = lado % 2 === 0;
    const viajes: { id: number; a: number }[] = [];
    const juntas: { id: number; otra: number; c: number; k: number }[] = [];
    for (let f = 0; f < (vertical ? w : h); f++) {
      const largo = vertical ? h : w;
      // Los lugares de la fila, empezando por la pared contra la que se junta todo.
      const fila = Array.from({ length: largo }, (_, i) => {
        const j = lado === 1 || lado === 2 ? largo - 1 - i : i;
        return vertical ? j * w + f : f * w + j;
      });
      let libre = 0;
      let ultima: Planta | null = null;
      for (const c of fila) {
        const p = en.get(c);
        if (!p) continue;
        if (ultima && p.k !== SORETE && ultima.k === p.k) {
          // Cada una crece una sola vez por movimiento.
          const a = fila[libre - 1];
          juntas.push({ id: ultima.id, otra: p.id, c: a, k: p.k + 1 });
          viajes.push({ id: p.id, a });
          ultima = null;
          continue;
        }
        if (fila[libre] !== c) viajes.push({ id: p.id, a: fila[libre] });
        libre++;
        ultima = p;
      }
    }
    return viajes.length ? { viajes, juntas } : null;
  }

  mover(lado: Lado): CanteroEvent[] {
    if (!this.lista) return [];
    const va = this.simular(lado);
    if (!va) return [{ type: 'nada' }];
    this.quieto = CANTERO.mueve;
    const out: CanteroEvent[] = [{ type: 'mueve', viajes: va.viajes }];
    for (const { id, a } of va.viajes) this.de(id).c = a;
    for (const { id, otra, c, k } of va.juntas) {
      this.de(id).k = k;
      this.plantas = this.plantas.filter((p) => p.id !== otra);
      this.mejor = Math.max(this.mejor, k);
      out.push({ type: 'crece', id, otra, k, c });
    }
    // Lo que crece al lado de un sorete lo aprovecha de abono.
    for (const s of this.plantas.filter((p) => p.k === SORETE)) {
      if (!va.juntas.some((j) => this.pegados(j.c, s.c))) continue;
      this.plantas = this.plantas.filter((p) => p !== s);
      this.coins += 1;
      out.push({ type: 'abona', id: s.id, c: s.c });
    }
    this.agua -= 1;
    this.pasos += 1;
    if (this.mejor >= this.nivel.meta) {
      this.t = 0;
      const ultimo = this.cantero === CANTEROS.length - 1;
      this.phase = ultimo ? 'won' : 'fin';
      out.push({ type: 'done' });
      if (ultimo) out.push({ type: 'win' });
      return out;
    }
    const { cada, soretes } = this.nivel;
    const cae = cada > 0 && this.pasos % cada === 0 && this.caidos < soretes;
    if (cae) this.caidos += 1;
    out.push(...this.nacer(cae ? SORETE : this.rng.next() < CANTERO.brotada ? 1 : 0));
    if (this.agua <= 0) out.push(...this.secar('agua'));
    else if (this.trabado) out.push(...this.secar('lleno'));
    return out;
  }

  step(dt: number): CanteroEvent[] {
    if (this.phase === 'won' || this.phase === 'lost') return [];
    this.time += dt;
    this.quieto -= dt;
    if (this.phase !== 'fin') return [];
    this.t += dt;
    if (this.t < CANTERO.fin) return [];
    this.open(this.cantero + 1);
    return [{ type: 'start' }];
  }

  // ---------------------------------------------------------------- adentro

  private de(id: number): Planta {
    return this.plantas.find((p) => p.id === id)!;
  }
  private pegados(a: number, b: number): boolean {
    const { ancho: w } = this.nivel;
    return Math.abs((a % w) - (b % w)) + Math.abs(Math.floor(a / w) - Math.floor(b / w)) === 1;
  }
  private get trabado(): boolean {
    return ([0, 1, 2, 3] as const).every((l) => !this.simular(l));
  }

  private nacer(k: number): CanteroEvent[] {
    const { ancho, alto } = this.nivel;
    const libres = Array.from({ length: ancho * alto }, (_, c) => c).filter((c) => !this.plantas.some((p) => p.c === c));
    if (!libres.length) return [];
    const planta = { id: ++this.ids, k, c: libres[this.rng.int(0, libres.length - 1)] };
    this.plantas.push(planta);
    this.mejor = Math.max(this.mejor, k);
    return [{ type: 'nace', planta: { ...planta } }];
  }

  /** Se acabó una regadera: se llena otra y se arrancan los soretes y la mitad más chica de las plantas. */
  private secar(por: 'agua' | 'lleno'): CanteroEvent[] {
    this.vidas -= 1;
    if (this.vidas <= 0) {
      this.phase = 'lost';
      return [{ type: 'lose', por }];
    }
    this.agua = this.nivel.agua;
    const orden = [...this.plantas].sort((a, b) => a.k - b.k || a.id - b.id);
    const fuera = orden.slice(0, Math.max(orden.filter((p) => p.k === SORETE).length, Math.floor(orden.length / 2)));
    this.plantas = this.plantas.filter((p) => !fuera.includes(p));
    return [{ type: 'poda', ids: fuera.map((p) => p.id), por }];
  }

  private open(n: number): void {
    Object.assign(this, { phase: 'juega', cantero: n, plantas: [], mejor: 0, quieto: 0, t: 0, pasos: 0, caidos: 0 });
    this.agua = this.nivel.agua;
    this.nacer(0);
    this.nacer(0);
  }
}
