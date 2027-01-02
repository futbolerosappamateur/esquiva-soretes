import { RNG } from '../core/rng';
import { duracion, SUPERVECINA as C, TANDAS, type Clase, type Grupo } from './supervecinaTuning';

export interface Malo {
  id: number;
  clase: Clase;
  x: number;
  y: number;
  /** Desde cuándo está, en segundos. */
  t: number;
  y0: number;
  aguanta: number;
  /** Las que tira el Doctor no suman puntos. */
  delJefe: boolean;
  tiros: number;
}
export interface Volando {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}
export interface Jefe {
  x: number;
  y: number;
  aguanta: number;
  t: number;
}
export type SupervecinaEvent =
  | { type: 'tanda'; n: number }
  | { type: 'jefe' | 'estornudo' | 'win' | 'lose' | 'enojo' | 'ataque' }
  | { type: 'pum'; malo: Malo }
  | { type: 'toca'; x: number; y: number }
  | { type: 'tira'; x: number; y: number }
  | { type: 'gato'; x: number; y: number }
  | { type: 'golpe' }
  | { type: 'pompa' };
export interface SupervecinaInput {
  mx: number;
  my: number;
  target: { x: number; y: number } | null;
  estornuda: boolean;
}

const cerca = (a: { x: number; y: number }, b: { x: number; y: number }, r: number) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < r * r;
const entre = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** La vuelta entera de «La supervecina», sin nada de dibujo. */
export class SupervecinaRun {
  phase: 'descanso' | 'tanda' | 'jefe' | 'won' | 'lost' = 'descanso';
  time = 0;
  /** La tanda que viene o que está (la 3 es el jefe). */
  tanda = 0;
  t = 0;
  x = 90;
  y = 140;
  vidas: number = C.vidas;
  supers: number = C.supers;
  coins = 0;
  limpios = 0;
  titila = 0;
  malos: Malo[] = [];
  pompas: Volando[] = [];
  balas: Volando[] = [];
  gatos: Volando[] = [];
  jefe: Jefe | null = null;
  private ids = 0;
  private recarga = 0;
  private ataque = 0;
  private turno = 0;
  private enojado = false;
  /** Los que faltan entrar en esta tanda. */
  private cola: { t: number; clase: Grupo['clase']; y: number }[] = [];
  private readonly rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
  }

  get score(): number {
    const { win, malo, gato, vida } = C.score;
    return this.limpios * malo + this.coins * gato + (this.phase === 'won' ? win + this.vidas * vida : 0);
  }
  get stars(): number {
    return this.phase === 'won' ? Math.min(3, this.vidas) : 0;
  }
  /** Cuánto le queda al jefe, de 1 a 0. */
  get aguante(): number {
    return this.jefe ? Math.max(0, this.jefe.aguanta / C.jefe.aguanta) : 0;
  }

  step(dt: number, input: SupervecinaInput): SupervecinaEvent[] {
    if (this.phase === 'won' || this.phase === 'lost') return [];
    const out: SupervecinaEvent[] = [];
    this.time += dt;
    this.t += dt;
    this.titila = Math.max(0, this.titila - dt);
    this.mover(dt, input);
    if (this.phase === 'descanso' && this.t >= C.descanso) this.arrancar(out);
    if (this.phase === 'tanda') {
      while (this.cola.length && this.cola[0].t <= this.t) this.entrar(this.cola.shift()!);
      if (this.t >= duracion(this.tanda)) {
        this.tanda += 1;
        Object.assign(this, { phase: 'descanso', t: 0 });
      }
    }
    this.disparar(dt, out);
    if (input.estornuda && this.supers > 0 && this.phase !== 'descanso') this.estornudar(out);
    for (const m of this.malos) this.volar(m, dt, out);
    if (this.jefe) this.dirigir(this.jefe, dt, out);
    for (const v of [...this.pompas, ...this.balas, ...this.gatos]) {
      v.x += v.vx * dt;
      v.y += v.vy * dt;
    }
    this.limpiar(out);
    this.chocar(out);
    return out;
  }

  // ---------------------------------------------------------------- adentro

  private mover(dt: number, { mx, my, target }: SupervecinaInput): void {
    const l = Math.hypot(mx, my);
    if (l) {
      this.x += (mx / l) * C.tecla * dt;
      this.y += (my / l) * C.tecla * dt;
    } else if (target) {
      const [dx, dy] = [target.x - this.x, target.y - this.y];
      const d = Math.hypot(dx, dy);
      const k = d ? Math.min(1, (C.mano * dt) / d) : 0;
      this.x += dx * k;
      this.y += dy * k;
    }
    this.x = entre(this.x, C.campo.x0, C.campo.x1);
    this.y = entre(this.y, C.campo.y0, C.campo.y1);
  }

  private arrancar(out: SupervecinaEvent[]): void {
    this.t = 0;
    if (this.tanda === TANDAS.length) {
      this.phase = 'jefe';
      this.jefe = { x: 540, y: 140, aguanta: C.jefe.aguanta, t: 0 };
      this.ataque = C.jefe.ataca + 1;
      out.push({ type: 'jefe' });
      return;
    }
    this.phase = 'tanda';
    this.cola = TANDAS[this.tanda]
      .flatMap((g) => {
        const alto = (g.baja ?? 0) * (g.n - 1);
        // El grupo entero tiene que entrar en la pantalla.
        const [a, b] = [56 + Math.max(0, -alto), 232 - Math.max(0, alto)];
        const y = a + this.rng.next() * Math.max(0, b - a);
        return Array.from({ length: g.n }, (_, k) => ({ t: g.t + k * (g.cada ?? 0), clase: g.clase, y: y + k * (g.baja ?? 0) }));
      })
      .sort((a, b) => a.t - b.t);
    out.push({ type: 'tanda', n: this.tanda });
  }

  private entrar({ clase, y }: { clase: Grupo['clase']; y: number }, delJefe = false, x = 500): void {
    if (clase === 'gato') this.gatos.push({ id: ++this.ids, x, y, vx: -C.gato, vy: 0 });
    else this.malos.push({ id: ++this.ids, clase, x, y, y0: y, t: 0, aguanta: C.malos[clase].aguanta, delJefe, tiros: 0 });
  }

  private disparar(dt: number, out: SupervecinaEvent[]): void {
    this.recarga -= dt;
    if (this.recarga > 0) return;
    this.recarga = C.cada;
    this.pompas.push({ id: ++this.ids, x: this.x + 26, y: this.y, vx: C.pompa, vy: 0 });
    out.push({ type: 'pompa' });
  }

  private volar(m: Malo, dt: number, out: SupervecinaEvent[]): void {
    m.t += dt;
    const { v } = C.malos[m.clase];
    if (m.clase === 'volador') {
      m.x -= v * dt;
      m.y = m.y0 + 16 * Math.sin(m.t * 3.1);
    } else if (m.clase === 'casco') m.x -= v * dt;
    else if (m.clase === 'cohete') {
      // Se asoma, apunta a la altura de ella y sale derecho.
      if (m.t < C.apunta) {
        m.x += (458 - m.x) * Math.min(1, dt * 6);
        m.y += entre(this.y - m.y, -70 * dt, 70 * dt);
      } else m.x -= v * dt;
    } else {
      const seVa = m.t > C.queda + 1;
      if (seVa) m.x += v * dt;
      else m.x = Math.max(C.posta, m.x - v * dt);
      m.y = m.y0 + 12 * Math.sin(m.t * 2.2);
      if (!seVa && m.t > 1 + m.tiros * C.tira) {
        m.tiros += 1;
        this.tirar(m.x - 8, m.y + 4, Math.atan2(this.y - m.y, this.x - m.x), out);
      }
    }
  }

  private tirar(x: number, y: number, a: number, out: SupervecinaEvent[], v: number = C.bala): void {
    this.balas.push({ id: ++this.ids, x, y, vx: v * Math.cos(a), vy: v * Math.sin(a) });
    out.push({ type: 'tira', x, y });
  }

  private dirigir(j: Jefe, dt: number, out: SupervecinaEvent[]): void {
    j.t += dt;
    j.x += (C.jefe.x - j.x) * Math.min(1, dt * 2);
    const k = this.enojado ? C.jefe.apurado : 1;
    this.turno += dt * k;
    j.y = 142 + C.jefe.sube * Math.sin(this.turno * C.jefe.ritmo);
    this.ataque -= dt * k;
    if (!this.enojado && this.aguante < C.jefe.enojo) {
      this.enojado = true;
      out.push({ type: 'enojo' });
    }
    if (this.ataque > 0) return;
    this.ataque = C.jefe.ataca;
    out.push({ type: 'ataque' });
    const a = Math.atan2(this.y - j.y, this.x - j.x);
    const que = Math.floor(this.rng.next() * 3);
    if (que === 0) for (const d of [-0.5, -0.25, 0, 0.25, 0.5]) this.tirar(j.x - 26, j.y, a + d, out);
    else if (que === 1) for (const d of [-64, 0, 64]) this.entrar({ clase: 'cohete', y: entre(j.y + d, 50, 236) }, true, j.x - 10);
    else for (let i = 0; i < 4; i++) this.entrar({ clase: 'volador', y: 62 + i * 52 + (this.rng.next() - 0.5) * 16 }, true, j.x + 20 + i * 14);
  }

  private estornudar(out: SupervecinaEvent[]): void {
    this.supers -= 1;
    this.balas = [];
    for (const m of [...this.malos]) if (m.x < 490) this.sacar(m, out);
    if (this.jefe) this.jefe.aguanta -= C.estornudo;
    out.push({ type: 'estornudo' });
  }

  private sacar(m: Malo, out: SupervecinaEvent[]): void {
    this.malos = this.malos.filter((o) => o !== m);
    if (!m.delJefe) this.limpios += 1;
    out.push({ type: 'pum', malo: m });
  }

  private limpiar(out: SupervecinaEvent[]): void {
    const usadas = new Set<Volando>();
    for (const p of this.pompas) {
      const m = this.malos.find((o) => o.aguanta > 0 && cerca(p, o, C.radio + C.malos[o.clase].r));
      if (m) {
        m.aguanta -= 1;
        if (m.aguanta <= 0) this.sacar(m, out);
      } else if (this.jefe && cerca(p, this.jefe, C.radio + C.jefe.r)) this.jefe.aguanta -= 1;
      else continue;
      usadas.add(p);
      out.push({ type: 'toca', x: p.x, y: p.y });
    }
    const esta = (v: { x: number; y: number }) => v.x > -30 && v.x < 560 && v.y > -20 && v.y < 290;
    this.pompas = this.pompas.filter((p) => !usadas.has(p) && p.x < 486);
    this.balas = this.balas.filter(esta);
    this.malos = this.malos.filter(esta);
    const van = this.gatos.filter((g) => cerca(g, this, C.brazos));
    for (const g of van) {
      this.coins += 1;
      out.push({ type: 'gato', x: g.x, y: g.y });
    }
    this.gatos = this.gatos.filter((g) => !van.includes(g) && esta(g));
    if (!this.jefe || this.jefe.aguanta > 0) return;
    Object.assign(this, { phase: 'won', malos: [], balas: [] });
    out.push({ type: 'win' });
  }

  private chocar(out: SupervecinaEvent[]): void {
    if (this.phase === 'won' || this.titila > 0) return;
    const bala = this.balas.find((b) => cerca(b, this, C.cuerpo + 4));
    const malo = this.malos.find((m) => cerca(m, this, C.cuerpo + C.malos[m.clase].r * 0.8));
    if (!bala && !malo) return;
    this.balas = this.balas.filter((b) => b !== bala);
    this.vidas -= 1;
    this.titila = C.titila;
    out.push({ type: 'golpe' });
    if (this.vidas > 0) return;
    this.phase = 'lost';
    out.push({ type: 'lose' });
  }
}
