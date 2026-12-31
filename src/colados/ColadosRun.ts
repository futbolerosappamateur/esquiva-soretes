import { RNG } from '../core/rng';
import { JUEGO, type Quien } from './coladosTuning';

export type ColadosEvent =
  /** Se sacude la caja: alguien está por asomarse. */
  | { type: 'shake'; caja: number }
  | { type: 'up'; caja: number; quien: Quien }
  /** Le voló el bonete: falta otro golpe. */
  | { type: 'hat'; caja: number }
  | { type: 'hit'; caja: number; quien: Quien; rapido: boolean }
  /** Un golpe a un invitado de verdad: del susto se pierde una porción. */
  | { type: 'friend'; caja: number; quien: Quien }
  | { type: 'miss'; caja: number }
  /** Nadie lo sacó a tiempo, y se comió una porción. */
  | { type: 'bite'; caja: number }
  | { type: 'gone'; caja: number; quien: Quien }
  | { type: 'round'; n: number }
  | { type: 'start' }
  | { type: 'win' }
  | { type: 'lose' };

export interface Visita {
  quien: Quien;
  /** Desde que asomó (negativo: la caja se sacude). */
  t: number;
  queda: number;
  /** Le queda el bonete puesto. */
  gorro: boolean;
  /** Desde que recibió el golpe (-1: todavía no). */
  pum: number;
}

/**
 * Los colados del cumple: de las cajas de regalo se asoman soretes que quieren
 * comerse la torta. Hay que darles con el martillo de cotillón antes de que
 * lleguen, sin pegarles a los invitados de verdad.
 */
