import { RNG } from '../core/rng';
import { PASEO } from './paseoTuning';
import { buildPlaza, isFree, type Plaza, type Solid, type Spot } from './plaza';

export interface PaseoInput {
  /** -1 a 1: para dónde tirar. En el centro, sigue derecho. */
  x: number;
  y: number;
  jump: boolean;
}

export interface Dog extends Spot {
  id: number;
  /** Todavía no apareció, suelto por la plaza, o atado en la fila. */
  state: 'away' | 'loose' | 'tied';
  facing: 1 | -1;
  /** A cuánto va (para el paso del dibujo). */
  speed: number;
  sly: boolean;
  home: Spot;
  target: Spot;
  /** Suelto: lo que le queda parado, disparando o cansado. */
  rest: number;
  dash: number;
  /** Llega corriendo de afuera de la plaza. */
  entering: boolean;
  tired: number;
  /** Recién atado: cuánto le falta para llegar a su lugar de la fila (1 a 0), y desde dónde viene. */
  joining: number;
  from: Spot;
}

export interface Poop extends Spot {
  id: number;
  /** Recién hecho no se pisa: todavía le está pasando la fila por al lado. */
  age: number;
}

export interface Cat extends Spot {
  vx: number;
}

export type PaseoEvent =
  | { type: 'jump' | 'land' | 'up' | 'all' | 'win' | 'late' | 'cat' }
  | { type: 'coin'; index: number }
  | { type: 'catch' | 'bolt'; dog: Dog }
  | { type: 'poop'; poop: Poop }
  | { type: 'slip'; poop: Poop }
  | { type: 'fall'; by: 'tangle' | Solid['kind']; lost: number };

export type PaseoPhase = 'walk' | 'down' | 'won' | 'lost';

