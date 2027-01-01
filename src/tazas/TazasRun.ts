import { RNG } from '../core/rng';
import { RONDAS, TAZAS, type Adentro, type Ronda } from './tazasTuning';

const TAU = Math.PI * 2;

export interface Taza {
  id: number;
  adentro: Adentro;
  /** El lugar de la plataforma que ocupa (o al que está yendo). */
  lugar: number;
  abierta: boolean;
  x: number;
  y: number;
}
export type TazasEvent =
  | { type: 'chico' | 'sorete' | 'moneda' | 'nada'; taza: Taza }
  | { type: 'tapa' | 'pase' | 'giro' | 'elige' | 'yapa' | 'done' | 'start' | 'win' | 'lose' };

/** Dónde queda cada lugar de la plataforma; `t` corre de un lugar al siguiente. */
export function lugarAt(lugar: number, tazas: number): { x: number; y: number } {
  const a = (lugar / tazas) * TAU + Math.PI / 2;
  return { x: TAZAS.centro.x + TAZAS.radio.x * Math.cos(a), y: TAZAS.centro.y + TAZAS.radio.y * Math.sin(a) };
}
const suave = (t: number): number => t * t * (3 - 2 * t);

/** La vuelta entera de «Las tazas locas», sin nada de dibujo. */
export class TazasRun {
  phase: 'muestra' | 'tapa' | 'mezcla' | 'elige' | 'yapa' | 'fin' | 'won' | 'lost' = 'muestra';
  time = 0;
  ronda = 0;
  tazas: Taza[] = [];
  coins = 0;
  vidas: number = TAZAS.vidas;
  /** Los pases que ya se hicieron en esta ronda. */
  pases = 0;
  private t = 0;
  /** De dónde sale cada taza en este pase. */
  private desde = new Map<number, number>();
  private girando = 0;
  private ultimo = '';
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.open(0);
  }

  get nivel(): Ronda {
    return RONDAS[this.ronda];
  }
  /** Las rondas ya ganadas. */
  get ganadas(): number {
    return this.phase === 'won' ? RONDAS.length : this.ronda + (this.phase === 'fin' ? 1 : 0);
  }
  get score(): number {
    const { win, ronda, vida } = TAZAS.score;
    return this.ganadas * ronda + (this.phase === 'won' ? win + this.vidas * vida : 0);
  }
  /** Una estrella por cada vida que quedó. */
  get stars(): number {
    return this.phase === 'won' ? this.vidas : 0;
  }
  /** Los chicos que faltan encontrar. */
  get faltan(): number {
    return this.tazas.filter((z) => z.adentro === 'chico' && !z.abierta).length;
  }
  get eligiendo(): boolean {
    return this.phase === 'elige' || this.phase === 'yapa';
  }

  /** Destapa una taza, si es el momento. */
  pick(id: number): TazasEvent[] {
    const z = this.tazas.find((o) => o.id === id);
    if (!this.eligiendo || !z || z.abierta) return [];
    const yapa = this.phase === 'yapa';
    const out: TazasEvent[] = [{ type: z.adentro, taza: z }];
    z.abierta = true;
    if (z.adentro === 'moneda') this.coins += 1;
    // La yapa es gratis: una sola taza, y si no estaba la moneda no pasa nada.
    if (yapa) return [...out, ...this.cerrar()];
    if (z.adentro === 'sorete' || z.adentro === 'nada') {
      this.vidas -= 1;
      if (this.vidas <= 0) {
        this.phase = 'lost';
        this.destapar();
        out.push({ type: 'lose' });
      }
      return out;
    }
    if (this.faltan > 0) return out;
    if (this.tazas.some((o) => o.adentro === 'moneda' && !o.abierta)) {
      this.phase = 'yapa';
      return [...out, { type: 'yapa' }];
    }
    return [...out, ...this.cerrar()];
  }

  step(dt: number): TazasEvent[] {
    if (this.phase === 'won' || this.phase === 'lost') return [];
    this.time += dt;
    this.t += dt;
    switch (this.phase) {
      case 'muestra':
        if (this.t < TAZAS.muestra) return [];
        for (const z of this.tazas) z.abierta = false;
        this.go('tapa');
        return [{ type: 'tapa' }];
      case 'tapa':
        if (this.t < TAZAS.tapa) return [];
        this.go('mezcla');
        return [this.pase()];
      case 'mezcla':
        return this.mezclar();
      case 'fin':
        if (this.t < TAZAS.fin) return [];
        this.open(this.ronda + 1);
        return [{ type: 'start' }];
      default:
        return [];
    }
  }

  // ---------------------------------------------------------------- adentro

  private go(phase: TazasRun['phase']): void {
    this.phase = phase;
    this.t = 0;
  }

  private open(n: number): void {
    this.ronda = n;
    this.pases = 0;
    this.ultimo = '';
    const { tazas, chicos, soretes } = this.nivel;
    const bolsa: Adentro[] = Array.from({ length: tazas }, (_, i) => (i < chicos ? 'chico' : i < chicos + soretes ? 'sorete' : i === chicos + soretes ? 'moneda' : 'nada'));
    this.tazas = Array.from({ length: tazas }, (_, id) => ({
      id,
      adentro: bolsa.splice(this.rng.int(0, bolsa.length - 1), 1)[0],
      lugar: id,
      abierta: true,
      ...lugarAt(id, tazas),
    }));
    this.go('muestra');
  }

  /** Arranca un pase: un par (o dos) que cambian de lugar, o toda la plataforma. */
  private pase(): TazasEvent {
    const { tazas, doble, giro } = this.nivel;
    this.desde = new Map(this.tazas.map((z) => [z.id, z.lugar]));
    this.girando = 0;
    // El primero es siempre un cambio, para que se entienda.
    if (this.pases > 0 && this.ultimo !== 'giro' && this.rng.next() < giro) {
      this.girando = this.rng.next() < 0.5 ? 1 : -1;
      for (const z of this.tazas) z.lugar = (z.lugar + this.girando + tazas) % tazas;
      this.ultimo = 'giro';
      return { type: 'giro' };
    }
    const pares = tazas >= 4 && this.rng.next() < doble ? 2 : 1;
    let elegidas: Taza[];
    let clave: string;
    do {
      const libres = [...this.tazas];
      elegidas = Array.from({ length: pares * 2 }, () => libres.splice(this.rng.int(0, libres.length - 1), 1)[0]);
      clave = elegidas
        .slice(0, 2)
        .map((z) => z.id)
        .sort()
        .join();
      // El mismo par dos veces seguidas no mezcla nada.
    } while (clave === this.ultimo);
    this.ultimo = clave;
    for (let k = 0; k < pares * 2; k += 2) {
      const [a, b] = [elegidas[k], elegidas[k + 1]];
      [a.lugar, b.lugar] = [b.lugar, a.lugar];
    }
    return { type: 'pase' };
  }

  private mezclar(): TazasEvent[] {
    const { paso, pases, tazas } = this.nivel;
    const k = suave(Math.min(1, this.t / paso));
    for (const z of this.tazas) {
      const de = this.desde.get(z.id) ?? z.lugar;
      if (this.girando) Object.assign(z, lugarAt(de + this.girando * k, tazas));
      else {
        // Cada una da media vuelta alrededor de la otra.
        const [a, b] = [lugarAt(de, tazas), lugarAt(z.lugar, tazas)];
        const [mx, my] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
        const [dx, dy] = [a.x - mx, a.y - my];
        const [c, s] = [Math.cos(Math.PI * k), Math.sin(Math.PI * k)];
        z.x = mx + dx * c - dy * s;
        z.y = my + dy * c + dx * s * 0.34;
      }
    }
    if (this.t < paso + TAZAS.respiro) return [];
    for (const z of this.tazas) Object.assign(z, lugarAt(z.lugar, tazas));
    this.pases += 1;
    this.t = 0;
    if (this.pases < pases) return [this.pase()];
    this.go('elige');
    return [{ type: 'elige' }];
  }

  private destapar(): void {
    for (const z of this.tazas) z.abierta = true;
  }

  private cerrar(): TazasEvent[] {
    this.destapar();
    if (this.ronda < RONDAS.length - 1) {
      this.go('fin');
      return [{ type: 'done' }];
    }
    this.phase = 'won';
    return [{ type: 'done' }, { type: 'win' }];
  }
}
