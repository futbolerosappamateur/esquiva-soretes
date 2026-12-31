import { RNG } from '../core/rng';
import { JUEGO, terreno, type Terreno } from './alunizajeTuning';

export type AlunizajeEvent =
  /** Se posó: juntó el sorete de esa pista. `suave`: apenas la tocó. */
  | { type: 'land'; pista: number; suave: boolean }
  | { type: 'coin'; i: number }
  /** Un golpe: contra las piedras, por caer muy rápido, o con algo que flota. */
  | { type: 'hit'; why: 'piedra' | 'rapido' | 'sorete' }
  | { type: 'empty' }
  | { type: 'trip'; n: number }
  | { type: 'start' }
  | { type: 'hurry' }
  | { type: 'win' }
  | { type: 'lose' };

/** Los motores: para los costados (−1 a 1) y para arriba. */
export interface Mando {
  x: number;
  motor: boolean;
}

/**
 * El alunizaje: la nave cae despacito, el motor la empuja para arriba y los
 * chorritos para los costados. Hay que posarla, suave y derecha, al lado de
 * cada sorete que quedó en la Luna, sin chocar piedras ni lo que flota.
 */
export class AlunizajeRun {
  phase: 'play' | 'rest' | 'won' | 'lost' = 'play';
  time = 0;
  viaje = 0;
  left: number = JUEGO.viajes[0].time;
  espejo = false;
  luna!: Terreno;
  /** Las patas de la nave, y su velocidad. */
  nave = { x: 240, y: 60, vx: 0, vy: 0 };
  /** En qué pista está posada (-1: vuela). */
  posada = -1;
  nafta = 100;
  hechas: boolean[] = [];
  flotan: { x: number; y: number; v: number }[] = [];
  monedas: { x: number; y: number; junta: boolean }[] = [];
  golpes = 0;
  /** De qué fueron los golpes. */
  causas = { piedra: 0, rapido: 0, sorete: 0 };
  suaves = 0;
  limpias = 0;
  coins = 0;
  /** Lo que falta para poder golpearse de nuevo. */
  aire = 0;
  /** Los motores prendidos ahora, para dibujar los chorros. */
  chorro: Mando = { x: 0, motor: false };
  private wait = 0;
  private hurried = false;
  private seca = false;
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.armar();
  }

  get score(): number {
    const { pista, suave, coin, entero } = JUEGO.score;
    return this.limpias * pista + this.suaves * suave + this.coins * coin + (this.phase === 'won' ? (JUEGO.aguante - this.golpes) * entero : 0);
  }
  get stars(): number {
    if (this.phase !== 'won') return 0;
    return this.golpes <= JUEGO.stars.three ? 3 : this.golpes <= JUEGO.stars.two ? 2 : 1;
  }
  /** ¿A esta velocidad se puede apoyar? */
  get despacio(): boolean {
    return this.nave.vy <= JUEGO.posar.baja && Math.abs(this.nave.vx) <= JUEGO.posar.corre;
  }

  /** A qué altura está el suelo (más chico, más alto). */
  suelo(x: number): number {
    const { suelo } = this.luna;
    const i = Math.max(1, suelo.findIndex((p) => p[0] >= x));
    const [[ax, ay], [bx, by]] = [suelo[i - 1], suelo[i]];
    return ay + ((by - ay) * (x - ax)) / (bx - ax);
  }

  step(dt: number, mando: Mando): AlunizajeEvent[] {
    const out: AlunizajeEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    for (const s of this.flotan) s.x = (s.x + s.v * dt + JUEGO.ancho + 40 + 20) % (JUEGO.ancho + 40) - 20;
    if (this.phase === 'rest') {
      this.chorro = { x: 0, motor: false };
      this.wait -= dt;
      if (this.wait <= 0) {
        this.viaje += 1;
        this.phase = 'play';
        this.armar();
        out.push({ type: 'start' });
      }
      return out;
    }
    this.left -= dt;
    this.aire = Math.max(0, this.aire - dt);
    if (!this.hurried && this.left <= 15) {
      this.hurried = true;
      out.push({ type: 'hurry' });
    }
    this.volar(dt, mando, out);
    this.juntar(out);
    if (this.phase === 'play' && this.left <= 0) this.perder(out);
    return out;
  }

  // ---------------------------------------------------------------- adentro

  private volar(dt: number, mando: Mando, out: AlunizajeEvent[]): void {
    const { peso, motor, costado, freno, max, techo, medio, ancho, nafta } = JUEGO;
    const n = this.nave;
    const hay = this.nafta > 0;
    // Posada, sólo la mueve el motor de abajo.
    const arriba = hay && mando.motor;
    const x = hay && (this.posada < 0 || arriba) ? Math.max(-1, Math.min(1, mando.x)) : 0;
    this.chorro = { x, motor: arriba };
    this.nafta = Math.max(0, this.nafta - ((arriba ? nafta.motor : 0) + Math.abs(x) * nafta.costado) * dt);
    if (!this.nafta && !this.seca) {
      this.seca = true;
      out.push({ type: 'empty' });
    }
    if (this.posada >= 0 && !arriba) return;
    this.posada = -1;
    n.vx += (x * costado - n.vx * freno) * dt;
    n.vy += (peso - (arriba ? motor : 0)) * dt;
    n.vx = Math.max(-max, Math.min(max, n.vx));
    n.vy = Math.max(-max, Math.min(max, n.vy));
    n.x += n.vx * dt;
    n.y += n.vy * dt;
    if (n.x < 14 || n.x > ancho - 14) {
      n.x = Math.max(14, Math.min(ancho - 14, n.x));
      n.vx *= -0.3;
    }
    if (n.y < techo) {
      n.y = techo;
      n.vy = Math.max(0, n.vy);
    }
    const piso = Math.min(this.suelo(n.x - medio), this.suelo(n.x), this.suelo(n.x + medio));
    if (n.y < piso) return;
    const i = this.luna.pistas.findIndex((p) => n.x >= p.x0 && n.x <= p.x1);
    // Un borde de la pata puede rozar la ladera: vale igual si el medio está en la pista.
    if (i >= 0 && n.y < this.luna.pistas[i].y - 6) return this.golpe('piedra', out);
    if (i >= 0 && n.y < this.luna.pistas[i].y) return;
    if (i < 0) return this.golpe('piedra', out);
    if (!this.despacio) return this.golpe('rapido', out);
    const suave = n.vy <= JUEGO.suave;
    Object.assign(n, { y: this.luna.pistas[i].y, vx: 0, vy: 0 });
    this.posada = i;
    this.nafta = 100;
    this.seca = false;
    if (this.hechas[i]) return;
    this.hechas[i] = true;
    this.limpias += 1;
    if (suave) this.suaves += 1;
    out.push({ type: 'land', pista: i, suave });
    if (!this.hechas.every(Boolean)) return;
    const last = this.viaje === JUEGO.viajes.length - 1;
    this.phase = last ? 'won' : 'rest';
    this.wait = JUEGO.rest;
    out.push({ type: 'trip', n: this.viaje });
    if (last) out.push({ type: 'win' });
  }

  private juntar(out: AlunizajeEvent[]): void {
    const { radio, coins } = JUEGO;
    const { x } = this.nave;
    // El medio de la nave, no las patas.
    const y = this.nave.y - 12;
    this.monedas.forEach((m, i) => {
      if (m.junta || Math.hypot(m.x - x, m.y - y) > radio + 9) return;
      m.junta = true;
      this.coins = Math.min((this.viaje + 1) * coins, this.coins + 1);
      out.push({ type: 'coin', i });
    });
    if (this.phase !== 'play' || this.aire > 0 || this.posada >= 0) return;
    if (this.flotan.some((s) => Math.hypot(s.x - x, s.y - y) < radio + 7)) this.golpe('sorete', out);
  }

  private golpe(why: 'piedra' | 'rapido' | 'sorete', out: AlunizajeEvent[]): void {
    const n = this.nave;
    if (why !== 'sorete') {
      // Rebota para arriba y para el lado de la pista que falta más cercana.
      n.y = Math.min(n.y, this.suelo(n.x), this.suelo(n.x - JUEGO.medio), this.suelo(n.x + JUEGO.medio)) - 1;
      n.vy = -34;
      const faltan = this.luna.pistas.filter((_, i) => !this.hechas[i]).map((p) => (p.x0 + p.x1) / 2 - n.x);
      n.vx = Math.sign(faltan.sort((a, b) => Math.abs(a) - Math.abs(b))[0] ?? 0) * 12;
    }
    if (this.aire > 0) return;
    this.aire = JUEGO.aire;
    this.golpes += 1;
    this.causas[why] += 1;
    // Que quedarse sin combustible no sea quedarse sin jugar.
    this.nafta = Math.max(this.nafta, JUEGO.nafta.auxilio);
    this.seca = false;
    out.push({ type: 'hit', why });
    if (this.golpes >= JUEGO.aguante) this.perder(out);
  }

  private perder(out: AlunizajeEvent[]): void {
    this.left = Math.max(0, this.left);
    this.phase = 'lost';
    this.chorro = { x: 0, motor: false };
    out.push({ type: 'lose' });
  }

  private armar(): void {
    const { rng } = this;
    const { flotan, rapidez, time } = JUEGO.viajes[this.viaje];
    this.espejo = rng.next() < 0.5;
    this.luna = terreno(this.viaje, this.espejo);
    Object.assign(this, { left: time, hurried: false, seca: false, posada: -1, nafta: 100, aire: JUEGO.aire });
    this.hechas = this.luna.pistas.map(() => false);
    this.nave = { x: JUEGO.ancho / 2, y: 100, vx: 0, vy: 0 };
    // Cada uno en su franja, y lejos de donde aparece la nave.
    this.flotan = Array.from({ length: flotan }, (_, i) => ({
      x: (JUEGO.ancho / 2 + 110 + (i * 260) / flotan + rng.next() * 20) % JUEGO.ancho,
      // Siempre queda lugar para pasar por abajo; el tercero deja menos.
      y: (i === 2 ? 76 : 58) + rng.next() * 10,
      v: (i % 2 ? -1 : 1) * rapidez * (0.8 + rng.next() * 0.4),
    }));
    // Las monedas, en el camino a cada pista.
    const { pistas } = this.luna;
    this.monedas = Array.from({ length: JUEGO.coins }, (_, i) => {
      const p = pistas[i % pistas.length];
      const x = (p.x0 + p.x1) / 2 + (rng.next() - 0.5) * 26 + (i >= pistas.length ? 34 * Math.sign(240 - p.x0) : 0);
      return { x, y: Math.min(this.suelo(x) - 40, 100 + rng.next() * 40), junta: false };
    });
  }
}
