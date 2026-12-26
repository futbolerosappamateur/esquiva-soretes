import { RNG } from '../core/rng';
import { PICADO } from './picadoTuning';

export interface Spot {
  x: number;
  y: number;
}
export interface PicadoInput {
  /** -1 a 1: para dónde se corre. */
  x: number;
  y: number;
  /** Con la pelota, patear; sin ella, un pique. */
  jump: boolean;
}
export type RivalState = 'run' | 'tell' | 'lunge' | 'down';
export interface Rival extends Spot {
  id: number;
  home: Spot;
  state: RivalState;
  /** Lo que falta para que termine lo que está haciendo. */
  t: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
}
export interface Ball extends Spot {
  vx: number;
  vy: number;
  /** La comba: cuánto se va doblando el tiro. */
  curve: number;
  /** De quién es: del que juega, de nadie, o se perdió y la están por devolver. */
  state: 'mine' | 'loose' | 'shot' | 'gone';
  mud: number;
}
export interface Car extends Spot {
  dir: 1 | -1;
  /** Lo que falta para que entre (ya avisaron). */
  wait: number;
  look: number;
}

export type PicadoEvent =
  | { type: 'shoot'; curved: boolean }
  | { type: 'goal' | 'save' | 'out' | 'void' | 'mud' | 'slip' | 'sprint' | 'pick' | 'hurt' | 'pop' | 'back' | 'kickoff' | 'car' | 'clear' | 'win' | 'late' }
  | { type: 'steal' | 'dodge'; rival: Rival }
  | { type: 'coin'; index: number };

const { field, street, goal } = PICADO;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const far = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, (a.y - b.y) / PICADO.run.depth);

/** La lógica del picado, sin dibujos: la maneja la escena y la juega un robot en las pruebas. */
export class PicadoRun {
  x: number = PICADO.start.x;
  y: number = PICADO.start.y;
  vx = 0;
  vy = 0;
  facing: 1 | -1 = 1;
  phase: 'play' | 'party' | 'won' | 'lost' = 'play';
  goals = 0;
  time = 0;
  coins = 0;
  steals = 0;
  scares = 0;
  /** Lo que falta para poder moverse, para otro pique y lo que dura el que está dando. */
  stun = 0;
  rest = 0;
  burst = 0;
  readonly ball: Ball = { x: PICADO.start.x + PICADO.ball.lead, y: PICADO.start.y, vx: 0, vy: 0, curve: 0, state: 'mine', mud: 0 };
  readonly rivals: Rival[];
  readonly keeper: Spot = { x: PICADO.keeper.x, y: goal.y };
  readonly poops: (Spot & { look: number })[] = [];
  readonly coinSpots: (Spot & { taken: boolean })[] = [];
  car: Car | null = null;
  private readonly rng: RNG;
  private nextCar: number = PICADO.car.first;
  private cars = 0;
  private hold = 0;
  private wait = 0;
  private clean = 0;

  constructor(seed: number) {
    const rng = (this.rng = new RNG(seed));
    this.rivals = PICADO.rivals.map((home, id) => ({ id, home, x: home.x, y: home.y, state: 'run', t: 0, vx: 0, vy: 0, facing: -1 }));
    const [top, bottom] = [street.top + 12, street.bottom - 10];
    for (let i = 0; i < PICADO.poops; i++) {
      this.poops.push({ x: 200 + ((i + rng.range(0.15, 0.85)) / PICADO.poops) * 370, y: rng.range(top, bottom), look: rng.int(0, 3) });
    }
    for (let i = 0; i < PICADO.coins; i++) {
      let spot = { x: 0, y: 0 };
      // Una moneda pegada a un sorete sería una trampa.
      for (let k = 0; k < 20; k++) {
        spot = { x: 70 + ((i + rng.range(0.1, 0.9)) / PICADO.coins) * 520, y: rng.range(top, bottom) };
        if (this.poops.every((p) => far(p, spot) > 34)) break;
      }
      this.coinSpots.push({ ...spot, taken: false });
    }
  }

  get left(): number {
    return Math.max(0, PICADO.time - this.time);
  }

  /** Avisaron que viene un auto, o está pasando: el partido se para. */
  get carTime(): boolean {
    return this.car !== null;
  }

  get stars(): number {
    if (this.phase !== 'won') return 0;
    return 1 + Number(this.left >= PICADO.stars.spare) + Number(this.scares <= PICADO.stars.scares);
  }

  get score(): number {
    const base = this.goals * 300 + this.coins * 25 - this.steals * 20 - this.scares * 120;
    return Math.max(100, Math.round(base + (this.phase === 'won' ? 600 + this.left * 25 : 0)));
  }

