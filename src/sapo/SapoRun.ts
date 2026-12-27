import { RNG } from '../core/rng';
import { SAPO, type Hole } from './sapoTuning';

export type Side = 'yo' | 'ella';
export interface Tejo {
  id: number;
  side: Side;
  x: number;
  d: number;
  /** Lo que va de vuelo (0 a 1); en 1 ya está en la mesa. */
  fly: number;
  /** Adónde cae. */
  to: { x: number; d: number };
  muddy: boolean;
  /** El agujero que se lo tragó. */
  hole: Hole | null;
  /** Se fue de la mesa. */
  out: boolean;
}
export interface Cat {
  x: number;
  dir: 1 | -1;
  /** Se sienta un rato (s). */
  sit: number;
}
export type SapoEvent =
  | { type: 'round' | 'aim' | 'power' | 'swing' | 'win' | 'lose' }
  | { type: 'turn'; side: Side }
  | { type: 'throw' | 'land' | 'miss' | 'out'; tejo: Tejo }
  | { type: 'hole'; tejo: Tejo; hole: Hole; points: number; coins: number }
  | { type: 'shut' | 'vane' | 'cat' | 'sorete'; tejo: Tejo };

export interface SapoInput {
  /** Para la izquierda (−1) o para la derecha (1). */
  x: number;
  press: boolean;
}

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const inside = (h: { r: number; rd: number }, dx: number, dd: number, k = 1): boolean => (dx / (h.r * k)) ** 2 + (dd / (h.rd * k)) ** 2 <= 1;

/** El partido, sin dibujos: lo maneja la escena y lo juega un robot en las pruebas. */
export class SapoRun {
  phase: 'change' | 'aim' | 'power' | 'swing' | 'fly' | 'slide' | 'rest' | 'think' | 'won' | 'lost' = 'change';
  turn: Side = 'yo';
  time = 0;
  round = 0;
  points: Record<Side, number> = { yo: 0, ella: 0 };
  left = { yo: SAPO.each as number, ella: SAPO.each as number };
  coins = 0;
  sapos = 0;
  /** Adónde se apunta a lo ancho, sin el temblor. */
  aim = 0;
  clock: number = SAPO.clock;
  /** Los tejos de esta ronda. */
  tejos: Tejo[] = [];
  /** El agujero que tapa el sorete en esta ronda, y si ya lo pisaron. */
  sorete: { hole: Hole; done: boolean };
  cat: Cat | null = null;
  private wait: number = SAPO.change;
  private held = 0;
  private powered = 0;
  private slid = 0;
  private ids = 0;
  private target = { x: 0, d: 0 };
  private rng: RNG;

  constructor(seed: number) {
    this.rng = new RNG(seed);
    this.sorete = this.dirty();
  }

  get live(): Tejo | null {
    return this.phase === 'fly' || this.phase === 'slide' ? this.tejos[this.tejos.length - 1] : null;
  }

  /** Lo que tiembla la mano ahora. */
  get sway(): number {
    const [a, b] = SAPO.sway.beats;
    return SAPO.sway.size[this.round] * (0.65 * Math.sin((this.time / a) * Math.PI * 2) + 0.35 * Math.sin((this.time / b) * Math.PI * 2 + 1));
  }

  /** El aro: donde caería si se tirara ya. */
  get mark(): { x: number; d: number } {
    const { from, to, secs } = SAPO.power;
    const k = (this.powered / secs[this.round]) % 2;
    return { x: this.aim + this.sway, d: from + (to - from) * (k > 1 ? 2 - k : k) };
  }

  /** Por dónde va el aspa (0 a 1), y si deja pasar. */
  get vane(): number {
    return (this.time / SAPO.molinete.secs[this.round]) % 1;
  }
  get vaneOpen(): boolean {
    return this.vane < SAPO.molinete.open;
  }

  /** La boca del sapo: abierta, avisando que se cierra, o cerrada. */
  get mouth(): 'open' | 'warn' | 'shut' {
    const { round, open, shut, warn } = SAPO.mouth;
    if (this.round < round) return 'open';
    const t = this.time % (open + shut);
    return t >= open ? 'shut' : t >= open - warn ? 'warn' : 'open';
  }

  get stars(): number {
    if (this.phase !== 'won') return 0;
    return 1 + SAPO.stars.filter((n) => this.points.yo >= n).length;
  }

  get score(): number {
    if (this.phase !== 'won') return 0;
    return SAPO.points.win + this.points.yo * SAPO.points.each + this.coins * SAPO.points.coin;
  }

