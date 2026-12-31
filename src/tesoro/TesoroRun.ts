import { RNG } from '../core/rng';
import { deducir, vecinas, type Pistas } from './deducir';
import { JUEGO } from './tesoroTuning';

export type TesoroEvent =
  /** Se destapó una casilla limpia; `lejos`: a cuántas casillas de la palada. */
  | { type: 'clean'; i: number; lejos: number }
  | { type: 'coin'; i: number }
  | { type: 'poop'; i: number }
  | { type: 'flag'; i: number; on: boolean }
  | { type: 'parrot'; i: number }
  | { type: 'chest'; n: number }
  | { type: 'start' }
  | { type: 'hurry' }
  | { type: 'win' }
  | { type: 'lose' };

export interface Casilla {
  sorete: boolean;
  moneda: boolean;
  /** Los soretes que hay alrededor. */
  n: number;
  abierta: boolean;
  bandera: boolean;
}

/**
 * El tesoro del baldío: hay que destapar todo el terreno menos los soretes
 * enterrados. Cada número dice cuántos hay alrededor. Los terrenos se arman de
 * manera que siempre se puedan resolver pensando, sin adivinar.
 */
export class TesoroRun {
  phase: 'play' | 'rest' | 'won' | 'lost' = 'play';
  time = 0;
  terreno = 0;
  left: number = JUEGO.terrenos[0].time;
  casillas: Casilla[] = [];
  coins = 0;
  pisados = 0;
  limpias = 0;
  /** Las veces que el loro todavía puede soplar. */
  loro: number = JUEGO.loro;
  private wait = 0;
  private cool = 0;
  private hurried = false;
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.armar();
  }

  get cols(): number {
    return JUEGO.terrenos[this.terreno].cols;
  }
  get rows(): number {
    return JUEGO.terrenos[this.terreno].rows;
  }
  /** Las limpias que faltan destapar en este terreno. */
  get faltan(): number {
    return this.casillas.filter((c) => !c.sorete && !c.abierta).length;
  }
  get score(): number {
    const { limpia, coin, entero } = JUEGO.score;
    return this.limpias * limpia + this.coins * coin + (this.phase === 'won' ? (JUEGO.aguante - this.pisados) * entero : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.pisados <= JUEGO.stars.three ? 3 : this.pisados <= JUEGO.stars.two ? 2 : 1;
  }

  step(dt: number): TesoroEvent[] {
    const out: TesoroEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.terreno += 1;
        this.phase = 'play';
        this.armar();
        out.push({ type: 'start' });
      }
      return out;
    }
    this.cool -= dt;
    this.left -= dt;
    if (!this.hurried && this.left <= 15) {
      this.hurried = true;
      out.push({ type: 'hurry' });
    }
    if (this.left <= 0) this.perder(out);
    return out;
  }

  /** Una palada. Donde hay una banderita, no se cava. */
  cavar(i: number): TesoroEvent[] {
    const out: TesoroEvent[] = [];
    const c = this.casillas[i];
    if (this.phase !== 'play' || this.cool > 0 || !c || c.abierta || c.bandera) return out;
    this.cool = JUEGO.palada;
    if (c.sorete) {
      c.abierta = true;
      this.pisados += 1;
      out.push({ type: 'poop', i });
      if (this.pisados >= JUEGO.aguante) this.perder(out);
      return out;
    }
    this.abrir(i, out);
    if (!this.faltan) {
      const last = this.terreno === JUEGO.terrenos.length - 1;
      this.phase = last ? 'won' : 'rest';
      this.wait = JUEGO.rest;
      out.push({ type: 'chest', n: this.terreno });
      if (last) out.push({ type: 'win' });
    }
    return out;
  }

  /** Pone o saca una banderita: es una ayuda para acordarse. */
  marcar(i: number): TesoroEvent[] {
    const c = this.casillas[i];
    if (this.phase !== 'play' || !c || c.abierta) return [];
    c.bandera = !c.bandera;
    return [{ type: 'flag', i, on: c.bandera }];
  }

  /** El loro sopla una casilla limpia: primero, una que se podía sacar pensando. */
  soplar(): TesoroEvent[] {
    if (this.phase !== 'play' || this.loro <= 0) return [];
    const [i] = [...this.pistas().limpias, ...this.casillas.flatMap((c, k) => (c.sorete || c.abierta ? [] : [k]))];
    this.loro -= 1;
    this.casillas[i].bandera = false;
    return [{ type: 'parrot', i }];
  }

  /** Lo que se puede saber ahora mismo con lo que está a la vista. */
  pistas(): Pistas {
    return deducir(this.cols, this.rows, (i) => (this.casillas[i].abierta && !this.casillas[i].sorete ? this.casillas[i].n : null), (i) => this.casillas[i].abierta && this.casillas[i].sorete);
  }

  // ---------------------------------------------------------------- adentro

  private perder(out: TesoroEvent[]): void {
    this.left = Math.max(0, this.left);
    this.phase = 'lost';
    out.push({ type: 'lose' });
  }

  /** Destapa una casilla y, si alrededor no hay nada, también las vecinas. */
  private abrir(from: number, out: TesoroEvent[] | null): void {
    const cola = [[from, 0]];
    for (let k = 0; k < cola.length; k++) {
      const [i, lejos] = cola[k];
      const c = this.casillas[i];
      if (c.abierta || c.sorete) continue;
      Object.assign(c, { abierta: true, bandera: false });
      this.limpias += 1;
      out?.push({ type: 'clean', i, lejos });
      if (c.moneda) {
        this.coins += 1;
        out?.push({ type: 'coin', i });
      }
      if (!c.n) for (const v of vecinas(i, this.cols, this.rows)) cola.push([v, lejos + 1]);
    }
  }

  private armar(): void {
    const { cols, rows, soretes, time } = JUEGO.terrenos[this.terreno];
    Object.assign(this, { left: time, hurried: false, cool: 0, loro: JUEGO.loro });
    const antes = this.limpias;
    const start = Math.floor(rows / 2) * cols + Math.floor(cols / 2);
    const libre = new Set([start, ...vecinas(start, cols, rows)]);
    const donde = Array.from({ length: cols * rows }, (_, i) => i).filter((i) => !libre.has(i));
    do {
      const con = new Set(this.rng.shuffle([...donde]).slice(0, soretes));
      this.casillas = Array.from({ length: cols * rows }, (_, i) => ({ sorete: con.has(i), moneda: false, n: vecinas(i, cols, rows).filter((v) => con.has(v)).length, abierta: false, bandera: false }));
    } while (!this.sale(start));
    this.casillas.forEach((c) => (c.abierta = false));
    this.limpias = antes;
    // El pozo del medio ya viene abierto: de ahí salen los primeros números.
    this.abrir(start, null);
    const tapadas = this.casillas.filter((c) => !c.sorete && !c.abierta);
    for (const c of this.rng.shuffle(tapadas).slice(0, JUEGO.coins)) c.moneda = true;
  }

  /** ¿Se resuelve entero pensando? Y con bastante para destapar después del primer pozo. */
  private sale(start: number): boolean {
    this.abrir(start, null);
    if (this.faltan < this.casillas.length * 0.3) return false;
    while (this.faltan) {
      const { limpias } = this.pistas();
      if (!limpias.size) return false;
      for (const i of limpias) this.abrir(i, null);
    }
    return true;
  }
}
