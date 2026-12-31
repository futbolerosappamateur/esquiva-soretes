import { RNG } from '../core/rng';
import { JUEGO } from './pocimaTuning';
import { listo, pasan, receta, sinSalida, volcar, type Frasco } from './receta';

export type PocimaEvent =
  | { type: 'lift'; i: number }
  | { type: 'drop'; i: number }
  /** Ahí no entra. */
  | { type: 'no'; i: number }
  | { type: 'pour'; from: number; to: number; n: number; color: number }
  /** Un frasco listo; `coin`: traía una moneda. */
  | { type: 'cork'; i: number; color: number; coin: boolean }
  | { type: 'undo' }
  | { type: 'cat'; i: number }
  /** Ya no hay salida: a deshacer, o a llamar al gato. */
  | { type: 'stuck' }
  | { type: 'table'; n: number }
  | { type: 'start' }
  | { type: 'hurry' }
  | { type: 'win' }
  | { type: 'lose' };

/**
 * La pócima de la bruja: los frascos tienen las pócimas mezcladas en capas, y
 * hay que volcar uno en otro hasta que cada una quede en su frasco. Sólo se
 * puede volcar arriba de la misma pócima, o en un frasco vacío. Todas las
 * mesadas se pueden resolver, y siempre se puede deshacer hasta el principio.
 */
export class PocimaRun {
  phase: 'play' | 'rest' | 'won' | 'lost' = 'play';
  time = 0;
  mesada = 0;
  left: number = JUEGO.mesadas[0].time;
  frascos: readonly Frasco[] = [];
  /** El frasco levantado (-1: ninguno). */
  mano = -1;
  /** Las volcadas de todo el juego, y las que hacían falta según la receta. */
  hechas = 0;
  receta = 0;
  /** Los frascos vacíos que todavía puede traer el gato. */
  gatos: number = JUEGO.gato;
  private antes: (readonly Frasco[])[] = [];
  private terminadas: { hechas: number; receta: number; frascos: number }[] = [];
  private desde = 0;
  private par = 0;
  private wait = 0;
  private cool = 0;
  private hurried = false;
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.armar();
  }

  /** Los frascos ya listos de esta mesada. */
  get listos(): number {
    return this.phase === 'rest' || this.phase === 'won' ? 0 : this.frascos.filter((f) => listo(f, JUEGO.alto)).length;
  }
  get coins(): number {
    return this.terminadas.length * JUEGO.coins + Math.min(JUEGO.coins, this.listos);
  }
  get score(): number {
    const { frasco, coin, receta: premio } = JUEGO.score;
    const bien = this.terminadas.reduce((n, t) => n + Math.round(premio * Math.min(1, Math.max(0, 2 - t.hechas / t.receta))), 0);
    return (this.terminadas.reduce((n, t) => n + t.frascos, 0) + this.listos) * frasco + this.coins * coin + bien;
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    const k = this.hechas / this.receta;
    return k <= JUEGO.stars.three ? 3 : k <= JUEGO.stars.two ? 2 : 1;
  }
  get puedeDeshacer(): boolean {
    return this.phase === 'play' && this.antes.length > 0;
  }

  step(dt: number): PocimaEvent[] {
    const out: PocimaEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    if (this.phase === 'rest') {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.mesada += 1;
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
    if (this.left <= 0) {
      this.left = 0;
      this.phase = 'lost';
      this.mano = -1;
      out.push({ type: 'lose' });
    }
    return out;
  }

  /** Tocar un frasco: lo levanta, lo vuelca en éste, o cambia de frasco. */
  tocar(i: number): PocimaEvent[] {
    const { alto } = JUEGO;
    const f = this.frascos[i];
    if (this.phase !== 'play' || !f || this.cool > 0) return [];
    const from = this.mano;
    if (from === i) {
      this.mano = -1;
      return [{ type: 'drop', i }];
    }
    const n = from < 0 ? 0 : pasan(this.frascos[from], f, alto);
    if (!n) {
      if (!f.length || listo(f, alto)) return [{ type: 'no', i }];
      this.mano = i;
      return from < 0 ? [{ type: 'lift', i }] : [{ type: 'drop', i: from }, { type: 'lift', i }];
    }
    const color = this.frascos[from][this.frascos[from].length - 1];
    this.antes.push(this.frascos);
    this.frascos = volcar(this.frascos, { from, to: i }, alto);
    this.mano = -1;
    this.hechas += 1;
    this.cool = JUEGO.volcada;
    const out: PocimaEvent[] = [{ type: 'pour', from, to: i, n, color }];
    if (listo(this.frascos[i], alto)) out.push({ type: 'cork', i, color, coin: this.listos <= JUEGO.coins });
    if (this.frascos.every((x) => !x.length || listo(x, alto))) this.terminar(out);
    else if (sinSalida(this.frascos, alto)) out.push({ type: 'stuck' });
    return out;
  }

  /** Vuelve una volcada atrás, las veces que haga falta. La volcada igual se cuenta. */
  deshacer(): PocimaEvent[] {
    if (!this.puedeDeshacer) return [];
    this.frascos = this.antes.pop()!;
    this.mano = -1;
    return [{ type: 'undo' }];
  }

  /** El gato trae un frasco vacío. */
  gato(): PocimaEvent[] {
    if (this.phase !== 'play' || this.gatos <= 0) return [];
    this.gatos -= 1;
    // También queda en las de antes: deshacer no se lo lleva.
    this.antes = this.antes.map((f) => [...f, []]);
    this.frascos = [...this.frascos, []];
    return [{ type: 'cat', i: this.frascos.length - 1 }];
  }

  // ---------------------------------------------------------------- adentro

  private terminar(out: PocimaEvent[]): void {
    const last = this.mesada === JUEGO.mesadas.length - 1;
    this.terminadas.push({ hechas: this.hechas - this.desde, receta: this.par, frascos: JUEGO.mesadas[this.mesada].colores });
    this.phase = last ? 'won' : 'rest';
    this.wait = JUEGO.rest;
    out.push({ type: 'table', n: this.mesada });
    if (last) out.push({ type: 'win' });
  }

  private armar(): void {
    const { alto } = JUEGO;
    const { colores, vacios, time } = JUEGO.mesadas[this.mesada];
    Object.assign(this, { left: time, hurried: false, cool: 0, gatos: JUEGO.gato, mano: -1, antes: [], desde: this.hechas });
    for (;;) {
      const capas = this.rng.shuffle(Array.from({ length: colores * alto }, (_, i) => Math.floor(i / alto)));
      const frascos = Array.from({ length: colores + vacios }, (_, i) => capas.slice(i * alto, (i + 1) * alto));
      if (frascos.some((f) => listo(f, alto))) continue;
      const pasos = receta(frascos, alto);
      if (!pasos) continue;
      this.frascos = frascos;
      this.par = pasos.length;
      this.receta += pasos.length;
      return;
    }
  }
}
