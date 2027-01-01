import { RNG } from '../core/rng';
import { CABLES, TABLEROS, type Tablero } from './cablesTuning';

/** Un aparato y su enchufe, y el cable que los une en la solución (del aparato al enchufe). */
export interface Par {
  aparato: number;
  enchufe: number;
  solucion: number[];
}
export type CablesEvent =
  | { type: 'paso' | 'tope'; lugar: number }
  | { type: 'conecta' | 'ayuda'; par: number }
  | { type: 'corta'; par: number; lugar: number }
  | { type: 'done'; rapido: boolean }
  | { type: 'salta' | 'start' | 'win' | 'lose' };

/** Los lugares pegados a uno, arriba, abajo y a los costados. */
export function vecinos(n: number, c: number): number[] {
  const [x, y] = [c % n, Math.floor(c / n)];
  const out: number[] = [];
  if (x > 0) out.push(c - 1);
  if (x < n - 1) out.push(c + 1);
  if (y > 0) out.push(c - n);
  if (y < n - 1) out.push(c + n);
  return out;
}

/** Lee un tablero: qué une cada cable y dónde hay soretes. */
export function leer({ filas }: Tablero): { n: number; pares: Par[]; soretes: number[] } {
  const n = filas.length;
  const todo = filas.join('');
  const pares: Par[] = [];
  for (let k = 0; ; k++) {
    const punta = String.fromCharCode(65 + k);
    const aparato = todo.indexOf(punta);
    if (aparato < 0) break;
    const enchufe = todo.lastIndexOf(punta);
    // De una punta a la otra, siguiendo la letra (las letras no se tocan a sí mismas).
    const solucion = [aparato];
    while (solucion[solucion.length - 1] !== enchufe) {
      const aca = solucion[solucion.length - 1];
      const sigue = vecinos(n, aca).find((v) => todo[v].toUpperCase() === punta && !solucion.includes(v));
      if (sigue === undefined) throw new Error(`El cable ${punta} está cortado`);
      solucion.push(sigue);
    }
    pares.push({ aparato, enchufe, solucion });
  }
  return { n, pares, soretes: [...todo].flatMap((c, i) => (c === '#' ? [i] : [])) };
}