  step(dt: number, input: PicadoInput): PicadoEvent[] {
    const out: PicadoEvent[] = [];
    if (this.phase === 'won' || this.phase === 'lost') {
      if (this.car) this.moveCar(dt, out);
      return out;
    }
    if (this.phase === 'party') {
      // Se festeja con el reloj parado.
      this.wait -= dt;
      if (this.car) this.moveCar(dt, out);
      if (this.wait <= 0) this.kickoff(out);
      return out;
    }
    this.time += dt;
    for (const t of ['stun', 'rest', 'burst', 'hold', 'clean'] as const) this[t] = Math.max(0, this[t] - dt);
    if (this.left === 0) {
      this.phase = 'lost';
      out.push({ type: 'late' });
      return out;
    }
    this.moveCar(dt, out);
    this.move(dt, input, out);
    this.moveBall(dt, out);
    if (this.phase !== 'play') return out;
    for (const r of this.rivals) this.moveRival(r, dt, out);
    this.moveKeeper(dt, out);
    this.coinSpots.forEach((c, index) => {
      if (c.taken || far(c, this) > 15) return;
      c.taken = true;
      this.coins++;
      out.push({ type: 'coin', index });
    });
    return out;
  }

  // ---------------------------------------------------------------- el que juega

  private move(dt: number, input: PicadoInput, out: PicadoEvent[]): void {
    const { run, sprint, mud, ball: tuning } = PICADO;
    const { ball } = this;
    const mine = ball.state === 'mine';
    if (this.stun > 0) {
      this.vx *= Math.exp(-6 * dt);
      this.vy *= Math.exp(-6 * dt);
    } else {
      const len = Math.max(1, Math.hypot(input.x, input.y));
      if (input.jump && mine) this.shoot(input, out);
      else if (input.jump && this.rest === 0) {
        this.burst = sprint.time;
        this.rest = sprint.every;
        out.push({ type: 'sprint' });
      }
      const speed = (mine ? run.ball * (ball.mud > 0 ? mud.speed : 1) : run.speed) * (this.burst > 0 ? sprint.boost : 1);
      const k = 1 - Math.exp(-run.accel * dt);
      this.vx += ((input.x / len) * speed - this.vx) * k;
      this.vy += ((input.y / len) * speed - this.vy) * k;
      if (Math.abs(input.x) > 0.25) this.facing = input.x > 0 ? 1 : -1;
    }
    this.x = clamp(this.x + this.vx * dt, field.minX, field.maxX);
    this.y = clamp(this.y + this.vy * run.depth * dt, field.minY, field.maxY);
    if (ball.state === 'mine') {
      ball.x += (this.x + this.facing * tuning.lead - ball.x) * Math.min(1, dt * 16);
      ball.y += (this.y + 1 - ball.y) * Math.min(1, dt * 16);
    }
    if (this.stun === 0 && this.clean === 0 && this.poops.some((p) => far(p, this) < 8)) {
      this.stun = PICADO.slip;
      this.clean = 1.6;
      if (ball.state === 'mine') this.release(this.vx * 0.9, this.vy * 0.9);
      out.push({ type: 'slip' });
    }
  }

  private release(vx: number, vy: number, state: 'loose' | 'shot' = 'loose', curve = 0): void {
    Object.assign(this.ball, { state, vx, vy, curve });
    this.hold = PICADO.shot.again;
  }

  private shoot(input: PicadoInput, out: PicadoEvent[]): void {
    const { shot, mud } = PICADO;
    const { ball } = this;
    const speed = shot.speed * (ball.mud > 0 ? mud.shot : 1);
    const dist = Math.max(10, goal.x - ball.x);
    // Cuánto tarda en llegar, con lo que la frena el piso.
    const lost = (dist * shot.drag) / speed;
    const t = Math.min(shot.slowest, lost < 0.9 ? -Math.log(1 - lost) / shot.drag : shot.slowest);
    const side = Math.abs(input.y) > 0.35 ? Math.sign(input.y) : 0;
    const target = side ? goal.y + side * shot.corner : clamp(ball.y, goal.y - 14, goal.y + 14);
    // Sale abierta para el otro lado y se va cerrando hacia el palo elegido.
    const curve = side * shot.curve;
    this.facing = 1;
    this.release(speed, (target - ball.y) / t - 0.5 * curve * t, 'shot', curve);
    out.push({ type: 'shoot', curved: side !== 0 });
  }

  // ---------------------------------------------------------------- la pelota