  step(dt: number, input: SapoInput): SapoEvent[] {
    const out: SapoEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    this.moveCat(dt);
    switch (this.phase) {
      case 'change':
        if ((this.wait -= dt) <= 0) this.next(out);
        break;
      case 'aim':
      case 'power':
        this.choose(dt, input, out);
        break;
      case 'think':
        if ((this.wait -= dt) <= 0) {
          this.target = this.herShot();
          this.swing(out);
        }
        break;
      case 'swing':
        if ((this.wait -= dt) <= 0) this.release(out);
        break;
      case 'fly': {
        const t = this.live!;
        t.fly = Math.min(1, t.fly + dt / SAPO.fly);
        if (t.fly >= 1) this.land(t, out);
        break;
      }
      case 'slide':
        this.slide(dt, this.live!, out);
        break;
      case 'rest':
        if ((this.wait -= dt) <= 0) this.after(out);
        break;
    }
    return out;
  }

  // ------------------------------------------------------------ el que tira

  private next(out: SapoEvent[]): void {
    if (this.turn === 'yo') {
      this.phase = 'aim';
      this.clock = SAPO.clock;
      this.held = this.powered = 0;
      out.push({ type: 'aim' });
    } else {
      this.phase = 'think';
      this.wait = SAPO.rival.think;
    }
  }

  private choose(dt: number, input: SapoInput, out: SapoEvent[]): void {
    const { speed, slow, warm, max } = SAPO.aim;
    this.held = input.x ? this.held + dt : 0;
    this.aim = clamp(this.aim + input.x * dt * (this.held > warm ? speed : slow), -max, max);
    this.clock -= dt;
    if (this.phase === 'power') this.powered += dt;
    if (this.phase === 'aim' && (input.press || this.clock <= 0)) {
      this.phase = 'power';
      this.clock = Math.max(this.clock, 0);
      out.push({ type: 'power' });
    } else if (this.phase === 'power' && (input.press || (this.clock <= 0 && this.powered > SAPO.power.secs[this.round] * 0.5))) {
      this.target = this.mark;
      this.swing(out);
    }
  }

  private swing(out: SapoEvent[]): void {
    this.phase = 'swing';
    this.wait = SAPO.swing;
    out.push({ type: 'swing' });
  }

  private release(out: SapoEvent[]): void {
    const tejo: Tejo = { id: this.ids++, side: this.turn, x: 0, d: 0, fly: 0, to: this.target, muddy: false, hole: null, out: false };
    this.tejos.push(tejo);
    this.left[this.turn]--;
    this.phase = 'fly';
    out.push({ type: 'throw', tejo });
  }

  /** Doña Pancha elige un agujero y le emboca la mitad de las veces: al resto le pasa cerca. */
  private herShot(): { x: number; d: number } {
    const { hit, wants } = SAPO.rival;
    let pick = this.rng.next() * wants.reduce((a, b) => a + b, 0);
    let i = 0;
    while (i < wants.length - 1 && (pick -= wants[i]) > 0) i++;
    // Se la sabe toda: si está el sorete, le tira al de enfrente.
    let h: Hole = SAPO.holes[i];
    if (h === this.sorete.hole) h = SAPO.holes.find((o) => o.d === h.d && o.x === -h.x) ?? h;
    if (this.rng.next() < hit) return { x: h.x, d: h.d };
    const a = this.rng.next() * Math.PI * 2;
    const k = 1.5 + this.rng.next();
    return { x: h.x + Math.cos(a) * h.r * k, d: h.d + Math.sin(a) * h.rd * k };
  }

  // ------------------------------------------------------------ el tejo

  private land(t: Tejo, out: SapoEvent[]): void {
    Object.assign(t, { x: t.to.x, d: t.to.d });
    if (this.hitCat(t, out)) return this.stop();
    // Donde está sentado el sapo no hay mesa: o entra en la boca o rebota.
    if (this.fall(t, 1, out)) return;
    if (Math.abs(t.x) > 1 || t.d > 1.03) {
      t.out = true;
      out.push({ type: 'out', tejo: t });
      return this.stop();
    }
    out.push({ type: 'land', tejo: t });
    this.phase = 'slide';
    this.slid = 0;
  }

