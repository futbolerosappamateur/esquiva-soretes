import { RNG } from '../core/rng';
import { JUEGO, type Tipo } from './castilloTuning';

export type CastilloEvent =
  | { type: 'shot' }
  /** Cayó una pompa: en el piso, o contra un globo. */
  | { type: 'splash'; x: number; y: number; n: number }
  /** Le quedó limpio el camino: se fue uno. */
  | { type: 'gone'; x: number; y: number; tipo: Tipo; coin: boolean }
  /** Aguantó el pompazo y retrocedió. */
  | { type: 'hurt'; x: number; tipo: Tipo }
  | { type: 'wet'; x: number }
  | { type: 'home' }
  | { type: 'door'; golpe: number }
  | { type: 'dragon' }
  | { type: 'general' }
  | { type: 'start' }
  | { type: 'rest' }
  | { type: 'win' }
  | { type: 'lose' };

export interface Quien {
  id: number;
  tipo: Tipo;
  x: number;
  /** La altura sobre el piso (los de los globos). */
  alto: number;
  hp: number;
  v: number;
  moneda: boolean;
  mojada: boolean;
}
export interface Pompa {
  id: number;
  /** Dónde va a caer. */
  a: number;
  t: number;
}

/** El punto de la vuelta de una pompa que cae en `a`, `k` de 0 a 1. */
export function vuela(a: number, k: number): { x: number; y: number } {
  const { boca, piso, arco } = JUEGO;
  return { x: boca.x + (a - boca.x) * k, y: boca.y + (piso - boca.y) * k - 4 * arco * k * (1 - k) };
}
/** Dónde cae según la carga (0 a 1). */
export const cae = (carga: number): number => JUEGO.cerca + (JUEGO.lejos - JUEGO.cerca) * carga;

/**
 * La defensa del castillo: los soretes marchan hacia la puerta y se los frena
 * con pompas de jabón. Se mantiene para cargar la catapulta y se suelta para
 * tirar. A las vecinas que vuelven a casa no hay que mojarlas.
 */