const TAU = Math.PI * 2;
/** La diferencia entre dos rumbos, por el lado corto. */
export const turnTo = (from: number, to: number): number => ((((to - from + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
/** Distancia en el piso (el fondo se ve achatado). */
const gapOf = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, (a.y - b.y) / PASEO.depth);
const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Cada cuánto se anota por dónde pasó (u de camino). */
const CRUMB = 2;

/**
 * La lógica del nivel del paseaperros, sin dibujos: la maneja la escena y la
 * juega un robot en las pruebas. Los perros atados pisan por donde pasó él.
 */
export class PaseoRun {
  readonly plaza: Plaza;
  x = 60;
  y = 240;
  z = 0;
  vz = 0;
  /** Para dónde va (radianes; 0 es la derecha, y crece hacia adelante). */
  heading = 0;
  phase: PaseoPhase = 'walk';
  left: number = PASEO.time;
  time = 0;
  falls = 0;
  steps = 0;
  coins = 0;
  down = 0;
  safe = 0;
  slip = 0;
  /** Lo que le queda a la jauría de correr al gato. */
  pull = 0;
  dogs: Dog[];
  /** Los atados, del primero al último. */
  chain: Dog[] = [];
  poops: Poop[] = [];
  cat: Cat | null = null;
  coinsLeft: boolean[];
  /** El camino andado: el último punto es el más nuevo. */
  private trail: Spot[] = [];
  private spare = 0;
  private nextPoop: number;
  private nextCat: number = PASEO.cat.first;
  private poopIds = 0;
  private readonly rng: RNG;

  constructor(seed: number) {
    this.plaza = buildPlaza(seed);
    this.rng = new RNG(seed + 77);
    this.coinsLeft = this.plaza.coins.map(() => true);
    this.nextPoop = PASEO.poop.every[1];
    // Los primeros son mansos; después, uno de cada dos dispara.
    this.dogs = Array.from({ length: PASEO.dogs }, (_, id) => {
      const at = this.plaza.dogs[id];
      const { x, y } = at ?? { x: -40, y: 200 };
      return { id, x, y, sly: id > 3 && id % 2 === 0, state: at ? 'loose' : 'away', facing: id % 2 ? 1 : -1, speed: 0, home: { x, y }, target: { x, y }, rest: this.rng.range(0.4, 2), dash: 0, entering: false, tired: 0, joining: 0, from: { x, y } };
    });
    // Antes de arrancar ya venía caminando: la fila tiene por dónde ir.
    const long = PASEO.chain.first + PASEO.chain.gap * (PASEO.dogs + 1);
    for (let d = long; d >= 0; d -= CRUMB) this.trail.push({ x: this.x - d, y: this.y });
  }

  get airborne(): boolean {
    return this.z > 0 || this.vz > 0;
  }

  get complete(): boolean {
    return this.chain.length === this.dogs.length;
  }

  get speed(): number {
    return (PASEO.speed + PASEO.perDog * this.chain.length) * (this.slip > 0 ? PASEO.slip.boost : 1) * (this.pull > 0 ? PASEO.cat.boost : 1);
  }

  get stars(): number {
    if (this.phase !== 'won') return 0;
    const quick = this.left >= PASEO.stars.spare;
    return 1 + (quick ? 1 : 0) + (quick && this.falls <= PASEO.stars.falls ? 1 : 0);
  }

  /** Para el ranking del especial. */
  get score(): number {
    const won = this.phase === 'won' ? 1000 + Math.round(this.left * 60) : 0;
    return Math.max(100, won + this.chain.length * 100 + this.coins * 25 - this.falls * 150 - this.steps * 50);
  }

  /** Dónde estaba después de andar todo menos `back` unidades. */
  placeBehind(back: number): Spot {
    const at = (back - this.spare) / CRUMB;
    const last = this.trail.length - 1;
    if (at <= 0) {
      const t = this.spare > 0 ? back / this.spare : 0;
      const p = this.trail[last];
      return { x: this.x + (p.x - this.x) * t, y: this.y + (p.y - this.y) * t };
    }
    const i = Math.min(last - 1, Math.floor(at));
    const t = Math.min(1, at - i);
    const [a, b] = [this.trail[last - i], this.trail[last - i - 1]];
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }

  slotOf(index: number): Spot {
    return this.placeBehind(PASEO.chain.first + index * PASEO.chain.gap);
  }

  step(dt: number, input: PaseoInput): PaseoEvent[] {
    const out: PaseoEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') return out;
    this.time += dt;
    this.left = Math.max(0, this.left - dt);
    if (this.left === 0) {
      this.phase = 'lost';
      return [{ type: 'late' }];
    }
    for (const p of this.poops) p.age += dt;
    this.moveCat(dt, out);
    this.moveLoose(dt, out);
    if (this.phase === 'down') {
      this.down -= dt;
      if (this.down <= 0) {
        this.phase = 'walk';
        this.safe = PASEO.fall.safe;
        out.push({ type: 'up' });
      }
      this.moveChain(dt, 0);
      return out;
    }
    for (const timer of ['safe', 'slip', 'pull'] as const) this[timer] = Math.max(0, this[timer] - dt);
    this.walk(dt, input, out);
    this.moveChain(dt, this.speed);
    this.collect(out);
    this.collide(out);
    this.dirty(dt, out);
    if (this.phase === 'walk' && this.complete && gapOf(this, PASEO.exit) < PASEO.exit.reach) {
      this.phase = 'won';
      out.push({ type: 'win' });
    }
    return out;
  }

  private walk(dt: number, input: PaseoInput, out: PaseoEvent[]): void {
    const pushing = Math.hypot(input.x, input.y) > 0.25;
    const control = this.slip > 0 ? PASEO.slip.control : 1;
    if (pushing) {
      const want = turnTo(this.heading, Math.atan2(input.y, input.x));
      this.heading += clamp(want, -PASEO.turn * control * dt, PASEO.turn * control * dt);
    }
    if (this.pull > 0 && this.cat) {
      const to = turnTo(this.heading, Math.atan2((this.cat.y - this.y) / PASEO.depth, this.cat.x - this.x));
      this.heading += clamp(to, -PASEO.cat.pull * dt, PASEO.cat.pull * dt);
    }
    if (input.jump && !this.airborne) {
      this.vz = PASEO.jump.v;
      out.push({ type: 'jump' });
    }
    if (this.airborne) {
      this.z += this.vz * dt - (PASEO.jump.gravity * dt * dt) / 2;
      this.vz -= PASEO.jump.gravity * dt;
      if (this.z <= 0 && this.vz < 0) {
        this.z = 0;
        this.vz = 0;
        out.push({ type: 'land' });
      }
    }
    const { minX, maxX, minY, maxY } = PASEO.plaza;
    let [cos, sin] = [Math.cos(this.heading), Math.sin(this.heading)];
    // Contra el borde se sigue de largo, pegado: nunca queda trabado.
    const [wallX, wallY] = [(this.x <= minX && cos < 0) || (this.x >= maxX && cos > 0), (this.y <= minY && sin < 0) || (this.y >= maxY && sin > 0)];
    if (wallX && !wallY) [cos, sin] = [0, sin >= 0 ? 1 : -1];
    else if (wallY && !wallX) [cos, sin] = [cos >= 0 ? 1 : -1, 0];
    else if (wallX && wallY) [cos, sin] = [-Math.sign(cos), 0];
    if (wallX || wallY) this.heading += clamp(turnTo(this.heading, Math.atan2(sin, cos)), -PASEO.turn * dt, PASEO.turn * dt);
    this.x = clamp(this.x + cos * this.speed * dt, minX, maxX);
    this.y = clamp(this.y + sin * this.speed * PASEO.depth * dt, minY, maxY);
    this.leaveTrail();
  }

  /** Anota el camino en puntos parejos; `spare` es lo andado desde el último. */
  private leaveTrail(): void {
    let last = this.trail[this.trail.length - 1];
    for (this.spare = gapOf(last, this); this.spare >= CRUMB; this.spare = gapOf(last, this)) {
      const t = CRUMB / this.spare;
      last = { x: last.x + (this.x - last.x) * t, y: last.y + (this.y - last.y) * t };
      this.trail.push(last);
    }
    const keep = Math.ceil((PASEO.chain.first + PASEO.chain.gap * (PASEO.dogs + 1)) / CRUMB) + 4;
    if (this.trail.length > keep * 2) this.trail = this.trail.slice(-keep);
  }

  private moveChain(dt: number, speed: number): void {
    this.chain.forEach((dog, i) => {
      dog.joining = Math.max(0, dog.joining - dt * 2.4);
      const slot = this.slotOf(i);
      const k = dog.joining * dog.joining;
      const x = slot.x + (dog.from.x - slot.x) * k;
      const y = slot.y + (dog.from.y - slot.y) * k;
      if (Math.abs(x - dog.x) > 0.05) dog.facing = x > dog.x ? 1 : -1;
      dog.speed = speed;
      dog.x = x;
      dog.y = y;
    });
  }

  private moveLoose(dt: number, out: PaseoEvent[]): void {
    const { stray, plaza } = PASEO;
    for (const dog of this.dogs) {
      if (dog.state !== 'loose') continue;
      dog.tired = Math.max(0, dog.tired - dt);
      const near = gapOf(dog, this) < stray.scare;
      if (dog.sly && near && !dog.entering && dog.dash === 0 && dog.tired === 0 && this.phase === 'walk') {
        // Dispara para el lado contrario, sin meterse en un puesto ni salirse.
        const away = Math.atan2((dog.y - this.y) / PASEO.depth, dog.x - this.x);
        const run = stray.dash * stray.dashTime;
        const goal = [0, 0.7, -0.7, 1.4, -1.4].map((a) => ({ x: dog.x + Math.cos(away + a) * run, y: dog.y + Math.sin(away + a) * run * PASEO.depth })).find((p) => p.x > plaza.minX + 8 && p.x < plaza.maxX - 40 && p.y > plaza.minY + 4 && p.y < plaza.maxY - 4 && isFree(this.plaza.solids, p.x, p.y, 12));
        if (goal) {
          dog.target = goal;
          dog.dash = stray.dashTime;
          out.push({ type: 'bolt', dog });
        }
        dog.tired = stray.tired + stray.dashTime;
      }
      dog.dash = Math.max(0, dog.dash - dt);
      const pace = dog.entering ? stray.enter : dog.dash > 0 ? stray.dash : dog.tired > 0 ? 0 : stray.walk;
      const d = gapOf(dog, dog.target);
      if (d <= 1.5) dog.entering = false;
      dog.speed = 0;
      if (d > 1.5 && pace > 0) {
        const s = Math.min(1, (pace * dt) / d);
        const dx = dog.target.x - dog.x;
        if (Math.abs(dx) > 1) dog.facing = dx > 0 ? 1 : -1;
        dog.x += dx * s;
        dog.y += (dog.target.y - dog.y) * s;
        dog.speed = pace;
      } else if (pace > 0) {
        dog.rest -= dt;
        if (dog.rest <= 0) {
          dog.rest = this.rng.range(0.6, 2.2);
          const p = { x: dog.home.x + this.rng.range(-stray.roam, stray.roam), y: dog.home.y + this.rng.range(-stray.roam, stray.roam) * 0.6 };
          if (p.x > plaza.minX + 8 && p.x < plaza.maxX - 40 && p.y > plaza.minY + 4 && p.y < plaza.maxY - 4 && isFree(this.plaza.solids, p.x, p.y, 12)) dog.target = p;
        }
      }
    }
  }

  private moveCat(dt: number, out: PaseoEvent[]): void {
    const { cat, plaza } = PASEO;
    if (!this.cat) {
      this.nextCat -= dt;
      if (this.nextCat > 0 || this.chain.length < cat.minDogs || this.phase !== 'walk') return;
      // Pasa delante de él, de un lado al otro, por la franja libre más cercana.
      const dir = this.rng.chance(0.5) ? 1 : -1;
      const y = clamp(this.y + (this.rng.chance(0.5) ? 34 : -34), plaza.minY + 6, plaza.maxY - 6);
      this.cat = { x: this.x - dir * 250, y, vx: dir * cat.speed };
      this.nextCat = this.rng.range(cat.every[0], cat.every[1]);
      return;
    }
    const c = this.cat;
    const before = Math.abs(c.x - this.x);
    c.x += c.vx * dt;
    if (before >= cat.near && Math.abs(c.x - this.x) < cat.near && this.phase === 'walk') {
      this.pull = (cat.near * 2) / cat.speed / 1.6;
      out.push({ type: 'cat' });
    }
    if (Math.abs(c.x - this.x) > 420) {
      this.cat = null;
      this.pull = 0;
    }
  }

  private collect(out: PaseoEvent[]): void {
    this.plaza.coins.forEach((c, index) => {
      if (!this.coinsLeft[index] || gapOf(c, this) > 13) return;
      this.coinsLeft[index] = false;
      this.coins++;
      out.push({ type: 'coin', index });
    });
    for (const dog of this.dogs) {
      if (dog.state !== 'loose' || gapOf(dog, this) > PASEO.reach) continue;
      Object.assign(dog, { state: 'tied', joining: 1, from: { x: dog.x, y: dog.y }, dash: 0, tired: 0 });
      dog.entering = false;
      this.chain.push(dog);
      out.push({ type: 'catch', dog });
      this.callNext();
      if (this.complete) out.push({ type: 'all' });
    }
  }

  /** Aparece el que sigue: entra corriendo por un costado y va para lejos de él. */
  private callNext(): void {
    const next = this.dogs.find((d) => d.state === 'away');
    if (!next || this.dogs.filter((d) => d.state === 'loose').length >= PASEO.loose) return;
    const { minX, maxX } = PASEO.plaza;
    const home = this.farSpot(PASEO.stray.apart, 420);
    const x = home.x < (minX + maxX) / 2 ? minX - 60 : maxX + 60;
    Object.assign(next, { state: 'loose', x, y: home.y, home, target: home, entering: true, facing: x < home.x ? 1 : -1 });
  }

  private collide(out: PaseoEvent[]): void {
    const { body, dog: size } = PASEO;
    for (const s of this.plaza.solids) {
      const [dx, dy] = [(this.x - s.x) / (s.rx + body.rx), (this.y - s.y) / (s.ry + body.ry)];
      const d = Math.hypot(dx, dy);
      if (d >= 1) continue;
      // Lo saca al borde: el puesto no se atraviesa nunca.
      const k = 1.02 / Math.max(d, 0.001);
      this.x = s.x + dx * k * (s.rx + body.rx);
      this.y = clamp(s.y + dy * k * (s.ry + body.ry), PASEO.plaza.minY, PASEO.plaza.maxY);
      if (this.safe > 0) continue;
      this.heading = Math.atan2(dy, dx);
      return this.fall(s.kind, out);
    }
    if (this.z >= PASEO.clear) return;
    if (this.safe === 0) {
      for (let i = PASEO.tangleFrom; i < this.chain.length; i++) {
        const d = this.chain[i];
        if (d.joining > 0) continue;
        if (Math.hypot((this.x - d.x) / (body.rx + size.rx), (this.y - d.y) / (body.ry + size.ry)) < 1) return this.fall('tangle', out);
      }
    }
    const i = this.poops.findIndex((p) => p.age > 1 && Math.hypot((this.x - p.x) / 10, (this.y - p.y) / 6) < 1);
    if (i >= 0 && this.safe === 0) {
      const [poop] = this.poops.splice(i, 1);
      this.slip = PASEO.slip.time;
      this.steps++;
      out.push({ type: 'slip', poop });
    }
  }

  private fall(by: 'tangle' | Solid['kind'], out: PaseoEvent[]): void {
    this.phase = 'down';
    this.down = PASEO.fall.down;
    this.falls++;
    this.z = 0;
    this.vz = 0;
    this.slip = 0;
    this.pull = 0;
    // Se le escapan los últimos de la fila, y salen disparando.
    const lost = this.chain.splice(Math.max(0, this.chain.length - (by === 'tangle' ? PASEO.fall.lose : PASEO.fall.loseBump)));
    for (const dog of lost) {
      const home = this.farSpot(80, 150);
      Object.assign(dog, { state: 'loose', home, target: home, dash: 1.1, tired: 1.1, rest: 1, joining: 0 });
    }
    out.push({ type: 'fall', by, lost: lost.length });
  }

  /** Un lugar libre a esa distancia de él. */
  private farSpot(near: number, far: number): Spot {
    const { minX, maxX, minY, maxY } = PASEO.plaza;
    for (let tries = 0; tries < 200; tries++) {
      const a = this.rng.range(0, TAU);
      const r = this.rng.range(near, far);
      const p = { x: this.x + Math.cos(a) * r, y: this.y + Math.sin(a) * r * PASEO.depth };
      if (p.x > minX + 20 && p.x < maxX - 60 && p.y > minY + 8 && p.y < maxY - 8 && isFree(this.plaza.solids, p.x, p.y, 16)) return p;
    }
    return { x: this.x < (minX + maxX) / 2 ? maxX - 80 : minX + 60, y: maxY - 20 };
  }

  private dirty(dt: number, out: PaseoEvent[]): void {
    if (this.phase !== 'walk' || this.chain.length === 0) return;
    this.nextPoop -= dt;
    if (this.nextPoop > 0) return;
    this.nextPoop = this.rng.range(PASEO.poop.every[0], PASEO.poop.every[1]);
    const dog = this.chain[this.chain.length - 1 - this.rng.int(0, Math.min(1, this.chain.length - 1))];
    if (dog.joining > 0) return;
    const poop: Poop = { id: this.poopIds++, x: dog.x, y: dog.y, age: 0 };
    this.poops.push(poop);
    if (this.poops.length > PASEO.poop.max) this.poops.shift();
    out.push({ type: 'poop', poop });
  }
}