  private moveBall(dt: number, out: PicadoEvent[]): void {
    const { ball } = this;
    const { ball: tuning, shot, mud } = PICADO;
    ball.mud = Math.max(0, ball.mud - dt);
    if (ball.state === 'gone') {
      this.wait -= dt;
      if (this.wait <= 0 && !this.car) this.giveBack(out);
      return;
    }
    if (ball.state !== 'mine') {
      const before = ball.x;
      const slow = Math.exp(-(ball.state === 'shot' ? shot.drag : tuning.drag * (ball.mud > 0 ? mud.drag : 1)) * dt);
      ball.vx *= slow;
      if (ball.state === 'shot') ball.vy += ball.curve * dt;
      else ball.vy *= slow;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      if (ball.state === 'shot' && ball.vx < 90) ball.state = 'loose';
      if (before < goal.x && ball.x >= goal.x) return this.cross(out);
      if (ball.y < field.minY || ball.y > field.maxY) {
        ball.y = clamp(ball.y, field.minY, field.maxY);
        ball.vy *= -tuning.bounce;
        ball.curve = 0;
      }
      if (ball.x < field.minX) {
        ball.x = field.minX;
        ball.vx *= -tuning.bounce;
      }
      if (this.hold === 0 && this.stun === 0 && far(ball, this) < tuning.reach) {
        Object.assign(ball, { state: 'mine', vx: 0, vy: 0, curve: 0 });
        out.push({ type: 'pick' });
      }
    } else if (ball.x >= goal.x) return this.cross(out);
    if (ball.mud === 0 && this.poops.some((p) => far(p, ball) < 8)) {
      ball.mud = mud.time;
      out.push({ type: 'mud' });
    }
  }

  /** La pelota pasó la línea del arco. */
  private cross(out: PicadoEvent[]): void {
    const { ball } = this;
    if (Math.abs(ball.y - goal.y) > goal.half) {
      out.push({ type: 'out' });
      this.sendBack();
    } else if (this.car) {
      // Con un auto en la calle el partido está parado.
      out.push({ type: 'void' });
      this.sendBack();
    } else {
      this.goals++;
      out.push({ type: 'goal' });
      Object.assign(ball, { state: 'shot', vx: 0, vy: 0, curve: 0 });
      if (this.goals === PICADO.goals) {
        this.phase = 'won';
        out.push({ type: 'win' });
      } else {
        this.phase = 'party';
        this.wait = PICADO.party;
      }
    }
  }

  /** Se fue: saca el arquero, lejos. */
  private sendBack(): void {
    this.ball.x = goal.x - 16;
    this.ball.y = clamp(this.ball.y, goal.y - goal.half, goal.y + goal.half);
    this.release(-PICADO.rival.kick * 1.35, this.rng.range(-40, 40));
  }

  private kickoff(out: PicadoEvent[]): void {
    this.phase = 'play';
    Object.assign(this, { x: PICADO.start.x, y: PICADO.start.y, vx: 0, vy: 0, facing: 1, stun: 0, burst: 0 });
    Object.assign(this.ball, { x: this.x + PICADO.ball.lead, y: this.y, vx: 0, vy: 0, curve: 0, state: 'mine', mud: 0 });
    for (const r of this.rivals) Object.assign(r, { x: r.home.x, y: r.home.y, state: 'run', t: 0, vx: 0, vy: 0, facing: -1 });
    this.keeper.y = goal.y;
    // Que el auto no aparezca justo al sacar.
    if (!this.car) this.nextCar = Math.max(this.nextCar, 3);
    out.push({ type: 'kickoff' });
  }

  private lose(): void {
    this.ball.state = 'gone';
    this.wait = PICADO.newBall;
  }

  private giveBack(out: PicadoEvent[]): void {
    Object.assign(this.ball, { x: clamp(this.x - 30, 60, 420), y: field.minY + 4, mud: 0 });
    this.release(20, 95);
    out.push({ type: 'back' });
  }

  // ---------------------------------------------------------------- los otros

  /** Cuando gritan «¡auto!», cada uno a la vereda que le queda más cerca. */
  private flee(p: Spot, dt: number): void {
    const to = p.y < goal.y ? street.top - 14 : street.bottom + 10;
    p.y += clamp(to - p.y, -70 * dt, 70 * dt);
  }