/** La vuelta entera de «El enredo de cables», sin nada de dibujo. */
export class CablesRun {
  phase: 'juega' | 'fin' | 'won' | 'lost' = 'juega';
  time = 0;
  tablero = 0;
  n = 0;
  pares: Par[] = [];
  soretes = new Set<number>();
  /** Por dónde va cada cable, desde la punta que se agarró (vacío: sin tender). */
  cables: number[][] = [];
  /** Los que tendió la arreglatodo: ésos no se tocan. */
  fijos = new Set<number>();
  /** El cable que se tiene en la mano (-1: ninguno). */
  activo = -1;
  /** De qué color es cada cable en esta vuelta. */
  colores: number[] = [];
  queda = 0;
  vidas: number = CABLES.vidas;
  coins = 0;
  private t = 0;
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.open(0);
  }

  get total(): number {
    return TABLEROS[this.tablero].tiempo;
  }
  get ganados(): number {
    return this.phase === 'won' ? TABLEROS.length : this.tablero + (this.phase === 'fin' ? 1 : 0);
  }
  get score(): number {
    const { win, tablero, vida } = CABLES.score;
    return this.ganados * tablero + (this.phase === 'won' ? win + this.vidas * vida : 0);
  }
  /** Una estrella por cada fusible que quedó. */
  get stars(): number {
    return this.phase === 'won' ? this.vidas : 0;
  }
  get faltan(): number {
    return this.pares.filter((_, i) => !this.conectado(i)).length;
  }
  conectado(i: number): boolean {
    const c = this.cables[i];
    if (c.length < 2) return false;
    const { aparato, enchufe } = this.pares[i];
    return c[c.length - 1] === (c[0] === aparato ? enchufe : aparato);
  }
  /** De qué cable es una punta (-1: no es una punta). */
  puntaDe(c: number): number {
    return this.pares.findIndex((p) => p.aparato === c || p.enchufe === c);
  }
  /** La punta del cable que se tiene en la mano. */
  get mano(): number {
    const c = this.cables[this.activo];
    return c ? c[c.length - 1] : -1;
  }

  /** Agarra un cable: de una de sus puntas (empieza de nuevo) o de cualquier parte (sigue desde ahí). */
  tomar(lugar: number): boolean {
    this.activo = -1;
    if (this.phase !== 'juega') return false;
    const punta = this.puntaDe(lugar);
    const i = punta >= 0 ? punta : this.cables.findIndex((c) => c.includes(lugar));
    if (i < 0 || this.fijos.has(i)) return false;
    const c = this.cables[i];
    // Desde el final sin terminar se sigue; desde una punta, se empieza de nuevo.
    this.cables[i] = punta >= 0 ? [lugar] : c.slice(0, c.indexOf(lugar) + 1);
    this.activo = i;
    return true;
  }
  soltar(): void {
    this.activo = -1;
  }

  /** Lleva el cable a un lugar pegado al que está. */
  mover(lugar: number): CablesEvent[] {
    if (this.phase !== 'juega' || this.activo < 0 || !vecinos(this.n, this.mano).includes(lugar)) return [];
    const i = this.activo;
    const c = this.cables[i];
    const ya = c.indexOf(lugar);
    if (ya >= 0) {
      // Volver sobre los pasos lo recoge.
      this.cables[i] = c.slice(0, ya + 1);
      return [{ type: 'paso', lugar }];
    }
    const punta = this.puntaDe(lugar);
    const otro = this.cables.findIndex((o, j) => j !== i && o.includes(lugar));
    if (this.soretes.has(lugar) || (punta >= 0 && punta !== i) || (otro >= 0 && this.fijos.has(otro))) return [{ type: 'tope', lugar }];
    const out: CablesEvent[] = [];
    if (otro >= 0) {
      const o = this.cables[otro];
      this.cables[otro] = o.slice(0, o.indexOf(lugar));
      if (this.cables[otro].length < 2) this.cables[otro] = [];
      out.push({ type: 'corta', par: otro, lugar });
    }
    c.push(lugar);
    if (punta !== i) return [...out, { type: 'paso', lugar }];
    this.activo = -1;
    return [...out, { type: 'conecta', par: i }, ...this.revisar()];
  }

  /** Lleva el cable hacia un lugar cualquiera, de a un paso, mientras se pueda. */
  hacia(lugar: number): CablesEvent[] {
    const { n } = this;
    const out: CablesEvent[] = [];
    for (let k = 0; k < n * 2 && this.activo >= 0 && this.mano !== lugar; k++) {
      const de = this.mano;
      const [dx, dy] = [(lugar % n) - (de % n), Math.floor(lugar / n) - Math.floor(de / n)];
      const a = de + Math.sign(dx);
      const b = de + Math.sign(dy) * n;
      const orden = (Math.abs(dx) >= Math.abs(dy) ? [a, b] : [b, a]).filter((v) => v !== de);
      let fue: CablesEvent[] = [];
      for (const v of orden) {
        fue = this.mover(v);
        if (fue.some((e) => e.type !== 'tope')) break;
      }
      out.push(...fue);
      if (fue.every((e) => e.type === 'tope')) break;
    }
    return out;
  }

  step(dt: number): CablesEvent[] {
    if (this.phase === 'won' || this.phase === 'lost') return [];
    this.time += dt;
    if (this.phase === 'fin') {
      this.t += dt;
      if (this.t < CABLES.fin) return [];
      this.open(this.tablero + 1);
      return [{ type: 'start' }];
    }
    this.queda -= dt;
    return this.queda > 0 ? [] : this.saltar();
  }

  // ---------------------------------------------------------------- adentro

  /** Se quemó un fusible: se pone otro y la arreglatodo tiende uno de los cables que faltan. */
  private saltar(): CablesEvent[] {
    this.activo = -1;
    this.vidas -= 1;
    if (this.vidas <= 0) {
      this.queda = 0;
      this.phase = 'lost';
      return [{ type: 'salta' }, { type: 'lose' }];
    }
    this.queda = this.total;
    // Ayuda con el más largo que todavía no esté bien puesto.
    const bien = (i: number) => this.conectado(i) && this.cables[i].every((c) => this.pares[i].solucion.includes(c));
    const faltan = this.pares.map((_, i) => i).filter((i) => !bien(i));
    const i = faltan.reduce((a, b) => (this.pares[b].solucion.length > this.pares[a].solucion.length ? b : a));
    const { solucion } = this.pares[i];
    this.cables = this.cables.map((c, j) => (j !== i && c.some((q) => solucion.includes(q)) ? [] : c));
    this.cables[i] = [...solucion];
    this.fijos.add(i);
    return [{ type: 'salta' }, { type: 'ayuda', par: i }, ...this.revisar()];
  }

  private revisar(): CablesEvent[] {
    if (this.faltan > 0) return [];
    const rapido = this.fijos.size === 0 && this.queda >= this.total * CABLES.rapido;
    if (rapido) this.coins += 1;
    this.t = 0;
    if (this.tablero < TABLEROS.length - 1) {
      this.phase = 'fin';
      return [{ type: 'done', rapido }];
    }
    this.phase = 'won';
    return [{ type: 'done', rapido }, { type: 'win' }];
  }

  /** Abre un tablero, girado o dado vuelta al azar y con otros colores: nunca es igual dos veces seguidas. */
  private open(k: number): void {
    const { n, pares, soretes } = leer(TABLEROS[k]);
    const [giros, espejo] = [this.rng.int(0, 3), this.rng.next() < 0.5];
    const va = (c: number) => {
      let [x, y] = [c % n, Math.floor(c / n)];
      if (espejo) x = n - 1 - x;
      for (let g = 0; g < giros; g++) [x, y] = [n - 1 - y, x];
      return y * n + x;
    };
    const colores = [0, 1, 2, 3, 4, 5, 6];
    for (let i = colores.length - 1; i > 0; i--) {
      const j = this.rng.int(0, i);
      [colores[i], colores[j]] = [colores[j], colores[i]];
    }
    const nuevos = pares.map((p): Par => {
      const q = { aparato: va(p.aparato), enchufe: va(p.enchufe), solucion: p.solucion.map(va) };
      return this.rng.next() < 0.5 ? q : { aparato: q.enchufe, enchufe: q.aparato, solucion: q.solucion.reverse() };
    });
    Object.assign(this, { phase: 'juega', tablero: k, n, t: 0, activo: -1, colores, pares: nuevos, soretes: new Set(soretes.map(va)), cables: nuevos.map(() => []), fijos: new Set() });
    this.queda = this.total;
  }
}