export class CastilloRun {
  phase: 'play' | 'rest' | 'won' | 'lost' = 'play';
  time = 0;
  oleada = 0;
  puerta: number = JUEGO.aguante;
  mojadas = 0;
  salvadas = 0;
  coins = 0;
  limpios = 0;
  juntos = 0;
  dragona: number = JUEGO.dragona.usos;
  quienes: Quien[] = [];
  pompas: Pompa[] = [];
  private fila: { at: number; tipo: Tipo; moneda: boolean }[] = [];
  private reloj = 0;
  private wait = 0;
  private cool = 0;
  /** Segundos que lleva cargando (null: no está cargando). */
  private cargando: number | null = null;
  private ids = 0;
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.armar();
  }

  /** La carga de la catapulta, de 0 a 1 (null: no está cargando). Sube, baja y vuelve a subir. */
  get carga(): number | null {
    if (this.cargando === null) return null;
    const k = (this.cargando / JUEGO.carga) % 2;
    return k > 1 ? 2 - k : k;
  }
  /** Los soretes que faltan frenar en esta oleada. */
  get faltan(): number {
    return this.fila.filter((f) => f.tipo !== 'vecina').length + this.quienes.filter((q) => q.tipo !== 'vecina').length;
  }
  get fallas(): number {
    return JUEGO.aguante - this.puerta + this.mojadas;
  }
  get score(): number {
    const s = JUEGO.score;
    return this.limpios * s.malo + this.juntos * s.junto + this.coins * s.coin + this.salvadas * s.vecina + (this.phase === 'won' ? this.puerta * s.puerta : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.fallas <= JUEGO.stars.three ? 3 : this.fallas <= JUEGO.stars.two ? 2 : 1;
  }

  /** `hold`: está apretando. */
  step(dt: number, hold: boolean): CastilloEvent[] {
    const out: CastilloEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    if (this.phase === 'rest') {
      this.cargando = null;
      this.wait -= dt;
      if (this.wait <= 0) {
        this.oleada += 1;
        this.phase = 'play';
        this.armar();
        out.push({ type: 'start' });
      }
      return out;
    }
    this.reloj += dt;
    while (this.fila.length && this.fila[0].at <= this.reloj) this.entra(this.fila.shift()!, out);
    this.tirar(dt, hold, out);
    this.volar(dt, out);
    this.marchar(dt, out);
    if (this.phase === 'play' && !this.fila.length && !this.quienes.length) {
      const last = this.oleada === JUEGO.oleadas.length - 1;
      this.phase = last ? 'won' : 'rest';
      this.wait = JUEGO.rest;
      this.pompas = [];
      out.push({ type: last ? 'win' : 'rest' });
    }
    return out;
  }

  /** La dragona sopla pompas y limpia todo lo que esté cerca, menos a las vecinas. */
  soplar(): CastilloEvent[] {
    if (this.phase !== 'play' || this.dragona <= 0) return [];
    this.dragona -= 1;
    const out: CastilloEvent[] = [{ type: 'dragon' }];
    for (const q of this.quienes.filter((o) => o.tipo !== 'vecina' && o.x < JUEGO.dragona.hasta)) this.pegar(q, out);
    return out;
  }

  // ---------------------------------------------------------------- adentro

  private armar(): void {
    const { gente, gap } = JUEGO.oleadas[this.oleada];
    Object.assign(this, { reloj: 0, cool: 0, cargando: null, dragona: JUEGO.dragona.usos });
    const todos = (Object.keys(gente) as Tipo[]).filter((t) => t !== 'general').flatMap((t) => Array.from({ length: gente[t] }, () => t));
    let orden: Tipo[];
    // La primera siempre es fácil, y las vecinas no vienen pegadas ni cierran la fila.
    do orden = this.rng.shuffle([...todos]);
    while (orden[0] !== 'soldado' || orden[orden.length - 1] === 'vecina' || orden.some((t, i) => t === 'vecina' && orden[i + 1] === 'vecina'));
    for (let i = 0; i < gente.general; i++) orden.push('general');
    const ricos = new Set(this.rng.shuffle(orden.flatMap((t, i) => (t === 'vecina' ? [] : [i]))).slice(0, JUEGO.coins));
    this.fila = orden.map((tipo, i) => ({ at: Math.max(0.3, (i + (i ? (this.rng.next() - 0.5) * 0.6 : 0)) * gap), tipo, moneda: ricos.has(i) }));
  }

  private entra({ tipo, moneda }: { tipo: Tipo; moneda: boolean }, out: CastilloEvent[]): void {
    const t = JUEGO.tipos[tipo];
    this.quienes.push({ id: ++this.ids, tipo, x: JUEGO.desde, alto: t.alto, hp: t.hp, v: t.v * (0.92 + this.rng.next() * 0.16), moneda, mojada: false });
    if (tipo === 'general') out.push({ type: 'general' });
  }

  private tirar(dt: number, hold: boolean, out: CastilloEvent[]): void {
    this.cool = Math.max(0, this.cool - dt);
    if (hold) {
      if (this.cargando !== null) this.cargando += dt;
      else if (this.cool <= 0) this.cargando = 0;
      return;
    }
    const k = this.carga;
    if (k === null) return;
    this.cargando = null;
    this.cool = JUEGO.recarga;
    this.pompas.push({ id: ++this.ids, a: cae(k), t: 0 });
    out.push({ type: 'shot' });
  }

  private volar(dt: number, out: CastilloEvent[]): void {
    for (const p of this.pompas) {
      p.t += dt / JUEGO.vuelo;
      const { x, y } = vuela(p.a, Math.min(1, p.t));
      // En el aire, la revienta el primer globo que toca.
      const globo = this.quienes.find((q) => q.alto > 0 && Math.hypot(q.x - x, JUEGO.piso - q.alto - y) < JUEGO.roce);
      if (globo) {
        p.t = 9;
        out.push({ type: 'splash', x, y, n: 1 });
        this.pegar(globo, out);
      } else if (p.t >= 1) {
        const lista = this.quienes.filter((q) => !q.alto && Math.abs(q.x - p.a) < JUEGO.espuma);
        const malos = lista.filter((q) => q.tipo !== 'vecina');
        out.push({ type: 'splash', x: p.a, y: JUEGO.piso, n: malos.length });
        const antes = this.limpios;
        for (const q of malos) this.pegar(q, out);
        this.juntos += Math.max(0, this.limpios - antes - 1);
        for (const q of lista) {
          if (q.tipo !== 'vecina' || q.mojada) continue;
          q.mojada = true;
          q.v *= 1.7;
          this.mojadas += 1;
          out.push({ type: 'wet', x: q.x });
        }
      }
    }
    this.pompas = this.pompas.filter((p) => p.t < 1);
  }

  private pegar(q: Quien, out: CastilloEvent[]): void {
    q.hp -= 1;
    if (q.hp > 0) {
      // Nunca tan lejos que la catapulta no llegue.
      q.x = Math.max(q.x, Math.min(JUEGO.lejos - 20, q.x + JUEGO.empuje));
      out.push({ type: 'hurt', x: q.x, tipo: q.tipo });
      return;
    }
    this.quienes = this.quienes.filter((o) => o !== q);
    this.limpios += 1;
    if (q.moneda) this.coins += 1;
    out.push({ type: 'gone', x: q.x, y: JUEGO.piso - q.alto, tipo: q.tipo, coin: q.moneda });
  }

  private marchar(dt: number, out: CastilloEvent[]): void {
    for (const q of [...this.quienes]) {
      q.x -= q.v * dt;
      // Los de los globos bajan recién al llegar.
      if (q.x > JUEGO.puerta || this.phase === 'lost') continue;
      this.quienes = this.quienes.filter((o) => o !== q);
      if (q.tipo === 'vecina') {
        if (!q.mojada) this.salvadas += 1;
        out.push({ type: 'home' });
        continue;
      }
      const golpe = Math.min(this.puerta, JUEGO.tipos[q.tipo].golpe);
      this.puerta -= golpe;
      out.push({ type: 'door', golpe });
      if (this.puerta <= 0) {
        this.phase = 'lost';
        this.cargando = null;
        out.push({ type: 'lose' });
      }
    }
  }
}
