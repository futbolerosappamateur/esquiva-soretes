import { RNG } from '../core/rng';
import { CLAVADOS as C, SALTOS, vuelo, type Salto } from './clavadosTuning';

export type Entrada = 'perfecta' | 'buena' | 'panza' | 'corta' | 'sorete';
export type ClavadosEvent =
  | { type: 'salta'; silbato: boolean }
  | { type: 'bolita' | 'estira' | 'start' | 'win' | 'lose' }
  | { type: 'vuelta'; n: number }
  | { type: 'entra'; como: Entrada; vueltas: number; yapa: boolean };

/** La vuelta entera de «Los clavados de la abuela», sin nada de dibujo. */
export class ClavadosRun {
  phase: 'tabla' | 'aire' | 'agua' | 'won' | 'lost' = 'tabla';
  time = 0;
  salto = 0;
  vidas: number = C.vidas;
  coins = 0;
  yapas = 0;
  /** El centro del cuerpo: x en pantalla, h sobre el agua. */
  x: number = C.salida;
  h = 0;
  /** Cuánto giró, en vueltas (0: parada; 0,5: de cabeza). */
  giro = 0;
  bolita = false;
  /** Cómo salió el último. */
  ultima: Entrada | null = null;
  /** Lo que lleva en esta parte. */
  t = 0;
  private spin: number = C.lento;
  private antes = false;
  private reloj = 0;
  private fase = 0;
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.fase = this.rng.next() * 6.28;
    this.subir();
  }

  get nivel(): Salto {
    return SALTOS[this.salto];
  }
  get ganados(): number {
    return this.phase === 'won' ? SALTOS.length : this.salto + (this.phase === 'agua' && this.bien ? 1 : 0);
  }
  private get bien(): boolean {
    return this.ultima === 'perfecta' || this.ultima === 'buena';
  }
  get score(): number {
    const { win, salto, vida, perfecta, yapa } = C.score;
    return this.ganados * salto + this.coins * perfecta + this.yapas * yapa + (this.phase === 'won' ? win + this.vidas * vida : 0);
  }
  /** Una estrella por cada gorra que quedó. */
  get stars(): number {
    return this.phase === 'won' ? this.vidas : 0;
  }
  /** Lo que queda para saltar antes del silbato, de 1 a 0. */
  get paciencia(): number {
    return this.phase === 'tabla' ? Math.max(0, 1 - this.t / C.espera) : 1;
  }

  /** Dónde están los soretes, ahora o dentro de un rato. */
  soretes(dentro = 0): number[] {
    const { soretes, ritmo } = this.nivel;
    return Array.from({ length: soretes }, (_, i) => C.caida + C.paseo * Math.sin(this.fase + (this.reloj + dentro) * ritmo + i * 2.2));
  }
  /** Si saltando ahora no cae arriba de ninguno (con lugar de sobra, si se pide). */
  libre(margen = 0): boolean {
    return this.soretes(vuelo(this.nivel.alto)).every((x) => Math.abs(x - C.caida) > C.toca + margen);
  }
  /** Con cuánto giro entraría al agua si de acá en más sigue estirada. */
  get final(): number {
    const falta = Math.max(0, vuelo(this.nivel.alto) - this.t);
    return this.giro + C.lento * falta + ((this.spin - C.lento) * (1 - Math.exp(-C.cambio * falta))) / C.cambio;
  }

  step(dt: number, apreta: boolean): ClavadosEvent[] {
    if (this.phase === 'won' || this.phase === 'lost') return [];
    this.time += dt;
    this.reloj += dt;
    this.t += dt;
    const nuevo = apreta && !this.antes;
    this.antes = apreta;
    if (this.phase === 'tabla') {
      const silbato = this.t >= C.espera;
      if (!nuevo && !silbato) return [];
      Object.assign(this, { phase: 'aire', t: 0, giro: 0, spin: C.lento, bolita: false });
      return [{ type: 'salta', silbato }];
    }
    if (this.phase === 'agua') {
      if (this.t < C.descanso) return [];
      if (this.bien) this.salto += 1;
      this.subir();
      return [{ type: 'start' }];
    }
    return this.volar(dt, apreta);
  }

  // ---------------------------------------------------------------- adentro

  private volar(dt: number, apreta: boolean): ClavadosEvent[] {
    const out: ClavadosEvent[] = [];
    const total = vuelo(this.nivel.alto);
    const bolita = apreta && this.t > C.despegue;
    if (bolita !== this.bolita) out.push({ type: bolita ? 'bolita' : 'estira' });
    this.bolita = bolita;
    const antes = Math.floor(this.giro);
    this.spin += ((bolita ? C.rapido : C.lento) - this.spin) * (1 - Math.exp(-C.cambio * dt));
    this.giro += this.spin * dt;
    if (Math.floor(this.giro) > antes) out.push({ type: 'vuelta', n: Math.floor(this.giro) });
    this.x = C.salida + (C.caida - C.salida) * Math.min(1, this.t / total);
    this.h = this.nivel.alto + C.pies + C.envion * this.t - (C.g * this.t * this.t) / 2;
    if (this.t >= total) out.push(...this.entrar());
    return out;
  }

  private entrar(): ClavadosEvent[] {
    const vueltas = Math.floor(this.giro);
    const error = Math.abs(this.giro - vueltas - 0.5);
    const como: Entrada = !this.soretes().every((x) => Math.abs(x - C.caida) > C.toca) ? 'sorete' : error > C.buena ? 'panza' : vueltas < this.nivel.vueltas ? 'corta' : error <= C.perfecta ? 'perfecta' : 'buena';
    Object.assign(this, { phase: 'agua', t: 0, ultima: como, bolita: false });
    const yapa = this.bien && vueltas > this.nivel.vueltas;
    const out: ClavadosEvent[] = [{ type: 'entra', como, vueltas, yapa }];
    if (!this.bien) {
      this.vidas -= 1;
      if (this.vidas > 0) return out;
      this.phase = 'lost';
      return [...out, { type: 'lose' }];
    }
    if (como === 'perfecta') this.coins += 1;
    if (yapa) this.yapas += 1;
    if (this.salto < SALTOS.length - 1) return out;
    this.phase = 'won';
    return [...out, { type: 'win' }];
  }

  private subir(): void {
    Object.assign(this, { phase: 'tabla', t: 0, giro: 0, spin: C.lento, bolita: false, ultima: null, x: C.salida, h: this.nivel.alto + C.pies });
  }
}