export class ColadosRun {
  phase: 'play' | 'rest' | 'won' | 'lost' = 'play';
  time = 0;
  ronda = 0;
  porciones: number = JUEGO.porciones;
  /** Todas las que se perdieron, aunque después trajeran más. */
  perdidas = 0;
  cajas: (Visita | null)[] = Array.from({ length: JUEGO.cajas }, () => null);
  /** Los que todavía no llegaron en esta ronda. */
  faltan: Quien[] = [];
  coins = 0;
  sacados = 0;
  rapidos = 0;
  sustos = 0;
  /** Lo que falta para poder pegar de nuevo. */
  espera = 0;
  private puntos = 0;
  private proximo = 0;
  private ultima = -1;
  private wait = 0;
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.armar();
  }

  get score(): number {
    return this.puntos + (this.phase === 'won' ? this.porciones * JUEGO.score.porcion : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.perdidas <= JUEGO.stars.three ? 3 : this.perdidas <= JUEGO.stars.two ? 2 : 1;
  }
  /** Cuánto se ve del que está en una caja, de 0 a 1. */
  asoma(caja: number): number {
    const v = this.cajas[caja];
    if (!v || v.t <= 0) return 0;
    if (v.pum >= 0) return Math.max(0, 1 - v.pum / JUEGO.golpeado);
    return Math.max(0, Math.min(1, v.t / JUEGO.sube, 1 - (v.t - v.queda) / JUEGO.baja));
  }

  /** Un pasito, con las cajas a las que les pegó desde el anterior. */
  step(dt: number, golpes: readonly number[] = []): ColadosEvent[] {
    const out: ColadosEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    this.espera = Math.max(0, this.espera - dt);
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.ronda += 1;
        this.porciones = Math.min(JUEGO.porciones, this.porciones + JUEGO.repone);
        this.phase = 'play';
        this.armar();
        out.push({ type: 'start' });
      }
      return out;
    }
    for (const caja of golpes) this.pegar(caja, out);
    this.pasar(dt, out);
    if (this.porciones <= 0) {
      this.phase = 'lost';
      out.push({ type: 'lose' });
      return out;
    }
    this.llegar(dt, out);
    if (!this.faltan.length && this.cajas.every((v) => !v)) {
      out.push({ type: 'round', n: this.ronda });
      const last = this.ronda === JUEGO.rondas.length - 1;
      this.phase = last ? 'won' : 'rest';
      this.wait = JUEGO.rest;
      if (last) out.push({ type: 'win' });
    }
    return out;
  }

  // ---------------------------------------------------------------- adentro

  private pegar(caja: number, out: ColadosEvent[]): void {
    if (this.espera > 0 || caja < 0 || caja >= JUEGO.cajas) return;
    const v = this.cajas[caja];
    // Al que ya se está yendo mareado no hace falta darle de nuevo, y no cuenta como errarle.
    if (v && v.pum >= 0) return;
    if (!v || v.t <= 0 || v.t > v.queda) {
      this.espera = JUEGO.alAire;
      out.push({ type: 'miss', caja });
      return;
    }
    this.espera = JUEGO.martillo;
    if (v.gorro) {
      v.gorro = false;
      v.queda = Math.max(v.queda, v.t + JUEGO.sinBonete);
      this.puntos += JUEGO.score.golpe;
      out.push({ type: 'hat', caja });
      return;
    }
    v.pum = 0;
    const { quien } = v;
    if (quien === 'nena' || quien === 'gato') {
      this.sustos += 1;
      this.porciones -= 1;
      this.perdidas += 1;
      out.push({ type: 'friend', caja, quien });
      return;
    }
    const rapido = v.t <= v.queda * JUEGO.rapido;
    this.sacados += 1;
    if (rapido) this.rapidos += 1;
    if (quien === 'oro') this.coins += 1;
    this.puntos += (quien === 'oro' ? JUEGO.score.oro : JUEGO.score.golpe) + (rapido ? JUEGO.score.rapido : 0);
    out.push({ type: 'hit', caja, quien, rapido });
  }

  private pasar(dt: number, out: ColadosEvent[]): void {
    this.cajas.forEach((v, caja) => {
      if (!v) return;
      if (v.pum >= 0) {
        v.pum += dt;
        if (v.pum >= JUEGO.golpeado) this.cajas[caja] = null;
        return;
      }
      const antes = v.t;
      v.t += dt;
      if (antes <= 0 && v.t > 0) out.push({ type: 'up', caja, quien: v.quien });
      if (antes <= v.queda && v.t > v.queda) {
        if ((v.quien === 'sorete' || v.quien === 'bonete') && this.porciones > 0) {
          this.porciones -= 1;
          this.perdidas += 1;
          out.push({ type: 'bite', caja });
        } else out.push({ type: 'gone', caja, quien: v.quien });
      }
      if (v.t >= v.queda + JUEGO.baja) this.cajas[caja] = null;
    });
  }

  private llegar(dt: number, out: ColadosEvent[]): void {
    this.proximo -= dt;
    if (this.proximo > 0 || !this.faltan.length) return;
    const libres = this.cajas.flatMap((v, i) => (v || i === this.ultima ? [] : [i]));
    if (!libres.length) return;
    const { cada, queda } = JUEGO.rondas[this.ronda];
    const caja = this.rng.pick(libres);
    const quien = this.faltan.shift()!;
    this.ultima = caja;
    this.proximo = cada;
    this.cajas[caja] = { quien, t: -JUEGO.aviso, queda: queda * (quien === 'oro' ? JUEGO.oro : 1), gorro: quien === 'bonete', pum: -1 };
    out.push({ type: 'shake', caja });
  }

  private armar(): void {
    const { vienen } = JUEGO.rondas[this.ronda];
    const { rng } = this;
    const lista: Quien[] = [
      ...Array.from({ length: vienen.sorete - 1 }, () => 'sorete' as const),
      ...Array.from({ length: vienen.bonete }, () => 'bonete' as const),
      ...Array.from({ length: vienen.oro }, () => 'oro' as const),
      ...Array.from({ length: vienen.amigo }, (_, i) => (i % 2 ? ('gato' as const) : ('nena' as const))),
    ];
    for (let i = lista.length - 1; i > 0; i--) {
      const j = Math.floor(rng.next() * (i + 1));
      [lista[i], lista[j]] = [lista[j], lista[i]];
    }
    // El primero es siempre de los comunes, para ir agarrándole la mano.
    this.faltan = ['sorete', ...lista];
    this.cajas = this.cajas.map(() => null);
    Object.assign(this, { proximo: 0.4, espera: 0, ultima: -1 });
  }
}