  private moveRival(r: Rival, dt: number, out: PicadoEvent[]): void {
    const { rival: tuning, run } = PICADO;
    const { ball } = this;
    r.t = Math.max(0, r.t - dt);
    if (r.state === 'down') {
      if (r.t === 0) r.state = 'run';
      return;
    }
    if (this.car && r.state !== 'lunge') {
      r.state = 'run';
      [r.vx, r.vy] = [0, 1];
      return this.flee(r, dt);
    }
    if (r.state === 'tell') {
      if (r.t > 0) return;
      // Se tira adonde está la pelota ahora: si después se cambia de rumbo, pasa de largo.
      const d = Math.max(1, far(ball, r));
      Object.assign(r, { state: 'lunge', t: tuning.lungeTime, vx: ((ball.x - r.x) / d) * tuning.lunge, vy: ((ball.y - r.y) / d) * tuning.lunge });
    } else if (r.state === 'run') {
      const inZone = Math.abs(ball.x - r.home.x) < tuning.zone && ball.state !== 'gone' && ball.x < goal.x;
      const to = inZone ? ball : r.home;
      const d = far(to, r);
      const speed = d < 3 ? 0 : tuning.speed * (1 + tuning.perGoal * this.goals);
      // Uno solo aprieta de cerca; los demás esperan un poco más atrás.
      const crowd = this.rivals.find((o) => o.id < r.id && far(o, r) < 30);
      r.vx = ((to.x - r.x) / Math.max(1, d)) * speed + (crowd ? 30 : 0);
      r.vy = ((to.y - r.y) / Math.max(1, d)) * speed;
      if (Math.abs(r.vx) > 8) r.facing = r.vx > 0 ? 1 : -1;
      if (ball.state === 'mine' && far(ball, r) < tuning.near) {
        Object.assign(r, { state: 'tell', t: tuning.tell, vx: 0, vy: 0, facing: ball.x > r.x ? 1 : -1 });
        return;
      }
    }
    r.x = clamp(r.x + r.vx * dt, field.minX, goal.x - 30);
    r.y = clamp(r.y + r.vy * run.depth * dt, field.minY, field.maxY);
    if (ball.state !== 'gone' && this.hold < 0.2 && far(ball, r) < tuning.reach) {
      if (ball.state === 'mine') {
        this.steals++;
        this.stun = PICADO.stun;
        out.push({ type: 'steal', rival: r });
      } else out.push({ type: 'clear' });
      // La revolea para el otro lado: hay que ir a buscarla.
      this.release(-tuning.kick, this.rng.range(-70, 70));
      Object.assign(r, { state: 'down', t: tuning.down * 0.6 });
    } else if (r.state === 'lunge' && r.t === 0) {
      Object.assign(r, { state: 'down', t: tuning.down });
      if (ball.state === 'mine') out.push({ type: 'dodge', rival: r });
    }
  }

  private moveKeeper(dt: number, out: PicadoEvent[]): void {
    const { keeper: tuning } = PICADO;
    const { keeper, ball } = this;
    if (this.car) return this.flee(keeper, dt);
    const speed = tuning.speed * (1 + tuning.perGoal * this.goals);
    const want = clamp(ball.state === 'gone' ? goal.y : ball.y, goal.y - tuning.range, goal.y + tuning.range);
    keeper.y += clamp(want - keeper.y, -speed * dt, speed * dt);
    if (ball.state === 'gone' || this.hold > PICADO.shot.again - 0.02) return;
    if (ball.state === 'mine') {
      // Al que se le viene encima con la pelota, se la saca con las manos.
      if (Math.hypot(ball.x - keeper.x, ball.y - keeper.y) > tuning.arms) return;
      this.steals++;
      this.stun = PICADO.stun;
    } else if (ball.vx <= 0 || Math.abs(ball.x - keeper.x) > 6 || Math.abs(ball.y - keeper.y) > tuning.reach) return;
    out.push({ type: 'save' });
    this.sendBack();
  }

  // ---------------------------------------------------------------- los autos

  private moveCar(dt: number, out: PicadoEvent[]): void {
    const { car: tuning } = PICADO;
    const { car, ball } = this;
    if (!car) {
      this.nextCar -= dt;
      if (this.nextCar > 0) return;
      const dir = this.cars++ % 2 === 0 ? -1 : 1;
      this.car = { x: dir > 0 ? -70 : field.maxX + 100, y: tuning.y, dir, wait: tuning.warn, look: this.rng.int(0, 99) };
      out.push({ type: 'car' });
      return;
    }
    if (car.wait > 0) {
      car.wait -= dt;
      return;
    }
    car.x += car.dir * tuning.speed * dt;
    if (car.x < -110 || car.x > field.maxX + 140) {
      this.car = null;
      this.nextCar = this.rng.range(...tuning.every);
      return;
    }
    if (this.phase !== 'play') return;
    const hit = (p: Spot) => Math.abs(p.x - car.x) < tuning.rx && Math.abs(p.y - car.y) < tuning.ry;
    if (ball.state !== 'gone' && ball.state !== 'mine' && hit(ball)) {
      out.push({ type: 'pop' });
      this.lose();
    }
    if (this.stun < 0.8 && hit(this)) {
      this.scares++;
      this.stun = tuning.hurt;
      // Se tira de cabeza a la vereda que le queda más cerca, y la pelota queda abajo del auto.
      this.y = this.y < car.y ? car.y - tuning.ry - 5 : car.y + tuning.ry + 5;
      this.vx = this.vy = 0;
      out.push({ type: 'hurt' });
      if (ball.state === 'mine') this.lose();
    }
  }
}