  private slide(dt: number, t: Tejo, out: SapoEvent[]): void {
    const { length, secs, tight } = SAPO.slide;
    const before = this.slid;
    this.slid = Math.min(1, this.slid + dt / secs);
    const ease = (k: number): number => 1 - (1 - k) ** 2;
    t.d = Math.min(1, t.d + length * (ease(this.slid) - ease(before)));
    if (this.fall(t, tight, out)) return;
    if (this.slid >= 1) {
      out.push({ type: 'miss', tejo: t });
      this.stop();
    }
  }

  /** ¿Lo agarró algún agujero? Devuelve si el tejo ya terminó. */
  private fall(t: Tejo, k: number, out: SapoEvent[]): boolean {
    const hole = SAPO.holes.find((h) => inside(h, t.x - h.x, t.d - h.d, k));
    if (!hole) return false;
    if (hole === this.sorete.hole && !this.sorete.done) {
      t.muddy = this.sorete.done = true;
      this.points[t.side] = Math.max(0, this.points[t.side] + SAPO.sorete.points);
      out.push({ type: 'sorete', tejo: t });
    } else if (hole.kind === 'molinete' && !this.vaneOpen) this.bounce(t, 'vane', out);
    else if (hole.kind === 'sapo' && this.mouth === 'shut') this.bounce(t, 'shut', out);
    else {
      t.hole = hole;
      this.points[t.side] += hole.points;
      const coins = t.side === 'yo' ? SAPO.coins[hole.kind] : 0;
      this.coins += coins;
      if (t.side === 'yo' && hole.kind === 'sapo') this.sapos++;
      out.push({ type: 'hole', tejo: t, hole, points: hole.points, coins });
    }
    this.stop();
    return true;
  }

  private bounce(t: Tejo, type: 'shut' | 'vane', out: SapoEvent[]): void {
    t.x += (this.rng.next() < 0.5 ? -1 : 1) * 0.2;
    t.d -= 0.12;
    out.push({ type, tejo: t });
  }

  private hitCat(t: Tejo, out: SapoEvent[]): boolean {
    const { cat } = this;
    if (!cat || !inside(SAPO.cat, t.x - cat.x, t.d - SAPO.cat.d)) return false;
    // Lo cachetea para adelante.
    t.x = clamp(t.x + cat.dir * 0.12, -0.95, 0.95);
    t.d = 0.05;
    cat.sit = Math.max(cat.sit, 0.7);
    out.push({ type: 'cat', tejo: t });
    return true;
  }

  private stop(): void {
    this.phase = 'rest';
    this.wait = SAPO.rest;
  }

  // ------------------------------------------------------------ el partido

  private after(out: SapoEvent[]): void {
    if (this.left[this.turn] > 0) return this.next(out);
    if (this.turn === 'yo') {
      this.turn = 'ella';
    } else {
      if (this.round === SAPO.rounds - 1) {
        // Si empatan, gana la visita: Doña Pancha es orgullosa pero justa.
        this.phase = this.points.yo >= this.points.ella ? 'won' : 'lost';
        out.push({ type: this.phase === 'won' ? 'win' : 'lose' });
        return;
      }
      this.round++;
      this.turn = 'yo';
      this.left = { yo: SAPO.each, ella: SAPO.each };
      this.sorete = this.dirty();
      if (this.round >= SAPO.cat.round && !this.cat) this.cat = { x: -SAPO.cat.max, dir: 1, sit: 0 };
      out.push({ type: 'round' });
    }
    this.tejos = [];
    this.phase = 'change';
    this.wait = SAPO.change;
    out.push({ type: 'turn', side: this.turn });
  }

  private dirty(): { hole: Hole; done: boolean } {
    const plain = SAPO.holes.filter((h) => h.kind === 'hoyo' && h !== this.sorete?.hole);
    return { hole: plain[Math.floor(this.rng.next() * plain.length)], done: false };
  }

  private moveCat(dt: number): void {
    const { cat } = this;
    if (!cat) return;
    if (cat.sit > 0) {
      cat.sit -= dt;
      return;
    }
    const before = cat.x;
    cat.x += cat.dir * SAPO.cat.speed * dt;
    if (Math.abs(cat.x) > SAPO.cat.max) cat.dir = cat.x > 0 ? -1 : 1;
    // Se sienta a mirar en algún lado de la mesa.
    for (const spot of [-0.45, 0.4]) {
      if ((before - spot) * (cat.x - spot) < 0) cat.sit = SAPO.cat.stop[0] + this.rng.next() * (SAPO.cat.stop[1] - SAPO.cat.stop[0]);
    }
  }
}
